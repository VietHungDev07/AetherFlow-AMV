"""
AetherFlow-AMV v2.0 — Unified AI Anime Rotoscoping & CUDA Z-Depth Sequence Pipeline

Turns raw anime clips into After Effects-ready RGBA PNG sequences (for text/3D-behind-character,
Dual-Pass CC Cylinder sandwiching, and ADBE Echo trails) and temporally smoothed Z-Depth PNG
sequences (for 1:1 ADBE Camera Lens Blur rack-focus & ADBE Displacement Map 2.5D parallax).

Key production breakthroughs baked in:
  1. Dark-Scene CLAHE + Gamma Pre-Lift (segmentation-only branch; original RGB untouched!) —
     solves total alpha collapse on moonlit/gothic/dark-painted anime shots where `isnet-anime` fails.
  2. Dual Roto Backends:
       - `birefnet-cuda`: PyTorch CUDA (`ZhengPeng7/BiRefNet_lite` / `ZhengPeng7/BiRefNet`) ~30-60x faster on RTX!
       - `rembg`: Zero-extra-dep ONNX (`birefnet-general-lite` default; warns against `isnet-anime` on dark shots).
  3. Automatic Alpha Coverage QA Gate: detects collapsed (<2%) or flooded (>96%) masks, auto-retries
     with dark pre-lift when `--dark-lift auto`, and writes `roto_qa.json`.
  4. CUDA Depth-Anything-V2 with Sequence-Global Percentile Lock + Temporal EMA Anti-Flicker
     and native 1920x1080 export (eliminating AE's pre-scale depth map offset bug!).

Usage:
    # Single shot AI Roto (auto dark-lift, 1920x1080 crop-scale 138%):
    python scripts/ai_roto_depth.py roto --input clip.mp4 --start 48.05 --end 48.76 --scale 138 --out-dir ./assets/roto_08s

    # Single shot CUDA Z-Depth (native 1920x1080 + temporal anti-flicker):
    python scripts/ai_roto_depth.py depth --input clip.mp4 --start 48.05 --end 48.76 --scale 138 --out-dir ./assets/depth_08s

    # Batch manifest (JSON with {"roto": [...], "depth": [...]}):
    python scripts/ai_roto_depth.py batch --manifest shots_assets.json --out-root ./assets
"""

import argparse
import json
import os
import sys
import cv2
import numpy as np
from PIL import Image


def frame_crop_scale(bgr: np.ndarray, out_w: int = 1920, out_h: int = 1080, scale_pct: float = 100.0) -> np.ndarray:
    """Scale source frame so it covers (out_w, out_h) * (scale_pct/100), then center-crop to exact target size."""
    h, w = bgr.shape[:2]
    base_scale = max(out_w / float(w), out_h / float(h))
    s = base_scale * (scale_pct / 100.0)
    nw = max(out_w, int(round(w * s)))
    nh = max(out_h, int(round(h * s)))
    resized = cv2.resize(bgr, (nw, nh), interpolation=cv2.INTER_LANCZOS4)
    x0 = max(0, (nw - out_w) // 2)
    y0 = max(0, (nh - out_h) // 2)
    return resized[y0:y0 + out_h, x0:x0 + out_w]


def lift_dark_for_seg(rgb: np.ndarray, gamma: float = 0.55, clahe_clip: float = 3.0) -> np.ndarray:
    """Enhance shadow contrast ONLY for segmentation inference (never applied to output RGB)."""
    f = np.power(np.clip(rgb.astype(np.float32) / 255.0, 0.0, 1.0), gamma) * 255.0
    lab = cv2.cvtColor(f.astype(np.uint8), cv2.COLOR_RGB2LAB)
    lab[:, :, 0] = cv2.createCLAHE(clipLimit=clahe_clip, tileGridSize=(8, 8)).apply(lab[:, :, 0])
    return cv2.cvtColor(lab, cv2.COLOR_LAB2RGB)


def polish_alpha(alpha: np.ndarray, erode_px: int = 0, feather_sigma: float = 0.5) -> np.ndarray:
    if erode_px > 0:
        k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * erode_px + 1, 2 * erode_px + 1))
        alpha = cv2.erode(alpha, k, iterations=1)
    if feather_sigma > 0:
        ksize = max(3, int(round(feather_sigma * 6)) | 1)
        alpha = cv2.GaussianBlur(alpha, (ksize, ksize), feather_sigma)
    return alpha


