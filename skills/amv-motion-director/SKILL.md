---
name: amv-motion-director
description: Dedicated Anime Music Video (AMV) creative & technical direction skill for high-craft 60fps anime footage edits. Covers zero-internal-cut single-take curation, dead-frame removal + RIFE 60fps, sakuga Hold-Time laws, emotional bokeh crossfades, luxury editorial typography, and 6-gate QA. For Novel Video (NV) illustration edits, use skills/nv-novel-video/SKILL.md instead; for shared AE silky camera physics, pair with skills/ae-silky-camera-engine/SKILL.md.
---

# AMV (Anime Footage Edit) Motion VFX & Direction Skill

Focused strictly on **AMV (Anime Music Video — video/sakuga footage edits)**. For **NV (Novel Video / Kinetic Illustration MV)** projects, load [`skills/nv-novel-video/SKILL.md`](../nv-novel-video/SKILL.md) instead. Always pair with shared AE engine skills: [`skills/ae-silky-camera-engine/SKILL.md`](../ae-silky-camera-engine/SKILL.md) and [`skills/ae-extreme-vfx-arsenal/SKILL.md`](../ae-extreme-vfx-arsenal/SKILL.md).

---

## 1. Golden Creative Laws (Battle-Tested from Production Reviews)

1. **NEVER insert cheap 3D/2D geometric gimmicks** (fake floating 3D spheres, tacky neon 2D triangles, harsh dark-outlined oval text blobs).
   - *Instead:* Use **editorial Glass-Prism / Rose-Mirror Diagonal Split Masks** (duplicate live footage shifted slightly inside a crisp angled mask with a delicate `1.5–2.5px` luminous bevel stroke) and **delicate procedural 4-point celestial star crests** (`Trim Paths` hairlines + subtle diamond halo).
2. **"Smooth Hơn Rồi Giật" (Silky Wind-Up → Crisp Same-Direction Beat Snap → Creamy Coast):**
   - Never apply twitchy `12–15 Hz` camera chatter or random directional whips that fight each other.
   - Outgoing and incoming shots across a beat cut MUST share the **exact same motion vector** (Zoom-In → Zoom-In, Whip-Right → Enter-from-Left, CW Roll → CW Roll).
   - Velocity must **peak right ON the cut**, never slam to `0` velocity one frame before the cut (see `ae-peak-flow-pipeline` skill for exact Speed Graph math).
   - Reserve bass impact weight (`2.6 Hz` velvety damped breath, `±6–8px`) strictly for the **3–5 biggest bass drops**; keep emotional lyric bridges completely steady and silky.
3. **Zero Hidden Internal Cuts Inside Footage Clips:**
   - Before placing ANY source clip on a timeline, run `scripts/scan_shots.py` (or `PySceneDetect`) to extract exact **zero-internal-cut single-take windows** with a **1-frame safety margin** on both sides.
   - Never let `Pixel Motion` or `RIFE` interpolate across an internal scene cut — it creates ugly morphing smudges.
4. **Emotional Arc Discipline (Never Rush Quiet Bridges):**
   - When the music pulls back before a chorus drop, resist rapid-fire cuts.
   - Use **velvety Bokeh Rack-Focus crossfade morphs** (`0.30s` overlap + `Camera Lens Blur` `0 → 20 → 0`) paired with a subtle **warm-nostalgia color shift** on flashback/memory shots (e.g., gently easing color-grade blend from `65% → 82%` during sunlit hand-holding/pinky-promise moments before snapping back to icy sapphire on the chorus drop).
5. **Luxury Editorial Typography Hierarchy (Zero Chunky Dark Strokes):**
   - **Pair 2–3 disciplined fonts max:**
     - *Editorial Lyric Serif:* `SitkaDisplay-Italic` / `SitkaDisplay` / `Georgia-Italic` for emotional lyrics, silk ribbon swooshes, and subtle sub-captions.
     - *Architectural HUD Sans:* `Bahnschrift-Bold` (wide tracking `+180..+360`) paired with `1.2–1.5px` hairline rules for opening/outro titles.
     - *Impact Display / Track Matte Portal:* `Arial-Black` / `SegoeUIBlack` for heavy chorus drops (`WHEN IT / HURTS`) and live-footage **Alpha Track Matte** portals (`SO / GOOD` + zoom-through-letter).
   - **Never use oval black blobs behind text.** Use **wide linear feathered midnight veils** (`Mask Feather 160–260px`, `#040B1A`, `44–68%` opacity) + subtle soft drop shadows (`Softness 20–28px`, dark navy `#040B1E`).
   - **Never crowd tracking:** Start tracking-unfold animators at `-3` to `0` (NOT `-18`, which causes letters like `t i` to collide mid-animation).
   - **No low-screen-time clutter text:** If a rapid cut lasts `<0.45s`, omit extra typography — let the sakuga and VFX breathe!
