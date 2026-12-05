---
name: ae-silky-camera-engine
description: Shared Adobe After Effects 2026 silky 60fps camera & motion physics skill (used by BOTH NV and AMV pipelines). Covers aetherflow_silky_v3.jsx PCHIP continuous curves, Separate Dimensions, 2-Tier DriftNull -> RigNull -> Cam3D rigs, 3D Camera Rotate Z sign physics, same-direction zoom locks, zero-pop Track Matte portal stacking, banning robotic sin(74*t) shake, and AE 2026 ES3 Scale/Text traps.
---

# Shared AE 2026 Silky Camera & Motion Engine Skill (`v3.0`)

Common motion-engineering foundation shared across **both NV and AMV** projects in `AetherFlow-AMV`. Paired library: [`ae-scripts/aetherflow_silky_v3.jsx`](../../ae-scripts/aetherflow_silky_v3.jsx) + [`ae-scripts/aetherflow_helpers.jsx`](../../ae-scripts/aetherflow_helpers.jsx).

---

## 1. Eliminate Dead-Stop Intermediate Keyframes (`speed = 0`)

Passing `inSpd = 0 / outSpd = 0` (`setEaseKey` / `setSpatialKeySafe`) on intermediate camera keys forces velocity to slam to zero and restart mid-shot, making cameras feel stiff ("cứng").

1. **Always Separate Position Dimensions (`Silky.separatePos(layer)`):** Splits `RigNull` and `Cam3D` Position into independent 1D Value Graphs (`ADBE Position_0 / _1 / _2`) so X pan, Y float, and Z dolly never corrupt each other's tangents.
2. **Use Monotonic PCHIP Tangents (`Silky.setCurve1D`):** Computes continuous harmonic slope `2 * sPrev * sNext / (sPrev + sNext)` across same-direction intermediate keys — **zero dead-stops, zero overshoot**.
3. **Use Asymmetric MV Graph Editor Handles (Never Symmetrical `50/50`):**
   - **Silky Landing (`Silky.expOut1D`):** `outInf = 16–20%` fast burst → **`inInf = 90–94%`** endless exponential coast (keep `endVelRatio = 0.20–0.28` when continuous drift follows).
   - **Explosive Wind-Up (`Silky.expIn1D`):** `outInf = 76–82%` gradual pull → **`inInf = 14–18%`** peak arrival.
4. **2-Tier Cinema Camera Rig (`Silky.addCinemaCameraRig`):**
   - `DriftNull` (parent): slow organic handheld breath (`±1.8–4px`, `±0.10–0.28°`, `0.6–0.9 Hz`).
   - `RigNull` (child): separated X/Y/Z + Rotate Z for main choreographed moves.
   - `Cam3D` (grandchild): separated Z-dolly purely along optical axis.

---

## 2. Clean Master Rig Discipline (No Robotic Buzz or Fighting Bridges)

- **BANNED:** High-frequency `Math.sin(time * 74)` shake expressions and stacked `[CAM] Bridge_*` layers that inject competing Scale/Rotation bounces on top of scenes that already have 3D camera choreography.
- **Clean Master Stack:** Keep ONLY 3 lightweight layers above scene comps:
  1. `[FX] Master_Subtle_BeatBreath`: gentle damped `100% → 101.8–102.4%` (`inInf = 92%`) strictly on the 3–5 biggest sub-bass drops.
  2. `[FX] Master_3Tier_HDR_Glow`: scene-gated Opacity (`0%` on crisp white/paper scenes).
  3. `[FX] Master_CinemaGrain`: `1.8–2.0%` mono `ADBE Noise2`.

---

## 3. 3D Camera Rotation Sign & Zero-Pop Track Matte Portal Physics

