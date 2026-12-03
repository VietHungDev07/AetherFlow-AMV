---
name: ae-peak-flow-pipeline
description: Battle-tested Adobe After Effects 2026 (26.0+) MCP & ExtendScript engineering skill for liquid-smooth 60fps 16-bit AMV/NV Motion pipelines. Documents verified live AE 26.0 effect matchNames, Shot-Locked Peak-At-Cut Speed Graphs with 3-frame overscan 240 deg Motion Blur, Track Matte Alpha zoom-through portals, 3-Tier HDR Deep Glow calibration, OLED-black letterbox layering, and all 5 critical AE ExtendScript traps discovered in production.
---

# Adobe After Effects 2026 — Peak-At-Cut Flow Pipeline Skill

Load this skill whenever building, debugging, or optimizing a real **After Effects 2026 (`26.0+`)** AMV / Motion Graphics project via `aftereffects-mcp-imt` (`ae_do`, `ae_render_frame`, `ae_save_project`) and `aerender.exe`.

---

## 1. Architecture of a Liquid-Smooth 60fps AE Composition

Always set `app.project.bitsPerChannel = 16` (`16-bit bpc`) so HDR Glow, bokeh, and gradients never band, and `comp.motionBlur = true; comp.shutterAngle = 240; comp.shutterPhase = -120; comp.motionBlurSamplesPerFrame = 24; comp.frameBlending = true;`.

### Canonical `MAIN` Layer Stack (Top → Bottom)
```text
 1. [FX] Intro & Outro Black Fade        (Pure black fade in/out)
 2. [UI] Letterbox Bottom                (ABOVE Beat Flash -> ALWAYS #000000 OLED-black!)
 3. [UI] Letterbox Top                   (ABOVE Beat Flash -> ALWAYS #000000 OLED-black!)
 4. [FX] Cinema Film Grain               (ADBE Noise2: 2.4%, monochrome)
 5. [FX] Beat Flash & Double-Tap Strobe  (ADBE Exposure2 spikes on beat hits)
 6. [FX] 3-Tier HDR Deep Glow            (3x ADBE Glo2 calibrated anti-clip bloom)
 7. [TXT]/[GFX] Foreground Typography, Silk Ribbons, Hairlines & Outro Crest
 8. [PORTAL] PRE_SO_GOOD_Portal          (Native Alpha Track Matte + Zoom-Through Letter)
 9. [MATTE_GRAD] Readability Veils       (Linear feathered dark midnight solids, NO ovals)
10. [FX] Cinema Vignette                 (Multiply dark solid + inverted feathered oval mask)
11. [FX] Cold Celestial CC + Sharpen     (Unsharp Mask2 + Tritone + Vibrance + Exposure2)
12. [FX] Global Lens & Bass Breath       (Optics Compensation + Chromatic Aberration + Camera Lens Blur + subtle 2.6Hz sub-bass breath)
13..26. [CAM] S01..S16 Shot-Locked Flow  (Trimmed per-shot Adjustment Layers: Motion Tile 280/280 Mirror + Transform 240 deg MB + Peak-At-Cut Speed Graphs + 3-frame overscan!)
27. [FOOTAGE] PRE_Footage_Edit           (Single-take clips, clean 2-key Twixtor Time Remap, Pixel Motion, Diagonal Glass-Split Masks)
28. [AUDIO] Master Audio Track           (Synced at t = 0.000s)
```

> **WHY `[UI] Letterbox Top/Bottom` MUST sit ABOVE `[FX] Beat Flash`:**
> If `[FX] Beat Flash` (`ADBE Exposure2`) sits above the letterbox bars, every white strobe/flash lifts `#000000` bars to ugly dark grey. Putting Letterbox at layers 2–3 keeps widescreen cinema bars pure `#000000` on every frame while allowing HDR Glow and Flashes to bloom richly inside the frame.

---

## 2. The #1 Smoothness Secret: Shot-Locked `[CAM]` Layers + Peak-At-Cut Speed Graphs

