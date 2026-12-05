---
name: nv-novel-video
description: Dedicated Novel Video (NV) & Kinetic Illustration MV production skill for Adobe After Effects 2026. Covers rolling style-locked AI character art (C01 approval -> poses -> BiRefNet cutouts), NV editorial collage & kinetic lyric choreography, unified single-canvas NV transitions (Whip-Pan, Morphing Curtain Slide, Light-Wash Sweep), dual radiating stage floor ripples with Multiply cast shadow over text, and silver-hair prismatic protection. Use alongside Common skills (ae-silky-camera-engine, reverse-amv-style).
---

# Novel Video (NV) Production Skill

Focused strictly on **NV (Novel Video / Kinetic Illustration MV)** craft — distinct from Anime Footage AMV (`skills/amv-motion-director/SKILL.md`). Pair with Common AE engine skills: [`ae-silky-camera-engine`](../ae-silky-camera-engine/SKILL.md), [`reverse-amv-style`](../reverse-amv-style/SKILL.md), and [`ai-roto-depth-pipeline`](../ai-roto-depth-pipeline/SKILL.md).

---

## 1. Rolling Style-Locked AI Character Art (`Generate Tới Đâu Duyệt Tới Đó`)

1. **Lock `C01` Style Proof FIRST:** Before generating a pose pack, produce 1 Hero Portrait (`C01`) locking face linework, shading, eyes, blush, and persistent outfit motifs (e.g., off-shoulder charcoal hoodie + logo) and get explicit user approval.
2. **Generate Poses Per Chunk (Never Blindly Dump 40 Images Upfront):** Generate only the poses needed for the current `15–22s` chunk (`~6–12` poses max per chunk) so facial consistency, lighting tone, and framing match each scene 1:1.
3. **BiRefNet RGBA Cutouts for Every 3D Parallax Hero:** Run `scripts/ai_roto_depth.py` on every character layer that needs foreground/background typography sandwiching or 3D Z-parallax.
4. **Static Google Fonts OFL for Editorial NV:** Query Google Fonts CSS2 with legacy `User-Agent: Mozilla/5.0 (Windows NT 6.1)` to download static `.ttf` weights (not variable-only fonts) into `%LOCALAPPDATA%\Microsoft\Windows\Fonts` so AE 2026 live-loads them cleanly.

---

## 2. Unified Single-Canvas NV Transitions (Zero Fake Cut Seams)

Whenever a 33ms/50ms REF strip shows outgoing art leaving one edge while incoming art enters the opposite edge, build **both scenes inside ONE shared comp** instead of hard-cutting:

1. **Unified Horizontal Whip-Pan (`PRE_S05_S06_WhipEditorial` pattern):**
   - Place Scene A centered at `X = 960` (`rigX = 0`) and Scene B at `X = 2880` (`rigX = +1920`).
   - Soft-feather Scene B's BG left edge (`Mask Feather [140, 0]`) at the `X = 1920` seam.
   - Drive ONE continuous Peak-At-Cut `rigX` curve (`0 → peak → +1920 [inInf = 92%]`) + targeted horizontal `ADBE Motion Blur` bell strictly across the whip peak.
2. **Unified Morphing Curtain Slide (`PRE_S08_S09_CurtainSlide` pattern):**
   - Parent Scene A (`X = 960`), Scene B BG (`X = 2880`), full-height vector curtain (`X = 2880`), and Scene B FG (`X = 2880`) to ONE `SlideNull`.
   - Slide left with exponential coast (`inInf = 92%`) while the vector curtain morphs its Bezier path into a waving ribbon (`ADBE Wave Warp`) — Scene A visibly glides off the left edge while Scene B reveals behind the ribbon.
3. **Pastel Light-Wash Sweep (`S04 → S05` pattern):**
   - Fade a `Screen`-mode pastel bloom (`0 → 88%`) at Scene A's tail while Scene B's BG fades `0 → 100%` over `0.24s` as staggered kinetic text rows sweep right across the wash.

