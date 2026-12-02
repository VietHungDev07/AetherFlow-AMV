---
name: reverse-amv-style
description: Forensic frame-by-frame reverse-engineering skill for dissecting any reference AMV / NV Motion VFX & Lyric video down to millisecond timing, camera velocity vectors, flash strobes, letterbox geometry, color palette, and kinetic typography choreography — then faithfully reconstructing (and elevating) that exact style on new anime/NV footage in Adobe After Effects 2026.
---

# Reverse AMV / NV Style — Frame-by-Frame Forensic Engineering Skill

Use this skill whenever the user supplies a **reference AMV / MV / Motion Edit** (`ref.mp4`) and asks you to **reverse-engineer its exact style, pacing, transitions, VFX, and lyric choreography** onto new anime footage or illustrations.

Pair this skill with:
- [`skills/amv-motion-director/SKILL.md`](../amv-motion-director/SKILL.md) (creative taste & QA gates)
- [`skills/ae-peak-flow-pipeline/SKILL.md`](../ae-peak-flow-pipeline/SKILL.md) (native AE 2026 Peak-At-Cut Flow execution)
- [`scripts/reverse_amv_analyzer.py`](../../scripts/reverse_amv_analyzer.py) (automated forensic extractor)

---

## Phase 1 — Normalize Timebase First (NEVER Trust Raw Ref Timestamps!)

Reference MP4 files downloaded from TikTok/YouTube/Bilibili routinely lag or lead the clean master song (`song.mp3`) by `20–150 ms` due to platform re-encoding or intro trims.

1. Run the forensic analyzer first:
   ```powershell
   python scripts/reverse_amv_analyzer.py `
     --ref "path\to\reference_style.mp4" `
     --audio "path\to\master_song.mp3" `
     --out-dir ".\reverse_analysis"
   ```
2. Verify `ref_offset_ms` in `reverse_analysis/reverse_blueprint.json`.
   - Every detected cut, white flash, letterbox squeeze, and lyric cue MUST be converted to **`master_song.mp3` timecode (`t_master = t_ref - ref_offset_sec`)**.
   - Record `-ref_offset_sec` for Phase 5's Side-by-Side (SBS) verification so the left (REF) and right (REBUILD) channels stay **100% beat-locked**.
3. For new songs without existing beat/lyric maps, run `tools/demucs` → `tools/beat_this` (on drums/bass stem) + `tools/whisperX` (on vocal stem) to lock every sung word and downbeat to `0.01s`.

---

## Phase 2 — Dual-Resolution Visual & Mathematical Dissection

Never rely on numbers alone — inspect BOTH generated contact sheets directly with your eyes (`read_file`):
1. **`reverse_analysis/ref_overview_025s.jpg`** — Full-edit `0.25s` grid aligned to `master_song.mp3`.
2. **`reverse_analysis/ref_transitions_strip.jpg`** — High-speed `±2 frames` (`cut-2f, cut-1f, cut, cut+1f, cut+2f`) micro-strips around EVERY major cut.

Extract the **7 Style DNA Layers** into a structured shot table before touching After Effects:

| DNA Dimension | What to Measure & Inspect | How It Translates to AE 2026 |
| :--- | :--- | :--- |
| **1. Pacing & Cut Grid** | Exact cut timestamps (frame-accurate), shot durations, slow emotional bridges vs rapid chorus drops | Comp markers on `MAIN` + single-take boundaries in `PRE_Footage_Edit` |
| **2. Camera Flow Vector** | Farneback optical flow `(dx, dy, zoom, roll)` entering and exiting every cut; smooth vs whip-snap | Shot-locked `[CAM] Sxx` Adjustment Layers with **Peak-At-Cut Exponential Speed Graphs + 3-frame overscan `240°` MB** |
| **3. Flash, Strobe & Bokeh** | Frame-exact luminance spikes (`p98_luma > 240`), double-tap strobes (e.g. `2.95s + 3.05s`), blur dips | `[FX] Beat Flash & Double-Tap Strobe` (`ADBE Exposure2`) + `ADBE Camera Lens Blur` rack-focus peaks |
| **4. Letterbox Geometry** | Top/bottom black bar height in pixels per shot (`64px`, `260px` wide squeeze, `148px` portal, `0px` open) | Animated `[UI] Letterbox Top/Bottom` placed **ABOVE** Beat Flash for pure `#000000` OLED bars |
| **5. Color & Glow Signature** | Dominant shadow/midtone/highlight palette, highlight bloom radius, subtle warm/cool shifts | `[FX] Cold Celestial CC` (`ADBE Tritone` + `Vibrance` + `Exposure2`) + calibrated `3-Tier HDR Deep Glow` (`88/90/92%`) |
| **6. Kinetic Typography & Portals** | Exact lyric words, timestamp in/out, font family class (serif/HUD sans/heavy display), screen zone, entrance/exit motion (Directional Blur streak, Range Selector wipe, Tracking unfold, Randomize Order flicker, Track Matte fill + zoom-through letter) | Native AE Text Layers + Text Animators + `CC Light Sweep` + `PRE_SO_GOOD_Portal` (`TrackMatteType.ALPHA`) |
| **7. Taste Upgrade Filter** | Separate **timeless high-craft rhythm** (KEEP!) from **cheap/dated gimmicks** in the reference (UPGRADE!) | Replace fake low-poly 3D spheres / tacky neon 2D triangles / oval text blobs with **Glass-Prism & Rose-Mirror Diagonal Split Masks**, curved silk `Trim Paths` ribbons, linear feathered readability veils, and **4-point celestial crests** |