class RotoEngine:
    def __init__(self, backend: str = "auto", model_name: str = None, infer_size: int = 1024):
        self.backend = backend
        self.infer_size = infer_size
        self._rembg_session = None
        self._torch_model = None
        self._torch_device = None
        self._torch_transform = None

        if backend == "auto":
            # Prefer PyTorch CUDA BiRefNet_lite if torch CUDA + timm + einops are available
            if self._can_use_birefnet_cuda():
                self.backend = "birefnet-cuda"
            else:
                self.backend = "rembg"

        if self.backend == "birefnet-cuda":
            self._init_birefnet_cuda(model_name or "ZhengPeng7/BiRefNet_lite")
        elif self.backend == "rembg":
            self._init_rembg(model_name or "birefnet-general-lite")
        else:
            raise ValueError(f"Unknown roto backend: {self.backend}")

    @staticmethod
    def _can_use_birefnet_cuda() -> bool:
        try:
            import torch
            if not torch.cuda.is_available():
                return False
            import timm  # noqa: F401
            import einops  # noqa: F401
            import kornia  # noqa: F401
            return True
        except Exception:
            return False

    def _init_birefnet_cuda(self, model_id: str):
        import torch
        from torchvision import transforms
        from transformers import AutoModelForImageSegmentation

        self._torch_device = "cuda" if torch.cuda.is_available() else "cpu"
        print(f"[ROTO] Loading PyTorch BiRefNet ({model_id}) on {self._torch_device}...")
        self._torch_model = AutoModelForImageSegmentation.from_pretrained(
            model_id, trust_remote_code=True
        ).to(self._torch_device).eval()
        if self._torch_device == "cuda":
            self._torch_model = self._torch_model.half()
        self._torch_transform = transforms.Compose([
            transforms.Resize((self.infer_size, self.infer_size)),
            transforms.ToTensor(),
            transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
        ])

    def _init_rembg(self, model_name: str):
        from rembg import new_session
        import onnxruntime as ort

        if model_name == "isnet-anime":
            print("[ROTO][WARN] `isnet-anime` collapses (0% alpha) on dark/painted cinematic anime shots! "
                  "Strongly prefer `birefnet-general-lite`.")
        provs = ort.get_available_providers()
        use_provs = ["CUDAExecutionProvider", "CPUExecutionProvider"] if "CUDAExecutionProvider" in provs else ["CPUExecutionProvider"]
        print(f"[ROTO] Loading rembg `{model_name}` with providers={use_provs}...")
        self._rembg_session = new_session(model_name, providers=use_provs)

    def predict_alpha(self, seg_rgb: np.ndarray, out_w: int, out_h: int) -> np.ndarray:
        if self.backend == "birefnet-cuda":
            import torch
            pil_img = Image.fromarray(seg_rgb)
            inp = self._torch_transform(pil_img).unsqueeze(0).to(self._torch_device)
            if self._torch_device == "cuda":
                inp = inp.half()
            with torch.no_grad():
                preds = self._torch_model(inp)[-1].sigmoid().float().cpu().squeeze().numpy()
            alpha = (np.clip(preds, 0.0, 1.0) * 255.0).astype(np.uint8)
            return cv2.resize(alpha, (out_w, out_h), interpolation=cv2.INTER_CUBIC)
        else:
            from rembg import remove
            # 960x540 keeps ONNX memory & speed balanced while preserving clean hair silhouettes
            small_pil = Image.fromarray(cv2.resize(seg_rgb, (960, 540), interpolation=cv2.INTER_AREA))
            rgba_s = np.array(remove(small_pil, session=self._rembg_session))
            return cv2.resize(rgba_s[:, :, 3], (out_w, out_h), interpolation=cv2.INTER_CUBIC)