---

## 3. Dual Radiating Stage Ripples & Physical Shadow Over Lyrics (Zero Z-Clipping)

**Trap:** Tilting a huge 3D Shape Layer (`2020px`, `Rotate X = 36°`) at `Z = +200` in front of a BG at `Z = +260` pushes its lower half to `Z = +793` behind the BG, slicing the circles off!

**Bulletproof NV Stage Architecture:**
1. **Oversized Parallel 2D Floor Precomp (`3200×2400`, placed parallel at `Z = +200`):**
   - Radial spotlight gradient (`ADBE Ramp` radial).
   - **4 staggered expanding concentric tonal wave bands** (`Screen`, stroke `125px` + `Gaussian Blur 58`, `Scale 14% → 320%`, pre-rolled from negative spawn time `-0.80s` so ripples are active on frame 1).
   - **6–7 continuously radiating hairline ellipses** via `Silky.addRadiatingFloorRings()` with constant-width expression `3.5 * (100 / Math.max(16, thisLayer.transform.scale[0]))` — razor-sharp at every scale, zero clipping.
   - Crisp dark foot-pedestal disk (`Gaussian Blur 3.5`) + **dithered monochrome corner grain vignette** (`ADBE Noise2 42%` + inverted feathered oval mask in `Overlay`). **Never paste flat bokeh circles onto clean minimalist NV floors.**
2. **Multiply Shadow Wrapping Over Lyrics:**
   - Exact Z-stack: `StageFloor (Z=+200)` → `Lyrics (Z=+30, per-char horizontal slide + ADBE Motion Blur 90°)` → **`Hero_CastShadow_Multiply (Z=+15, BlendingMode.MULTIPLY, Opacity 64%)`** → `Hero AI Roto (Z=0, Exposure -0.22 + subtle stage Tritone)`.
   - Inner letters near the character darken naturally under the cast shadow so typography feels physically grounded on the floor.

---

## 4. NV Color, White Editorial & Silver-Hair Protection

- **White/Paper Editorial Scenes (`S06`, `S08`):** Keyframe Master HDR Glow Opacity strictly to **`0%`** so fine anime ink linework and clean editorial typography stay razor-crisp.
- **Silver/White Hair Prismatic Halos:** Never stack `Exposure +0.52` + `Glo2 Threshold 58` on pale hair. Keep `Exposure <= +0.02`, `Glo2 Threshold >= 88`, and build iridescent rainbow auras via 2 offset tinted blurred `Screen` copies (`Cyan` & `Pink-Gold`, **`Opacity 18–24%`** max).
- **Multi-Plane Typography Sandwich:** Sandwich giant calligraphy or brush text (`Z = +110` back pass behind hair + masked `Z = -90` front lower pass over torso) around the `Z = 0` BiRefNet Roto hero for instant magazine-grade NV depth.

---

## 5. Vertical 3-Tier Barrel-Lens Editorial Grids (`S10` Pattern)

- **Lockstep Vertical Whip Handoff:** Synchronize outgoing scene `Y: 540 → -560` and incoming scene `Y: 1620 → 540` (`+1080px` locked) with matching tangent velocity + gentle vertical `ADBE Motion Blur` (`0°`, peak `96px`) for zero-gap vertical wipes.
- **3-Tier Stacked 3D World (`Y = 540 / 1840 / 3140`):** Drive ONE continuous separated `rigY` curve across all 3 tiers (`inInf = 90–92%`, zero `v = 0` stops) behind an outer `ADBE Optics Compensation` (`FOV 32`, `Reverse = 0` convex barrel bow).
- **Subtle Corner Chromatic Fringe ONLY:** Keep `Mettle SkyBox Chromatic Aberrat` subtle (`Red +2.6 / Blue -2.6, Falloff 84`) — NEVER `±10`, which coats center faces and white hair in rainbow RGB halos.
- **Calligraphic Brush & Dry-Brush Slash:** Draw organic `Trim Paths` pink arrows (`Stroke 26–28px`, `Turbulent Displace 14/16`) terminating cleanly beside the portrait edge (never across the face), and build opaque horizontal dry-brush slashes (`ADBE Linear Wipe 270°`) from continuous horizontal bristle bands (zero salt-and-pepper noise).

