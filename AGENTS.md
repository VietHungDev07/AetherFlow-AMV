# AGENTS.md — AetherFlow-AMV Operating Manual & Anti-Amnesia Memory

> **READ THIS FILE FIRST** at the start of every session, after every context compaction, or before editing any After Effects 2026 project in this studio. This file prevents context loss, blocks repeated bugs, routes you to the exact battle-tested skills, and enforces self-learning so every hard-won lesson is written back into `skills/` and `ae-scripts/`.

---

## 1. Mandatory Session-Start Checklist (Chống Quên Context)

1. **Identify the active phase** (Reverse-engineering, Character Style-Lock, AI Roto/Depth, AE 2026 Assembly, Live Preview Polish, or Final 60fps Master Render).
2. **Load the exact Skill(s)** from the Skill Router below — NEVER guess AE `matchName`s, easing math, or transition recipes from memory.
3. **Reuse studio libraries before writing raw JSX:**
   - `ae-scripts/aetherflow_helpers.jsx` (v2.0 — Extreme VFX, `safeAddEffects`, `parentBeforeRotate`, `setNormalizedProp`, `auditCompIntegrity`)
   - `ae-scripts/aetherflow_silky_v3.jsx` (v3.1 — `Silky` 16 helpers: PCHIP continuous curves, `Separate Dimensions`, 2-Tier `DriftNull → RigNull → Cam3D`, `addRadiatingFloorRings`, `addStockOverlay`, `addGlowingRotoHero`, `addCurvedCinemaCurtain`, `addFullBleedChild`, `addMaskedColorWord`)
   - `scripts/vocal_onset_auditor.py` (direct master vocal 10ms spectrogram + audible click-track verifier) & `scripts/pack_ae_project.py` (absolute-path-preserving `.aep` ZIP archiver & CRC validator)
4. **Verify active project constraints:** Respect the user's preferred workflow (**AE RAM Preview first** — do NOT run slow `aerender.exe` until the user explicitly approves the AE preview and requests final render!).

---

## 2. Modular Skill Router (`skills/` — Split Strictly into NV / AMV / Common!)

> **Anti-Bloat Rule:** NEVER cram NV, AMV, and shared AE engine rules into one giant `SKILL.md`! Keep every skill short, modular, and strictly scoped to ONE of these 3 buckets:

### A. NV-Only Skill (Novel Video / Kinetic Illustration MV)
| Task / Situation | Read This Skill FIRST |
| :--- | :--- |
| **Rolling character style-lock (`C01` → poses → BiRefNet), NV editorial collage & kinetic lyrics, unified single-canvas NV transitions (`Whip-Pan`, `Morphing Curtain Slide`), dual radiating floor ripples + Multiply shadow over text, silver-hair prismatic protection** | [`skills/nv-novel-video/SKILL.md`](skills/nv-novel-video/SKILL.md) |

### B. AMV-Only Skill (Anime Footage / Sakuga Edits)
| Task / Situation | Read This Skill FIRST |
| :--- | :--- |
| **Anime clip curation (zero internal cuts), dead-frame strip + RIFE 60fps, sakuga Hold-Time law (`1.0–1.14s`), emotional bokeh crossfades & 6-gate AMV QA** | [`skills/amv-motion-director/SKILL.md`](skills/amv-motion-director/SKILL.md) |

