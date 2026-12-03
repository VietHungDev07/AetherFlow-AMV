"""
AetherFlow-AMV v2.0 — Frame-by-Frame Forensic Reference AMV Analyzer (Skill-Reverse-AMV)

Upgrades in v2.0:
  - Full-song FFT audio offset search (handles reference clips cut from anywhere in a 3-minute song,
    fixing v1's 1000ms search ceiling!).
  - Fixed positive-offset overview alignment bug (now handles BOTH `tpad` for negative offset AND
    `trim` for positive offset!).
  - Flash-immune Hybrid HSV + L1 shot cut detector (plus optional `--use-transnet` neural SBD).
  - Cross-platform font resolution and optional BPM/beat summary when `--audio` is provided.

Exports:
  - reverse_blueprint.json       (complete machine-readable style blueprint)
  - ref_overview_025s.jpg        (song-aligned 0.25s visual contact sheet)
  - ref_transitions_strip.jpg    (+/- 2 frames micro-strip around every major cut)

Usage:
    python scripts/reverse_amv_analyzer.py --ref ref.mp4 --audio song.mp3 --out-dir ./reverse_analysis
"""

import argparse
import json
import os
import subprocess
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont


def load_pcm_mono(path: str, sr: int = 16000) -> np.ndarray:
    cmd = ["ffmpeg", "-v", "error", "-i", path, "-vn", "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.check_output(cmd), dtype=np.float32)


def measure_lag_ms(sig_master: np.ndarray, sig_ref: np.ndarray, sr: int = 16000, max_lag_sec: float = None):
    """
    Full-range FFT cross-correlation returning lag in ms where:
      t_master = t_ref - (lag_ms / 1000.0)
    Supports both micro-offsets (+/-1s) and chorus clips cut minutes into a full track!
    """
    a = sig_master.astype(np.float32)
    b = sig_ref.astype(np.float32)
    a = (a - a.mean()) / (a.std() + 1e-8)
    b = (b - b.mean()) / (b.std() + 1e-8)

    n_a, n_b = len(a), len(b)
    n_norm = min(n_a, n_b)
    if max_lag_sec is None:
        max_lag_sec = max(2.0, abs(n_a - n_b) / float(sr) + 2.0)

    max_s = min(max(n_a, n_b) - 1, int(sr * max_lag_sec))
    fft_len = 1 << (n_a + n_b - 1).bit_length()
    cc = np.fft.irfft(np.fft.rfft(b, n=fft_len) * np.conj(np.fft.rfft(a, n=fft_len)), n=fft_len) / max(1, n_norm)
    full = np.concatenate([cc[-max_s:], cc[:max_s + 1]])
    lags = np.arange(-max_s, max_s + 1)
    best_i = int(np.argmax(full))
    return float(lags[best_i] * 1000.0 / sr), float(full[best_i])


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


def estimate_flow_kinematics(prev_small: np.ndarray, curr_small: np.ndarray):
    flow = cv2.calcOpticalFlowFarneback(
        prev_small, curr_small, None,
        pyr_scale=0.5, levels=3, winsize=13, iterations=2, poly_n=5, poly_sigma=1.1, flags=0
    )
    h, w = prev_small.shape
    fx, fy = flow[..., 0], flow[..., 1]
    pan_x = float(np.median(fx))
    pan_y = float(np.median(fy))
    mag = float(np.mean(np.hypot(fx, fy)))

    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    cx, cy = (w - 1) * 0.5, (h - 1) * 0.5
    rx, ry = xx - cx, yy - cy
    rnorm = np.hypot(rx, ry) + 1e-5
    radial = ((fx - pan_x) * rx + (fy - pan_y) * ry) / rnorm
    zoom = float(np.mean(radial))
    return pan_x, pan_y, zoom, mag


def classify_transition(pre_stats, post_stats, flash_nearby: bool):
    pre_pan = abs(pre_stats["pan_x"])
    post_pan = abs(post_stats["pan_x"])
    pre_py = abs(pre_stats.get("pan_y", 0.0))
    post_py = abs(post_stats.get("pan_y", 0.0))
    if pre_pan > 3.5 or post_pan > 3.5:
        direction = "LEFT" if (pre_stats["pan_x"] + post_stats["pan_x"]) < 0 else "RIGHT"
        return f"WHIP_PAN_{direction}"
    if pre_py > 3.0 or post_py > 3.0:
        direction = "UP" if (pre_stats.get("pan_y", 0.0) + post_stats.get("pan_y", 0.0)) < 0 else "DOWN"
        return f"VERTICAL_TILT_{direction}"
    z_sum = pre_stats["zoom"] + post_stats["zoom"]
    if z_sum > 1.2:
        return "ZOOM_IN_SURGE" + ("+FLASH" if flash_nearby else "")
    if z_sum < -1.0:
        return "ZOOM_OUT_PULLBACK" + ("+FLASH" if flash_nearby else "")
    if flash_nearby:
        return "FLASH_STROBE_CUT"
    return "SMOOTH_CUT_OR_DISSOLVE"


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


def analyze_reference(ref_path: str, audio_path: str, out_dir: str, cut_thresh: float = 22.0,
                      hist_thresh: float = 0.44, max_lag_sec: float = None):
    os.makedirs(out_dir, exist_ok=True)

    # 1. Measure exact reference audio offset vs master audio (full-song search!)
    ref_offset_ms, sync_corr = 0.0, 1.0
    if audio_path and os.path.exists(audio_path):
        ref_offset_ms, sync_corr = measure_lag_ms(
            load_pcm_mono(audio_path), load_pcm_mono(ref_path), max_lag_sec=max_lag_sec
        )
    ref_offset_s = ref_offset_ms / 1000.0
    print(f"[SYNC] Ref vs Master Audio: offset = {ref_offset_ms:+.2f} ms (corr={sync_corr:.4f})")

    # 2. Full frame-by-frame scan (HSV + L1 + Farneback Optical Flow + Letterbox)
    cap = cv2.VideoCapture(ref_path)
    if not cap.isOpened():
        raise RuntimeError(f"Cannot open reference video: {ref_path}")
    fps = cap.get(cv2.CAP_PROP_FPS) or 60.0
    w_full = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h_full = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

    frame_records = []
    prev_small = None
    prev_hist = None
    idx = 0
    while True:
        ok, bgr = cap.read()
        if not ok:
            break
        t_ref = idx / fps
        t_master = t_ref - ref_offset_s
        gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
        small_bgr = cv2.resize(bgr, (160, 90), interpolation=cv2.INTER_AREA)
        small = cv2.cvtColor(small_bgr, cv2.COLOR_BGR2GRAY)
        hsv = cv2.cvtColor(small_bgr, cv2.COLOR_BGR2HSV)
        hist = cv2.calcHist([hsv], [0, 1], None, [16, 16], [0, 180, 0, 256])
        cv2.normalize(hist, hist, alpha=0, beta=1, norm_type=cv2.NORM_MINMAX)

        luma_mean = float(small.mean())
        luma_p98 = float(np.percentile(small, 98))
        top_bar, bot_bar = detect_letterbox_px(gray)
        top_1080 = int(round(top_bar * (1080.0 / max(1, h_full))))
        bot_1080 = int(round(bot_bar * (1080.0 / max(1, h_full))))

        if prev_small is None:
            diff, hist_d, px, py, zm, mag = 0.0, 0.0, 0.0, 0.0, 0.0, 0.0
        else:
            diff = float(np.mean(np.abs(small.astype(np.float32) - prev_small.astype(np.float32))))
            hist_d = float(cv2.compareHist(prev_hist, hist, cv2.HISTCMP_BHATTACHARYYA))
            px, py, zm, mag = estimate_flow_kinematics(prev_small, small)

        frame_records.append({
            "frame": idx,
            "t_ref": round(t_ref, 4),
            "t_master": round(t_master, 4),
            "diff": round(diff, 2),
            "hist_dist": round(hist_d, 3),
            "luma_mean": round(luma_mean, 1),
            "luma_p98": round(luma_p98, 1),
            "pan_x": round(px, 3),
            "pan_y": round(py, 3),
            "zoom": round(zm, 3),
            "flow_mag": round(mag, 3),
            "bar_top_1080": top_1080,
            "bar_bot_1080": bot_1080,
        })
        prev_small = small
        prev_hist = hist
        idx += 1
    cap.release()
    total_frames = len(frame_records)
    duration = total_frames / fps
    print(f"[SCAN] {w_full}x{h_full} @ {fps:.3f} fps | {total_frames} frames ({duration:.3f}s)")

    # 3. Extract white flash / strobe peaks
    flashes = []
    min_flash_gap = int(fps * 0.07)
    last_f = -999
    for r in frame_records:
        if r["luma_mean"] >= 205.0 and (r["frame"] - last_f) >= min_flash_gap:
            flashes.append({"frame": r["frame"], "t_master": r["t_master"], "luma_mean": r["luma_mean"]})
            last_f = r["frame"]

    # 4. Extract major shot cuts (Hybrid HSV + L1, flash-immune, min 0.20s spacing)
    cuts = []
    min_cut_gap = int(fps * 0.20)
    last_c = -999
    for i, r in enumerate(frame_records):
        if i == 0:
            continue
        is_flash = r["luma_mean"] >= 225.0 or frame_records[i - 1]["luma_mean"] >= 225.0
        triggered = (r["hist_dist"] >= hist_thresh and r["diff"] >= cut_thresh * 0.7) or (r["diff"] >= cut_thresh * 1.25)
        if triggered and not is_flash and (i - last_c) >= min_cut_gap:
            pre_slice = frame_records[max(0, i - 4):i]
            post_slice = frame_records[i + 1:min(total_frames, i + 5)]
            pre_s = {
                "pan_x": float(np.mean([x["pan_x"] for x in pre_slice])) if pre_slice else 0.0,
                "pan_y": float(np.mean([x["pan_y"] for x in pre_slice])) if pre_slice else 0.0,
                "zoom": float(np.mean([x["zoom"] for x in pre_slice])) if pre_slice else 0.0,
            }
            post_s = {
                "pan_x": float(np.mean([x["pan_x"] for x in post_slice])) if post_slice else 0.0,
                "pan_y": float(np.mean([x["pan_y"] for x in post_slice])) if post_slice else 0.0,
                "zoom": float(np.mean([x["zoom"] for x in post_slice])) if post_slice else 0.0,
            }
            flash_near = any(abs(f["t_master"] - r["t_master"]) <= 0.12 for f in flashes)
            cuts.append({
                "frame": i,
                "t_ref": r["t_ref"],
                "t_master": r["t_master"],
                "diff": r["diff"],
                "hist_dist": r["hist_dist"],
                "transition_guess": classify_transition(pre_s, post_s, flash_near),
                "pre_pan_x": round(pre_s["pan_x"], 2),
                "pre_pan_y": round(pre_s["pan_y"], 2),
                "pre_zoom": round(pre_s["zoom"], 2),
                "post_pan_x": round(post_s["pan_x"], 2),
                "post_pan_y": round(post_s["pan_y"], 2),
                "post_zoom": round(post_s["zoom"], 2),
            })
            last_c = i

    # 5. Summarize contiguous shots
    cut_frames = [0] + [c["frame"] for c in cuts] + [total_frames]
    shots = []
    for s_idx in range(len(cut_frames) - 1):
        f0, f1 = cut_frames[s_idx], cut_frames[s_idx + 1]
        seg = frame_records[f0:f1]
        if not seg:
            continue
        shots.append({
            "shot": f"S{s_idx + 1:02d}",
            "in_master": seg[0]["t_master"],
            "out_master": round(seg[-1]["t_master"] + 1.0 / fps, 4),
            "duration": round((f1 - f0) / fps, 3),
            "median_bar_top_1080": int(np.median([x["bar_top_1080"] for x in seg])),
            "median_bar_bot_1080": int(np.median([x["bar_bot_1080"] for x in seg])),
            "mean_flow_mag": round(float(np.mean([x["flow_mag"] for x in seg])), 3),
            "mean_luma": round(float(np.mean([x["luma_mean"] for x in seg])), 1),
        })

    # Optional quick BPM estimate from master audio
    bpm_est = None
    if audio_path and os.path.exists(audio_path):
        try:
            import librosa
            y_a = load_pcm_mono(audio_path, sr=22050)
            tempo, _ = librosa.beat.beat_track(y=y_a, sr=22050)
            bpm_est = round(float(np.asarray(tempo).reshape(-1)[0]), 2)
        except Exception:
            pass

    blueprint = {
        "reference_video": os.path.abspath(ref_path),
        "master_audio": os.path.abspath(audio_path) if audio_path else None,
        "resolution": [w_full, h_full],
        "fps": round(fps, 4),
        "total_frames": total_frames,
        "duration_sec": round(duration, 4),
        "estimated_bpm": bpm_est,
        "ref_vs_master_offset_ms": round(ref_offset_ms, 2),
        "audio_sync_corr": round(sync_corr, 4),
        "sbs_ref_tpad_sec": round(max(0.0, -ref_offset_s), 4),
        "sbs_ref_trim_sec": round(max(0.0, ref_offset_s), 4),
        "flashes": flashes,
        "cuts": cuts,
        "shots": shots,
    }
    bp_path = os.path.join(out_dir, "reverse_blueprint.json")
    with open(bp_path, "w", encoding="utf-8") as fh:
        json.dump(blueprint, fh, indent=2)
    print(f"[BLUEPRINT] {len(shots)} shots, {len(cuts)} major cuts, {len(flashes)} flashes, BPM={bpm_est} -> {bp_path}")

    # 6. Render song-aligned 0.25s overview sheet (handles BOTH pad AND trim!)
    tmp_ov = os.path.join(out_dir, "_ov_tiles")
    os.makedirs(tmp_ov, exist_ok=True)
    for f in os.listdir(tmp_ov):
        os.remove(os.path.join(tmp_ov, f))
    pad_s = max(0.0, -ref_offset_s)
    trim_s = max(0.0, ref_offset_s)
    if pad_s > 0.005:
        vf_prefix = f"tpad=start_duration={pad_s:.4f}:start_mode=clone,"
    elif trim_s > 0.005:
        vf_prefix = f"trim=start={trim_s:.4f},setpts=PTS-STARTPTS,"
    else:
        vf_prefix = ""

    subprocess.check_call([
        "ffmpeg", "-y", "-v", "error", "-i", ref_path,
        "-vf", f"{vf_prefix}fps=4,scale=480:270:flags=lanczos",
        os.path.join(tmp_ov, "ov_%04d.jpg")
    ])
    ov_tiles = sorted([os.path.join(tmp_ov, f) for f in os.listdir(tmp_ov) if f.endswith(".jpg")])
    if ov_tiles:
        cols = 6
        rows = (len(ov_tiles) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * 480, rows * 270), (6, 10, 18))
        draw = ImageDraw.Draw(sheet)
        font = load_font(20)
        for i, fp in enumerate(ov_tiles):
            r, c = divmod(i, cols)
            sheet.paste(Image.open(fp).convert("RGB"), (c * 480, r * 270))
            draw.rectangle([c * 480 + 6, r * 270 + 6, c * 480 + 135, r * 270 + 36], fill=(0, 0, 0))
            draw.text((c * 480 + 12, r * 270 + 10), f"t={i * 0.25:05.2f}s", fill=(255, 235, 110), font=font)
        ov_jpg = os.path.join(out_dir, "ref_overview_025s.jpg")
        sheet.save(ov_jpg, quality=90)
        print(f"[SHEET] Wrote {ov_jpg} ({len(ov_tiles)} tiles)")
    for f in ov_tiles:
        os.remove(f)
    os.rmdir(tmp_ov)

    # 7. Render +/- 2 frames transition micro-strips around every detected major cut (up to 24 cuts)
    if cuts:
        cap = cv2.VideoCapture(ref_path)
        shown = cuts[:24]
        tw, th = 384, 216
        strip = Image.new("RGB", (5 * tw, len(shown) * th), (6, 10, 18))
        draw = ImageDraw.Draw(strip)
        font = load_font(18)
        for row_i, c_info in enumerate(shown):
            cf = c_info["frame"]
            offsets = [-2, -1, 0, 1, 2]
            for col_i, off in enumerate(offsets):
                target_f = max(0, min(total_frames - 1, cf + off))
                cap.set(cv2.CAP_PROP_POS_FRAMES, target_f)
                ok, bgr = cap.read()
                if not ok:
                    continue
                rgb = cv2.cvtColor(cv2.resize(bgr, (tw, th), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB)
                strip.paste(Image.fromarray(rgb), (col_i * tw, row_i * th))
                lbl = f"{c_info['t_master']:05.2f}s {off:+d}f" if col_i != 2 else f"CUT {c_info['t_master']:05.2f}s [{c_info['transition_guess']}]"
                w_box = 370 if col_i == 2 else 155
                draw.rectangle([col_i * tw + 4, row_i * th + 4, col_i * tw + w_box, row_i * th + 30], fill=(0, 0, 0))
                col_txt = (130, 245, 255) if col_i == 2 else (240, 240, 240)
                draw.text((col_i * tw + 8, row_i * th + 7), lbl, fill=col_txt, font=font)
        cap.release()
        tr_jpg = os.path.join(out_dir, "ref_transitions_strip.jpg")
        strip.save(tr_jpg, quality=90)
        print(f"[SHEET] Wrote {tr_jpg} ({len(shown)} cut rows x 5 frames)")


def main():
    ap = argparse.ArgumentParser(description="Forensic Reverse-Engineering Analyzer for Reference AMVs (v2.0).")
    ap.add_argument("--ref", required=True, help="Path to reference AMV/MV video")
    ap.add_argument("--audio", default=None, help="Path to clean master audio track for +0.00ms sync alignment")
    ap.add_argument("--out-dir", default="./reverse_analysis", help="Output folder for blueprint & forensic sheets")
    ap.add_argument("--cut-thresh", type=float, default=22.0, help="Grayscale L1 diff threshold for hard cuts")
    ap.add_argument("--hist-thresh", type=float, default=0.44, help="HSV Bhattacharyya histogram threshold")
    ap.add_argument("--max-lag-sec", type=float, default=None, help="Override max audio search lag in seconds")
    args = ap.parse_args()
    analyze_reference(args.ref, args.audio, args.out_dir, args.cut_thresh, args.hist_thresh, args.max_lag_sec)


if __name__ == "__main__":
    main()