---

## 6. 3D Dark Concert Stage, Hand-Hatched Typography & Motion-Streaked Dissolve (`S11` True 1:1 Pattern)

- **1:1 Stage Composition & Original Art-Lock Rescue (Never Sacrifice Original Fine-Ink Linework!):**
  - Lock medium-wide pianist framing (`X = 20–55%`, `>= 20%` left obsidian sky, `>= 28%` headroom so 3D crown halos never clip top edge) with volumetric backlit stage screens + warm keyboard glow bar.
  - **Art-Style Preservation Law:** If a newly regenerated wide stage loses the approved delicate fine-ink wispy-hair style (`C01/C06`), **composite the approved fine-ink `BiRefNet` hero cutout cleanly onto the new wide volumetric empty piano** (align fingertips to keys + add subtle warm keyboard bounce light on wrist/brow) instead of settling for thicker plastic redraws!
- **Translucent Hand-Hatched Rounded 3D Typography & Kinetic Entry:**
  - Pre-render `768×768` RGBA rounded glyphs (`Quicksand-Bold` single-story `'a'` + `Nunito-Bold` `'y'`) with fine organic diagonal strokes (`~60%` open transparent alpha gaps + slim `6px` pearl-white rim) so stage lights shine through every letter; animate vocal-locked zoom-blur fly-in (`ADBE Motion Blur 78°`) and 3D breakup (massive creamy bokeh foreground `'a'`; `'h'` filling left `20%` of the `2.76:1` slit).
- **96-Frame Reverse-Engineered Analog VFX & Transition Stack (`S11` Pattern):**
  - **Entry (`Phase A`):** Macro bokeh on golden emblem (`camZ = -420`) → explosive pullback + **Double-Exposure Ghost Echo** (`0.30–0.88s` offset `Screen` duplicate with horizontal `ADBE Motion Blur`) + analog scanline rip.
  - **Glowing Firework Fire-Arcs (`Z = +219` behind hero):** `5` sparse `CC Particle Systems II` emitters (**`Birth Rate 0.09–0.17`** — NEVER `>1.0`!), warm-gold core → fiery rose-orange tail, `ADBE Echo 7 (-0.020s)` + Dual `ADBE Glo2` + `2` vertical shimmering glitter curtains + twinkling hollow squares/rings dust.
  - **Burn #1 → Vertical Streak Drop (`Phase B`):** Right crimson creep → fiery orange burn + vertical film scratches → 2-peak golden/cream flash → hard drop into **Vertical Anamorphic Streak Rack-Focus (`ADBE Motion Blur 0°`, `64 → 0`)** + hex bokeh.
  - **Crisp Glowing Fire-Ember Dissolve (`Phase C`):** Keep Directional Blur along `-72°` short (**`6–8px`**, NOT `28px` muddy grey fog!) + `ADBE Glo2 (0.75)` on warm-gold/rose-peach particles + crisp warm-peach neckline erosion rim.
  - **Burn #2 Diagonal Wipe, Crimson Bleed & Exit (`Phase C–D`):** Place Burn #2 (`Triple-Flicker` + **Diagonal 35mm Fire-Edge Wipe** `p2_burn_diagonal_wipe.png`) & Exit Fire (`31.33s`) **BELOW** OLED `2.76:1` letterbox bars so bars stay dark black; place horizontal blood-crimson laser (`p2_film_burn_red.png`, `SCREEN`) **ABOVE** letterbox bars so dark red softly bleeds onto the bottom bar on `"and"`, followed by rising cyan-white bokeh rings (`30.8s`) → warm-white climax!

---