6. **Hold-Time & Anti-Cringe Extreme VFX Laws (from v5.2 Production Reviews):**
   - **Hold signature 3D/Roto/Cylinder VFX setpieces `1.00s–1.14s` (`60–68 frames`)** so viewers can savor the craft — never flash intricate VFX for `0.45s`!
   - **NO cheesy `ADBE Lightning 2` on anime eyes/faces:** Use sleek anamorphic eye glints + rising crimson fire embers (`AetherFlow.addParticleWorldClean()`) or crisp Katana `Trim Paths` slashes (`AetherFlow.addKatanaSlash()`).
   - **NO split-mirror `CC Kaleida` on high-contrast dark shots** and **NO unmotivated 3D camera wobble/logo spins** — use rock-steady `0°` weighted push-ins/dollies.
   - **Gradual 3D Ring Reveal:** Never pop Dual-Pass `CC Cylinder` rings in at 100% on Frame 0 of a cut — pair with `TRANS_OUT + TRANS_IN` Whip-Zoom AND wrap rings on gradually via `ADBE Linear Wipe` + Radius bloom + Opacity fade!
   - Load [`skills/ae-extreme-vfx-arsenal/SKILL.md`](../ae-extreme-vfx-arsenal/SKILL.md) and [`skills/ai-roto-depth-pipeline/SKILL.md`](../ai-roto-depth-pipeline/SKILL.md) whenever executing Extreme VFX builds!

---

## 2. Standard 6-Stage AMV / NV Production Pipeline

| Stage | Goal | Primary Tools in `AetherFlow-AMV` |
| :--- | :--- | :--- |
| **1. Audio, Beat & Word Grid** | Isolate vocals/drums/bass stems; auto-detect beats, sub-bass drops, snares, musical sections (`quiet_bridge/drop/climax`) & millisecond word timestamps | `scripts/beat_blueprint.py`, `tools/demucs`, `tools/beat_this`, `tools/all-in-one`, `tools/whisperX`, `scripts/audit_and_sbs.py` |
| **2. Single-Take Curation, Dead-Frame Clean, 60fps & 4K** | Detect every cut to the frame (flash-immune + letterbox detection `takes_*.json`); strip anime 2s/3s duplicate frames (`Ultimate-AMV` `deadframe_cli.py`) & Smart Cut lossless clips before 60fps RIFE/Pixel Motion; upscale compressed anime to crisp 4K lineart | `scripts/scan_shots.py`, `tools/Ultimate-AMV`, `tools/TransNetV2`, `tools/PySceneDetect`, `tools/Practical-RIFE`, `tools/Real-ESRGAN` |
| **3. AI Roto, Temporal Depth & 2.5D/2D/3D** | Dark-scene-proof BiRefNet CUDA / MatAnyone 2 anime roto (`roto_qa.json`); temporal-stable 1080p Z-depth maps; 2.5D parallax & portrait animation | `scripts/ai_roto_depth.py`, `tools/BiRefNet`, `tools/MatAnyone2`, `tools/Video-Depth-Anything`, `tools/Depth-Anything-V2`, `tools/sam2`, `tools/DepthFlow`, `tools/talking-head-anime-3-demo`, `tools/LivePortrait` |
| **4. Master Assembly & Extreme VFX** | Assemble `16-bit`, `60fps` timeline, Peak-At-Cut Flow Rig, Dual-Pass `CC Cylinder` + AI Roto, CUDA DOF, `ADBE Echo`, `CC Mr. Mercury`, Hybrid Classic 3D + C4D, Track Matte Portals & 3-Tier HDR Glow | `tools/aftereffects-mcp-imt`, `ae-scripts/aetherflow_helpers.jsx` (v2.0), `tools/JIZURA`, `tools/vocaloid-style-mv-pipeline`, `tools/PyonFX`, `tools/remotion-skills` |
| **5. Live Visual Audit Loop (Before Full Render!)** | Capture 10–16 strategic live frames (`ae_render_frame`), stitch contact sheet, visually verify highlight clipping, face detail, Roto cutouts, Track Matte fills, and cut-boundary motion blur | `ae_render_frame`, Pillow contact sheets |
| **6. Full 60fps Render & Quantitative QA Gate** | Render `aerender.exe -mfr ON 100`, verify `ffprobe`, eliminate AAC priming lag to **`+0.00 ms`**, run automated blackout/clipping/freeze defect scan (`audit_report.json`), build audio-aligned 60fps SBS + `0.25s` sheets | `aerender.exe`, `scripts/audit_and_sbs.py` |

---

## 3. Mandatory Quantitative & Visual QA Gates

Never consider an AMV/NV render complete until ALL 6 checks pass:
1. **`ffprobe` Stream Lock:** Exact target resolution (`1920×1080`), exact CFR `r_frame_rate = 60/1` (`avg_frame_rate = 60/1`), exact expected `nb_frames`.
2. **Audio Sync Lock (`+0.00 ms`):** FFT cross-correlation against master audio file MUST be `|lag| <= 5 ms` (`corr >= 0.999`). Run `scripts/audit_and_sbs.py` to lossless-video remux (`-c:v copy` + `-itsoffset` fallback) back to `+0.00 ms`.
3. **Automated Visual Defect Gate (`audit_report.json`):** Zero accidental mid-edit blackout frames (`inner_luma < 4.0`), zero sustained highlight blowouts, zero unexpected frozen frame stalls.
4. **Reference Audio Compensation for SBS:** Always measure `ref_video` vs `master_audio` lag first (full-song search, padding via `tpad` or trimming via `trim`) before side-by-side stacking.
5. **Zero Stray Time-Remap / Expression / Footage / Particle-Guide Errors:** Run `AetherFlow.auditCompIntegrity()` confirming `ok === true` (`badTimeRemap`, `expressionErrors`, `missingFootage`, `strayParticleWorldGuides` all empty).
6. **Visual Eye-Check:** Inspect EVERY `0.25s` SBS tile across the full duration PLUS `0.10s` strips across complex emotional/3D transitions. Confirm: no clipped radioactive faces, no grey-bleeding letterbox bars during white strobes, clean AI Roto edges, gradual 3D ring reveals, and crisp text legibility.
