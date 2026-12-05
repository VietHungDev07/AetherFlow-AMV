"""
AetherFlow-AMV — Direct Master Vocal-Onset Spectrogram & Click-Track Auditor

Solves reference-MV lyric drift by measuring vocal syllables DIRECTLY on master audio
(`Music.mp3`) at 10ms resolution and rendering audible click-track verification mixes
so editors/agents can verify +/-10ms lyric alignment by ear.

Exports:
  - vocal_spectrogram.png    : 10ms center-isolated (300-3800Hz) vocal spectrogram + RMS curve + optional cue markers
  - vocal_energy_20ms.txt    : Tabular 20ms vocal energy profile & detected vocal onset spikes
  - click_verify.mp3         : (when --cues JSON provided) Master clip with sharp 2.2kHz clicks at every lyric onset

Usage:
    python scripts/vocal_onset_auditor.py ^
        --audio Music.mp3 --start 37.5 --end 49.5 --out-dir ./vocal_audit
    python scripts/vocal_onset_auditor.py ^
        --audio Music.mp3 --start 37.5 --end 49.5 --cues lyrics_cues.json --out-dir ./vocal_audit

Cue JSON format (`lyrics_cues.json`):
    [{"t": 38.14, "label": "I"}, {"t": 38.28, "label": "hate"}, {"t": 38.43, "label": "that"}]
"""

import argparse
import json
import os
import subprocess
import numpy as np
from scipy import signal


def load_stereo_pcm(audio_path: str, start: float, end: float, sr: int = 44100):
    dur = max(0.1, end - start)
    cmd = [
        "ffmpeg", "-v", "error",
        "-ss", f"{start:.4f}", "-t", f"{dur:.4f}",
        "-i", audio_path,
        "-vn", "-ac", "2", "-ar", str(sr), "-f", "f32le", "-",
    ]
    raw = subprocess.check_output(cmd)
    arr = np.frombuffer(raw, dtype=np.float32)
    n = (len(arr) // 2) * 2
    return arr[:n].reshape(-1, 2)


def isolate_center_vocal(stereo: np.ndarray, sr: int = 44100):
    """Center-channel vocal emphasis (mid = (L+R)/2) bandpass-filtered to 300-3800Hz."""
    mid = 0.5 * (stereo[:, 0] + stereo[:, 1])
    sos = signal.butter(4, [300.0, 3800.0], btype="bandpass", fs=sr, output="sos")
    return signal.sosfiltfilt(sos, mid).astype(np.float32)


def write_energy_table(vocal: np.ndarray, sr: int, start: float, out_txt: str, step_ms: int = 20):
    hop = max(1, int(sr * step_ms / 1000.0))
    n_frames = len(vocal) // hop
    rms = np.array([
        float(np.sqrt(np.mean(vocal[i * hop:(i + 1) * hop] ** 2) + 1e-12))
        for i in range(n_frames)
    ])
    peak = max(1e-6, float(rms.max()))
    norm = rms / peak
    flux = np.maximum(0.0, np.diff(norm, prepend=norm[0]))

    with open(out_txt, "w", encoding="utf-8") as fh:
        fh.write("time_sec\tframe_60fps\trms_norm\tonset_flux\tbar\n")
        for i in range(n_frames):
            t = start + (i * step_ms) / 1000.0
            f60 = f"{int(t):02d}:{int(round((t % 1.0) * 60)):02d}"
            bars = "#" * int(round(norm[i] * 30))
            mark = " <-- ONSET" if flux[i] > 0.14 else ""
            fh.write(f"{t:7.3f}\t{f60}\t{norm[i]:.3f}\t{flux[i]:.3f}\t{bars}{mark}\n")
    return norm, flux


def render_spectrogram(vocal: np.ndarray, sr: int, start: float, cues: list, out_png: str):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    nperseg = int(sr * 0.025)
    noverlap = int(sr * 0.015)  # 10ms hop!
    freqs, times, sxx = signal.spectrogram(vocal, fs=sr, nperseg=nperseg, noverlap=noverlap)
    t_abs = start + times
    band = (freqs >= 250) & (freqs <= 4200)
    db = 10.0 * np.log10(sxx[band, :] + 1e-10)
    vmax = float(np.percentile(db, 99.5))
    vmin = vmax - 48.0

    fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(18, 7), sharex=True, gridspec_kw={"height_ratios": [3, 1]})
    fig.patch.set_facecolor("#0f1016")
    for ax in (ax1, ax2):
        ax.set_facecolor("#141620")
        ax.tick_params(colors="#d8dce8")
        for sp in ax.spines.values():
            sp.set_color("#34394a")

    ax1.pcolormesh(t_abs, freqs[band], db, shading="auto", cmap="magma", vmin=vmin, vmax=vmax)
    ax1.set_ylabel("Vocal Freq (Hz)", color="#e6e9f2")
    ax1.set_title(f"Center-Isolated Vocal Spectrogram (10ms hop) — {start:.2f}s to {t_abs[-1]:.2f}s", color="#ffffff")

    hop10 = max(1, int(sr * 0.010))
    n10 = len(vocal) // hop10
    rms10 = np.array([np.sqrt(np.mean(vocal[i * hop10:(i + 1) * hop10] ** 2) + 1e-12) for i in range(n10)])
    t10 = start + np.arange(n10) * 0.010
    ax2.plot(t10, rms10 / max(1e-6, rms10.max()), color="#ff6b6b", linewidth=1.2)
    ax2.set_ylabel("Vocal RMS", color="#e6e9f2")
    ax2.set_xlabel("Master Audio Time (s)", color="#e6e9f2")
    ax2.grid(True, alpha=0.2, color="#8a93b2")

    for idx, c in enumerate(cues or []):
        tc = float(c["t"])
        if start <= tc <= t_abs[-1]:
            ax1.axvline(tc, color="#4ef2d2", linestyle="--", linewidth=1.0, alpha=0.85)
            ax2.axvline(tc, color="#4ef2d2", linestyle="--", linewidth=1.0, alpha=0.85)
            y_pos = 3950 - (idx % 3) * 380
            ax1.text(tc + 0.015, y_pos, f"{c.get('label', '')}\n{tc:.2f}s",
                     color="#4ef2d2", fontsize=8, fontweight="bold", va="top")

    plt.tight_layout()
    plt.savefig(out_png, dpi=150)
    plt.close(fig)


