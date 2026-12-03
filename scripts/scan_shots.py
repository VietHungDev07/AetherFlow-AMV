"""
AetherFlow-AMV v2.0 — Flash-Immune Shot Boundary Scanner, Letterbox Detector & Contact Sheet Generator

Upgrades over v1:
  1. Hybrid HSV Histogram + L1 Grayscale detector (flash-immune so white impact frames don't split takes!).
  2. Optional SOTA neural `--use-transnet` mode (when `transnetv2-pytorch` is installed).
  3. Automatic cinema letterbox bar detection per take (top/bottom px scaled to 1080p — crucial for
     Gaze-Match vertical tilts & feathered matte cropping).
  4. Exports machine-readable `takes_<stem>.json` alongside the visual contact sheet so AE ExtendScript
     or AI Agents can consume exact single-take timestamps directly.

Usage:
    python scripts/scan_shots.py --input path/to/clip.mp4 --out-dir ./scans --fps 5
"""

import argparse
import json
import os
import subprocess
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont


def load_font(size: int):
    for p in (
        r"C:\Windows\Fonts\arialbd.ttf",
        r"C:\Windows\Fonts\segoeui.ttf",
        "/System/Library/Fonts/Helvetica.ttc",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    ):
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def detect_letterbox_px(gray_full: np.ndarray, black_thresh: int = 14):
    h, _ = gray_full.shape
    row_means = gray_full.mean(axis=1)
    top = 0
    while top < h // 3 and row_means[top] < black_thresh:
        top += 1
    bot = 0
    while bot < h // 3 and row_means[h - 1 - bot] < black_thresh:
        bot += 1
    return int(top), int(bot)


def detect_cuts_transnet(video_path: str, threshold: float = 0.45):
    """Optional SOTA neural shot boundary detector via transnetv2-pytorch."""
    import torch
    from transnetv2_pytorch import TransNetV2

    cap = cv2.VideoCapture(video_path)
    fps = cap.get(cv2.CAP_PROP_FPS) or 24.0
    h_full = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT)) or 1080
    frames_small = []
    bars = []
    while True:
        ok, bgr = cap.read()
        if not ok:
            break
        rgb = cv2.cvtColor(cv2.resize(bgr, (48, 27), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB)
        frames_small.append(rgb)
        if len(frames_small) % 6 == 1:
            gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
            tb, bb = detect_letterbox_px(gray)
            bars.append((int(round(tb * 1080.0 / h_full)), int(round(bb * 1080.0 / h_full))))
    cap.release()

    device = "cuda" if torch.cuda.is_available() else "cpu"
    model = TransNetV2(device=device)
    model.eval()
    arr = np.asarray(frames_small, dtype=np.uint8)
    with torch.no_grad():
        single_pred, _ = model.predict_frames(arr)
    cuts = []
    for i, prob in enumerate(single_pred):
        if float(prob) >= threshold and i > 0:
            cuts.append((i, i / fps, float(prob)))
    med_top = int(np.median([b[0] for b in bars])) if bars else 0
    med_bot = int(np.median([b[1] for b in bars])) if bars else 0
    return fps, len(frames_small), cuts, (med_top, med_bot)


def detect_cuts_hybrid(video_path: str, l1_thresh: float = 18.0, hist_thresh: float = 0.42):
    """Hybrid HSV-histogram + L1 grayscale detector with flash immunity."""
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise RuntimeError(f"Cannot open video: {video_path}")
    fps = cap.get(cv2.CAP_PROP_FPS) or 24.0
    h_full = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT)) or 1080

    cuts = []
    bars_per_frame = []
    prev_gray = None
    prev_hist = None
    idx = 0
    min_gap = max(2, int(round(fps * 0.18)))
    last_cut = -999

    while True:
        ok, frame = cap.read()
        if not ok:
            break
        small = cv2.resize(frame, (160, 90), interpolation=cv2.INTER_AREA)
        gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY).astype(np.float32)
        hsv = cv2.cvtColor(small, cv2.COLOR_BGR2HSV)
        hist = cv2.calcHist([hsv], [0, 1], None, [16, 16], [0, 180, 0, 256])
        cv2.normalize(hist, hist, alpha=0, beta=1, norm_type=cv2.NORM_MINMAX)

        if idx % 6 == 0:
            full_gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            tb, bb = detect_letterbox_px(full_gray)
            bars_per_frame.append((idx, int(round(tb * 1080.0 / h_full)), int(round(bb * 1080.0 / h_full))))

        if prev_gray is not None:
            l1 = float(np.mean(np.abs(gray - prev_gray)))
            hist_dist = float(cv2.compareHist(prev_hist, hist, cv2.HISTCMP_BHATTACHARYYA))
            mean_luma = float(gray.mean())
            is_white_flash = mean_luma >= 225.0 or float(prev_gray.mean()) >= 225.0

            # True cut requires EITHER strong color-distribution shift OR huge L1 shift (ignoring pure white flashes)
            triggered = (hist_dist >= hist_thresh and l1 >= l1_thresh * 0.65) or (l1 >= l1_thresh * 1.35)
            if triggered and not is_white_flash and (idx - last_cut) >= min_gap:
                cuts.append((idx, idx / fps, round(l1, 2), round(hist_dist, 3)))
                last_cut = idx

        prev_gray = gray
        prev_hist = hist
        idx += 1
    cap.release()
    med_top = int(np.median([b[1] for b in bars_per_frame])) if bars_per_frame else 0
    med_bot = int(np.median([b[2] for b in bars_per_frame])) if bars_per_frame else 0
    return fps, idx, cuts, (med_top, med_bot)