### Why Naive Single-Layer Camera Rigs Look Choppy
1. **The S-Curve Dead-Stop Bug:** Putting `KeyframeEase(0, 86)` on the keyframe at `t_cut - 1f` forces velocity to **drop to `0` right before the cut**, and `KeyframeEase(0, 88)` on `t_cut` **freezes the shot for ~10 frames right after the cut**. That produces lurching mid-shot surges followed by awkward dead stops.
2. **The 1-Frame Teleport Ghost Bug:** Jumping `Scale: 148% → 86%` or `Position: +1860 → +340` in 1 frame on ONE `ADBE Geometry2` layer with `240°` Motion Blur causes AE's shutter window to sample BOTH values and smear the frame **backwards** across the cut.

### The Pro AE Fix (Implemented in `ae-scripts/aetherflow_helpers.jsx`)
- Give every contiguous shot (or seamless crossfade arc like `S09 → S10`) its **own trimmed Adjustment Layer** `[CAM] Sxx` (`inPoint = shotStart`, `outPoint = shotEnd`, zero overlap = zero extra render cost).
- **Outgoing Ramp (`windT → outT`):**
  - Launch key at `windT`: `outSpd = 0, outInf = 78` (flat silky start).
  - Cut key at `outT`: `inSpd = 2.35 * avg, inInf = 18` (**monotonically accelerating cubic Bezier — `2.35 × 0.18 = 0.423 < 1.0`, guaranteed ZERO overshoot!**).
  - **Overscan Trail Key at `outT + 0.05s` (3 frames past `outPoint`):** `v = vOut + peakSpd * 0.05` (linear continuation at `peakSpd`). AE's `240°` shutter on the last visible frame samples 100% pure forward velocity!
- **Incoming Glide (`inT → settleT`):**
  - **Overscan Lead-In Key at `inT - 0.05s` (3 frames before `inPoint`):** `v = vIn - peakSpd * 0.05`.
  - Cut key at `inT`: `outSpd = 2.45 * avg, outInf = 16` (**`2.45 × 0.16 = 0.392 < 1.0`, guaranteed ZERO overshoot!**).
  - Settle key at `settleT`: `inSpd = 0, inInf = 86` (hypnotic creamy coasting deceleration).
- **Verified Live Telemetry (`1.95s` cut):** `dScale/dt` rose smoothly `+103.9 → +140.2 → +190.4 → +243.0 → +247.8 %/s` right through the cut, then smoothly decayed `+144.2 → +116.1 → +82.4 → +60.3 → +46.2 → +36.5 → +29.5 %/s`.

---

## 3. Verified Live AE 2026 (`26.0x67`) Effect `matchName` Reference

Never guess property indices in ExtendScript — these are live-verified on Adobe After Effects 2026:

| Effect `matchName` | Verified Sub-Property Indices & Units |
| :--- | :--- |
| `ADBE Tile` (Motion Tile) | `0004`=Output Width (`280`), `0005`=Output Height (`280`), `0006`=Mirror Edges (`1`) |
| `ADBE Geometry2` (Transform) | `0002`=Position (`TwoD_SPATIAL`), `0011`=Uniform Scale (`1`), `0003`=Scale Height, `0007`=Rotation, `0009`=Use Comp Shutter (`0`), `0010`=Shutter Angle (`240`) |
| `ADBE Optics Compensation` | `0001`=FOV, `0002`=Reverse Lens Distortion (`1`) |
| `Mettle SkyBox Chromatic Aberrat` | `0004`=Red, `0005`=Green, `0006`=Blue, `0007`=Falloff Distance |
| `ADBE Glo2` (Glow) | `0002`=Threshold (`0..100`), `0003`=Radius, `0004`=Intensity, `0007`=Glow Colors (`2`=A&B), `0012`=Color A, `0013`=Color B |
| `ADBE Exposure2` | `0003`=Exposure, `0004`=Offset, `0005`=Gamma Correction |
| `ADBE Camera Lens Blur` | `0001`=Blur Radius |
| `ADBE Motion Blur` (Directional) | `0001`=Direction (`90`=horizontal!), `0002`=Blur Length |
| `CC Light Sweep` | `0001`=Center `[x,y]`, `0002`=Direction, `0004`=Width, `0005`=Sweep Intensity, `0008`=Light Color `[r,g,b,1]` |
| `ADBE Unsharp Mask2` | `0001`=Amount, `0002`=Radius |
| `ADBE Noise2` | `0001`=Amount, `0002`=Use Color Noise (`0`=mono) |
| `ADBE Tritone` | `0001`=Highlights, `0002`=Midtones, `0003`=Shadows, `0004`=Blend With Original (`0..100`; higher = more original anime color!) |
| `ADBE Vibrance` | `0001`=Vibrance, `0002`=Saturation |
| `ADBE Stroke` | `0002`=Color `[r,g,b,a]`, `0003`=Brush Size, `0005`=Opacity (**`0..1` normalized, NOT `0..100`!**), `0007`=Paint Style (`1`=On Original Image) |
| `ADBE Tint` | `0001`=Map Black To, `0002`=Map White To, `0003`=Amount (`0..100`) |
| `ADBE Drop Shadow` | `0001`=Color, `0002`=Opacity (`0..255`), `0003`=Direction, `0004`=Distance, `0005`=Softness |
| `ADBE Wave Warp` | `0002`=Wave Height, `0003`=Wave Width, `0005`=Wave Speed |