def render_click_track(stereo: np.ndarray, sr: int, start: float, cues: list, out_mp3: str):
    """Mix crisp 2.2kHz 12ms audible verification clicks at each cue timestamp onto the master slice."""
    mix = stereo.copy() * 0.78
    click_len = int(sr * 0.012)
    t_c = np.arange(click_len) / float(sr)
    click_wave = (np.sin(2.0 * np.pi * 2200.0 * t_c) * np.exp(-t_c * 240.0) * 0.85).astype(np.float32)

    placed = 0
    for c in cues:
        off = int(round((float(c["t"]) - start) * sr))
        if 0 <= off < len(mix) - click_len:
            mix[off:off + click_len, 0] += click_wave
            mix[off:off + click_len, 1] += click_wave
            placed += 1

    mix = np.clip(mix, -0.98, 0.98).astype(np.float32)
    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-f", "f32le", "-ar", str(sr), "-ac", "2", "-i", "pipe:0",
        "-c:a", "libmp3lame", "-b:a", "192k", out_mp3,
    ]
    subprocess.run(cmd, input=mix.tobytes(), check=True)
    return placed


def main():
    ap = argparse.ArgumentParser(description="Direct Master Vocal-Onset Spectrogram & Click-Track Auditor")
    ap.add_argument("--audio", required=True, help="Master audio file (mp3/wav)")
    ap.add_argument("--start", type=float, default=0.0, help="Window start in seconds")
    ap.add_argument("--end", type=float, required=True, help="Window end in seconds")
    ap.add_argument("--cues", default=None, help="Optional JSON file of [{t, label}, ...] lyric cues")
    ap.add_argument("--out-dir", required=True, help="Output directory")
    ap.add_argument("--sr", type=int, default=44100, help="Sample rate (default 44100)")
    args = ap.parse_args()

    os.makedirs(args.out_dir, exist_ok=True)
    cues = []
    if args.cues:
        with open(args.cues, "r", encoding="utf-8") as fh:
            cues = json.load(fh)

    stereo = load_stereo_pcm(args.audio, args.start, args.end, sr=args.sr)
    vocal = isolate_center_vocal(stereo, sr=args.sr)

    out_txt = os.path.join(args.out_dir, "vocal_energy_20ms.txt")
    out_png = os.path.join(args.out_dir, "vocal_spectrogram.png")
    write_energy_table(vocal, args.sr, args.start, out_txt, step_ms=20)
    render_spectrogram(vocal, args.sr, args.start, cues, out_png)
    print("Saved spectrogram :", out_png)
    print("Saved energy table:", out_txt)

    if cues:
        out_mp3 = os.path.join(args.out_dir, "click_verify.mp3")
        placed = render_click_track(stereo, args.sr, args.start, cues, out_mp3)
        print(f"Saved click track : {out_mp3} ({placed}/{len(cues)} cues placed)")


if __name__ == "__main__":
    main()