def build_contact_sheet(video_path: str, out_dir: str, sample_fps: float = 5.0, cols: int = 6):
    os.makedirs(out_dir, exist_ok=True)
    tmp_dir = os.path.join(out_dir, "_tiles")
    os.makedirs(tmp_dir, exist_ok=True)
    for f in os.listdir(tmp_dir):
        os.remove(os.path.join(tmp_dir, f))

    subprocess.check_call([
        "ffmpeg", "-y", "-v", "error",
        "-i", video_path,
        "-vf", f"fps={sample_fps},scale=480:270:flags=lanczos",
        os.path.join(tmp_dir, "t_%04d.jpg")
    ])
    tiles = sorted([os.path.join(tmp_dir, f) for f in os.listdir(tmp_dir) if f.endswith(".jpg")])
    if not tiles:
        return None

    rows = (len(tiles) + cols - 1) // cols
    tw, th = 480, 270
    sheet = Image.new("RGB", (cols * tw, rows * th), (8, 10, 18))
    draw = ImageDraw.Draw(sheet)
    font = load_font(22)

    stem = os.path.splitext(os.path.basename(video_path))[0]
    for i, fp in enumerate(tiles):
        r, c = divmod(i, cols)
        sheet.paste(Image.open(fp).convert("RGB"), (c * tw, r * th))
        t_sec = i / sample_fps
        draw.rectangle([c * tw + 6, r * th + 6, c * tw + 175, r * th + 38], fill=(0, 0, 0))
        draw.text((c * tw + 12, r * th + 10), f"{stem}:{t_sec:05.2f}s", fill=(130, 240, 255), font=font)

    out_jpg = os.path.join(out_dir, f"scan_{stem}.jpg")
    sheet.save(out_jpg, quality=90)
    for f in tiles:
        os.remove(f)
    os.rmdir(tmp_dir)
    return out_jpg


def main():
    ap = argparse.ArgumentParser(description="Detect exact single-take windows, letterbox bars & build contact sheet.")
    ap.add_argument("--input", required=True, help="Path to source video file")
    ap.add_argument("--out-dir", default="./scans", help="Directory for output contact sheet & JSON")
    ap.add_argument("--fps", type=float, default=5.0, help="Sampling FPS for contact sheet")
    ap.add_argument("--threshold", type=float, default=18.0, help="L1 grayscale cut diff threshold (hybrid mode)")
    ap.add_argument("--hist-threshold", type=float, default=0.42, help="HSV Bhattacharyya histogram cut threshold")
    ap.add_argument("--use-transnet", action="store_true", help="Use SOTA neural TransNetV2 if installed")
    args = ap.parse_args()

    os.makedirs(args.out_dir, exist_ok=True)
    mode = "hybrid-hsv-l1"
    if args.use_transnet:
        try:
            fps, total, cuts, (bar_top, bar_bot) = detect_cuts_transnet(args.input)
            mode = "transnetv2"
        except Exception as e:
            print(f"[WARN] TransNetV2 unavailable ({e}); falling back to hybrid HSV+L1 detector.")
            fps, total, cuts, (bar_top, bar_bot) = detect_cuts_hybrid(args.input, args.threshold, args.hist_threshold)
    else:
        fps, total, cuts, (bar_top, bar_bot) = detect_cuts_hybrid(args.input, args.threshold, args.hist_threshold)

    dur = total / fps
    print(f"Video: {args.input} | {fps:.3f} fps | {total} frames | {dur:.3f}s | mode={mode}")
    if bar_top > 4 or bar_bot > 4:
        print(f"[LETTERBOX] Detected internal black bars (1080p scale): top={bar_top}px, bot={bar_bot}px")

    boundaries = [0.0] + [c[1] for c in cuts] + [dur]
    takes = []
    print("Clean single-take windows (1-frame safety margin applied):")
    for i in range(len(boundaries) - 1):
        a = boundaries[i] + (1.0 / fps if i > 0 else 0.0)
        b = boundaries[i + 1] - (1.0 / fps if i < len(boundaries) - 2 else 0.0)
        if b - a >= 0.25:
            rec = {
                "take": len(takes) + 1,
                "start_sec": round(a, 4),
                "end_sec": round(b, 4),
                "duration_sec": round(b - a, 4),
            }
            takes.append(rec)
            print(f"  Take {rec['take']:02d}: {a:06.3f}s -> {b:06.3f}s  (dur={b - a:.3f}s)")

    stem = os.path.splitext(os.path.basename(args.input))[0]
    json_path = os.path.join(args.out_dir, f"takes_{stem}.json")
    with open(json_path, "w", encoding="utf-8") as fh:
        json.dump({
            "source": os.path.abspath(args.input),
            "fps": round(fps, 4),
            "total_frames": total,
            "duration_sec": round(dur, 4),
            "detector": mode,
            "letterbox_1080p": {"top_px": bar_top, "bot_px": bar_bot},
            "takes": takes,
        }, fh, indent=2)
    print(f"Takes JSON written to: {json_path}")

    out_jpg = build_contact_sheet(args.input, args.out_dir, args.fps)
    print(f"Contact sheet written to: {out_jpg}")


if __name__ == "__main__":
    main()