### Verified Transform / Text / Shape MatchNames
- Layer 2D Rotation: `"ADBE Rotate Z"` (**NOT** `"ADBE Rotation"`!)
- Range Selector Smoothness: `"ADBE Text Selector Smoothness"` (**NOT** `"ADBE Text Range Smoothness"`!)
- Range Selector Randomize: `"ADBE Text Randomize Order"` (`1` = On)
- Track Matte (AE 23.0+ / 26.0): `fillLayer.setTrackMatte(matteLayer, TrackMatteType.ALPHA); matteLayer.enabled = false;`

---

## 4. Critical AE 2026 ExtendScript Production Traps (Never Hit These Again!)

1. **Trap 1 — Stray AE Default Time Remap Key (`17×` Warp-Speed Glitch):**
   - Enabling `layer.timeRemapEnabled = true` auto-inserts keys at `t = 0` and `t = source.duration`. If your clip spans across `source.duration`, that stray key stays inside `[inPoint, outPoint]` and fast-forwards through the entire source clip!
   - *Rule:* Always add your `[inT, outT]` keys FIRST, then loop backwards removing ALL keys with `Math.abs(kt - inT) > 0.002 && Math.abs(kt - outT) > 0.002`.
2. **Trap 2 — `inPoint`/`outPoint` Clamped Before `timeRemapEnabled = true` (Black Screen Bug):**
   - If `source.duration` is `9.08s` and you set `layer.inPoint = 9.42` BEFORE `layer.timeRemapEnabled = true`, AE silently clamps the layer to zero duration at `9.08s`!
   - *Rule:* ALWAYS execute `layer.timeRemapEnabled = true; layer.startTime = 0;` **BEFORE** assigning `layer.inPoint` and `layer.outPoint`.
3. **Trap 3 — `setTemporalEaseAtKey` & `setSpatialTangentsAtKey` Dimension Rules:**
   - `OneD`, `TwoD_SPATIAL`, and `ThreeD_SPATIAL` take a **1-element** `KeyframeEase` array `[ease]`. `TwoD` takes 2, `ThreeD` (`Scale`) takes 3!
   - Spatial `KeyframeEase(speed, inf)` on `Position` MUST use **unsigned (`Math.abs`) speed**!
   - `ADBE Geometry2-0002` (`TwoD_SPATIAL`) requires `[0, 0]` tangents; layer `ADBE Position` (`ThreeD_SPATIAL`) requires `[0, 0, 0]` tangents (even on 2D layers!). Use `AetherFlow.setSpatialKeySafe()`.
4. **Trap 4 — Parenting Time-Offset Drift & Post-Rotation `-90°` Shear Bug:**
   - Setting `child.parent = nullLayer` after rotating `nullLayer` causes AE to auto-set `child.Rotate Z = -90°` and shear non-uniformly scaled rigs!
   - *Rule:* Always use `AetherFlow.parentBeforeRotate(child, parent, finalRotZ)` and assign `child.Position` in explicit local coordinates relative to the null's resting center.
5. **Trap 5 — `par.addProperty()` Sibling Reference Invalidation:**
   - Calling `par.addProperty("ADBE Glo2")` invalidates any JS variable pointing to earlier effects on the same layer (`Object is invalid`)!
   - *Rule:* Call ALL `par.addProperty(...)` first (or use `AetherFlow.safeAddEffects(layer, [...])`), THEN read & configure via the returned array.