1. **3D Camera Rotation Sign Inversion (`0:00:09:13–0:00:09:48` Law):**
   - Rotating a **2D Layer / Null** `0° → +94°` rotates the **visual image Clockwise (`+CW`)**.
   - Rotating a **3D Camera Rig** `-38° → 0°` rotates the *camera* `+CW`, which rotates the **visual image Counter-Clockwise (`-CCW` — OPPOSITE!)**, causing instant whiplash/wobble ("lắc hình")!
   - **Fix:** To continue a `+CW` visual spin smoothly onto a 3D Camera scene, `RigNull.Rotate Z` MUST unwind **`+32° → 0°`** (camera turns `-CCW` → visual image unwinds `+CW`).
2. **Same-Direction Zoom Lock:** Never zoom IN (`+Scale`) through a portal and pull BACK (`camZ: -1240 → -1610`) on the incoming scene; match the REF 60fps `ds` sign (`camZ: -1780 → -1560`).
3. **Zero-Pop Portal Layer Order:** NEVER place `Optics Compensation` or `Radial Fast Blur` **ABOVE** the live incoming portal fill (`[PORTAL_FILL]`). Place blur/warp **BELOW** `[PORTAL_FILL]`, lock `startTime` 1:1 with the underlying scene on `MAIN`, and end the outgoing comp ONLY AFTER the portal matte covers `>100%` of `1920×1080` → **0.0000 pixel diff** at handoff.

---

## 4. AE 2026 ExtendScript ES3 Traps & Live-Preview QA Loop

- **2D `ADBE Scale` = `PropertyValueType.ThreeD` (3 dims!):** Always guard 3rd element in `setTemporalEaseAtKey` (use `Silky.setCurveMulti()`).
- **3D Camera POI** is `"ADBE Anchor Point"` (NOT `"ADBE Point of Interest"`).
- **Text Animators:** Use `"ADBE Text Position 3D"` / `"ADBE Text Scale 3D"` and `sel.property("ADBE Text Range Advanced")`.
- **Shape Bounds:** Avoid `ADBE Grow Bounds` on Shape Layers; use comp-sized Solid + feathered Mask Atom.
- **Resized Footage, Full-Res QA & ExtendScript Preprocessor Traps:**
  - `FootageItem.reload()` keeps stale pixel bounds if a PNG changed dimensions on disk — ALWAYS call **`FootageItem.replace(file)`**!
  - NEVER start a comment with **`// @...`** (`// @ 26.33s`) in `.jsx` files — ExtendScript's C-style preprocessor parses `//@` / `// @` as an invalid `#directive` and throws `Error 8: Syntax error`!
  - Force `comp.resolutionFactor = [1, 1]` on all comps and use **`comp.saveFrameToPng(time, file)`** (note: async write on AE 2026 — wait until file sizes stabilize) instead of `openInViewer()` + `ae_render_frame`, which inherits the Viewer's active `Quarter` (`480×270`) resolution.
- **Forensic & Preview Loop:** Never eyeball easing from `0.25s` sheets — measure exact FFT lag + 60fps optical flow (`dx, dy, ds, dr`) + `33–50ms` strips + frame-diff heatmaps. Save directly to `.aep`, run `AetherFlow.auditCompIntegrity()`, inspect hot frames via `ae_render_frame`, and park the AE playhead for `Spacebar` RAM Preview before full `aerender.exe`.

---

## 5. Heavy Convex Fisheye Overscan & Millisecond Fly-Throughs (Verified Live AE 2026)

- **`ADBE Optics Compensation` Sign Law (Tested Live!):**
  - **`Reverse Lens Distortion = 0` (`-0002 = 0`):** True **Convex Barrel / Fisheye Bulge (`( )` — "lồi lên")** that bends grid lines & cards outward toward the viewer while magnifying center ~`1.4×` and shrinking outer corners ~`30%` inward at `FOV 105°`.
  - **Zero-Edge-Clip Overscan Formula:** Build the inner 3D world at **`1.4×` overscan (`2688×1512`)** with a wide-angle camera (**`Camera Zoom = 1540`** to counter `1.4×` center magnification!), place it in `1920×1080` at **`Scale [114, 114]`**, and apply `ADBE Optics Compensation` (`-0002 = 0`, `-0005 Optimal Pixels = 1`, `Base FOV 80–86°`, beat spikes `108–114°`) directly to the overscan layer → **100% full-bleed razor-sharp convex dome, ZERO curved corner gaps!**
  - **`Reverse Lens Distortion = 1` (`-0002 = 1`):** True **Pincushion Laser Warp (`) (`)** — pair `FOV 0 → 142°` + `CC Radial Fast Blur 92` for hyperspeed `-4.8%/f` red-dot pullbacks or live swirl-suck transitions!
