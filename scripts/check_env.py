"""
AetherFlow-AMV v2.0 — Studio Environment & GPU Readiness Doctor

Checks Python, PyTorch CUDA GPU, FFmpeg/NVENC, core & optional AI libraries,
After Effects 2026 executable, scripting network prefs, and aftereffects-mcp-imt build.

Usage:
    python scripts/check_env.py
"""

import importlib
import json
import os
import shutil
import subprocess
import sys


REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def check_cmd(cmd):
    try:
        out = subprocess.check_output(cmd, stderr=subprocess.STDOUT, timeout=8)
        return True, out.decode("utf-8", errors="replace").strip().splitlines()[0]
    except Exception as e:
        return False, str(e)


def check_pkg(mod_name):
    try:
        mod = importlib.import_module(mod_name)
        return True, getattr(mod, "__version__", "installed")
    except Exception:
        return False, "missing"


def check_ae_prefs():
    appdata = os.environ.get("APPDATA", "")
    candidates = [
        os.path.join(appdata, "Adobe", "After Effects", ver, f"Adobe After Effects {ver} Prefs.txt")
        for ver in ("26.0", "25.0", "24.0")
    ]
    for p in candidates:
        if os.path.exists(p):
            try:
                txt = open(p, "r", encoding="utf-8", errors="ignore").read()
                enabled = '"Pref_SCRIPTING_FILE_NETWORK_SECURITY" = "1"' in txt
                return True, p, enabled
            except Exception as e:
                return True, p, f"read-error: {e}"
    return False, None, False


def main():
    print("=" * 72)
    print(" AetherFlow-AMV v2.0 — Studio Environment & Hardware Doctor")
    print("=" * 72)
    print(f"Python      : {sys.version.split()[0]} ({sys.executable})")

    # 1. PyTorch & CUDA
    ok_torch, v_torch = check_pkg("torch")
    if ok_torch:
        import torch
        cuda = torch.cuda.is_available()
        if cuda:
            gpu_name = torch.cuda.get_device_name(0)
            vram_gb = torch.cuda.get_device_properties(0).total_memory / (1024 ** 3)
            print(f"PyTorch     : {v_torch} | CUDA READY -> {gpu_name} ({vram_gb:.1f} GB VRAM)")
        else:
            print(f"PyTorch     : {v_torch} | [WARN] CUDA not available (CPU fallback)")
    else:
        print("PyTorch     : [MISSING] Install CUDA PyTorch from pytorch.org")

    # 2. FFmpeg + NVENC
    ok_ff, v_ff = check_cmd(["ffmpeg", "-version"])
    print(f"FFmpeg      : {'OK - ' + v_ff if ok_ff else '[MISSING] Add ffmpeg to PATH'}")
    if ok_ff:
        try:
            enc = subprocess.check_output(["ffmpeg", "-hide_banner", "-encoders"], stderr=subprocess.STDOUT).decode("utf-8", errors="ignore")
            has_nvenc = "h264_nvenc" in enc
            print(f"NVENC H.264 : {'READY (hardware fast encode)' if has_nvenc else 'Unavailable (will fallback to libx264)'}")
        except Exception:
            pass

    # 3. Core & Optional Python Modules
    print("\n--- Python Packages ---")
    core_pkgs = [
        ("cv2", "OpenCV (Optical Flow, CLAHE, SBD)"),
        ("PIL", "Pillow (Contact Sheets & RGBA I/O)"),
        ("numpy", "NumPy (FFT Audio Sync)"),
        ("scipy", "SciPy (Sub-bass & Signal Filtering)"),
        ("librosa", "Librosa (Beat & Energy Blueprint)"),
        ("transformers", "HF Transformers (Depth-Anything-V2 & BiRefNet CUDA)"),
        ("rembg", "rembg (BiRefNet-general-lite ONNX fallback)"),
        ("onnxruntime", "ONNX Runtime"),
    ]
    opt_pkgs = [
        ("timm", "Optional: PyTorch BiRefNet_lite CUDA backend"),
        ("einops", "Optional: PyTorch BiRefNet_lite CUDA backend"),
        ("kornia", "Optional: PyTorch BiRefNet_lite CUDA backend"),
        ("transnetv2_pytorch", "Optional: Neural TransNetV2 Shot Boundary Detection"),
        ("demucs", "Optional: 4-Stem Vocal/Drums/Bass Separation"),
        ("scenedetect", "Optional: PySceneDetect CLI"),
    ]
    missing_core = []
    for mod, desc in core_pkgs:
        ok, ver = check_pkg(mod)
        tag = f"OK ({ver})" if ok else "MISSING"
        print(f"  [{tag:14s}] {mod:18s} - {desc}")
        if not ok:
            missing_core.append(mod)

    print("\n--- Optional SOTA Backends ---")
    for mod, desc in opt_pkgs:
        ok, ver = check_pkg(mod)
        tag = f"OK ({ver})" if ok else "optional"
        print(f"  [{tag:14s}] {mod:18s} - {desc}")

    # Check ONNX providers
    if check_pkg("onnxruntime")[0]:
        import onnxruntime as ort
        provs = ort.get_available_providers()
        gpu_ort = "CUDAExecutionProvider" in provs
        print(f"\nONNX Providers: {provs}")
        if not gpu_ort:
            print("  [TIP] onnxruntime is CPU-only. For 30-60x faster AI Roto on NVIDIA GPU,")
            print("        use `scripts/ai_roto_depth.py roto --backend birefnet-cuda` (install timm einops kornia)")
            print("        OR replace onnxruntime with `onnxruntime-gpu`.")

    # 4. After Effects 2026 & MCP Server
    print("\n--- After Effects 2026 & MCP Bridge ---")
    ae_exe = r"C:\Program Files\Adobe\Adobe After Effects 2026\Support Files\AfterFX.exe"
    aerender = r"C:\Program Files\Adobe\Adobe After Effects 2026\Support Files\aerender.exe"
    mcp_dist = os.path.join(REPO_ROOT, "tools", "aftereffects-mcp-imt", "dist", "index.js")
    print(f"  AE 2026 Exe : {'FOUND' if os.path.exists(ae_exe) else 'NOT FOUND at default path'}")
    print(f"  aerender    : {'FOUND' if os.path.exists(aerender) else 'NOT FOUND at default path'}")
    print(f"  AE MCP dist : {'READY' if os.path.exists(mcp_dist) else 'NOT BUILT -> run npm.cmd install && npm.cmd run build'}")

    found_pref, pref_path, sec_ok = check_ae_prefs()
    if found_pref:
        print(f"  AE Prefs    : {'OK (Scripting & Network ALLOWED)' if sec_ok is True else 'WARN: Enable Allow Scripts to Write Files & Access Network'}")
    else:
        print("  AE Prefs    : Not located (non-Windows or AE not yet launched)")

    # 5. Submodule status summary
    tools_dir = os.path.join(REPO_ROOT, "tools")
    if os.path.isdir(tools_dir):
        subs = sorted([d for d in os.listdir(tools_dir) if os.path.isdir(os.path.join(tools_dir, d))])
        populated = [d for d in subs if len(os.listdir(os.path.join(tools_dir, d))) > 0]
        print(f"\nSubmodules    : {len(populated)}/{len(subs)} initialized in tools/")

    print("\n" + "=" * 72)
    if missing_core:
        print(f"STATUS: Missing core packages: {', '.join(missing_core)}")
        print("Run: pip install -r requirements.txt")
        sys.exit(1)
    else:
        print("STATUS: Core AetherFlow-AMV v2.0 Studio Pipeline READY!")


if __name__ == "__main__":
    main()
