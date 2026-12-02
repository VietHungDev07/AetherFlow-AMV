---
name: amv-motion-director
description: Master creative & technical direction skill for producing high-craft 60fps AMV / NV (Novel Video) Motion VFX & Lyric Edits. Covers stem/beat analysis, zero-internal-cut shot curation, luxury editorial typography, continuous same-direction motion ("smooth then snap"), color contrast discipline, +0.00ms audio lock, and dense visual SBS QA gates.
---

# AMV / NV Motion VFX & Lyric Director Skill

Use this skill whenever directing or building an **AMV (Anime Music Video)** or **NV (Novel Video / Kinetic Illustration MV)** end-to-end — whether driven in Adobe After Effects via MCP or paired with 2.5D parallax (`DepthFlow`), portrait animation (`talking-head-anime-3-demo`), optical flow (`Practical-RIFE`), and kinetic lyric engines (`JIZURA`, `vocaloid-style-mv-pipeline`).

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

---

## 2. Standard 6-Stage AMV / NV Production Pipeline

| Stage | Goal | Primary Tools in `AetherFlow-AMV` |
| :--- | :--- | :--- |
| **1. Audio, Beat & Word Grid** | Isolate vocals/drums/bass stems; auto-detect beats/downbeats & millisecond word-level lyric timestamps; measure reference audio offset | `tools/demucs`, `tools/beat_this`, `tools/whisperX`, `scripts/audit_and_sbs.py` |
| **2. Single-Take Curation, 60fps & 4K** | Detect every cut to the frame (1-frame safety margin); interpolate 24fps→60/120fps anime optical flow; upscale compressed anime to crisp 4K lineart | `scripts/scan_shots.py`, `tools/PySceneDetect`, `tools/Practical-RIFE`, `tools/Real-ESRGAN` |
| **3. Roto, Depth & 2.5D/2D/3D Assets** | Segment anime characters (for text-behind-character); generate 16-bit Z-depth maps; animate static CGs/portraits & render 3D shader/vector passes | `tools/sam2`, `tools/anime-segmentation`, `tools/RobustVideoMatting`, `tools/Depth-Anything-V2`, `tools/DepthFlow`, `tools/talking-head-anime-3-demo`, `tools/LivePortrait`, `tools/reanimate`, `tools/WickedEngine` |
| **4. Master Assembly & Kinetic Typography** | Assemble `16-bit`, `60fps` timeline, Shot-Locked Peak-At-Cut Camera Flow Rig, Track Matte Portals, Lyric Animators, CC & 3-Tier HDR Deep Glow | `tools/aftereffects-mcp-imt`, `tools/JIZURA`, `tools/vocaloid-style-mv-pipeline`, `tools/PyonFX`, `tools/remotion-skills`, `ae-scripts/aetherflow_helpers.jsx` |
| **5. Live Visual Audit Loop (Before Full Render!)** | Capture 10–16 strategic live frames (`ae_render_frame`), stitch contact sheet, visually verify highlight clipping, face detail, Track Matte fills, and cut-boundary motion blur | `ae_render_frame`, Pillow contact sheets |
| **6. Full 60fps Render & Quantitative QA Gate** | Render `aerender.exe -mfr ON 100`, verify `ffprobe`, eliminate AAC priming lag to **`+0.00 ms`** (`corr >= 0.999`), build audio-aligned 60fps SBS video, inspect `0.25s` SBS + `0.10s` transition strips | `aerender.exe`, `scripts/audit_and_sbs.py` |

---

## 3. Mandatory Quantitative & Visual QA Gates

Never consider an AMV/NV render complete until ALL 5 checks pass:
1. **`ffprobe` Stream Lock:** Exact target resolution (`1920×1080`), exact CFR `r_frame_rate = 60/1` (`avg_frame_rate = 60/1`), exact expected `nb_frames`.
2. **Audio Sync Lock (`+0.00 ms`):** FFT cross-correlation against master audio file MUST be `|lag| <= 5 ms` (`corr >= 0.999`). Note: AE's built-in H.264/AAC export routinely adds `+21.3 ms` AAC priming delay — always run `scripts/audit_and_sbs.py` to lossless-video remux (`-c:v copy`) back to `+0.00 ms`.
3. **Reference Audio Compensation for SBS:** Always measure `ref_video` vs `master_audio` lag first (e.g., `-50 ms` early start → pad ref with `tpad=start_duration=0.05:start_mode=clone`) before side-by-side stacking.
4. **Zero Stray Time-Remap / Expression Errors:** Run `AetherFlow.auditCompIntegrity()` confirming `badTimeRemap.length === 0` and `expressionErrors.length === 0`.
5. **Visual Eye-Check:** Inspect EVERY `0.25s` SBS tile across the full duration PLUS `0.10s` strips across complex emotional transitions. Confirm: no clipped radioactive faces, no grey-bleeding letterbox bars during white strobes, no missing Track Matte fills, and crisp text legibility on every lyric beat.