- **True 3D Lens Fly-Through Text & Beat Recoil:** Always place 3D fly-through words strictly **in front of** 3D cards (`Z < cardZ`), animate `Z → -1950` past camera Z with macro `Gaussian Blur (0→48)` for visceral lens wipes, keep `Mettle SkyBox Chromatic Aberrat` surgical (`±1.6` baseline, **`±5.4`** beat spikes, `Falloff 82` — never `±11` rainbow smear!), and drive single-beat damped recoil (`exp(-dt*18)*sin(dt*68)`) strictly at impact timestamps (`0` buzz).
- **Live Keyframeable Hue-Shift & Displacement Map Traps:** `ADBE HUE SATURATION-0004` (`Master Hue`) has `canVaryOverTime = false` — ALWAYS use **`ADBE Color Balance (HLS)-0001`** (`Hue`, `canVary=true`) for animated color shifts! In `ADBE Displacement Map`, `-0004` is `Use For Vertical` and `-0005` is `Max Vertical` (`-0006` is `Behavior 1..3`, NOT vertical pixels!).

---

## 6. True-Physics One-Way FPV Corridor, Extended Concave Warp & Split-Lyric Baseline Lock

- **True-Physics Stationary 3D Corridor (`rigZ` Monotonic Forward — NEVER Fake-Scroll Side Walls or Yoyo `camZ`):**
  - `Silky.addCinemaCameraRig` creates a Two-Node Camera (`Cam3D` at `[0,0,-z]`, POI at `[0,0,0]` under `RigNull`). Driving `camZ` past `0` flips 180°, reversing `camZ` feels jerky, and fake `time * 95` side wind-walls break realism whenever the camera slows.
  - **Fix:** Drive **`camRig.rigZ`** monotonically forward without braking dead zones (e.g. `-350 → +6020`), weave with coupled `rigX`/`rigR` banking, and build **100% stationary 3D corridor geometry** (ultra-wide floor grid + bolted 3D neon ribs + 3D depth-dust planes, `motionBlur = true`, `240°` shutter). Drive `CC Radial Fast Blur` directly from live camera velocity (`Math.abs(comp(...).layer("CAM_RigNull").transform.zPosition.speed)` + `Cam3D.zPosition.speed`) so blur = `0` when stationary and scales honestly with speed!
