---
name: ai-roto-depth-pipeline
description: Production AI asset pipeline skill for Anime Character Rotoscoping (BiRefNet CUDA / rembg + MatAnyone 2 temporal matting + dark-scene CLAHE/gamma pre-lift + Alpha Coverage QA) and Temporal-Stable CUDA Z-Depth sequences (Depth-Anything-V2 + Video-Depth-Anything) wired 1:1 into Adobe After Effects 2026.
---

# AI Anime Rotoscoping & CUDA Z-Depth Pipeline Skill

Load this skill whenever an AMV / NV Motion project requires **character foreground separation** (text/3D cylinders behind character, `ADBE Echo` trails strictly on the character, glowing silhouette strobes) or **real Z-depth maps** (`ADBE Camera Lens Blur` hexagonal rack-focus, `ADBE Displacement Map` 2.5D parallax, `DepthFlow`).

Primary runnable script: [`scripts/ai_roto_depth.py`](../../scripts/ai_roto_depth.py)  
Complementary SOTA submodules: `tools/BiRefNet`, `tools/MatAnyone2`, `tools/Video-Depth-Anything`, `tools/Depth-Anything-V2`, `tools/sam2`

---

## 1. Why `isnet-anime` Fails on Cinematic Anime (And What Works Instead)

Empirical production benchmark (`GROTESQQQUE` dark/gothic painted anime):
- **`anime-segmentation` (`isnet-anime`):** Trained mostly on bright white-background illustrations. On dark, moonlit, fog-lit, or crimson-graded anime shots it suffers **catastrophic alpha collapse (`0.0%–0.2%` solid alpha)** — outputting nearly invisible blank PNGs!
- **`RobustVideoMatting` (RVM):** Trained on real human footage; loses edges or flickers heavily on stylized cel-shaded anime silhouettes and capes.
- **PROVEN WINNER — `BiRefNet` + Dark-Scene Pre-Lift (`scripts/ai_roto_depth.py roto`):**
  - Uses **`ZhengPeng7/BiRefNet_lite`** (PyTorch CUDA FP16 — ~0.15s/frame on RTX 3050!) or **`rembg birefnet-general-lite`** (zero-extra-dep ONNX fallback).
  - Applies **Dark-Scene CLAHE + Gamma Pre-Lift** (`gamma = 0.55`, LAB `CLAHE clipLimit = 3.0`) **STRICTLY to the segmentation input branch** while keeping the exported RGB pixels **100% untouched original anime**!
  - Delivered **`12.4%–58.2%` razor-sharp solid alpha** across dark moonlit & crimson gothic anime shots.

---

## 2. Running the Unified Pipeline (`scripts/ai_roto_depth.py`)

### 2.1 Single-Shot AI Roto (Auto Dark-Lift + Alpha Coverage QA)
```powershell
python scripts/ai_roto_depth.py roto `
  --input path\to\anime_clip.mp4 `
  --start 48.05 --end 48.76 `
  --scale 138 `
  --dark-lift auto `
  --out-dir .\assets\roto_08s
```
- `--scale 138`: **MUST match the exact scale/crop framing used on the underlying base footage in After Effects** so the RGBA cutout aligns pixel-for-pixel over the live shot!
- `--dark-lift auto`: Automatically engages CLAHE+gamma pre-lift whenever frame mean luma `< 58`, AND automatically retries with dark-lift if raw alpha coverage drops `< 3%`.
- Inspect `assets/roto_08s/roto_qa.json`: confirm `qa_passed: true` and `mean_alpha_cov_pct` sits cleanly in `[5%, 85%]` before importing into AE.

### 2.2 Single-Shot CUDA Z-Depth (Native 1920×1080 + Temporal Anti-Flicker)
```powershell
python scripts/ai_roto_depth.py depth `
  --input path\to\anime_clip.mp4 `
  --start 48.05 --end 48.76 `
  --scale 138 `
  --width 1920 --height 1080 `
  --temporal-ema 0.28 `
  --out-dir .\assets\depth_08s
```
- **Sequence-Global Percentile Lock (`p2..p98`):** Normalizes depth across the *entire* shot instead of frame-by-frame min/max, preventing brightness pumping when an object enters frame.
- **Temporal EMA (`0.28`):** Smooths subtle monocular depth jitter between consecutive frames.
- **Native `1920×1080` Output:** Feeds directly into `ADBE Camera Lens Blur` and `ADBE Displacement Map` with zero pre-scale crop bug! (If you ever render `960×540` for speed, ALWAYS wrap via `AetherFlow.buildDepth1080Precomp()` in AE!)

### 2.3 Batch Manifest Mode (One Command for an Entire AMV!)
Create `assets_manifest.json`:
```json
{
  "roto": [
    { "name": "roto_hero1", "input": "clip1.mp4", "start": 76.16, "end": 76.54, "scale": 138, "dark_lift": "auto" },
    { "name": "roto_moon",  "input": "clip2.mp4", "start": 48.05, "end": 48.76, "scale": 138, "dark_lift": "on" }
  ],
  "depth": [
    { "name": "depth_moon", "input": "clip2.mp4", "start": 48.05, "end": 48.76, "scale": 138, "width": 1920, "height": 1080 }
  ]
}
```
Run once (loads each AI model into GPU VRAM only once!):
```powershell
python scripts/ai_roto_depth.py batch --manifest assets_manifest.json --out-root .\assets
```

---

## 3. When to Escalate to SOTA Video Propagation Models

| Scenario | Recommended Tool in `AetherFlow-AMV` | Why |
| :--- | :--- | :--- |
| Short hero shots (`0.5–1.5s`), dark gothic/painted anime | `scripts/ai_roto_depth.py roto` (`BiRefNet`) | Fastest turnkey setup; immune to dark-scene collapse; zero manual mask clicking. |
| Long `2s–6s` sakuga cuts with complex fluttering hair/capes or multi-character isolation | **`BiRefNet` / `tools/sam2` (Frame 0 mask) → `tools/MatAnyone2`** | Memory-based temporal video matting on CUDA keeps fine hair strands locked across 60fps with zero flicker! |
| Long panning/tracking shots (`>2s`) needing rock-solid Z-depth | **`tools/Video-Depth-Anything`** | Spatial-temporal depth head eliminates monocular depth drift on long camera moves. |
| 24fps anime slow-mo clips before Roto/Depth | **`tools/Ultimate-AMV` (`deadframe_cli.py`) → `tools/Practical-RIFE`** | Strip duplicate anime 2s/3s frames *first* (eliminates stuttery double-holds!), then interpolate to 60fps *before* Roto/Depth when planning heavy slow-mo (`<0.5×`). |

---

## 4. Importing PNG Sequences Cleanly Into AE 2026 via ExtendScript (ES3)

```javascript
function importPngSeq(firstFilePath, fps, folderItem) {
  var f = new File(firstFilePath);
  if (!f.exists) return null;
  var io = new ImportOptions(f);
  io.sequence = true;
  io.forceAlphabetical = true;
  var item = app.project.importFile(io);
  item.mainSource.conformFrameRate = fps || 24;
  if (folderItem) item.parentFolder = folderItem;
  return item;
}
```
- **Sync Rule:** Apply the **exact same `AetherFlow.setCleanTimeRemap()` timing curve** (`inT, 0.0, outT, srcDur, entryBoost, exitBoost`) to `[BG_SHOT]`, `[ROTO_HERO]`, `[ROTO_ECHO]`, and `[CUDA_DEPTH]` so foreground character, phantom trails, and optical bokeh remain **100% frame-locked** through every speed ramp!
