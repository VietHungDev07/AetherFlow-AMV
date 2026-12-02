"""
AetherFlow-AMV — Frame-Accurate Shot Boundary Scanner & Contact Sheet Generator

Scans raw anime footage to detect exact internal cut frames (avoiding hidden jump cuts
inside Time-Remapped AE clips) and outputs timestamped visual contact sheets.

Usage:
    python scripts/scan_shots.py --input path/to/clip.mp4 --out-dir ./scans --fps 5 --threshold 18.0
"""

import argparse
import os
import subprocess
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont


def detect_cuts(video_path: str, threshold: float = 18.0):
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise RuntimeError(f"Cannot open video: {video_path}")
    fps = cap.get(cv2.CAP_PROP_FPS) or 24.0
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    cuts = []
    prev = None
    idx = 0
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        gray = cv2.cvtColor(cv2.resize(frame, (160, 90)), cv2.COLOR_BGR2GRAY).astype(np.float32)
        if prev is not None:
            diff = float(np.mean(np.abs(gray - prev)))
            if diff >= threshold:
                cuts.append((idx, idx / fps, diff))
        prev = gray
        idx += 1
    cap.release()
    return fps, total, cuts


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
    try:
        font = ImageFont.truetype(r"C:\Windows\Fonts\arialbd.ttf", 22)
    except Exception:
        font = ImageFont.load_default()

    stem = os.path.splitext(os.path.basename(video_path))[0]
    for i, fp in enumerate(tiles):
        r, c = divmod(i, cols)
        sheet.paste(Image.open(fp).convert("RGB"), (c * tw, r * th))
        t_sec = i / sample_fps
        draw.rectangle([c * tw + 6, r * th + 6, c * tw + 150, r * th + 38], fill=(0, 0, 0))
        draw.text((c * tw + 12, r * th + 10), f"{stem}:{t_sec:05.2f}s", fill=(130, 240, 255), font=font)

    out_jpg = os.path.join(out_dir, f"scan_{stem}.jpg")
    sheet.save(out_jpg, quality=90)
    for f in tiles:
        os.remove(f)
    os.rmdir(tmp_dir)
    return out_jpg


def main():
    ap = argparse.ArgumentParser(description="Detect exact single-take windows & build contact sheet.")
    ap.add_argument("--input", required=True, help="Path to source video file")
    ap.add_argument("--out-dir", default="./scans", help="Directory for output contact sheet")
    ap.add_argument("--fps", type=float, default=5.0, help="Sampling FPS for contact sheet")
    ap.add_argument("--threshold", type=float, default=18.0, help="L1 grayscale cut diff threshold")
    args = ap.parse_args()

    fps, total, cuts = detect_cuts(args.input, args.threshold)
    dur = total / fps
    print(f"Video: {args.input} | {fps:.3f} fps | {total} frames | {dur:.3f}s")
    print("Clean single-take windows (1-frame safety margin applied):")
    boundaries = [0.0] + [t for _, t, _ in cuts] + [dur]
    for i in range(len(boundaries) - 1):
        a = boundaries[i] + (1.0 / fps if i > 0 else 0.0)
        b = boundaries[i + 1] - (1.0 / fps if i < len(boundaries) - 2 else 0.0)
        if b - a >= 0.25:
            print(f"  Take {i + 1:02d}: {a:06.3f}s -> {b:06.3f}s  (dur={b - a:.3f}s)")

    out_jpg = build_contact_sheet(args.input, args.out_dir, args.fps)
    print(f"Contact sheet written to: {out_jpg}")


if __name__ == "__main__":
    main()