def run_roto_job(engine: RotoEngine, job: dict):
    vpath = job["input"]
    out_dir = job["out_dir"]
    prefix = job.get("prefix") or os.path.basename(os.path.normpath(out_dir))
    t0, t1 = float(job["start"]), float(job["end"])
    scale_pct = float(job.get("scale", 100.0))
    out_w, out_h = int(job.get("width", 1920)), int(job.get("height", 1080))
    dark_mode = str(job.get("dark_lift", "auto")).lower()
    erode_px = int(job.get("erode", 0))
    feather = float(job.get("feather", 0.5))

    os.makedirs(out_dir, exist_ok=True)
    for fn in os.listdir(out_dir):
        if fn.endswith(".png"):
            os.remove(os.path.join(out_dir, fn))

    cap = cv2.VideoCapture(vpath)
    if not cap.isOpened():
        raise RuntimeError(f"Cannot open input video: {vpath}")
    fps = cap.get(cv2.CAP_PROP_FPS) or 24.0
    f0, f1 = max(0, int(round(t0 * fps))), int(round(t1 * fps))
    cap.set(cv2.CAP_PROP_POS_FRAMES, f0)

    count = 0
    qa_frames = []
    warnings = []
    for f in range(f0, f1 + 1):
        ok, bgr = cap.read()
        if not ok:
            break
        framed = frame_crop_scale(bgr, out_w, out_h, scale_pct)
        rgb = cv2.cvtColor(framed, cv2.COLOR_BGR2RGB)
        mean_luma = float(cv2.cvtColor(framed, cv2.COLOR_BGR2GRAY).mean())

        use_lift = (dark_mode == "on") or (dark_mode == "auto" and mean_luma < 58.0)
        seg_in = lift_dark_for_seg(rgb) if use_lift else rgb
        alpha = engine.predict_alpha(seg_in, out_w, out_h)
        cov = float((alpha > 128).mean() * 100.0)

        # Auto-rescue if dark scene collapsed alpha when dark_lift wasn't triggered
        if dark_mode == "auto" and not use_lift and cov < 3.0:
            alpha_retry = engine.predict_alpha(lift_dark_for_seg(rgb), out_w, out_h)
            cov_retry = float((alpha_retry > 128).mean() * 100.0)
            if cov_retry > cov:
                alpha, cov, use_lift = alpha_retry, cov_retry, True

        alpha = polish_alpha(alpha, erode_px=erode_px, feather_sigma=feather)
        out_rgba = np.dstack([rgb, alpha])
        out_name = f"{prefix}_{count:04d}.png"
        Image.fromarray(out_rgba, "RGBA").save(os.path.join(out_dir, out_name), compress_level=1)

        flag = None
        if cov < 2.0:
            flag = "LOW_ALPHA_COLLAPSE"
            warnings.append({"frame": count, "src_frame": f, "cov_pct": round(cov, 2), "issue": flag})
        elif cov > 96.0:
            flag = "FLOODED_ALPHA_MASK"
            warnings.append({"frame": count, "src_frame": f, "cov_pct": round(cov, 2), "issue": flag})

        qa_frames.append({
            "idx": count, "src_frame": f, "mean_luma": round(mean_luma, 1),
            "cov_pct": round(cov, 2), "dark_lifted": use_lift, "flag": flag
        })
        count += 1
    cap.release()

    mean_cov = float(np.mean([x["cov_pct"] for x in qa_frames])) if qa_frames else 0.0
    qa = {
        "job": prefix, "input": os.path.abspath(vpath), "fps": round(fps, 4),
        "range_sec": [t0, t1], "scale_pct": scale_pct, "resolution": [out_w, out_h],
        "backend": engine.backend, "frames": count, "mean_alpha_cov_pct": round(mean_cov, 2),
        "qa_passed": len(warnings) == 0 and count > 0, "warnings": warnings, "per_frame": qa_frames
    }
    qa_path = os.path.join(out_dir, "roto_qa.json")
    with open(qa_path, "w", encoding="utf-8") as fh:
        json.dump(qa, fh, indent=2)

    status = "PASS" if qa["qa_passed"] else f"WARN ({len(warnings)} flagged)"
    print(f"[ROTO] {prefix:14s}: {count:3d} RGBA PNGs ({out_w}x{out_h}) | mean_cov={mean_cov:5.1f}% | {status}")
    return qa