- **Sustained Concave Tunnel (`Reverse = 1`), `ADBE Tile` Safe-Zone & Jet-Black Laser Spokes:**
  - Counter `Reverse = 1` center compression during sustained high-speed cruise (`FOV 82–120°`) by raising **`Camera Zoom` (`1720`)** and using **`ADBE Tile` (`160–165%`, `Mirror Edges = 1`)**.
  - **CRITICAL Safe-Zone Guard:** Keep bright foreground 3D cards & red text strictly inside the inner `~75%` frame margin before pullback — if bright pixels touch `1920×1080` edges under `ADBE Tile Mirror + Reverse = 1 (>110°)`, they explode into giant mirrored edge starbursts!
  - **Jet-Black Laser Spokes + Extended Unwind:** Fade horizon lamps & floor glow pools to `0%` into the pullback peak and place a soft dark obsidian outer vignette **BELOW** Optics (`38% → 94%`) to keep razor-thin laser spokes on a jet-black void (`168°` red dot) mirrored into an extended `250–300ms` incoming concave unwind (`154° → 104° → 50° → 0°`, centering the incoming subject's face at `[960, 530]` on Frame `+1`).
- **Multi-Layer Split-Lyric Baseline Lock (Vocal Onset Sync):**
  - Never run `centerAnchor(..., "center")` independently on split words with/without descenders (`"from"` vs `"pleasing"` — shifts ~15px vertically!). Parent all split words to ONE carrier Null (below DOF/Bokeh blur layers), set **`Anchor Point = [0, 0]`**, align via `RIGHT_JUSTIFY` / `LEFT_JUSTIFY` at identical `Y`, and time reveals to `Music.mp3` vocal-band (`300–3800Hz`) onsets.

---

## 7. 60fps Optical-Flow Momentum Chaining & Zero-Ping-Pong Law (`Phase 4 v3` Proof)

When fast MV edits look choppy ("giật giật") despite clean single frames, the cause is almost always **camera direction ping-pong inside shots** and **reversed momentum across cuts**. Always extract 60fps RANSAC/Farneback `(tx, ty, ds%, dr°)` telemetry + `33ms` contact strips first, then enforce 4 hard laws:

1. **Zero Mid-Shot Ping-Pong:** Every phrase gets **ONE clean monotonic velocity arc** (`rigX` OR `rigY` OR `rigZ` moving one way with `outInf 14–18% → inInf 90–94%`). Never zig-zag `rigZ` or `rigR` back and forth across 6+ keys inside a 2-second scene, and never bounce staccato typography with `[110→100]` scale jitters — use rock-steady `100%` scale + a crisp **2-frame (`33ms`) horizontal `ADBE Motion Blur 90°` (`26 → 0`) settle**.
2. **Matched-Sign Carry-Through Across Every Cut & Film Burn:**
   - **Pullback (`ds < 0`) → Pullback (`ds < 0`):** If outgoing `S16` pulls back (`-12%/f`, `Reverse=1 0→148°`), incoming `S17` MUST enter pulling back (`-9.6→0%/f`, `rigR=0°`, `Reverse=1 126→0°`, animating `Focus Distance` live so the hero stays sharp while foreground 3D DOF rocks stay bokeh!).
   - **Horizontal Whip (`tx < 0`) → Burn → Same-Direction Carry-In (`tx < 0`):** Whip outgoing text/hero off left (`ADBE Motion Blur 90° 0→120px`) into the 35mm burn, then enter the next comp gliding LEFT (`90° 112→0px`) with zero reversal.
3. **Unify Physically Continuous Multi-Beat Sequences Into ONE World:** Never split connected camera glides across two separate comps (stack `C23` + `C24` vertically in ONE 3D world for an unbroken `1.35s` vertical tilt-up; put curved eyelids `"CAN'T"` directly over the SAME live `3D DOF` Polaroid clothesline comp used for `"KEEP / UP"` for `0.00px` handoff!).
4. **Never `MULTIPLY` Black-Background Stock Over Bright Cream/Paper Pop Frames:** Multiplying a dark stock film leak over a bright cream solid turns it black; use masked color solids in `Multiply` for ink/blood splatters over paper, or `Screen` for black-background video leaks.

5. **Continuous `MAIN`-Level Film-Burn Bridges & Shared Monotonic Strobe Rigs (Zero Seam Stutter):** Never rely on a static `NORMAL`-blend exit burn inside an outgoing comp (it hard-snaps off at the cut) or independent backward-resetting Scales across consecutive 2-frame graphic strobes (`118→106`, `112→104`, `126→118` = visual stutter!). Instead: (a) overlap outgoing & incoming comps with **100% opaque coverage underneath** (`80–150ms` crossfade + rack-focus blur `32→0`) under **ONE continuous `MAIN`-level `SCREEN` stock `FilmBurns.mp4` bridge**; (b) parent multi-beat graphic strobes to **ONE monotonic Scale Null (`122% → 102%`)** with `2f` crossfades inside a shared continuous crimson leak.
6. **Set Full-Bleed Child `Scale` AFTER `.parent = zoomNull`:** In AE ExtendScript, parenting a child to a Null whose `t=0` Scale is `>100%` (e.g., `122%`) auto-divides the child's Scale (`100/122`), exposing `~20px` borders when the Null zooms out! Always assign `.parent = zoomNull` FIRST, then set `[sc, sc]` AFTER parenting.
