/**
 * AetherFlow-AMV — Production ExtendScript (ES3) Helper Library for Adobe After Effects 2026 (26.0+)
 *
 * Battle-tested patterns for:
 *  - Monotonic Peak-At-Cut Exponential Speed Graphs with 3-frame overscan (zero teleport ghosting in 240 deg MB)
 *  - Clean 2-key Twixtor-style Time Remapping (purges AE stray default end keys automatically)
 *  - Spatial Whip-Pan builder handling TwoD_SPATIAL & ThreeD_SPATIAL tangents + unsigned spatial speed
 *  - Exact visual bounding-box anchor centering via sourceRectAtTime()
 *  - Procedural 4-point anime celestial star shapes & feathered readability veils
 *  - Full expression + Time-Remap monotonic integrity audit
 *
 * Note: Strictly ES3 (var / function only). Do NOT call app.beginUndoGroup inside aftereffects-mcp-imt eval.run.
 */

var AetherFlow = (function () {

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

  function auditCompIntegrity(comp, sampleTimes) {
    var times = sampleTimes || [0.5, 5.0, 10.0];
    var badTR = [], exprErrs = [];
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
    for (var l = 1; l <= comp.numLayers; l++) {
      var ly = comp.layer(l);
      walkExpr(ly, ly.name);
      var tr = ly.property("ADBE Time Remapping");
      if (ly.timeRemapEnabled && tr) {
        var prev = -1;
        for (var k = 1; k <= tr.numKeys; k++) {
          var v = tr.keyValue(k);
          if (v < prev) badTR.push({ layer: ly.name, key: k, t: tr.keyTime(k), v: v });
          prev = v;
        }
      }
    }
    return { ok: badTR.length === 0 && exprErrs.length === 0, badTimeRemap: badTR, expressionErrors: exprErrs };
  }

  return {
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
    auditCompIntegrity: auditCompIntegrity
  };
})();