class DepthEngine:
    MODELS = {
        "small": "depth-anything/Depth-Anything-V2-Small-hf",
        "base": "depth-anything/Depth-Anything-V2-Base-hf",
        "large": "depth-anything/Depth-Anything-V2-Large-hf",
    }

    def __init__(self, variant: str = "small"):
        import torch
        from transformers import AutoImageProcessor, AutoModelForDepthEstimation

        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        model_id = self.MODELS.get(variant, variant)
        print(f"[DEPTH] Loading {model_id} on {self.device}...")
        self.processor = AutoImageProcessor.from_pretrained(model_id)
        self.model = AutoModelForDepthEstimation.from_pretrained(model_id).to(self.device).eval()

    def predict_raw(self, rgb: np.ndarray, out_w: int, out_h: int) -> np.ndarray:
        import torch
        pil_in = Image.fromarray(cv2.resize(rgb, (640, 360), interpolation=cv2.INTER_AREA))
        inputs = self.processor(images=pil_in, return_tensors="pt").to(self.device)
        with torch.no_grad():
            if self.device == "cuda":
                with torch.amp.autocast("cuda", dtype=torch.float16):
                    pred = self.model(**inputs).predicted_depth
            else:
                pred = self.model(**inputs).predicted_depth
            pred = torch.nn.functional.interpolate(
                pred.float().unsqueeze(1), size=(out_h, out_w), mode="bicubic", align_corners=False
            ).squeeze().cpu().numpy()
        return pred


def run_depth_job(engine: DepthEngine, job: dict):
    vpath = job["input"]
    out_dir = job["out_dir"]
    prefix = job.get("prefix") or os.path.basename(os.path.normpath(out_dir))
    t0, t1 = float(job["start"]), float(job["end"])
    scale_pct = float(job.get("scale", 100.0))
    # Default 1920x1080 so AE ADBE Camera Lens Blur / Displacement Map align 1:1 with zero precomp scaling bug!
    out_w, out_h = int(job.get("width", 1920)), int(job.get("height", 1080))
    ema_alpha = float(job.get("temporal_ema", 0.28))

    os.makedirs(out_dir, exist_ok=True)
    for fn in os.listdir(out_dir):
        if fn.endswith(".png"):
            os.remove(os.path.join(out_dir, fn))

    cap = cv2.VideoCapture(vpath)
    if not cap.isOpened():
        raise RuntimeError(f"Cannot open input video: {vpath}")
    fps = cap.get(cv2.CAP_PROP_FPS) or 24.0
    f0, f1 = max(0, int(round(t0 * fps))), int(round(t1 * fps))
    cap.set(cv2.CAP_PROP_POS_FRAMES, f0)

    # Pass 1: infer raw depth maps so we can lock sequence-global p2..p98 normalization (zero brightness pumping!)
    raw_maps = []
    for _ in range(f0, f1 + 1):
        ok, bgr = cap.read()
        if not ok:
            break
        framed = frame_crop_scale(bgr, out_w, out_h, scale_pct)
        rgb = cv2.cvtColor(framed, cv2.COLOR_BGR2RGB)
        raw_maps.append(engine.predict_raw(rgb, out_w, out_h))
    cap.release()

    if not raw_maps:
        raise RuntimeError(f"No frames extracted from {vpath} in [{t0}, {t1}]")

    stacked = np.stack(raw_maps, axis=0)
    lo = float(np.percentile(stacked, 2))
    hi = float(np.percentile(stacked, 98))
    span = max(1e-5, hi - lo)

    prev_smooth = None
    for idx, dm in enumerate(raw_maps):
        norm_f = np.clip((dm - lo) / span, 0.0, 1.0)
        if prev_smooth is not None and 0.0 < ema_alpha < 1.0:
            norm_f = (1.0 - ema_alpha) * norm_f + ema_alpha * prev_smooth
        prev_smooth = norm_f
        u8 = cv2.GaussianBlur((norm_f * 255.0).astype(np.uint8), (5, 5), 1.0)
        cv2.imwrite(os.path.join(out_dir, f"{prefix}_{idx:04d}.png"), u8)

    if (out_w, out_h) != (1920, 1080):
        print(f"[DEPTH][NOTE] Exported {out_w}x{out_h}. In AE 2026, wrap via AetherFlow.buildDepth1080Precomp() "
              "so Camera Lens Blur & Displacement Map align 1:1!")

    meta = {
        "job": prefix, "input": os.path.abspath(vpath), "fps": round(fps, 4),
        "range_sec": [t0, t1], "scale_pct": scale_pct, "resolution": [out_w, out_h],
        "frames": len(raw_maps), "temporal_ema": ema_alpha,
        "global_p2": round(lo, 4), "global_p98": round(hi, 4), "device": engine.device
    }
    with open(os.path.join(out_dir, "depth_meta.json"), "w", encoding="utf-8") as fh:
        json.dump(meta, fh, indent=2)
    print(f"[DEPTH] {prefix:14s}: {len(raw_maps):3d} Z-Depth PNGs ({out_w}x{out_h}) on {engine.device} (EMA={ema_alpha})")
    return meta


