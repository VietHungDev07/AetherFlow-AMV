---
name: ae-extreme-vfx-arsenal
description: Master engineering & aesthetic skill for After Effects 2026 (26.0+) exclusive Extreme VFX that mobile/AI editors cannot replicate — Dual-Pass CC Cylinder sandwiching AI Roto, CUDA Z-Depth Camera Lens Blur & Displacement Map, ADBE Echo Sakuga trails, Zero-G CC Mr. Mercury, CC Glass refraction, Live FFT Audio Spectrum, Hybrid Classic 3D + Cinema 4D architecture, Gaze-Match vertical tilts, Hold-Time pacing laws, and the complete AE 2026 Normalized 0..1 & ES3 Trap Cheat Sheet.
---

# Adobe After Effects 2026 — Extreme VFX Arsenal Skill

Load this skill whenever upgrading an AMV / Motion Edit from basic 2D cuts into **true studio-grade After Effects VFX** — leveraging native 16-bit compositing, 3D cameras, Cinema 4D extrusions, CUDA Z-depth maps, AI character rotoscoping, and live FFT audio-reactive effects.

Pair with:
- [`ae-scripts/aetherflow_helpers.jsx`](../../ae-scripts/aetherflow_helpers.jsx) (v2.0 ES3 Extreme VFX builders)
- [`skills/ai-roto-depth-pipeline/SKILL.md`](../ai-roto-depth-pipeline/SKILL.md) (BiRefNet CUDA Roto + Depth-Anything-V2)
- [`skills/ae-peak-flow-pipeline/SKILL.md`](../ae-peak-flow-pipeline/SKILL.md) (Peak-At-Cut Flow & Render Pipeline)

---

## 1. Signature AE-Exclusive VFX Setpieces (Zero CapCut / AI-App Equivalents)

### 1.1 Dual Split-Pass `CC Cylinder` Sandwiching AI Roto (360° Kinetic Wrap)
Never slap text flat on top of a character when you have an RGBA AI Roto cutout (`scripts/ai_roto_depth.py roto`). Sandwich the character **inside** a rotating 3D cylinder:
```text
Layer N   : [CYL_FRONT] CC Cylinder (Render = 2 Outside) + Linear Wipe -> IN FRONT OF character!
Layer N+1 : [HERO_ROTO] Crisp RGBA BiRefNet Character Cutout
Layer N+2 : [ECHO_ROTO] ADBE Echo Sakuga Phantom Trails (behind hero cutout, Add blend)
Layer N+3 : [CYL_BACK]  CC Cylinder (Render = 3 Inside)  + Linear Wipe -> BEHIND character!
Layer N+4 : [BG_SHOT]   Base anime footage with CUDA Z-Depth Camera Lens Blur
```
- **CRITICAL VISUAL LAW — Gradual Wrap-On Reveal:** NEVER pop a 3D cylinder ring in at `100%` opacity on Frame 0 of a cut! Place **`ADBE Linear Wipe` (`100% → 0%`, Feather `140px`) BEFORE `CC Cylinder`** inside the Effect Parade, synchronized with **Radius bloom** (`radStart → radPct`) and **Opacity fade** (`0 → opVal` over `0.26–0.38s`) via `AetherFlow.addCylinderPass()`.

### 1.2 Real Hexagonal Optical Bokeh (`ADBE Camera Lens Blur`) & 2.5D Parallax (`ADBE Displacement Map`)
- Feed a CUDA Z-Depth sequence (`scripts/ai_roto_depth.py depth`) into `ADBE Camera Lens Blur` (`Iris Shape = 4 Hexagon`, `Channel = 1 Luminance`, `Repeat Edge Pixels = 1`) and rack `Blur Focal Distance` (`0013`, **normalized `0..1`!**) from `0.20 → 0.85` to pull focus organically from background sky onto the character's eyes.
- **CRITICAL 1920×1080 PRECOMP RULE:** `ADBE Camera Lens Blur` and `ADBE Displacement Map` sample raw **pre-transform source pixels**! If your Z-depth map is `960×540` scaled `200%` on a layer, AE reads only the top-left quarter and misaligns bokeh! ALWAYS either export depth at native `1920×1080` OR wrap it via `AetherFlow.buildDepth1080Precomp()`.

