/**
 * AetherFlow-AMV v2.0 — Production ExtendScript (ES3) Helper Library for Adobe After Effects 2026 (26.0+)
 *
 * v1.0 Core (100% backward compatible):
 *  - Monotonic Peak-At-Cut Exponential Speed Graphs with 3-frame overscan (240 deg MB, zero teleport ghosting)
 *  - Clean 2-key Twixtor-style Time Remapping (purges AE stray default end keys automatically)
 *  - Spatial Whip-Pan builder handling TwoD_SPATIAL & ThreeD_SPATIAL tangents + unsigned spatial speed
 *  - Exact visual bounding-box anchor centering via sourceRectAtTime()
 *  - Procedural 4-point anime celestial star shapes & feathered readability veils
 *  - Full expression + Time-Remap + Footage + Guide integrity audit
 *
 * v2.0 Extreme VFX & AE 2026 Safety Arsenal:
 *  - safeAddEffects()         : Batch-adds effects FIRST to prevent AE sibling reference invalidation
 *  - setNormalizedProp()      : Guards AE 2026 0..1 normalized props (Polar Coords, Find Edges, Echo, AudSpect, Lens Blur)
 *  - setSpatialKeySafe()      : Auto-detects TwoD_SPATIAL [0,0] vs ThreeD_SPATIAL [0,0,0] tangents & unsigned speed
 *  - parentBeforeRotate()     : Prevents AE's -90 deg auto-compensation & diagonal oval shear bug
 *  - buildCircleMaskShape()   : Smooth cubic Bezier circle path (for circular Audio Spectrum & radial masks)
 *  - buildDepth1080Precomp()  : Wraps sub-1080p CUDA Z-Depth sequences at exact 1920x1080 for 1:1 Lens Blur / Displacement
 *  - buildCylinderStripComp() : Seamless 1920x1080 typography & neon rail strip for Dual-Pass CC Cylinder
 *  - addCylinderPass()        : CC Cylinder (Render=3 Inside behind Roto OR 2 Outside in front) + gradual Linear Wipe wrap-on
 *  - addRotoEchoLayer()       : ADBE Echo Sakuga phantom trails strictly on RGBA AI Roto sequences
 *  - addPolarAudioSpectrum()  : Live FFT audio-reactive circular ADBE AudSpect (Side A outward OR A&B)
 *  - addZeroGMercury()        : Zero-G CC Mr. Mercury jewel liquid metal / blood droplets (+ optional face-clearance mask)
 *  - addParticleWorldClean()  : CC Particle World with ALL 6 wireframe guides forced OFF & comp.width X/Y normalization
 *  - addSafeMangaImpact()     : 16-bit safe ADBE Find Edges (Blend 0.46, never pitch-black dead frames!)
 *  - addGlassRefraction()     : CC Glass refractive crystal pass driven by a bump-map layer
 *  - addWhipZoomTransition()  : Paired TRANS_OUT + TRANS_IN Whip-Zoom + Optics + Radial Fast Blur transition
 *  - addKatanaSlash()         : Crisp anime Trim Paths tapered energy slash (replaces tacky lightning!)
 *
 * Note: Strictly ES3 (var / function only). Do NOT call app.beginUndoGroup inside aftereffects-mcp-imt eval.run.
 */