def main():
    ap = argparse.ArgumentParser(description="AetherFlow-AMV v2.0 AI Anime Roto & CUDA Z-Depth Sequence Pipeline")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p_r = sub.add_parser("roto", help="Extract AI anime character RGBA PNG sequence")
    p_r.add_argument("--input", required=True)
    p_r.add_argument("--start", type=float, required=True)
    p_r.add_argument("--end", type=float, required=True)
    p_r.add_argument("--out-dir", required=True)
    p_r.add_argument("--prefix", default=None)
    p_r.add_argument("--scale", type=float, default=100.0)
    p_r.add_argument("--width", type=int, default=1920)
    p_r.add_argument("--height", type=int, default=1080)
    p_r.add_argument("--backend", choices=["auto", "birefnet-cuda", "rembg"], default="auto")
    p_r.add_argument("--model", default=None)
    p_r.add_argument("--dark-lift", choices=["auto", "on", "off"], default="auto")
    p_r.add_argument("--erode", type=int, default=0)
    p_r.add_argument("--feather", type=float, default=0.5)

    p_d = sub.add_parser("depth", help="Extract CUDA Depth-Anything-V2 Z-Depth PNG sequence")
    p_d.add_argument("--input", required=True)
    p_d.add_argument("--start", type=float, required=True)
    p_d.add_argument("--end", type=float, required=True)
    p_d.add_argument("--out-dir", required=True)
    p_d.add_argument("--prefix", default=None)
    p_d.add_argument("--scale", type=float, default=100.0)
    p_d.add_argument("--width", type=int, default=1920)
    p_d.add_argument("--height", type=int, default=1080)
    p_d.add_argument("--variant", choices=["small", "base", "large"], default="small")
    p_d.add_argument("--temporal-ema", type=float, default=0.28)

    p_b = sub.add_parser("batch", help="Run multiple roto & depth jobs from a JSON manifest")
    p_b.add_argument("--manifest", required=True, help="JSON file with {'roto': [...], 'depth': [...]}")
    p_b.add_argument("--out-root", default="./assets")
    p_b.add_argument("--backend", choices=["auto", "birefnet-cuda", "rembg"], default="auto")
    p_b.add_argument("--depth-variant", choices=["small", "base", "large"], default="small")

    args = ap.parse_args()

    if args.cmd == "roto":
        eng = RotoEngine(backend=args.backend, model_name=args.model)
        run_roto_job(eng, vars(args))
    elif args.cmd == "depth":
        eng = DepthEngine(variant=args.variant)
        run_depth_job(eng, vars(args))
    elif args.cmd == "batch":
        spec = json.load(open(args.manifest, "r", encoding="utf-8"))
        if spec.get("roto"):
            eng_r = RotoEngine(backend=args.backend)
            for job in spec["roto"]:
                j = dict(job)
                j.setdefault("out_dir", os.path.join(args.out_root, j["name"]))
                j.setdefault("prefix", j["name"])
                run_roto_job(eng_r, j)
        if spec.get("depth"):
            eng_d = DepthEngine(variant=args.depth_variant)
            for job in spec["depth"]:
                j = dict(job)
                j.setdefault("out_dir", os.path.join(args.out_root, j["name"]))
                j.setdefault("prefix", j["name"])
                run_depth_job(eng_d, j)


if __name__ == "__main__":
    main()