### C. Common Skills (Shared by BOTH NV & AMV)
| Task / Situation | Read This Skill FIRST |
| :--- | :--- |
| **AE 2026 Silky 60fps Camera Engine (`aetherflow_silky_v3.jsx` PCHIP, Separate Dimensions, 2-Tier `DriftNull→RigNull→Cam3D`, 3D Camera Rotate Z sign law, same-direction zoom, zero-pop portals, no `sin(74*t)` buzz, ES3 Scale/Text traps)** | [`skills/ae-silky-camera-engine/SKILL.md`](skills/ae-silky-camera-engine/SKILL.md) |
| **Reverse-engineering a reference MV/AMV (`Original-*.mp4`) frame-by-frame + FFT audio sync + 60fps optical flow** | [`skills/reverse-amv-style/SKILL.md`](skills/reverse-amv-style/SKILL.md) |
| **AE 2026 16-bit architecture, Peak-At-Cut Flow, Track Matte Portals, 3-Tier HDR Glow & ExtendScript ES3 safety** | [`skills/ae-peak-flow-pipeline/SKILL.md`](skills/ae-peak-flow-pipeline/SKILL.md) |
| **Dual-Pass `CC Cylinder` + Roto, CUDA Z-Depth DOF/Displacement, `ADBE Echo`, `CC Mr. Mercury`, Hybrid C4D/Classic 3D** | [`skills/ae-extreme-vfx-arsenal/SKILL.md`](skills/ae-extreme-vfx-arsenal/SKILL.md) |
| **BiRefNet CUDA Roto (+ Dark Pre-Lift), MatAnyone 2, Depth-Anything-V2 / Video-Depth-Anything & Alpha QA** | [`skills/ai-roto-depth-pipeline/SKILL.md`](skills/ai-roto-depth-pipeline/SKILL.md) |
| **Windows AE 2026 MCP installation, security prefs & troubleshooting** | [`skills/ae-mcp-windows-setup/SKILL.md`](skills/ae-mcp-windows-setup/SKILL.md) |

---

## 3. Top 12 Anti-Amnesia Golden Laws (TUYỆT ĐỐI KHÔNG LẶP LẠI!)

1. **NEVER dead-stop intermediate camera keyframes (`inSpd = 0 / outSpd = 0`):** Always separate `RigNull`/`Cam3D` Position (`Silky.separatePos`) and use `Silky.setCurve1D` (continuous PCHIP harmonic tangent velocity) + asymmetric MV Graph Editor curves (`outInf 16–18% → inInf 90–94%`).
2. **NEVER use robotic `Math.sin(time * 74)` shake or redundant `[CAM] Bridge_*` layers:** They fight per-scene 3D cameras and make silky scenes feel jerky. Use 2-Tier `DriftNull` (`0.6–0.9 Hz`, `±2–4px`) per scene + gentle `1.8–2.4%` Master beat breath only on major sub-bass drops.
3. **ALWAYS check 3D Camera Rotation Sign across portals (`0:00:09:13–0:00:09:48` lesson):** Rotating a 2D layer `+CW` (`0° → +94°`) spins the image CW; rotating a 3D Camera `-38° → 0°` (`+CW` camera) spins the image **CCW (OPPOSITE!)** causing wobble! To continue a `+CW` visual spin, 3D Camera `RigNull.Rotate Z` MUST unwind **`+32° → 0°`**.
4. **ALWAYS preserve Same-Direction Zoom across cuts/portals:** Never zoom IN through a portal and suddenly pull BACK (`camZ: -1240 → -1610`) on the next scene. Measure exact 60fps `ds` sign from REF first!
5. **NEVER place blur/Optics adjustment layers ABOVE a live Track Matte Portal fill layer:** Put blur/warp BELOW `[PORTAL_FILL]`, match `startTime` 1:1 with the underlying scene, and end the outgoing comp ONLY AFTER the portal matte covers 100% of `1920×1080` → **0.0000 pixel diff** at handoff.
6. **UNIFY physically connected transitions onto ONE canvas:** When 33ms/50ms REF strips show outgoing & incoming scenes sliding together (`S05→S06` Whip-Pan, `S08→S09` Morphing Curtain Slide), build them inside ONE shared comp — NEVER hard-cut two disconnected comps!
7. **NEVER tilt oversized 3D rings into a BG Z-plane (Scene 07 Z-clipping bug):** Build radiating floor ripples (`Silky.addRadiatingFloorRings`, constant-width expression `sw * (100 / Math.max(16, scale))`, + concentric tonal wave bands + dither grain corners) inside an oversized parallel 2D precomp (`3200×2400`) placed at `Z = +200`. Put `Hero_CastShadow_Multiply` at `Z = +15` **OVER** stage lyrics (`Z = +30`) and **UNDER** Hero Roto (`Z = 0`).
8. **NEVER blow out pale/silver anime hair or white editorial faces:** Keep silver-hair `Exposure <= +0.02`, `Glo2 Threshold >= 88`, iridescent prismatic Screen passes `<= 24%`, and keyframe Master HDR Glow Opacity to **`0%`** on white/paper scenes (`S06`, `S08`).
9. **Strictly obey AE 2026 ExtendScript ES3 safety rules:**
   - `var`/`function` only; NEVER call `app.beginUndoGroup()` inside `ae_do eval.run`.
   - Always `AetherFlow.safeAddEffects()` before setting effect props; always `parentBeforeRotate()`.
   - Guard 2D layer `ADBE Scale` having 3 dimensions (`PropertyValueType.ThreeD`) via `Silky.setCurveMulti()`.
   - Camera POI is `"ADBE Anchor Point"`; Text Animators require `"ADBE Text Position 3D"` / `"ADBE Text Scale 3D"` and `"ADBE Text Range Advanced"`.