## 7. Multi-Plane 3D NV Setpieces: Cloud Plunge, Fire-Spark Shatter & Infinite Neon Grid (`S12–S15` Pattern)

- **Sky Cloud Plunge & Selective Word-Flash (`S12`):** Oversize BG sky (`215%+`) and animate FG billowing cloud shelf **with** `cam.rigY` downward plunge so no straight edge clips the frame; layer a radial pearl-lavender fog veil (`ADBE Ramp` radial) + soft top-center `Screen` spotlight beacon tease for a 0-seam drop into dark stage scenes. For selective crimson-rose tinting on part of a calligraphic word (`"I K"` black / `"now"` crimson), mask a duplicate `TextLayer` using `sourceRectAtTime(t, false)` (`mx0 = left + width * 0.52`, `Mask Feather [38, 12]`) instead of `Linear Wipe`.
- **Volumetric Spotlight Wrap, Fire-Spark Text Shatter & Zero-Corner Vortex Portal (`S13`):**
  - Place a second `Screen 54%` overhead spotlight cone **in front of** the `BiRefNet` embrace roto (`Exposure -0.30` + 24% lavender `Tint` protecting silver hair `>240 <= 1.9%`).
  - Slow luma-noise text erosion (`0.94→1.54s`) so molten base fragments stay visible during the particle burst, and grade overlapping `Screen` `CC Particle Systems II` sparks with `ADBE Tritone` (**`Blend With Original = 26%`** — `-0004` is *original* mix!) so sparks burn molten orange/crimson/magenta instead of additive beige-white. (**AE 2026 Gotcha:** `ADBE Glo2` Color A/B are `-0012` / `-0013`, NEVER `-0009` / `-0010`!)
  - Fade the 3D purple world to `0%` before the `Screen` vortex overlay, back it with an opaque obsidian-teal solid, and oversize the rotating RGB vortex (`Scale 125→168%`) so rotated black PNG corners never appear during scene cross-dissolves.
- **Infinite 3D Perspective Neon-Teal Grid, Orbital Splines & Red Glitch Zoom-Out (`S14`):**
  - Stack a radial deep-teal atmospheric floor pool (`Opacity 30–34%`) underneath a thin `ADBE Grid` (`Border 2.2`, `Opacity 48`, circular `Mask Feather 480`) + fade both down during hyperspeed pullback (`camZ → -11500` + `CC Radial Fast Blur 84`) so no rectangular floor corners appear around the final tiny red dot.
  - Pair dark-graded (`Exposure -0.54`) white-cyan rimmed fine-ink cards with `2px` `Trim Paths` orbital ellipses, a glowing focal ring `O`, brushed-chrome `ADBE Bevel Alpha` text, and `ADBE Displacement Map` (`Horizontal 58`) over stepped `ADBE Mosaic` blocks so red glitch typography stays legible.
- **Sunlit Meadow Slim Letterbox & Saturated 35mm Film Burn (`S15`):** Use slim `160px` (`2.35:1`) cinema bars + gentle backlit haze (`Screen 12%`) protecting silver-hair headroom, and composite saturated analog red-orange film burns in **`NORMAL` blend (`0→90%`)** paired with a feathered left-edge warm cream `Screen` flash (`78%`) instead of washing out bright footage with pure `Screen`.

---

## 8. 1-Frame Pre-Chorus Strobes, Glowing BiRefNet Stacks, 2.5D Text & Stock Video Overlays (`S16–S20` v2 Pattern)

