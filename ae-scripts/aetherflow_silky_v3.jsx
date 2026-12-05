/**
 * AetherFlow-AMV v3.1 — Silky 60fps Motion & NV VFX Engine (ES3 Strict for Adobe After Effects 2026)
 *
 * Battle-tested across 100% frame-accurate 60fps NV/AMV productions (HateYou-NV 0:00-0:48.95s).
 * Solves dead-stop intermediate keyframes (inSpd=0 / outSpd=0), robotic sin(74*t) camera buzz,
 * AE 2026's 3-dimension Scale temporal-ease trap on 2D layers, parent-scale border clipping,
 * VR Glow bounding-box clipping, and kerning drift on selective-color lyric accents.
 *
 * Exports global `Silky` (16 helpers):
 *  - Silky.findItem(name)                 : Lookup ProjectItem by exact name
 *  - Silky.makeCompClean(...)             : Recreate 1920x1080 60fps 240-deg MB comp cleanly
 *  - Silky.setCurve1D(prop, keys)         : Monotonic PCHIP harmonic tangent 1D curves (ZERO dead-stops, ZERO overshoot)
 *  - Silky.expOut1D(prop, t0,v0,t1,v1,...) : Signature MV fast-burst -> silky endless exponential coast (18% -> 92%)
 *  - Silky.expIn1D(prop, t0,v0,t1,v1,...)  : Slow build -> explosive Peak-At-Cut arrival (82% -> 16%)
 *  - Silky.setCurveMulti(prop, keys)      : 2D/3D Scale safe PCHIP curves (guards AE 2026 3-element Scale on 2D layers!)
 *  - Silky.separatePos(layer)             : Separates Position into independent 1D X/Y/Z Value Graph channels
 *  - Silky.addCinemaCameraRig(comp, prefix, zoomPx, driftCfg) : 2-Tier DriftNull -> RigNull -> Cam3D rig
 *  - Silky.addRadiatingFloorRings(floorComp, cfg) : Zero-clipping constant-width radiating elliptical ripples
 *  - Silky.setTextProps(layer, cfg)       : Clean ES3 text styling helper
 *  - Silky.addRectShape(comp, ...)        : Clean ES3 vector rectangle builder
 *  - Silky.addStockOverlay(...)           : Real 1080p stock video overlay (mute audio, srcOffset lock, film-gate crop, PCHIP fade)
 *  - Silky.addGlowingRotoHero(...)        : 3-Layer Glowing BiRefNet Stack (BackHaloRays + RotoHero + feathered Dual-Glo2 FaceRimGlow)
 *  - Silky.addCurvedCinemaCurtain(...)    : Bezier-curved black Cinema Curtain mask layer for alpha-wrapped transitions
 *  - Silky.addFullBleedChild(...)         : Parent FIRST, then set full-bleed Scale AFTER parenting (zero 20px border bug!)
 *  - Silky.addMaskedColorWord(...)        : 0.0px-kerning-drift dual-color selective letter accent via sourceRectAtTime
 *
 * Note: Strictly ES3 (var / function only). Do NOT call app.beginUndoGroup inside aftereffects-mcp-imt eval.run.
 */