10. **NEVER eyeball transitions from `0.25s` sheets:** Always measure FFT audio lag (`t_ref = t_master + lag`) first, then inspect **33ms–50ms strips + frame-diff heatmaps + 60fps optical flow (`dx, dy, ds, dr`)** for any transition or FX.
11. **ALWAYS run visual + automated QA before reporting done:** Run `AetherFlow.auditCompIntegrity()` across ALL modified comps (`0` expression errors, `0` missing footage) AND inspect rendered hot-spot frames via `ae_render_frame` with your own eyes!
12. **Preview-in-AE First & Rolling Style-Lock Discipline:** Lock `C01` character style proof before generating remaining poses; during creative iterations, save directly into `.aep` and park the playhead right before the edited section for `Spacebar` RAM Preview — only run `aerender.exe` when the user approves.

---

## 4. Mandatory Self-Learning Protocol (Tự Viết & Cập Nhật Skill)

**NEVER let a hard-won production fix die inside chat history!** Whenever ANY of the following happens:
- The user catches a subtle camera, timing, transition, lighting, or VFX flaw and you diagnose & fix the root cause;
- You discover a new Adobe After Effects 2026 API quirk, effect behavior, or performance optimization;
- You complete and pass user review on a new song section (e.g., `0:21–0:45s`, chorus drop, 3D setpiece, etc.) that introduces reusable motion/FX patterns:

**You MUST execute this 4-step Knowledge Persistence Loop before closing the milestone:**
1. **Extract the generalized engineering rule** (root cause → exact math/architecture fix → anti-pattern to ban).
2. **Promote reusable code** into `ae-scripts/` (ES3) or `scripts/` (Python CLI) rather than leaving it duplicated in project-local build scripts.
3. **Update ONLY the matching focused bucket (`NV`, `AMV`, or `Common`) — NEVER bloat one giant skill file!** Keep each `SKILL.md` tight (`<120 lines`); if a sub-discipline grows large, split it into its own clean `skills/<focused-name>/SKILL.md`.
4. **Register any new skill/script/law** in both `AGENTS.md` (Section 2 & 3) and `README.md`, and update Section 5 below if an active production checkpoint advanced!

---

## 5. Completed Showcase Archive & Checkpoint Log

- **Showcase #1 (`Star Guardian 2022` — AMV Peak-At-Cut Flow):** Published in `README.md`.
- **Showcase #2 (`GROTESQQQUE` — AE 2026 Extreme VFX Arsenal):** Published in `README.md`.
- **Showcase #3 (`Reverse-NV — HATE YOU`, `0:00–0:48.95s` · `S01–S20`, 60fps 16-bit NV):**
  - **Status:** **COMPLETED & ARCHIVED** (YouTube Showcase: `https://www.youtube.com/watch?v=RrF7st5CCxc`).
  - **Self-Contained Archive:** Packed via `scripts/pack_ae_project.py` (`121/121` referenced footage paths + `21/21` static Google Fonts OFL `.ttf` + `AE_Build/` + `verify_paths.ps1` + `install_fonts.ps1`, CRC verified).
  - **Key Studio Promotions Harvested Into Core Repo:** `ae-scripts/aetherflow_silky_v3.jsx` v3.1 (`16` ES3 helpers), `scripts/vocal_onset_auditor.py`, `scripts/pack_ae_project.py`, `skills/nv-novel-video/SKILL.md` (Sections 1–9), and `skills/ae-silky-camera-engine/SKILL.md` (Sections 1–7 incl. `MAIN` film-burn bridges & parent-scale ordering).
- **Next Project Slot:** Ready for a fresh AMV or NV brief — start at Section 1 checklist!