var AetherFlow = (function () {

  // =========================================================================
  // 1. CORE PROPERTY, KEYFRAME & SAFETY UTILITIES
  // =========================================================================

  function layerByName(comp, name) {
    for (var i = 1; i <= comp.numLayers; i++) {
      if (comp.layer(i).name === name) return comp.layer(i);
    }
    return null;
  }

  function findProp(grp, candidates) {
    if (!grp) return null;
    for (var i = 0; i < candidates.length; i++) {
      var p = grp.property(candidates[i]);
      if (p) return p;
    }
    return null;
  }

  function clearKeys(prop) {
    while (prop.numKeys > 0) prop.removeKey(1);
  }

  /**
   * Batch-add multiple effects FIRST, then return fresh property references by index.
   * Prevents AE's infamous sibling reference invalidation crash when calling par.addProperty()
   * while holding references to previously added effects on the same layer.
   */
  function safeAddEffects(layer, matchNames) {
    var par = layer.property("ADBE Effect Parade");
    var startIdx = par.numProperties;
    for (var i = 0; i < matchNames.length; i++) {
      par.addProperty(matchNames[i]);
    }
    var refs = [];
    for (var j = 1; j <= matchNames.length; j++) {
      refs.push(par.property(startIdx + j));
    }
    return refs;
  }

  /**
   * Safely sets an AE 2026 normalized [0..1] property (e.g., ADBE Find Edges-0002,
   * ADBE Echo-0003, ADBE Polar Coordinates-0001, ADBE AudSpect-0013, ADBE Stroke-0005,
   * ADBE Camera Lens Blur-0013/0018, CC Star Burst-0006).
   * If autoConvertPercent is true and val > 1.0, automatically converts 0..100 -> 0..1.
   */
  function setNormalizedProp(prop, val, autoConvertPercent) {
    var v = val;
    if (autoConvertPercent && v > 1.0) v = v / 100.0;
    if (v < 0.0) v = 0.0;
    if (v > 1.0) v = 1.0;
    prop.setValue(v);
    return v;
  }

  /**
   * Dimension-safe keyframe setter respecting AE PropertyValueType
   * (Spatial / OneD -> 1 ease; TwoD -> 2; ThreeD -> 3).
   */
  function setEaseKey(prop, t, val, inInf, outInf) {
    var idx = prop.addKey(t);
    prop.setValueAtKey(idx, val);
    var pvt = prop.propertyValueType;
    var dims = 1;
    if (pvt === PropertyValueType.TwoD) dims = 2;
    else if (pvt === PropertyValueType.ThreeD) dims = 3;
    var inArr = [], outArr = [];
    for (var d = 0; d < dims; d++) {
      inArr.push(new KeyframeEase(0, Math.max(0.1, Math.min(100, inInf))));
      outArr.push(new KeyframeEase(0, Math.max(0.1, Math.min(100, outInf))));
    }
    prop.setTemporalEaseAtKey(idx, inArr, outArr);
    return idx;
  }

  /**
   * Spatial keyframe setter that automatically chooses 2-element [0,0] tangents for
   * TwoD_SPATIAL (Effect Points like ADBE Geometry2-0002) and 3-element [0,0,0] tangents
   * for ThreeD_SPATIAL (Layer Position — even on 2D layers!), plus unsigned speeds.
   */
  function setSpatialKeySafe(prop, t, val, inSpd, inInf, outSpd, outInf) {
    var is3D = (prop.propertyValueType === PropertyValueType.ThreeD_SPATIAL);
    var v = val;
    if (is3D && v.length === 2) v = [v[0], v[1], 0];
    else if (!is3D && v.length === 3) v = [v[0], v[1]];
    var idx = prop.addKey(t);
    prop.setValueAtKey(idx, v);
    var zTan = is3D ? [0, 0, 0] : [0, 0];
    prop.setSpatialAutoBezierAtKey(idx, false);
    prop.setSpatialTangentsAtKey(idx, zTan, zTan);
    prop.setTemporalEaseAtKey(
      idx,
      [new KeyframeEase(Math.abs(inSpd || 0), Math.max(0.1, Math.min(100, inInf || 33)))],
      [new KeyframeEase(Math.abs(outSpd || 0), Math.max(0.1, Math.min(100, outInf || 33)))]
    );
    return idx;
  }

  /**
   * Prevents AE's infamous parenting-after-rotation auto-compensation (-90 deg) & oval shear bug.
   * Resets parent Rotate Z to 0, parents child, then applies parent's final rotation cleanly.
   */
  function parentBeforeRotate(child, parentLayer, finalRotZ) {
    var pRot = parentLayer.property("ADBE Transform Group").property("ADBE Rotate Z");
    var orig = pRot.value;
    pRot.setValue(0);
    child.parent = parentLayer;
    pRot.setValue(finalRotZ !== undefined ? finalRotZ : orig);
    return child;
  }

  // =========================================================================
  // 2. TIME REMAP & PEAK-AT-CUT CAMERA FLOW (v1.0 CORE)
  // =========================================================================

  /**
   * Clean 2-key silky Twixtor-style Time Remap.
   * CRITICAL ORDER: Enable timeRemapEnabled FIRST so AE does not clamp inPoint/outPoint to source.duration,
   * then purge ALL stray AE default keys (0.0s & source.duration) outside +/-0.002s of [inT, outT].
   */
  function setCleanTimeRemap(layer, inT, srcStart, outT, srcEnd, entryBoost, exitBoost) {
    layer.timeRemapEnabled = true;
    layer.startTime = 0;
    layer.inPoint = inT;
    layer.outPoint = outT;

    var tr = layer.property("ADBE Time Remapping");
    var k0 = tr.addKey(inT);
    tr.setValueAtKey(k0, srcStart);
    var k1 = tr.addKey(outT);
    tr.setValueAtKey(k1, srcEnd);

    for (var k = tr.numKeys; k >= 1; k--) {
      var kt = tr.keyTime(k);
      if (Math.abs(kt - inT) > 0.002 && Math.abs(kt - outT) > 0.002) {
        tr.removeKey(k);
      }
    }

    var avg = (srcEnd - srcStart) / Math.max(0.05, outT - inT);
    var eIn = entryBoost || 1.25;
    var eOut = exitBoost || 1.22;
    for (var m = 1; m <= tr.numKeys; m++) {
      if (Math.abs(tr.keyTime(m) - inT) <= 0.002) {
        tr.setTemporalEaseAtKey(m, [new KeyframeEase(avg, 33)], [new KeyframeEase(avg * eIn, 46)]);
      } else {
        tr.setTemporalEaseAtKey(m, [new KeyframeEase(avg * eOut, 46)], [new KeyframeEase(avg, 33)]);
      }
    }
    layer.frameBlendingType = FrameBlendingType.PIXEL_MOTION;
  }

  /**
   * Monotonic Peak-At-Cut 1D Flow Curve (Scale / Rotation) on a shot-trimmed Adjustment Layer.
   * Adds 3-frame (0.05s) linear overscan keys past inPoint/outPoint so 240 deg Motion Blur
   * samples pure forward velocity with ZERO cut-boundary teleport ghosting or dead-stop hitching.
   *
   * cfg: { inT, outT, hasIn, vIn, settleT, vRest1, windT, vRest2, hasOut, vOut }
   */
  function build1DFlow(prop, cfg) {
    var pts = [];
    var ov = 0.05;
    var inPeakSpd = 0, outPeakSpd = 0;

    if (cfg.hasIn) {
      var dtIn = Math.max(0.08, cfg.settleT - cfg.inT);
      inPeakSpd = ((cfg.vRest1 - cfg.vIn) / dtIn) * 2.45;
      pts.push({ t: cfg.inT - ov, v: cfg.vIn - inPeakSpd * ov, role: "inLead", spd: inPeakSpd });
      pts.push({ t: cfg.inT,      v: cfg.vIn,                  role: "inCut",  spd: inPeakSpd });
      pts.push({ t: cfg.settleT,  v: cfg.vRest1,               role: "settle", spd: 0 });
    } else {
      pts.push({ t: cfg.inT, v: cfg.vRest1, role: "calmStart", spd: 0 });
    }

    if (cfg.windT > (cfg.hasIn ? cfg.settleT : cfg.inT) + 0.03) {
      pts.push({ t: cfg.windT, v: cfg.vRest2, role: "wind", spd: 0 });
    }

    if (cfg.hasOut) {
      var tPrev = pts[pts.length - 1].t;
      var vPrev = pts[pts.length - 1].v;
      var dtOut = Math.max(0.08, cfg.outT - tPrev);
      outPeakSpd = ((cfg.vOut - vPrev) / dtOut) * 2.35;
      pts.push({ t: cfg.outT,      v: cfg.vOut,                   role: "outCut",   spd: outPeakSpd });
      pts.push({ t: cfg.outT + ov, v: cfg.vOut + outPeakSpd * ov, role: "outTrail", spd: outPeakSpd });
    } else {
      pts.push({ t: cfg.outT, v: cfg.vRest2, role: "calmEnd", spd: 0 });
    }

    for (var i = 0; i < pts.length; i++) {
      var ki = prop.addKey(pts[i].t);
      prop.setValueAtKey(ki, pts[i].v);
    }
    for (var j = 0; j < pts.length; j++) {
      var p = pts[j];
      var idx = prop.nearestKeyIndex(p.t);
      var inE, outE;
      if (p.role === "inLead" || p.role === "outTrail") {
        inE = new KeyframeEase(p.spd, 33);
        outE = new KeyframeEase(p.spd, 33);
      } else if (p.role === "inCut") {
        inE = new KeyframeEase(p.spd, 33);
        outE = new KeyframeEase(p.spd, 16);
      } else if (p.role === "settle") {
        var nextSpd = 0;
        if (j + 1 < pts.length && (pts[j + 1].role === "wind" || pts[j + 1].role === "calmEnd")) {
          nextSpd = (pts[j + 1].v - p.v) / Math.max(0.05, pts[j + 1].t - p.t);
        }
        inE = new KeyframeEase(nextSpd * 0.5, 86);
        outE = new KeyframeEase(nextSpd, 40);
      } else if (p.role === "wind") {
        var prevSpd = (j > 0) ? (p.v - pts[j - 1].v) / Math.max(0.05, p.t - pts[j - 1].t) : 0;
        inE = new KeyframeEase(prevSpd, 40);
        outE = new KeyframeEase(prevSpd * 0.4, 78);
      } else if (p.role === "outCut") {
        inE = new KeyframeEase(p.spd, 18);
        outE = new KeyframeEase(p.spd, 33);
      } else {
        var s = 0;
        if (p.role === "calmStart" && j + 1 < pts.length) s = (pts[j + 1].v - p.v) / Math.max(0.05, pts[j + 1].t - p.t);
        if (p.role === "calmEnd" && j > 0) s = (p.v - pts[j - 1].v) / Math.max(0.05, p.t - pts[j - 1].t);
        inE = new KeyframeEase(s, 40);
        outE = new KeyframeEase(s, 40);
      }
      prop.setTemporalEaseAtKey(idx, [inE], [outE]);
    }
  }

  /**
   * Peak-At-Cut Spatial Whip-Pan (Position) supporting both TwoD_SPATIAL (Transform Effect)
   * and ThreeD_SPATIAL (Layer Position). Uses UNSIGNED scalar speeds + zero spatial tangents.
   *
   * cfg: { mode: "out"|"in", tStart, tEnd, x0, x1, y }
   */
  function buildWhipPan(prop, cfg) {
    var ov = 0.05;
    var y = (cfg.y !== undefined) ? cfg.y : 540;
    var dt = Math.max(0.08, cfg.tEnd - cfg.tStart);
    var dx = cfg.x1 - cfg.x0;
    var avgSpd = Math.abs(dx) / dt;
    var dir = dx >= 0 ? 1 : -1;
    var is3D = (prop.propertyValueType === PropertyValueType.ThreeD_SPATIAL);
    var zTan = is3D ? [0, 0, 0] : [0, 0];
    function ptVal(x) { return is3D ? [x, y, 0] : [x, y]; }

    var pts;
    if (cfg.mode === "out") {
      var peakOut = avgSpd * 2.45;
      pts = [
        { t: cfg.tStart,    v: ptVal(cfg.x0),                      inS: 0,       inI: 33, outS: 0,       outI: 80 },
        { t: cfg.tEnd,      v: ptVal(cfg.x1),                      inS: peakOut, inI: 16, outS: peakOut, outI: 33 },
        { t: cfg.tEnd + ov, v: ptVal(cfg.x1 + dir * peakOut * ov), inS: peakOut, inI: 33, outS: peakOut, outI: 33 }
      ];
    } else {
      var peakIn = avgSpd * 2.50;
      pts = [
        { t: cfg.tStart - ov, v: ptVal(cfg.x0 - dir * peakIn * ov), inS: peakIn, inI: 33, outS: peakIn, outI: 33 },
        { t: cfg.tStart,      v: ptVal(cfg.x0),                     inS: peakIn, inI: 33, outS: peakIn, outI: 16 },
        { t: cfg.tEnd,        v: ptVal(cfg.x1),                     inS: 0,      inI: 86, outS: 0,      outI: 33 }
      ];
    }

    for (var i = 0; i < pts.length; i++) {
      var ki = prop.addKey(pts[i].t);
      prop.setValueAtKey(ki, pts[i].v);
    }
    for (var j = 0; j < pts.length; j++) {
      var idx = prop.nearestKeyIndex(pts[j].t);
      prop.setSpatialAutoBezierAtKey(idx, false);
      prop.setSpatialTangentsAtKey(idx, zTan, zTan);
      prop.setTemporalEaseAtKey(idx,
        [new KeyframeEase(pts[j].inS, pts[j].inI)],
        [new KeyframeEase(pts[j].outS, pts[j].outI)]
      );
    }
  }

  function centerAnchor(layer, sampleTime, alignMode) {
    var r = layer.sourceRectAtTime(sampleTime, false);
    var ax = r.left + r.width / 2;
    if (alignMode === "left") ax = r.left;
    else if (alignMode === "right") ax = r.left + r.width;
    var ay = r.top + r.height / 2;
    layer.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([ax, ay]);
    return r;
  }

  function addGradVeil(comp, name, rectPts, featherPx, peakOp, t0, t1, t2, t3, rgb) {
    var col = rgb || [0.014, 0.034, 0.088];
    var s = comp.layers.addSolid(col, name, comp.width, comp.height, 1.0, comp.duration);
    var m = s.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
    var sh = new Shape();
    sh.vertices = rectPts;
    sh.closed = true;
    m.property("ADBE Mask Shape").setValue(sh);
    m.property("ADBE Mask Feather").setValue([featherPx, featherPx]);
    s.inPoint = t0;
    s.outPoint = t3;
    var op = s.property("ADBE Transform Group").property("ADBE Opacity");
    setEaseKey(op, t0, 0, 33, 60);
    setEaseKey(op, t1, peakOp, 70, 33);
    setEaseKey(op, t2, peakOp, 33, 65);
    setEaseKey(op, t3, 0, 70, 33);
    return s;
  }

  function build4PointStarShape(outerR, innerR, curvePull) {
    var sh = new Shape();
    sh.vertices = [
      [0, -outerR], [innerR, -innerR],
      [outerR, 0],  [innerR, innerR],
      [0, outerR],  [-innerR, innerR],
      [-outerR, 0], [-innerR, -innerR]
    ];
    var c = curvePull;
    sh.inTangents = [
      [-c * 0.25, 0], [-c * 0.6, -c * 0.6],
      [0, -c * 0.25], [c * 0.6, -c * 0.6],
      [c * 0.25, 0],  [c * 0.6, c * 0.6],
      [0, c * 0.25],  [-c * 0.6, c * 0.6]
    ];
    sh.outTangents = [
      [c * 0.25, 0],  [c * 0.6, c * 0.6],
      [0, c * 0.25],  [-c * 0.6, c * 0.6],
      [-c * 0.25, 0], [-c * 0.6, -c * 0.6],
      [0, -c * 0.25], [c * 0.6, -c * 0.6]
    ];
    sh.closed = true;
    return sh;
  }

  function buildCircleMaskShape(cx, cy, r) {
    var k = r * 0.55228475;
    var sh = new Shape();
    sh.vertices = [[cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy]];
    sh.inTangents  = [[-k, 0], [0, -k], [k, 0], [0, k]];
    sh.outTangents = [[k, 0], [0, k], [-k, 0], [0, -k]];
    sh.closed = true;
    return sh;
  }

  // =========================================================================
  // 3. v2.0 EXTREME AE-ONLY VFX & AI ASSET HELPERS
  // =========================================================================

  /**
   * Wraps any CUDA Z-Depth PNG sequence (e.g., 960x540 or 1920x1080) inside an exact
   * comp-sized Precomp so ADBE Camera Lens Blur & ADBE Displacement Map sample 1:1 pixels
   * without AE's pre-transform source-size offset bug!
   */
  function buildDepth1080Precomp(name, depthSeqItem, compW, compH, fps, compDur, outT, srcDur, folderItem) {
    if (!depthSeqItem) return null;
    var w = compW || 1920;
    var h = compH || 1080;
    var dc = app.project.items.addComp(name, w, h, 1.0, compDur, fps || 60);
    if (folderItem) dc.parentFolder = folderItem;
    var dl = dc.layers.add(depthSeqItem);
    dl.name = "[CUDA_DEPTH] " + name;
    var maxSrc = Math.max(0.04, Math.min(srcDur || depthSeqItem.duration, depthSeqItem.duration - 0.04));
    setCleanTimeRemap(dl, 0.0, 0.0, outT || compDur, maxSrc, 1.15, 1.15);
    var sx = (w / Math.max(1, depthSeqItem.width)) * 100.0;
    var sy = (h / Math.max(1, depthSeqItem.height)) * 100.0;
    dl.property("ADBE Transform Group").property("ADBE Scale").setValue([sx, sy]);
    return dc;
  }

  /**
   * Builds a 1920x1080 seamless typography + architectural neon guide-rail strip comp
   * designed to wrap 360 deg via Dual-Pass CC Cylinder (Inside behind AI Roto + Outside in front).
   */
  function buildCylinderStripComp(name, mainText, subText, cfg, folderItem) {
    var c = cfg || {};
    var w = c.width || 1920;
    var h = c.height || 1080;
    var fps = c.fps || 60;
    var dur = c.duration || 3.0;
    var colText = c.colText || [1.0, 0.96, 0.96];
    var colStroke = c.colStroke || [1.0, 0.14, 0.28];
    var colLine = c.colLine || [1.0, 0.22, 0.34, 1.0];

    var sc = app.project.items.addComp(name, w, h, 1.0, dur, fps);
    if (folderItem) sc.parentFolder = folderItem;
    sc.bgColor = [0, 0, 0];

    var rails = sc.layers.addShape();
    rails.name = "Cylinder_Rails";
    function addRail(yPos, sw, col) {
      var g = rails.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
      var p = g.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Group");
      var s = new Shape(); s.vertices = [[-w / 2, yPos], [w / 2, yPos]]; s.closed = false;
      p.property("ADBE Vector Shape").setValue(s);
      var st = g.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Stroke");
      st.property("ADBE Vector Stroke Color").setValue(col);
      st.property("ADBE Vector Stroke Width").setValue(sw);
    }
    addRail(-96, 3.0, colLine);
    addRail(96, 3.0, colLine);
    addRail(-114, 1.2, colLine);
    addRail(114, 1.2, colLine);
    rails.property("ADBE Transform Group").property("ADBE Position").setValue([w / 2, h / 2]);

    var tl = sc.layers.addText(mainText);
    tl.name = "Cylinder_Main_Text";
    var td = tl.property("ADBE Text Properties").property("ADBE Text Document").value;
    td.font = c.font || "SegoeUIBlack";
    td.fontSize = c.fontSize || 104;
    td.tracking = c.tracking !== undefined ? c.tracking : 85;
    td.fillColor = colText;
    td.applyStroke = true;
    td.strokeColor = colStroke;
    td.strokeWidth = 3.5;
    td.justification = ParagraphJustification.CENTER_JUSTIFY;
    tl.property("ADBE Text Properties").property("ADBE Text Document").setValue(td);
    centerAnchor(tl, 0.1, "center");
    tl.property("ADBE Transform Group").property("ADBE Position").setValue([w / 2, h / 2 - 4]);

    if (subText) {
      var sl = sc.layers.addText(subText);
      sl.name = "Cylinder_Sub_Coords";
      var sd = sl.property("ADBE Text Properties").property("ADBE Text Document").value;
      sd.font = "Consolas-Bold";
      sd.fontSize = 24;
      sd.tracking = 220;
      sd.fillColor = [colLine[0], colLine[1], colLine[2]];
      sd.applyStroke = false;
      sd.justification = ParagraphJustification.CENTER_JUSTIFY;
      sl.property("ADBE Text Properties").property("ADBE Text Document").setValue(sd);
      centerAnchor(sl, 0.1, "center");
      sl.property("ADBE Transform Group").property("ADBE Position").setValue([w / 2, h / 2 + 132]);
    }
    return sc;
  }

  /**
   * Adds one half of a Dual-Pass CC Cylinder (renderMode: 3 = Inside behind AI Roto,
   * 2 = Outside in front of AI Roto) with optional gradual 360-deg Linear Wipe + Radius Bloom reveal!
   *
   * cfg: { renderMode, inT, outT, radPct, radStart, revealDur, wipeAngle, tiltX, tiltZ,
   *        rotY0, rotY1, posY, opacity, isBack }
   */
  function addCylinderPass(comp, stripComp, name, cfg) {
    var c = cfg || {};
    var inT = c.inT || 0;
    var outT = c.outT || comp.duration;
    var revealDur = c.revealDur || 0;
    var opVal = c.opacity !== undefined ? c.opacity : (c.isBack ? 64 : 94);
    var renderMode = c.renderMode || (c.isBack ? 3 : 2);

    var ly = comp.layers.add(stripComp);
    ly.name = name;
    ly.startTime = inT; ly.inPoint = inT; ly.outPoint = outT;
    ly.blendingMode = BlendingMode.ADD;
    ly.motionBlur = true;

    var opProp = ly.property("ADBE Transform Group").property("ADBE Opacity");
    if (revealDur > 0) {
      setEaseKey(opProp, inT, 0, 33, 55);
      setEaseKey(opProp, inT + revealDur * 0.72, opVal, 82, 33);
    } else {
      opProp.setValue(opVal);
    }

    var fxList = revealDur > 0
      ? ["ADBE Linear Wipe", "CC Cylinder", "ADBE Glo2"]
      : ["CC Cylinder", "ADBE Glo2"];
    var fx = safeAddEffects(ly, fxList);
    var off = revealDur > 0 ? 1 : 0;

    if (off === 1) {
      var lw = fx[0];
      lw.property("ADBE Linear Wipe-0002").setValue(c.wipeAngle !== undefined ? c.wipeAngle : 90);
      lw.property("ADBE Linear Wipe-0003").setValue(c.wipeFeather !== undefined ? c.wipeFeather : 140);
      setEaseKey(lw.property("ADBE Linear Wipe-0001"), inT, 100, 33, 55);
      setEaseKey(lw.property("ADBE Linear Wipe-0001"), inT + revealDur, 0, 84, 33);
    }

    var cy = fx[off];
    var radPct = c.radPct || 165;
    if (revealDur > 0 && c.radStart) {
      setEaseKey(cy.property("CC Cylinder-0002"), inT, c.radStart, 33, 55);
      setEaseKey(cy.property("CC Cylinder-0002"), inT + revealDur, radPct, 84, 33);
    } else {
      cy.property("CC Cylinder-0002").setValue(radPct);
    }
    cy.property("CC Cylinder-0005").setValue(c.posY || 0);
    cy.property("CC Cylinder-0009").setValue(c.tiltX !== undefined ? c.tiltX : 12);
    cy.property("CC Cylinder-0011").setValue(c.tiltZ !== undefined ? c.tiltZ : -8);
    cy.property("CC Cylinder-0013").setValue(renderMode);
    cy.property("CC Cylinder-0015").setValue(c.isBack ? 75 : 135);
    cy.property("CC Cylinder-0021").setValue(c.isBack ? 48 : 88);
    cy.property("CC Cylinder-0022").setValue(65);
    cy.property("CC Cylinder-0023").setValue(c.isBack ? 35 : 95);
    cy.property("CC Cylinder-0025").setValue(90);
    setEaseKey(cy.property("CC Cylinder-0010"), inT, c.rotY0 !== undefined ? c.rotY0 : 0, 33, 45);
    setEaseKey(cy.property("CC Cylinder-0010"), outT, c.rotY1 !== undefined ? c.rotY1 : 120, 45, 33);

    var gl = fx[off + 1];
    gl.property("ADBE Glo2-0002").setValue(c.isBack ? 48 : 42);
    gl.property("ADBE Glo2-0003").setValue(c.isBack ? 40 : 28);
    gl.property("ADBE Glo2-0004").setValue(c.isBack ? 0.75 : 1.05);
    return ly;
  }

  /**
   * Adds ADBE Echo Sakuga Phantom Trails strictly on an RGBA AI Roto sequence
   * (place directly BELOW the crisp hero Roto layer!).
   */
  function addRotoEchoLayer(comp, rotoSeqItem, name, inT, outT, cfg) {
    if (!rotoSeqItem) return null;
    var c = cfg || {};
    var ly = comp.layers.add(rotoSeqItem);
    ly.name = name;
    ly.blendingMode = BlendingMode.ADD;
    ly.motionBlur = true;
    var srcDur = Math.min(c.srcDur || rotoSeqItem.duration, rotoSeqItem.duration - 0.04);
    setCleanTimeRemap(ly, inT, 0.0, outT, srcDur, c.entryBoost || 1.18, c.exitBoost || 1.18);
    ly.property("ADBE Transform Group").property("ADBE Opacity").setValue(c.opacity !== undefined ? c.opacity : 62);

    var fx = safeAddEffects(ly, ["ADBE Echo", "ADBE Tint", "ADBE Glo2"]);
    var ec = fx[0];
    ec.property("ADBE Echo-0001").setValue(c.echoTime !== undefined ? c.echoTime : -0.028);
    ec.property("ADBE Echo-0002").setValue(c.numEchoes || 4);
    setNormalizedProp(ec.property("ADBE Echo-0003"), c.startIntensity !== undefined ? c.startIntensity : 0.76, true);
    setNormalizedProp(ec.property("ADBE Echo-0004"), c.decay !== undefined ? c.decay : 0.64, true);
    ec.property("ADBE Echo-0005").setValue(1); // Add

    var tn = fx[1];
    tn.property("ADBE Tint-0001").setValue([0, 0, 0, 1]);
    tn.property("ADBE Tint-0002").setValue(c.tintColor || [1.0, 0.14, 0.28, 1]);
    tn.property("ADBE Tint-0003").setValue(c.tintAmount !== undefined ? c.tintAmount : 95);

    var gl = fx[2];
    gl.property("ADBE Glo2-0002").setValue(38);
    gl.property("ADBE Glo2-0003").setValue(32);
    gl.property("ADBE Glo2-0004").setValue(1.1);
    return ly;
  }

  /**
   * Adds Live FFT Audio-Reactive Circular ADBE AudSpect Ring.
   * sideOptions: 1 = Side A (outward spikes ONLY -> keeps interior clean!), 3 = Side A & B.
   */
  function addPolarAudioSpectrum(comp, name, audioLayerIdx, inT, outT, cfg) {
    var c = cfg || {};
    var sol = comp.layers.addSolid([0, 0, 0], name, comp.width, comp.height, 1.0, comp.duration);
    sol.inPoint = inT; sol.outPoint = outT;
    sol.blendingMode = BlendingMode.ADD;

    var m = sol.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
    m.property("ADBE Mask Shape").setValue(buildCircleMaskShape(
      c.cx !== undefined ? c.cx : comp.width / 2,
      c.cy !== undefined ? c.cy : comp.height / 2,
      c.radius || 320
    ));

    var fx = safeAddEffects(sol, ["ADBE AudSpect", "ADBE Glo2"]);
    var asp = fx[0];
    asp.property("ADBE AudSpect-0001").setValue(audioLayerIdx);
    asp.property("ADBE AudSpect-0004").setValue(1); // Mask 1 circular path
    asp.property("ADBE AudSpect-0005").setValue(0);
    asp.property("ADBE AudSpect-0006").setValue(c.startFreq || 22);
    asp.property("ADBE AudSpect-0007").setValue(c.endFreq || 340);
    asp.property("ADBE AudSpect-0008").setValue(c.bands || 72);
    asp.property("ADBE AudSpect-0009").setValue(c.maxHeight || 480);
    asp.property("ADBE AudSpect-0010").setValue(c.audioDuration || 110);
    asp.property("ADBE AudSpect-0012").setValue(c.thickness || 5.0);
    setNormalizedProp(asp.property("ADBE AudSpect-0013"), c.softness !== undefined ? c.softness : 0.22, true);
    asp.property("ADBE AudSpect-0014").setValue(c.colIn || [1.0, 0.92, 0.94, 1]);
    asp.property("ADBE AudSpect-0015").setValue(c.colOut || [1.0, 0.12, 0.26, 1]);
    asp.property("ADBE AudSpect-0020").setValue(c.displayMode || 1); // 1 = Digital Bars
    asp.property("ADBE AudSpect-0021").setValue(c.sideOptions || 1); // 1 = Side A outward only!
    asp.property("ADBE AudSpect-0023").setValue(0); // Transparent alpha

    var gl = fx[1];
    gl.property("ADBE Glo2-0002").setValue(30);
    gl.property("ADBE Glo2-0003").setValue(36);
    gl.property("ADBE Glo2-0004").setValue(1.35);
    return sol;
  }

  /**
   * Adds Zero-G CC Mr. Mercury sleek jewel liquid-metal / arterial blood droplets.
   * Optional cfg.faceClearMask: { cx, cy, r, feather } adds an inverted feathered circle mask
   * so droplets frame a character's face instead of blobbing over their eyes!
   */
  function addZeroGMercury(comp, name, inT, outT, cfg) {
    var c = cfg || {};
    var sol = comp.layers.addSolid(c.colSolid || [0.75, 0.04, 0.12], name, comp.width, comp.height, 1.0, comp.duration);
    sol.inPoint = inT; sol.outPoint = outT;
    sol.blendingMode = BlendingMode.SCREEN;
    sol.property("ADBE Transform Group").property("ADBE Opacity").setValue(c.opacity !== undefined ? c.opacity : 76);

    if (c.faceClearMask) {
      var fm = sol.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
      fm.maskMode = MaskMode.SUBTRACT;
      fm.property("ADBE Mask Shape").setValue(buildCircleMaskShape(
        c.faceClearMask.cx, c.faceClearMask.cy, c.faceClearMask.r
      ));
      var fpx = c.faceClearMask.feather || 120;
      fm.property("ADBE Mask Feather").setValue([fpx, fpx]);
    }

    var fx = safeAddEffects(sol, ["CC Mr. Mercury", "ADBE Glo2"]);
    var mc = fx[0];
    mc.property("CC Mr. Mercury-0001").setValue(c.radX !== undefined ? c.radX : 28);
    mc.property("CC Mr. Mercury-0002").setValue(c.radY !== undefined ? c.radY : 16);
    mc.property("CC Mr. Mercury-0003").setValue(c.producer || [comp.width / 2, comp.height / 2]);
    mc.property("CC Mr. Mercury-0005").setValue(c.velocity !== undefined ? c.velocity : 1.4);
    mc.property("CC Mr. Mercury-0006").setValue(c.birthRate !== undefined ? c.birthRate : 0.9);
    mc.property("CC Mr. Mercury-0007").setValue(c.longevity !== undefined ? c.longevity : 1.6);
    mc.property("CC Mr. Mercury-0008").setValue(c.gravity !== undefined ? c.gravity : 0.0);
    mc.property("CC Mr. Mercury-0011").setValue(c.animMode || 1);
    mc.property("CC Mr. Mercury-0014").setValue(c.birthSize !== undefined ? c.birthSize : 0.07);
    mc.property("CC Mr. Mercury-0015").setValue(c.deathSize !== undefined ? c.deathSize : 0.17);
    mc.property("CC Mr. Mercury-0017").setValue(135);
    mc.property("CC Mr. Mercury-0018").setValue(c.colLight || [1.0, 0.25, 0.38, 1]);
    mc.property("CC Mr. Mercury-0025").setValue(110);
    mc.property("CC Mr. Mercury-0027").setValue(100);
    mc.property("CC Mr. Mercury-0029").setValue(100);

    var gl = fx[1];
    gl.property("ADBE Glo2-0002").setValue(52);
    gl.property("ADBE Glo2-0003").setValue(22);
    gl.property("ADBE Glo2-0004").setValue(0.75);
    return sol;
  }

  /**
   * Adds CC Particle World with ALL 6 wireframe guides (0051, 0052, 0053, 0055, 0060, 0061)
   * guaranteed ZEROED OUT, and pixel [px, py] automatically converted using comp.width for BOTH X & Y!
   */
  function addParticleWorldClean(comp, name, inT, outT, cfg) {
    var c = cfg || {};
    var w = comp.width;
    var h = comp.height;
    var px = c.pixelX !== undefined ? c.pixelX : w / 2;
    var py = c.pixelY !== undefined ? c.pixelY : h / 2;
    // CRITICAL AE MATH: CC Particle World normalizes BOTH X and Y by comp WIDTH (w)!
    var normX = (px - w / 2) / w;
    var normY = (py - h / 2) / w;

    var sol = comp.layers.addSolid([0, 0, 0], name, w, h, 1.0, comp.duration);
    sol.inPoint = inT; sol.outPoint = outT;
    sol.blendingMode = BlendingMode.ADD;

    var fx = safeAddEffects(sol, ["CC Particle World", "ADBE Glo2"]);
    var pw = fx[0];
    // Explicitly kill ALL 6 wireframe grid/axis/horizon/motion-path guides!
    pw.property("CC Particle World-0051").setValue(0);
    pw.property("CC Particle World-0052").setValue(0);
    pw.property("CC Particle World-0053").setValue(0);
    pw.property("CC Particle World-0055").setValue(0);
    pw.property("CC Particle World-0060").setValue(0);
    pw.property("CC Particle World-0061").setValue(0);

    pw.property("CC Particle World-0004").setValue(c.birthRate !== undefined ? c.birthRate : 5.5);
    pw.property("CC Particle World-0005").setValue(c.longevity !== undefined ? c.longevity : 0.85);
    pw.property("CC Particle World-0007").setValue(normX);
    pw.property("CC Particle World-0008").setValue(normY);
    pw.property("CC Particle World-0010").setValue(c.radX !== undefined ? c.radX : 0.024);
    pw.property("CC Particle World-0011").setValue(c.radY !== undefined ? c.radY : 0.016);
    pw.property("CC Particle World-0012").setValue(c.radZ !== undefined ? c.radZ : 0.020);
    pw.property("CC Particle World-0015").setValue(c.animMode || 1);
    pw.property("CC Particle World-0016").setValue(c.velocity !== undefined ? c.velocity : 0.38);
    pw.property("CC Particle World-0018").setValue(c.gravity !== undefined ? c.gravity : -0.32); // Negative = rising embers!
    pw.property("CC Particle World-0023").setValue(c.particleType || 2); // 2 = Faded Sphere
    pw.property("CC Particle World-0024").setValue(c.birthSize !== undefined ? c.birthSize : 0.022);
    pw.property("CC Particle World-0025").setValue(c.deathSize !== undefined ? c.deathSize : 0.004);
    pw.property("CC Particle World-0026").setValue(85);
    pw.property("CC Particle World-0027").setValue(95);
    pw.property("CC Particle World-0029").setValue(c.birthColor || [1.0, 0.86, 0.34, 1]);
    pw.property("CC Particle World-0030").setValue(c.deathColor || [1.0, 0.04, 0.14, 1]);

    var gl = fx[1];
    gl.property("ADBE Glo2-0002").setValue(35);
    gl.property("ADBE Glo2-0003").setValue(24);
    gl.property("ADBE Glo2-0004").setValue(1.1);
    return sol;
  }

  /**
   * 16-bit Safe Manga Ink Impact Frame (2-3 frames on heavy drop hits).
   * Uses normalized Blend With Original = 0.46 (NEVER 0.0) so frames NEVER collapse to pitch black!
   * IMPORTANT: Always position this Adjustment Layer BELOW Radial Blur / Solid White Flash layers!
   */
  function addSafeMangaImpact(comp, name, hitTime, cfg) {
    var c = cfg || {};
    var dur = c.duration || (2.0 / comp.frameRate);
    var adj = comp.layers.addSolid([1, 1, 1], name, comp.width, comp.height, 1.0, comp.duration);
    adj.adjustmentLayer = true;
    adj.inPoint = hitTime;
    adj.outPoint = hitTime + dur;

    var fx = safeAddEffects(adj, ["ADBE Find Edges", "ADBE Tint"]);
    var fe = fx[0];
    fe.property("ADBE Find Edges-0001").setValue(1); // Invert = white ink on dark anime!
    setNormalizedProp(fe.property("ADBE Find Edges-0002"), c.blendWithOrig !== undefined ? c.blendWithOrig : 0.46, true);

    var tn = fx[1];
    tn.property("ADBE Tint-0001").setValue(c.colBlack || [0.02, 0.01, 0.04, 1]);
    tn.property("ADBE Tint-0002").setValue(c.colWhite || [1.0, 0.88, 0.92, 1]);
    tn.property("ADBE Tint-0003").setValue(c.tintAmount !== undefined ? c.tintAmount : 85);
    return adj;
  }

  /**
   * Adds refractive CC Glass crystal pass driven by a hidden bump-map layer index.
   */
  function addGlassRefraction(comp, name, bumpLayerIdx, inT, outT, cfg) {
    var c = cfg || {};
    var adj = comp.layers.addSolid([1, 1, 1], name, comp.width, comp.height, 1.0, comp.duration);
    adj.adjustmentLayer = true;
    adj.inPoint = inT; adj.outPoint = outT;
    var fx = safeAddEffects(adj, ["CC Glass"]);
    var gl = fx[0];
    gl.property("CC Glass-0002").setValue(bumpLayerIdx);
    gl.property("CC Glass-0003").setValue(5); // Luminance
    gl.property("CC Glass-0004").setValue(c.softness !== undefined ? c.softness : 16);
    gl.property("CC Glass-0005").setValue(c.height !== undefined ? c.height : 46);
    gl.property("CC Glass-0006").setValue(c.displacement !== undefined ? c.displacement : 140);
    gl.property("CC Glass-0009").setValue(145);
    gl.property("CC Glass-0010").setValue(c.lightColor || [1.0, 0.24, 0.44, 1]);
    gl.property("CC Glass-0019").setValue(95);
    return adj;
  }

  /**
   * Creates a clean Whip-Zoom + Optics + Radial Fast Blur transition Adjustment Layer
   * ("out" ramps up cleanly into tCut; "in" bursts out of tCut and settles smoothly).
   */
  function addWhipZoomTransition(comp, name, mode, tStart, tEnd, cfg) {
    var c = cfg || {};
    var adj = comp.layers.addSolid([1, 1, 1], name, comp.width, comp.height, 1.0, comp.duration);
    adj.adjustmentLayer = true;
    adj.inPoint = tStart; adj.outPoint = tEnd;
    adj.motionBlur = true;

    var fx = safeAddEffects(adj, ["ADBE Tile", "ADBE Geometry2", "ADBE Optics Compensation", "CC Radial Fast Blur"]);
    fx[0].property("ADBE Tile-0004").setValue(240);
    fx[0].property("ADBE Tile-0005").setValue(240);
    fx[0].property("ADBE Tile-0006").setValue(1);

    var tr = fx[1];
    tr.property("ADBE Geometry2-0011").setValue(1);
    tr.property("ADBE Geometry2-0009").setValue(0);
    tr.property("ADBE Geometry2-0010").setValue(240);

    var opt = fx[2];
    opt.property("ADBE Optics Compensation-0002").setValue(1);

    var rf = fx[3];
    rf.property("CC Radial Fast Blur-0001").setValue([comp.width / 2, comp.height / 2]);
    rf.property("CC Radial Fast Blur-0003").setValue(1);

    var peakScale = c.peakScale || (mode === "out" ? 168 : 155);
    var peakFov = c.peakFov || (mode === "out" ? 72 : 64);
    var peakBlur = c.peakBlur || (mode === "out" ? 64 : 58);

    if (mode === "out") {
      setEaseKey(tr.property("ADBE Geometry2-0003"), tStart, 100, 33, 82);
      setEaseKey(tr.property("ADBE Geometry2-0003"), tEnd, peakScale, 16, 33);
      setEaseKey(opt.property("ADBE Optics Compensation-0001"), tStart, 0, 33, 80);
      setEaseKey(opt.property("ADBE Optics Compensation-0001"), tEnd, peakFov, 18, 33);
      setEaseKey(rf.property("CC Radial Fast Blur-0002"), tStart, 0, 33, 80);
      setEaseKey(rf.property("CC Radial Fast Blur-0002"), tEnd, peakBlur, 18, 33);
    } else {
      setEaseKey(tr.property("ADBE Geometry2-0003"), tStart, peakScale, 18, 18);
      setEaseKey(tr.property("ADBE Geometry2-0003"), tEnd, 100, 86, 33);
      setEaseKey(opt.property("ADBE Optics Compensation-0001"), tStart, peakFov, 18, 18);
      setEaseKey(opt.property("ADBE Optics Compensation-0001"), tEnd, 0, 86, 33);
      setEaseKey(rf.property("CC Radial Fast Blur-0002"), tStart, peakBlur, 20, 20);
      setEaseKey(rf.property("CC Radial Fast Blur-0002"), tEnd, 0, 86, 33);
    }
    return adj;
  }

  /**
   * Draws a razor-sharp anime Katana Trim-Paths energy slash (replaces tacky lightning!).
   */
  function addKatanaSlash(comp, name, tStart, tEnd, p0, p1, colRGB, strokeWidth) {
    var sh = comp.layers.addShape();
    sh.name = name;
    sh.inPoint = tStart; sh.outPoint = tEnd;
    sh.blendingMode = BlendingMode.ADD;
    sh.motionBlur = true;
    sh.property("ADBE Transform Group").property("ADBE Position").setValue([0, 0]);

    var g = sh.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
    var pathProp = g.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Group");
    var s = new Shape();
    s.vertices = [p0, p1];
    s.closed = false;
    pathProp.property("ADBE Vector Shape").setValue(s);

    var st = g.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Stroke");
    st.property("ADBE Vector Stroke Color").setValue([1, 1, 1, 1]);
    st.property("ADBE Vector Stroke Width").setValue(strokeWidth || 10);
    st.property("ADBE Vector Stroke Line Cap").setValue(2); // Round Cap

    var tm = g.property("ADBE Vectors Group").addProperty("ADBE Vector Filter - Trim");
    var mid = tStart + (tEnd - tStart) * 0.42;
    setEaseKey(tm.property("ADBE Vector Trim End"), tStart, 0, 33, 25);
    setEaseKey(tm.property("ADBE Vector Trim End"), mid, 100, 82, 33);
    setEaseKey(tm.property("ADBE Vector Trim Start"), tStart + (tEnd - tStart) * 0.18, 0, 33, 50);
    setEaseKey(tm.property("ADBE Vector Trim Start"), tEnd, 100, 75, 33);

    var fx = safeAddEffects(sh, ["ADBE Glo2"]);
    var gl = fx[0];
    gl.property("ADBE Glo2-0002").setValue(25);
    gl.property("ADBE Glo2-0003").setValue(36);
    gl.property("ADBE Glo2-0004").setValue(1.5);
    gl.property("ADBE Glo2-0007").setValue(2); // A & B Colors
    gl.property("ADBE Glo2-0012").setValue([1, 1, 1, 1]);
    gl.property("ADBE Glo2-0013").setValue(colRGB || [1.0, 0.12, 0.24, 1]);
    return sh;
  }

  // =========================================================================
  // 4. ENHANCED COMP INTEGRITY AUDIT (v2.0)
  // =========================================================================

  function auditCompIntegrity(comp, sampleTimes) {
    var times = sampleTimes || [0.5, 5.0, 10.0];
    var badTR = [], exprErrs = [], missingFootage = [], strayPWGuides = [];

    function walkExpr(grp, path) {
      for (var p = 1; p <= grp.numProperties; p++) {
        var pr = grp.property(p);
        if (pr instanceof PropertyGroup || pr instanceof MaskPropertyGroup) {
          walkExpr(pr, path + " > " + pr.name);
        } else if (pr.canSetExpression && pr.expressionEnabled && pr.expression !== "") {
          for (var ti = 0; ti < times.length; ti++) {
            try { pr.valueAtTime(Math.min(comp.duration - 0.02, times[ti]), false); }
            catch (e) { exprErrs.push(path + ": " + String(e)); }
          }
          if (pr.expressionError) exprErrs.push(path + ": " + pr.expressionError);
        }
      }
    }

    var pwGuideIds = [
      "CC Particle World-0051", "CC Particle World-0052", "CC Particle World-0053",
      "CC Particle World-0055", "CC Particle World-0060", "CC Particle World-0061"
    ];

    for (var l = 1; l <= comp.numLayers; l++) {
      var ly = comp.layer(l);
      walkExpr(ly, ly.name);

      if (ly.source && ly.source instanceof FootageItem && ly.source.footageMissing) {
        missingFootage.push(ly.name);
      }

      var tr = ly.property("ADBE Time Remapping");
      if (ly.timeRemapEnabled && tr) {
        var prev = -1;
        for (var k = 1; k <= tr.numKeys; k++) {
          var v = tr.keyValue(k);
          if (v < prev) badTR.push({ layer: ly.name, key: k, t: tr.keyTime(k), v: v });
          prev = v;
        }
      }

      var par = ly.property("ADBE Effect Parade");
      if (par) {
        for (var e = 1; e <= par.numProperties; e++) {
          var fx = par.property(e);
          if (fx.matchName === "CC Particle World") {
            for (var g = 0; g < pwGuideIds.length; g++) {
              var gp = fx.property(pwGuideIds[g]);
              if (gp && gp.value !== 0) {
                strayPWGuides.push({ layer: ly.name, prop: pwGuideIds[g], val: gp.value });
              }
            }
          }
        }
      }
    }

    return {
      ok: badTR.length === 0 && exprErrs.length === 0 && missingFootage.length === 0 && strayPWGuides.length === 0,
      badTimeRemap: badTR,
      expressionErrors: exprErrs,
      missingFootage: missingFootage,
      strayParticleWorldGuides: strayPWGuides
    };
  }

  return {
    // v1.0 Core
    layerByName: layerByName,
    findProp: findProp,
    clearKeys: clearKeys,
    setEaseKey: setEaseKey,
    setCleanTimeRemap: setCleanTimeRemap,
    build1DFlow: build1DFlow,
    buildWhipPan: buildWhipPan,
    centerAnchor: centerAnchor,
    addGradVeil: addGradVeil,
    build4PointStarShape: build4PointStarShape,
    auditCompIntegrity: auditCompIntegrity,
    // v2.0 Extreme VFX & AE 2026 Safety
    safeAddEffects: safeAddEffects,
    setNormalizedProp: setNormalizedProp,
    setSpatialKeySafe: setSpatialKeySafe,
    parentBeforeRotate: parentBeforeRotate,
    buildCircleMaskShape: buildCircleMaskShape,
    buildDepth1080Precomp: buildDepth1080Precomp,
    buildCylinderStripComp: buildCylinderStripComp,
    addCylinderPass: addCylinderPass,
    addRotoEchoLayer: addRotoEchoLayer,
    addPolarAudioSpectrum: addPolarAudioSpectrum,
    addZeroGMercury: addZeroGMercury,
    addParticleWorldClean: addParticleWorldClean,
    addSafeMangaImpact: addSafeMangaImpact,
    addGlassRefraction: addGlassRefraction,
    addWhipZoomTransition: addWhipZoomTransition,
    addKatanaSlash: addKatanaSlash
  };
})();