---

## Phase 3 — 1-to-1 Visual & Emotional Shot Casting

Once `reverse_blueprint.json` is locked:
1. Run `scripts/scan_shots.py` on every raw source anime clip (`1.mp4`..`N.mp4`) to get **100% zero-internal-cut single-take windows** (with 1-frame safety margins on both ends).
2. Cast each slot in the blueprint by matching **4 axes** against the reference shot:
   - **Framing Scale:** Close-up eye ↔ close-up eye; hands/crystal ↔ hands/star-gem; wide silhouette ↔ wide silhouette.
   - **Motion Vector:** Reaching hand / forward lunge ↔ zoom-in surge; horizontal slash/run ↔ whip-pan; drifting hair/tears ↔ silky slow-mo hold.
   - **Emotional Arc:** Never jam high-speed chaotic cuts into quiet lyric bridges — give emotional hero moments (e.g. bowing head → pinky promise) full `0.8–1.2s` breathing room connected by a `0.30s` Bokeh Rack-Focus crossfade!
   - **Visual Brightness Budget:** Avoid placing white typography directly over white energy blasts; either lower clip exposure slightly or pair with a soft linear feathered midnight veil (`[MATTE_GRAD]`).

---

## Phase 4 — Reconstruct Natively in After Effects 2026

Build strictly following [`skills/ae-peak-flow-pipeline/SKILL.md`](../ae-peak-flow-pipeline/SKILL.md) and [`ae-scripts/aetherflow_helpers.jsx`](../../ae-scripts/aetherflow_helpers.jsx):
- `16-bit bpc`, `60 fps`, `240°` shutter (`24 samples`).
- Enable `timeRemapEnabled = true` **BEFORE** setting `inPoint`/`outPoint`, and purge ALL stray AE default Time Remap keys (`setCleanTimeRemap`).
- Use **separate trimmed `[CAM] Sxx` Adjustment Layers** per shot with **Peak-At-Cut Speed Graphs + 3-frame overscan** so every reversed transition flies smoothly through the cut with real directional motion blur and zero dead-stop hitching.
- Visually audit 10–16 live AE frames (`ae_render_frame`) BEFORE committing to full `aerender.exe -mfr ON 100` render.

---

## Phase 5 — Beat-Locked Side-by-Side (SBS) Verification Loop

The ultimate proof of a successful AMV reverse-engineering is an **audio-aligned 60fps Side-by-Side video** (`REF` Left vs `REBUILD` Right):

```powershell
python scripts/audit_and_sbs.py `
  --master "path\to\rebuild_60fps.mp4" `
  --audio "path\to\master_song.mp3" `
  --ref "path\to\reference_style.mp4" `
  --out-dir ".\audit"
```

Inspect **every `0.25s` tile** across `audit/sbs_audit_p1.jpg`, `audit/sbs_audit_p2.jpg` (plus `0.10s` micro-strips on any nuanced transition window) and confirm:
1. **Master audio lag = `+0.00 ms` (`corr >= 0.999`)** after lossless-video remux (`-c:v copy`).
2. **Every white strobe / flash hit** lands on the exact same `0.25s` beat column as REF.
3. **Every lyric word & Track Matte portal beat** appears, animates, and exits in lockstep with REF.
4. **Every whip-pan & zoom-through portal** shares the same directional momentum as REF, with visibly smoother `60fps` Peak-At-Cut flow and richer anime detail!