var Silky = (function () {

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  function findItem(name) {
    for (var i = 1; i <= app.project.numItems; i++) {
      if (app.project.item(i).name === name) return app.project.item(i);
    }
    return null;
  }

  function makeCompClean(name, dur, folder, w, h, fps) {
    var old = findItem(name);
    if (old) old.remove();
    var c = app.project.items.addComp(name, w || 1920, h || 1080, 1.0, dur, fps || 60);
    c.motionBlur = true;
    c.shutterAngle = 240;
    c.shutterPhase = -120;
    c.motionBlurSamplesPerFrame = 24;
    c.frameBlending = true;
    if (folder) c.parentFolder = folder;
    return c;
  }

  /**
   * Monotonic PCHIP harmonic tangent multi-key 1D curve setter.
   * Each key item: { t, v, inSpd, outSpd, inInf, outInf }
   * Intermediate keys automatically receive continuous non-zero harmonic velocity when
   * neighboring segments move in the same direction (ZERO dead-stop, ZERO overshoot).
   */
  function setCurve1D(prop, keys) {
    if (!prop || !keys || keys.length === 0) return;
    while (prop.numKeys > 0) prop.removeKey(1);

    var n = keys.length;
    var slopes = [];
    for (var i = 0; i < n - 1; i++) {
      var dt = Math.max(0.005, keys[i + 1].t - keys[i].t);
      slopes.push((keys[i + 1].v - keys[i].v) / dt);
    }

    var autoSpd = [];
    for (var k = 0; k < n; k++) {
      if (n === 1 || k === 0 || k === n - 1) {
        autoSpd.push(0);
      } else {
        var sPrev = slopes[k - 1];
        var sNext = slopes[k];
        if (sPrev * sNext > 0) {
          autoSpd.push((2.0 * sPrev * sNext) / (sPrev + sNext));
        } else {
          autoSpd.push(0);
        }
      }
    }

    for (var a = 0; a < n; a++) {
      var idx = prop.addKey(keys[a].t);
      prop.setValueAtKey(idx, keys[a].v);
    }

    for (var b = 0; b < n; b++) {
      var ki = prop.nearestKeyIndex(keys[b].t);
      var item = keys[b];
      var inS  = (item.inSpd  !== undefined) ? item.inSpd  : autoSpd[b];
      var outS = (item.outSpd !== undefined) ? item.outSpd : autoSpd[b];
      var inI  = (item.inInf  !== undefined) ? item.inInf  : (b === n - 1 ? 86 : 42);
      var outI = (item.outInf !== undefined) ? item.outInf : (b === 0 ? 42 : 42);
      prop.setTemporalEaseAtKey(
        ki,
        [new KeyframeEase(inS,  clamp(inI,  0.1, 100))],
        [new KeyframeEase(outS, clamp(outI, 0.1, 100))]
      );
    }
  }

  /**
   * 2-key asymmetric exponential ease-out (fast burst -> silky endless coast, default 18% -> 92%).
   * Optional endVelRatio (e.g. 0.20) preserves non-zero cruise momentum at t1.
   */
  function expOut1D(prop, t0, v0, t1, v1, outInf, inInf, endVelRatio) {
    var dt = Math.max(0.01, t1 - t0);
    var avg = (v1 - v0) / dt;
    var endSpd = (endVelRatio ? avg * endVelRatio : 0);
    setCurve1D(prop, [
      { t: t0, v: v0, inSpd: 0,      inInf: 33,          outSpd: avg * 2.15, outInf: outInf || 18 },
      { t: t1, v: v1, inSpd: endSpd, inInf: inInf || 92, outSpd: endSpd,     outInf: 33 }
    ]);
  }

  /**
   * 2-key asymmetric exponential ease-in (slow build -> explosive arrival, default 82% -> 16%).
   */
  function expIn1D(prop, t0, v0, t1, v1, outInf, inInf, startVelRatio) {
    var dt = Math.max(0.01, t1 - t0);
    var avg = (v1 - v0) / dt;
    var stSpd = (startVelRatio ? avg * startVelRatio : 0);
    setCurve1D(prop, [
      { t: t0, v: v0, inSpd: stSpd,      inInf: 33,          outSpd: stSpd,      outInf: outInf || 82 },
      { t: t1, v: v1, inSpd: avg * 2.35, inInf: inInf || 16, outSpd: avg * 2.35, outInf: 33 }
    ]);
  }

  /**
   * Dimension-safe multi-dim PCHIP setter (Scale 2D/3D).
   * Safely guards AE 2026's ThreeD PropertyValueType on 2D layer Scale (pads missing Z dim to 0).
   */
  function setCurveMulti(prop, keys) {
    if (!prop || !keys || keys.length === 0) return;
    while (prop.numKeys > 0) prop.removeKey(1);
    var pvt = prop.propertyValueType;
    var dims = (pvt === PropertyValueType.ThreeD) ? 3 : ((pvt === PropertyValueType.TwoD) ? 2 : 1);
    var n = keys.length;
    for (var a = 0; a < n; a++) {
      var idx = prop.addKey(keys[a].t);
      prop.setValueAtKey(idx, keys[a].v);
    }
    for (var b = 0; b < n; b++) {
      var ki = prop.nearestKeyIndex(keys[b].t);
      var item = keys[b];
      var inI  = clamp(item.inInf  !== undefined ? item.inInf  : (b === n - 1 ? 88 : 45), 0.1, 100);
      var outI = clamp(item.outInf !== undefined ? item.outInf : (b === 0 ? 45 : 45), 0.1, 100);
      var inArr = [], outArr = [];
      for (var d = 0; d < dims; d++) {
        var autoS = 0;
        if (b > 0 && b < n - 1) {
          var vCur     = (keys[b].v[d]     !== undefined) ? keys[b].v[d]     : 0;
          var vPrevVal = (keys[b - 1].v[d] !== undefined) ? keys[b - 1].v[d] : vCur;
          var vNextVal = (keys[b + 1].v[d] !== undefined) ? keys[b + 1].v[d] : vCur;
          var vPrev = (vCur - vPrevVal) / Math.max(0.005, keys[b].t - keys[b - 1].t);
          var vNext = (vNextVal - vCur) / Math.max(0.005, keys[b + 1].t - keys[b].t);
          if (vPrev * vNext > 0) autoS = (2.0 * vPrev * vNext) / (vPrev + vNext);
        }
        var inS  = (item.inSpd  !== undefined) ? (typeof item.inSpd  === "number" ? item.inSpd  : (item.inSpd[d]  !== undefined ? item.inSpd[d]  : 0)) : autoS;
        var outS = (item.outSpd !== undefined) ? (typeof item.outSpd === "number" ? item.outSpd : (item.outSpd[d] !== undefined ? item.outSpd[d] : 0)) : autoS;
        inArr.push(new KeyframeEase(inS, inI));
        outArr.push(new KeyframeEase(outS, outI));
      }
      prop.setTemporalEaseAtKey(ki, inArr, outArr);
    }
  }

  function separatePos(layer) {
    var tr = layer.property("ADBE Transform Group");
    var pos = tr.property("ADBE Position");
    pos.dimensionsSeparated = true;
    return {
      x: tr.property("ADBE Position_0"),
      y: tr.property("ADBE Position_1"),
      z: tr.property("ADBE Position_2")
    };
  }

  /**
   * 2-Tier Cinema 3D Camera Rig:
   *   DriftNull (organic low-freq handheld breath, ZERO mechanical sin(74*t) buzz)
   *     └── RigNull (separated X/Y/Z offsets from comp center + Rotate Z)
   *           └── Cam3D (separated Z-dolly purely along optical axis)
   *
   * CRITICAL 3D CAMERA ROTATION SIGN RULE:
   *   Positive RigNull Rotate Z (+30 -> 0 deg) rotates CAMERA CCW, so VISUAL IMAGE unwinds
   *   CLOCKWISE (+CW, matching a 2D layer spinning +CW!). Never invert this sign across portals!
   */
  function addCinemaCameraRig(comp, prefix, zoomPx, driftCfg) {
    var z = zoomPx || 1650;
    var cx = comp.width * 0.5, cy = comp.height * 0.5;
    var drift = comp.layers.addNull();
    drift.name = prefix + "_DriftNull";
    drift.threeDLayer = true;
    var dTr = drift.property("ADBE Transform Group");
    dTr.property("ADBE Position").setValue([cx, cy, 0]);
    if (driftCfg && (driftCfg.ampX || driftCfg.ampY)) {
      dTr.property("ADBE Position").expression =
        "[" + cx + " + Math.sin(time * " + (driftCfg.freqX || 0.85) + " + " + (driftCfg.phase || 0) + ") * " + (driftCfg.ampX || 0) + ", " +
        cy + " + Math.cos(time * " + (driftCfg.freqY || 0.68) + " + " + (driftCfg.phase || 0) + ") * " + (driftCfg.ampY || 0) + ", 0]";
    }
    if (driftCfg && driftCfg.ampR) {
      dTr.property("ADBE Rotate Z").expression =
        "Math.sin(time * " + (driftCfg.freqR || 0.55) + " + " + (driftCfg.phase || 0) + ") * " + driftCfg.ampR;
    }

    var rig = comp.layers.addNull();
    rig.name = prefix + "_RigNull";
    rig.threeDLayer = true;
    rig.property("ADBE Transform Group").property("ADBE Position").setValue([cx, cy, 0]);
    rig.parent = drift; // RigNull local [0,0,0] = comp center!

    var cam = comp.layers.addCamera(prefix + "_Cam3D", [cx, cy]);
    cam.property("ADBE Camera Options Group").property("ADBE Camera Zoom").setValue(z);
    cam.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([cx, cy, 0]);
    cam.property("ADBE Transform Group").property("ADBE Position").setValue([cx, cy, -z]);
    cam.parent = rig; // Cam3D local [0,0,-z]

    var rigPos = separatePos(rig);
    var camPos = separatePos(cam);

    return {
      drift: drift,
      rig: rig,
      cam: cam,
      rigX: rigPos.x,
      rigY: rigPos.y,
      rigZ: rigPos.z,
      rigR: rig.property("ADBE Transform Group").property("ADBE Rotate Z"),
      rigRX: rig.property("ADBE Transform Group").property("ADBE Rotate X"),
      camZ: camPos.z
    };
  }

  /**
   * Builds staggered continuously radiating elliptical floor ripples inside a 2D StageFloor comp
   * (zero 3D Z-clipping!) with constant visual stroke width via ES3 expression.
   *
   * cfg: { spawns, duration, baseSize:[w,h], center:[x,y], color:[r,g,b], strokeW, scaleFrom, scaleTo, peakOp, namePrefix }
   */
  function addRadiatingFloorRings(floorComp, cfg) {
    var spawns = cfg.spawns || [-1.0, -0.55, -0.1, 0.35, 0.80, 1.25];
    var dur = cfg.duration || 1.90;
    var sz = cfg.baseSize || [1020, 660];
    var ctr = cfg.center || [floorComp.width * 0.5, floorComp.height * 0.5];
    var col = cfg.color || [0.13, 0.05, 0.11];
    var sw = cfg.strokeW || 3.5;
    var s0 = cfg.scaleFrom || 16;
    var s1 = cfg.scaleTo || 355;
    var pk = cfg.peakOp || 72;
    var pfx = cfg.namePrefix || "[RIPPLE_LINE_";
    var created = [];

    for (var i = 0; i < spawns.length; i++) {
      var t0 = spawns[i];
      var sh = floorComp.layers.addShape();
      sh.name = pfx + i + "] Radiating_Ring";
      var g = sh.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
      g.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Ellipse").property("ADBE Vector Ellipse Size").setValue(sz);
      var st = g.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Stroke");
      st.property("ADBE Vector Stroke Color").setValue([col[0], col[1], col[2], 1]);
      st.property("ADBE Vector Stroke Width").setValue(sw);
      st.property("ADBE Vector Stroke Width").expression =
        "var sc = thisLayer.transform.scale[0]; " + sw + " * (100 / Math.max(" + s0 + ", sc));";
      sh.property("ADBE Transform Group").property("ADBE Position").setValue(ctr);
      setCurveMulti(sh.property("ADBE Transform Group").property("ADBE Scale"), [
        { t: t0,       v: [s0, s0], outSpd: [220, 220], outInf: 28 },
        { t: t0 + dur, v: [s1, s1], inSpd:  [125, 125], inInf:  72 }
      ]);
      setCurve1D(sh.property("ADBE Transform Group").property("ADBE Opacity"), [
        { t: t0,            v: 0,         outInf: 45 },
        { t: t0 + 0.26,     v: pk,        inInf:  65, outInf: 50 },
        { t: t0 + dur*0.78, v: pk * 0.80, inInf:  50, outInf: 55 },
        { t: t0 + dur,      v: 0,         inInf:  78 }
      ]);
      created.push(sh);
    }
    return created;
  }

  function setTextProps(layer, cfg) {
    var tdProp = layer.property("ADBE Text Properties").property("ADBE Text Document");
    var td = tdProp.value;
    if (cfg.font) td.font = cfg.font;
    if (cfg.size) td.fontSize = cfg.size;
    if (cfg.fill) { td.applyFill = true; td.fillColor = cfg.fill; }
    else if (cfg.applyFill === false) { td.applyFill = false; }
    if (cfg.stroke) {
      td.applyStroke = true;
      td.strokeColor = cfg.stroke;
      td.strokeWidth = cfg.strokeWidth || 4;
      td.strokeOverFill = (cfg.strokeOverFill !== undefined) ? cfg.strokeOverFill : false;
    } else {
      td.applyStroke = false;
    }
    if (cfg.tracking !== undefined) td.tracking = cfg.tracking;
    if (cfg.leading !== undefined) { td.autoLeading = false; td.leading = cfg.leading; }
    if (cfg.just !== undefined) td.justification = cfg.just;
    tdProp.setValue(td);
    return td;
  }

  function addRectShape(comp, name, w, h, fillRGB, strokeRGB, strokeW, roundR) {
    var sh = comp.layers.addShape();
    sh.name = name;
    var g = sh.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
    var r = g.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect");
    r.property("ADBE Vector Rect Size").setValue([w, h]);
    if (roundR) r.property("ADBE Vector Rect Roundness").setValue(roundR);
    if (fillRGB) {
      var fl = g.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill");
      fl.property("ADBE Vector Fill Color").setValue([fillRGB[0], fillRGB[1], fillRGB[2], 1]);
    }
    if (strokeRGB) {
      var st = g.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Stroke");
      st.property("ADBE Vector Stroke Color").setValue([strokeRGB[0], strokeRGB[1], strokeRGB[2], 1]);
      st.property("ADBE Vector Stroke Width").setValue(strokeW || 2);
    }
    return sh;
  }

  /**
   * Adds a real 1080p stock video overlay (FilmBurns, Sparks, Fog, Anamorphic Flare):
   * mutes audio, locks source offset (startTime = tIn - srcOffset), crops black film-gate
   * edges via scaleBoost (e.g. 1.24-1.28), and applies smooth PCHIP opacity fades.
   */
  function addStockOverlay(comp, item, name, tIn, tOut, srcOffset, blendMode, peakOp, fadeIn, fadeOut, scaleBoost) {
    var l = comp.layers.add(item);
    l.name = name;
    if (l.hasAudio) l.audioEnabled = false;
    var sc = Math.max(comp.width / item.width, comp.height / item.height) * 100.0 * (scaleBoost || 1.08);
    l.property("ADBE Transform Group").property("ADBE Scale").setValue([sc, sc]);
    l.blendingMode = blendMode || BlendingMode.SCREEN;
    l.startTime = tIn - (srcOffset || 0);
    l.inPoint   = tIn;
    l.outPoint  = tOut;
    var fi = (fadeIn  !== undefined) ? fadeIn  : 0.04;
    var fo = (fadeOut !== undefined) ? fadeOut : 0.06;
    var pk = (peakOp  !== undefined) ? peakOp  : 90;
    var keys = [];
    if (fi > 0.005) {
      keys.push({ t: tIn, v: 0, outInf: 25 });
      keys.push({ t: Math.min(tOut - 0.01, tIn + fi), v: pk, inInf: 65, outInf: 50 });
    } else {
      keys.push({ t: tIn, v: pk, outInf: 50 });
    }
    if (fo > 0.005 && tOut - fo > tIn + fi + 0.01) {
      keys.push({ t: tOut - fo, v: pk, inInf: 50, outInf: 35 });
      keys.push({ t: tOut, v: 0, inInf: 70 });
    }
    if (keys.length >= 2) {
      setCurve1D(l.property("ADBE Transform Group").property("ADBE Opacity"), keys);
    } else {
      l.property("ADBE Transform Group").property("ADBE Opacity").setValue(pk);
    }
    return l;
  }

  /**
   * 3-Layer Glowing BiRefNet Hero Stack (Silver-Hair Safe, ZERO VR Glow rectangular box!):
   *   1) BackHaloRays (Z+18): Fill + CC Light Burst 2.5 + ADBE Glo2
   *   2) RotoHero (Z): Clean RGBA cutout
   *   3) FaceRimGlow (Z-8): Feathered face/hair mask in SCREEN + Dual-Tier ADBE Glo2
   */
  function addGlowingRotoHero(comp, rotoItem, name, pos3D, sc3D, tIn, tOut, haloCol, burstInt, faceGlowOp, faceBox, fadeIn, fadeOut) {
    var bHalo = comp.layers.add(rotoItem);
    bHalo.name = name + "_BackHaloRays"; bHalo.threeDLayer = true; bHalo.motionBlur = true;
    bHalo.inPoint = tIn; bHalo.outPoint = tOut; bHalo.blendingMode = BlendingMode.SCREEN;
    bHalo.property("ADBE Transform Group").property("ADBE Position").setValue([pos3D[0], pos3D[1], pos3D[2] + 18]);
    bHalo.property("ADBE Transform Group").property("ADBE Scale").setValue([sc3D[0] * 1.03, sc3D[1] * 1.03, 100]);
    var bhFx = AetherFlow.safeAddEffects(bHalo, ["ADBE Fill", "CC Light Burst 2.5", "ADBE Glo2"]);
    bhFx[0].property("ADBE Fill-0002").setValue([haloCol[0], haloCol[1], haloCol[2], 1]);
    bhFx[1].property("CC Light Burst 2.5-0002").setValue(burstInt || 115);
    bhFx[1].property("CC Light Burst 2.5-0003").setValue(46);
    bhFx[2].property("ADBE Glo2-0002").setValue(30);
    bhFx[2].property("ADBE Glo2-0003").setValue(46);
    bhFx[2].property("ADBE Glo2-0004").setValue(1.3);

    var hero = comp.layers.add(rotoItem);
    hero.name = name + "_RotoHero"; hero.threeDLayer = true; hero.motionBlur = true;
    hero.inPoint = tIn; hero.outPoint = tOut;
    hero.property("ADBE Transform Group").property("ADBE Position").setValue(pos3D);
    hero.property("ADBE Transform Group").property("ADBE Scale").setValue(sc3D);

    var fGlow = comp.layers.add(rotoItem);
    fGlow.name = name + "_FaceRimGlow"; fGlow.threeDLayer = true; fGlow.motionBlur = true;
    fGlow.inPoint = tIn; fGlow.outPoint = tOut; fGlow.blendingMode = BlendingMode.SCREEN;
    fGlow.property("ADBE Transform Group").property("ADBE Position").setValue([pos3D[0], pos3D[1], pos3D[2] - 8]);
    fGlow.property("ADBE Transform Group").property("ADBE Scale").setValue(sc3D);
    if (faceBox && faceBox.length === 4) {
      var fm = fGlow.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
      var fs = new Shape();
      fs.vertices = [[faceBox[0], faceBox[1]], [faceBox[2], faceBox[1]], [faceBox[2], faceBox[3]], [faceBox[0], faceBox[3]]];
      fs.closed = true;
      fm.property("ADBE Mask Shape").setValue(fs);
      fm.property("ADBE Mask Feather").setValue([130, 130]);
    }
    var fgFx = AetherFlow.safeAddEffects(fGlow, ["ADBE Glo2", "ADBE Glo2"]);
    fgFx[0].property("ADBE Glo2-0002").setValue(42); fgFx[0].property("ADBE Glo2-0003").setValue(24); fgFx[0].property("ADBE Glo2-0004").setValue(0.85);
    fgFx[0].property("ADBE Glo2-0007").setValue(2);  fgFx[0].property("ADBE Glo2-0012").setValue([haloCol[0], haloCol[1], haloCol[2], 1]); fgFx[0].property("ADBE Glo2-0013").setValue([haloCol[0]*0.6, haloCol[1]*0.6, haloCol[2]*0.6, 1]);
    fgFx[1].property("ADBE Glo2-0002").setValue(54); fgFx[1].property("ADBE Glo2-0003").setValue(74); fgFx[1].property("ADBE Glo2-0004").setValue(0.60);
    fgFx[1].property("ADBE Glo2-0007").setValue(2);  fgFx[1].property("ADBE Glo2-0012").setValue([haloCol[0], haloCol[1], haloCol[2], 1]); fgFx[1].property("ADBE Glo2-0013").setValue([haloCol[0]*0.5, haloCol[1]*0.5, haloCol[2]*0.5, 1]);

    function applyFade(lyr, peak) {
      var keys = [];
      if (fadeIn && fadeIn > 0.005) { keys.push({ t: tIn, v: 0, outInf: 25 }); keys.push({ t: tIn + fadeIn, v: peak, inInf: 72, outInf: 50 }); }
      else { keys.push({ t: tIn, v: peak, outInf: 50 }); }
      if (fadeOut && fadeOut > 0.005) { keys.push({ t: tOut - fadeOut, v: peak, inInf: 50, outInf: 35 }); keys.push({ t: tOut, v: 0, inInf: 70 }); }
      if (keys.length >= 2) setCurve1D(lyr.property("ADBE Transform Group").property("ADBE Opacity"), keys);
      else lyr.property("ADBE Transform Group").property("ADBE Opacity").setValue(peak);
    }
    applyFade(bHalo, 76);
    applyFade(hero, 100);
    applyFade(fGlow, (faceGlowOp !== undefined) ? faceGlowOp : 42);
    return { halo: bHalo, hero: hero, glow: fGlow };
  }

  /**
   * Builds a Bezier-curved black Cinema Curtain (eyelid/aperture mask) for slow-breathing
   * alpha-wrapped transitions. Place mid-shot SCREEN film burns BELOW these curtains so burns
   * never wash out the black curtain blades.
   */
  function addCurvedCinemaCurtain(comp, name, isTop, dur, tIn, tOut, yKeys) {
    var lid = comp.layers.addSolid([0, 0, 0], name, comp.width, 680, 1.0, dur);
    lid.inPoint = tIn; lid.outPoint = tOut;
    var lm = lid.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
    var ls = new Shape();
    var w = comp.width;
    if (isTop) {
      ls.vertices    = [[-40, -40], [w + 40, -40], [w + 40, 650], [w * 0.5, 565], [-40, 650]];
      ls.inTangents  = [[0,0], [0,0], [0,0], [540, 0], [0,0]];
      ls.outTangents = [[0,0], [0,0], [0,0], [-540, 0], [0,0]];
    } else {
      ls.vertices    = [[-40, 30], [w * 0.5, 115], [w + 40, 30], [w + 40, 720], [-40, 720]];
      ls.inTangents  = [[0,0], [-540, 0], [0,0], [0,0], [0,0]];
      ls.outTangents = [[0,0], [540, 0], [0,0], [0,0], [0,0]];
    }
    ls.closed = true;
    lm.property("ADBE Mask Shape").setValue(ls);
    lm.property("ADBE Mask Feather").setValue([0, 26]);
    var lp = separatePos(lid);
    lp.x.setValue(w * 0.5);
    setCurve1D(lp.y, yKeys);
    return lid;
  }

  /**
   * Parent-Scale-Safe Full-Bleed Child:
   * Assigns .parent FIRST, then sets Position=[0,0] and full-bleed Scale AFTER parenting
   * so AE never auto-divides child Scale by a non-100% parent Null at t=0 (prevents ~20px edge borders!).
   */
  function addFullBleedChild(comp, item, name, parentNull, scaleBoost) {
    var l = comp.layers.add(item);
    l.name = name;
    if (parentNull) l.parent = parentNull;
    var sc = Math.max(comp.width / item.width, comp.height / item.height) * 100.0 * (scaleBoost || 1.06);
    if (parentNull) {
      l.property("ADBE Transform Group").property("ADBE Position").setValue([0, 0]);
    }
    l.property("ADBE Transform Group").property("ADBE Scale").setValue([sc, sc]);
    return l;
  }

  /**
   * 0.0px-Kerning-Drift Dual-Color Word Accent (e.g. crimson 'H' in "HATE" on OLED #000000):
   * Duplicates an identical centered TextLayer and applies complementary sourceRectAtTime masks
   * (inverted=false / inverted=true) + Dual-Tier ADBE Glo2 + 2-frame horizontal blur settle.
   *
   * styleCfg: { font, size, tracking, baseFill, accentFill, pos:[x,y], blurPx }
   */
  function addMaskedColorWord(comp, tag, word, colorStartFrac, colorEndFrac, tIn, tOut, styleCfg) {
    var cfg = styleCfg || {};
    var sz = cfg.size || 152;
    var fnt = cfg.font || "Anton-Regular";
    var trk = (cfg.tracking !== undefined) ? cfg.tracking : 24;
    var pos = cfg.pos || [comp.width * 0.5, comp.height * 0.5];
    var baseCol = cfg.baseFill || [0.99, 0.99, 1.0];
    var accCol  = cfg.accentFill || [1.0, 0.06, 0.12];
    var blurPx  = (cfg.blurPx !== undefined) ? cfg.blurPx : 26;
    var tMid = tIn + Math.min(0.03, (tOut - tIn) * 0.5);
    var tBlurEnd = Math.min(tOut, tIn + 0.036);
    var allAccent = (colorStartFrac <= 0 && colorEndFrac >= 1.0);

    var lBase = null;
    if (!allAccent) {
      lBase = comp.layers.addText(word);
      lBase.name = "[WORD_BASE] " + tag; lBase.inPoint = tIn; lBase.outPoint = tOut;
      setTextProps(lBase, { font: fnt, size: sz, fill: baseCol, tracking: trk, just: ParagraphJustification.CENTER_JUSTIFY });
      AetherFlow.centerAnchor(lBase, tMid, "center");
      lBase.property("ADBE Transform Group").property("ADBE Position").setValue(pos);
      var bFx = AetherFlow.safeAddEffects(lBase, ["ADBE Drop Shadow", "ADBE Glo2", "ADBE Glo2", "ADBE Motion Blur"]);
      bFx[0].property("ADBE Drop Shadow-0002").setValue(235); bFx[0].property("ADBE Drop Shadow-0004").setValue(6); bFx[0].property("ADBE Drop Shadow-0005").setValue(22);
      bFx[1].property("ADBE Glo2-0002").setValue(28); bFx[1].property("ADBE Glo2-0003").setValue(22); bFx[1].property("ADBE Glo2-0004").setValue(1.0);
      bFx[2].property("ADBE Glo2-0002").setValue(42); bFx[2].property("ADBE Glo2-0003").setValue(78); bFx[2].property("ADBE Glo2-0004").setValue(0.65);
      bFx[3].property("ADBE Motion Blur-0001").setValue(90);
      setCurve1D(bFx[3].property("ADBE Motion Blur-0002"), [{ t: tIn, v: blurPx, outInf: 20 }, { t: tBlurEnd, v: 0, inInf: 84 }]);
    }

    var lAcc = null;
    if (allAccent || (colorStartFrac >= 0 && colorEndFrac > colorStartFrac)) {
      lAcc = comp.layers.addText(word);
      lAcc.name = "[WORD_ACC] " + tag; lAcc.inPoint = tIn; lAcc.outPoint = tOut;
      setTextProps(lAcc, { font: fnt, size: sz, fill: accCol, tracking: trk, just: ParagraphJustification.CENTER_JUSTIFY });
      AetherFlow.centerAnchor(lAcc, tMid, "center");
      lAcc.property("ADBE Transform Group").property("ADBE Position").setValue(pos);
      if (!allAccent) {
        var r = lAcc.sourceRectAtTime(tMid, false);
        var x0 = r.left + r.width * colorStartFrac, x1 = r.left + r.width * colorEndFrac;
        var y0 = r.top - 40, y1 = r.top + r.height + 40;
        var mA = lAcc.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
        var ms = new Shape(); ms.vertices = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; ms.closed = true;
        mA.property("ADBE Mask Shape").setValue(ms); mA.property("ADBE Mask Feather").setValue([3, 0]);
        if (lBase) {
          var mB = lBase.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
          mB.property("ADBE Mask Shape").setValue(ms); mB.inverted = true; mB.property("ADBE Mask Feather").setValue([3, 0]);
        }
      }
      var aFx = AetherFlow.safeAddEffects(lAcc, ["ADBE Glo2", "ADBE Glo2", "ADBE Motion Blur"]);
      aFx[0].property("ADBE Glo2-0002").setValue(18); aFx[0].property("ADBE Glo2-0003").setValue(24); aFx[0].property("ADBE Glo2-0004").setValue(1.35);
      aFx[0].property("ADBE Glo2-0007").setValue(2);  aFx[0].property("ADBE Glo2-0012").setValue([accCol[0], accCol[1], accCol[2], 1]); aFx[0].property("ADBE Glo2-0013").setValue([accCol[0]*0.65, accCol[1]*0.5, accCol[2]*0.5, 1]);
      aFx[1].property("ADBE Glo2-0002").setValue(28); aFx[1].property("ADBE Glo2-0003").setValue(84); aFx[1].property("ADBE Glo2-0004").setValue(0.95);
      aFx[1].property("ADBE Glo2-0007").setValue(2);  aFx[1].property("ADBE Glo2-0012").setValue([accCol[0], accCol[1], accCol[2], 1]); aFx[1].property("ADBE Glo2-0013").setValue([accCol[0]*0.55, accCol[1]*0.4, accCol[2]*0.4, 1]);
      aFx[2].property("ADBE Motion Blur-0001").setValue(90);
      setCurve1D(aFx[2].property("ADBE Motion Blur-0002"), [{ t: tIn, v: blurPx, outInf: 20 }, { t: tBlurEnd, v: 0, inInf: 84 }]);
    }
    return { base: lBase, accent: lAcc };
  }

  return {
    findItem: findItem,
    makeCompClean: makeCompClean,
    setCurve1D: setCurve1D,
    expOut1D: expOut1D,
    expIn1D: expIn1D,
    setCurveMulti: setCurveMulti,
    separatePos: separatePos,
    addCinemaCameraRig: addCinemaCameraRig,
    addRadiatingFloorRings: addRadiatingFloorRings,
    setTextProps: setTextProps,
    addRectShape: addRectShape,
    addStockOverlay: addStockOverlay,
    addGlowingRotoHero: addGlowingRotoHero,
    addCurvedCinemaCurtain: addCurvedCinemaCurtain,
    addFullBleedChild: addFullBleedChild,
    addMaskedColorWord: addMaskedColorWord
  };
})();