### 1.3 Live FFT Audio-Reactive Spectrum (`ADBE AudSpect`) Inside Precomps
- To drive live audio spikes inside a nested setpiece precomp starting at `compOffsetInMain` seconds:
  1. Add the master audio file as a muted (`audioEnabled = false`) layer inside the precomp with `startTime = -compOffsetInMain`.
  2. Draw a circular Mask 1 (`AetherFlow.buildCircleMaskShape`) and wire `AetherFlow.addPolarAudioSpectrum()`.
  3. Set **`ADBE AudSpect-0021` (`Side Options`) = `1` (Side A outward spikes ONLY)** when framing an emblem/character so spikes burst outward without filling/muddying the interior!
  4. If using `ADBE Polar Coordinates`, ALWAYS use **`0002 = 1` (`Rect to Polar`)** and normalized `0001` (`0..1`) — `2` (`Polar to Rect`) produces ugly black bottom lobes.

### 1.4 Hybrid 3D Architecture (`ADBE Calder` Classic 3D + `ADBE Ernst` Cinema 4D)
Cinema 4D renderer (`ADBE Ernst`) gives true extruded beveled 3D typography (`ADBE Extrsn Depth`, `ADBE Bevel Styles = 4` Convex), **BUT** it disables `Add`/`Screen` blending modes, track mattes, layer styles, and volumetric lights — turning glowing masked solids into **opaque black boxes**!
- **The Pro Hybrid Fix:**
  1. Build your **Atmosphere / Particles / Glow / Roto / DOF** comp in **`ADBE Calder` (Classic 3D)**.
  2. Build your **Extruded 3D Typography / Metallic Monolith** comp in **`ADBE Ernst` (Cinema 4D)** with identical comp size, fps, and **identical Camera Position / POI / Zoom rig**.
  3. Composite the C4D precomp cleanly over Classic 3D (2D layer mode or `Add`/`Screen` in the parent Classic comp). Zero black boxes, 100% real 3D bevels!

### 1.5 Zero-G Liquid Metal / Arterial Droplets (`CC Mr. Mercury`) & Refractive `CC Glass`
- Keep `CC Mr. Mercury` particles sleek and jewel-sized (`birthSize = 0.07`, `deathSize = 0.17`, `gravity = 0.0`) — oversized blobs (`>0.4`) look like muddy soup.
- On character close-ups, pass `faceClearMask: { cx, cy, r, feather: 120 }` (`MaskMode.SUBTRACT`) to `AetherFlow.addZeroGMercury()` so liquid crimson/chrome droplets orbit cleanly *around* the face without covering the eyes!
- Pair with `AetherFlow.addGlassRefraction()` driven by a sliding feathered diagonal luminance strip precomp for crystalline anime refraction.

### 1.6 Gaze-Match Seamless Vertical Tilt-Up (With Letterbox Feathering)
- When transitioning from a character looking upward into a sky/monolith shot: stack both clips vertically in a tilted precomp, **feather-mask out internal anime letterbox bars** (e.g., `138px` top/bottom bars detected by `scripts/scan_shots.py`), and whip-tilt smoothly upward along the exact gaze line with `240°` Motion Blur!

### 1.7 Anamorphic Eye Glints + Rising Fire Embers (Replaces Tacky Lightning!)
- **NEVER spam `ADBE Lightning 2` on anime eyes or close-up faces** — it looks cheesy and dated.
- Instead: place tight anamorphic flare glints on the irises + rising hot-core-to-crimson fire sparks via `AetherFlow.addParticleWorldClean()` (`gravity = -0.32`, `birthColor = [1, 0.86, 0.34, 1]`, `deathColor = [1, 0.04, 0.14, 1]`), and use crisp `AetherFlow.addKatanaSlash()` (`Trim Paths` tapered light slashes) for violent beat impacts!

### 1.8 16-Bit Safe Manga Ink Impact Frames (`ADBE Find Edges`)
- Placing `ADBE Find Edges (Invert = 1)` AFTER a Radial Blur or white solid flash erases all source edges → **pitch-black dead frame!**
- **Rule:** Use `AetherFlow.addSafeMangaImpact()` (`Blend With Original = 0.46` normalized!) and ALWAYS stack `[IMPACT_F0]` **BELOW** `[VFX] Radial_Burst` and `[FX] Beat Flash`!

---

## 2. Director Pacing & Aesthetic Laws (Forged from Real User Reviews)