- **3-Layer Glowing `BiRefNet` Hero Stack (No Silver-Hair Blowout):** Separate glowing portraits from dark/busy scenes using `BackHaloRays (Z+18, Fill + CC Light Burst 2.5 + Glo2)` → `RotoHero (Z, dark moody Exposure -0.62..-0.76)` → `FaceRimGlow (Z-8, feathered face mask, Screen + Dual ADBE Glo2)`. **NEVER apply `Mettle SkyBox Glow` (`VR Glow`) to `TextLayer`s or tight-cropped RGBA layers** — it treats layer bounds as a 360° sphere and clips glow into a hard white rectangular box; always use **Dual-Tier `ADBE Glo2`** (tight core + wide soft bloom)!
- **True 2.5D Extruded Typography & Image-Driven Ben-Day Halftone:** Parent `4–7` Z-spaced dark-tinted extrusion PNG slices (`sl * 10–12px`) behind a crisp translucent/hatched front face (`CC Light Burst 2.5 <= 62` + Dual `ADBE Glo2` — no `+Exposure` blowout!) on ONE animated 3D Null. For **4-frame Ben-Day Halftone Pops (`67ms`)**, pre-render an image-driven variable-dot halftone portrait (`Exposure -0.78, Contrast +68`) with a masked crimson side-leak (never full-screen orange).
- **Real `1080p` Stock Video Overlays (`FilmBurns.mp4`, Sparks, Volumetric Fog):** Always mute `l.audioEnabled = false`, lock `startTime = tIn - srcOffset` to verified high-energy frames (never run past end-card badges!), crop real 35mm burns with **`scaleBoost = 1.24–1.28`** (+ Y-offset if needed) to eliminate black film-gate corners, and blend lightning crackles in `SCREEN` over a `~45%` warm wash so 3D Polaroids glow right through!
- **Circular Aperture, Curved Bezier Eyelids & Zero-Kerning Crimson Accent (`S19–S20`):** Pre-render `2048×2048` counter-rotating text/radar rings around a dark-graded `C00` pupil + **2 curved Bezier black eyelids** (`Mask Feather [0, 22]`) revealing 3D Camera DOF Polaroids (`Aperture 125–225`). For **0.0px-drift single-letter crimson accent (`'H'`)**, duplicate the centered `TextLayer`, mask via `sourceRectAtTime(tMid, false)` (`inverted=false/true`), apply Dual `ADBE Glo2`, and fade `Master_CinemaGrain` to `0%` for pure `#000000` OLED blackouts. (**AE 2026 `CC Particle Systems II`:** `-0012` Gravity, `-0018=6` Faded Sphere, `-0025/-0026` Birth/Death Color.)


---

## 9. Direct Master Vocal Sync, Multi-Station 3D Galleries & Alpha-Wrapped Cinema Curtains (`Phase 4 v4` Pattern)

- **Never Trust REF Video Lyric Edits Blindly:** Always verify lyric word onsets directly on `Music.mp3` via `10ms` center-isolated harmonic vocal spectrogram AND listening to click-track verification renders (`±10ms` lock) — reference MVs often drift `100–250ms` off vocal beats.
- **Multi-Station 3D Editorial Gallery (`S16` Pattern):** Instead of giant floating portraits over empty space, frame characters inside `~64%` designer magazine/dark gallery plates (`Exposure -0.58` & ZERO `ADBE Glo2` on dark-framed silver-hair plates!) spaced along ONE continuous monotonic `rigX` glide, backed by dense receding bokeh frames + a feathered dark contrast panel behind adjacent 3D lyrics.
- **2-Step Staircase Polygon Split for Staggered Multi-Row 2.5D PNGs:** When upper descenders (`'y'`) and lower ascenders (`'t'`) overlap vertically in a pre-rendered 2.5D word PNG, use a stepped 6-vertex mask polygon (never a flat horizontal cut) to reveal Row 1 and Row 2 on separate vocal syllables with `0px` stray bleed.
- **Alpha-Wrapped Cinema Slow-Curtain Transitions (`S18 → S19 → S20` Pattern):** Place the incoming comp (`S19`) **ABOVE** outgoing (`S18`) on `MAIN` with NO opaque root solid — fade its nested inner world `0 → 100%` inside the closing slit so curved black Bezier curtains + volumetric mist/flare seamlessly wrap over the outgoing scene; keep mid-shot `SCREEN` film burns **BELOW** the black curtains so burns never paint curtains yellow!