6. **Trap 6 — AE 2026 Normalized `0..1` Effect Properties (`out of range` Crash):**
   - `ADBE Polar Coordinates-0001`, `ADBE Find Edges-0002`, `ADBE Echo-0003`, `ADBE AudSpect-0013`, `ADBE Camera Lens Blur-0013/0018`, `ADBE Lightning 2-0017`, `ADBE Stroke-0005`, and `CC Star Burst-0006` all take **`0..1`** (NOT `0..100`!). Only `ADBE Linear Wipe-0001` takes `0..100`. Use `AetherFlow.setNormalizedProp()`.
7. **Trap 7 — 3-Tier HDR Deep Glow Blowout + `eval.run` Return Value + `saveFrameToPng` Preview Res:**
   - Calibrated anti-clip 3-Tier HDR Glow: Tier 1 (`Threshold 88%`, `Radius 16`, `Intensity 0.20`), Tier 2 (`90%`, `64`, `0.13`), Tier 3 (`92%`, `190`, `0.08`).
   - Inside `ae_do({ operation: "eval.run" })`, always write `return (function() { ... })();` and NEVER call `app.beginUndoGroup()`/`endUndoGroup()`.
   - `comp.saveFrameToPng()` saves at the AE Viewer's current resolution (e.g., `960×540` at Half preview) — never hardcode `== (1920, 1080)` in audit assertions!

> For Extreme AE-only VFX (Dual-Pass `CC Cylinder`, CUDA Z-Depth 1080p Precomp rule, `CC Ball Action` dot-grid split, `CC Particle World` 6 guides + width-normalized Y, Hybrid Classic 3D + Cinema 4D), load [`skills/ae-extreme-vfx-arsenal/SKILL.md`](../ae-extreme-vfx-arsenal/SKILL.md).

---

## 5. Hero Technique: Zoom-Through-Letter Alpha Track Matte Portal (`PRE_SO_GOOD_Portal`)

1. Create a `1920×1080`, `60fps`, `240°` MB pre-comp placed above the blurred/dimmed background shot.
2. **Beat 1:** Create matte text `"SO"` (`Arial-Black`), left-align anchor via `sourceRectAtTime`, parent to `Beat1_Rig` Null, and wire live footage (`[FILL]`) via `fill.setTrackMatte(matte, TrackMatteType.ALPHA)`. Lock a duplicate stroke-only `"SO"` (`2.8px`, `#DCF8FF`) on top for a crisp glass bevel. Add hollow stroke-only `"GOOD"` with `ADBE Text Randomize Order = 1`.
3. **Beat 2 (Zoom-Through `'O'`):** Measure centered `"SO"` bounding box (`pRect`), compute `'O'` center `oCenterX = 960 + pRect.width * 0.245`, place `Portal_Zoom_Null` at `[oCenterX, 540]`, parent matte + glass outline + inner-`'O'` ellipse matte to the null, and scale **`96% → 780%`** (`ease-in 92%`, `240°` MB) while sliding null `[oCenterX, 540] → [960, 540]`. Fade an inner-`'O'` sakuga core fill (`0 → 100%`) mid-zoom so the camera rockets straight through `'O'` into full-screen sakuga!
4. **Exposure Check on Track Matte Fill:** Set fill footage `ADBE Exposure2 = -0.30, Gamma = 0.88, Vibrance = +55` so colorful magenta/cyan sakuga shines richly inside the letters instead of clipping to solid white under HDR Glow.

---

## 6. Headless Multi-Frame Rendering (`aerender.exe`) & `+0.00 ms` Sync

1. Pre-configure Render Queue item 1 inside `.aep` (`Best Settings` + `H.264 - Match Render Settings - 40 Mbps` + `Output Audio = Auto`) and call `ae_save_project`.
2. Render outside the 120s MCP timeout via CLI with Multi-Frame Rendering:
   ```powershell
   & "C:\Program Files\Adobe\Adobe After Effects 2026\Support Files\aerender.exe" `
     -project "path\to\project.aep" -rqindex 1 -mfr ON 100
   ```
3. Run `python scripts/audit_and_sbs.py --master out.mp4 --audio song.mp3 --ref ref.mp4` to eliminate AE's `+21.3 ms` AAC encoder priming offset via lossless video copy (`-c:v copy`) → verified `+0.00 ms` lag (`corr = 0.9999`).