1. **Hold-Time Law (`1.0s–1.14s` Minimum for Hero 3D Setpieces):** Never cram an intricate 3D VFX setpiece into `0.45s` — human eyes can't even register it! Hold major 3D/Roto/Cylinder setpieces **`1.00s–1.14s` (`60–68 frames`)** so viewers feel the awe.
2. **Never Leave Awkward Dead Air After a Climax (`0.4s` Filler Cuts):** Give that stolen `0.4s` directly to the adjacent hero setpiece instead of padding an unremarkable cut with no screen time.
3. **Zero Unmotivated 3D Camera Spins:** Do NOT Y-orbit or spin cameras/outro logos just because it's 3D — rock-steady `0°` weighted cinema push-ins / macro-to-wide Z-dollies look 10× more expensive and cinematic.
4. **No Split-Mirror `CC Kaleida` on High-Contrast Dark Shots:** `CC Kaleida` mirroring across dark fire/silhouette shots creates an ugly harsh center seam. Use real optical refraction (`CC Glass`), diagonal prism splits, or CUDA Z-depth parallax instead.
5. **No Low-Screen-Time Clutter Text:** If a rapid-cut slot lasts `<0.45s`, omit kinetic text so the audience absorbs the sakuga and beat impact cleanly.
6. **Always Bridge Cuts Into 3D Setpieces:** Pair cut entries with `AetherFlow.addWhipZoomTransition()` (`TRANS_OUT` + `TRANS_IN` Whip-Zoom + Optics + Radial Fast Blur) so the transition feels physically motivated.

---

## 3. Complete AE 2026 (`26.0+`) Normalized `0..1` & ES3 Trap Cheat Sheet

| Effect / Operation | Exact Trap in AE 2026 | Verified Safe Fix |
| :--- | :--- | :--- |
| **`par.addProperty()`** | Adding a new effect invalidates ALL previously stored JS references to sibling effects in the same Effect Parade! | Call ALL `par.addProperty(...)` first (or use `AetherFlow.safeAddEffects(layer, [...])`), THEN configure via returned array! |
| **`ADBE Polar Coordinates-0001`** | Interpolation is **normalized `0..1`** (passing `100` throws out-of-range error!). `0002 = 2` creates black bottom lobes. | Use `setNormalizedProp(..., 1.0)` and `0002 = 1` (`Rect to Polar`). |
| **`ADBE Find Edges-0002`** | Blend With Original is **normalized `0..1`** (passing `46` throws error!). | Pass `0.46` via `AetherFlow.setNormalizedProp()`. |
| **`ADBE Echo-0003`** | Starting Intensity is **normalized `0..1`**. | Pass `0.76` (NOT `76`). |
| **`ADBE AudSpect-0013`** | Softness is **normalized `0..1`**. | Pass `0.22` (NOT `22`). |
| **`ADBE Camera Lens Blur-0013 / 0018`** | Blur Focal Distance (`0013`) & Highlight Threshold (`0018`) are **normalized `0..1`**. | Pass `0.20..0.88` (NOT `20..88`). |
| **`ADBE Lightning 2-0017`** | Forking is **normalized `0..1`**. | Pass `0.44` (NOT `44`). |
| **`CC Star Burst-0006`** | Blend w. Original is **normalized `0..1`**. | Pass `0.0..1.0`. |
| **`ADBE Stroke-0005`** | Opacity is **normalized `0..1`**. | Pass `0.0..1.0`. |
| **`ADBE Linear Wipe-0001`** | Transition Completion is **`0..100`** (NOT normalized!). | Pass `100 → 0`. |
| **`CC Particle World` Coordinates & Guides** | Producer X (`0007`) AND Y (`0008`) are **BOTH normalized by comp WIDTH `W`** (`(py - H/2)/W`, NOT `/H`!). 6 wireframe guides default ON! | Use `AetherFlow.addParticleWorldClean()`, which divides both by `comp.width` and zeroes `0051, 0052, 0053, 0055, 0060, 0061`. |
| **`child.parent = parent`** | Parenting AFTER rotating `parent` (e.g. `Rotate Z = 90`) makes AE auto-set `child.Rotate Z = -90`, canceling rotation + causing diagonal shear on non-uniform scale! | Use `AetherFlow.parentBeforeRotate(child, parent, 90)` + keep parent scale uniform! |
| **`CC Ball Action` at `Scatter = 0`** | Leaving `CC Ball Action` enabled at `Scatter = 0` on an RGBA Roto layer leaves dark dot-grid erosion in 16-bit! | Split into 2 layers at `t_lock`: morph layer (`86 → 0`) ends at `t_lock + 1f`; clean solid Roto layer (NO Ball Action) starts at `t_lock`. |
| **`setSpatialTangentsAtKey`** | Layer `ADBE Position` needs `[0, 0, 0]` even on 2D layers; effect points (`ADBE Geometry2-0002`) need `[0, 0]`. | Use `AetherFlow.setSpatialKeySafe()`. |
| **`comp.saveFrameToPng()`** | Saves at the **AE Viewer's current resolution** (e.g. `960×540` if Viewer is set to `Half`). | Never assert `img.size == (1920, 1080)` in QA scripts; check `img.size[0] >= 480`! |
