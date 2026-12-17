/* KolabKu sync engine: runs on the user's phone, no server cost.
   1. voice(): finds when people really talk in the original audio (timing check)
   2. align(): snaps each slang line to the actor's real start + gives each line a time window
   3. faces(): spots faces at each line (MediaPipe, in the browser)
   4. bubble(): speech bubble beside the speaker, in empty space, never over faces
   5. cut(): picks the best moments for a 15 / 30 / 60 second version */
(function () {
  var K = {};

  /* ---------- 1. voice activity ---------- */
  K.voice = async function (file) {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    var ctx = new AC(), buf;
    try { buf = await ctx.decodeAudioData(await file.arrayBuffer()); } catch (e) { try { ctx.close(); } catch (x) {} return null; }
    try { ctx.close(); } catch (x) {}
    var sr = buf.sampleRate, n = buf.length, hop = Math.round(sr * 0.02), F = Math.floor(n / hop), env = new Float32Array(F);
    var ch = []; for (var c = 0; c < buf.numberOfChannels; c++) ch.push(buf.getChannelData(c));
    for (var f = 0; f < F; f++) {
      var s = 0, o = f * hop;
      for (var i = 0; i < hop; i++) { var v = 0; for (c = 0; c < ch.length; c++) v += ch[c][o + i]; v /= ch.length; s += v * v; }
      env[f] = Math.sqrt(s / hop);
    }
    var srt = Array.from(env).sort(function (a, b) { return a - b; });
    var floor = srt[Math.floor(F * 0.15)] || 0, peak = srt[Math.floor(F * 0.98)] || 0;
    if (peak < 1e-4) return { segs: [], active: 0, dur: n / sr };
    var thr = Math.max(floor * 2.5, floor + (peak - floor) * 0.12), segs = [], on = -1, quiet = 0, act = 0;
    for (f = 0; f < F; f++) {
      var hot = env[f] > thr; if (hot) act++;
      if (hot) { if (on < 0) on = f; quiet = 0; }
      else if (on >= 0 && ++quiet > 12) { var e = f - quiet; if ((e - on) * 0.02 >= 0.15) segs.push({ s: on * 0.02, e: e * 0.02 + 0.02 }); on = -1; quiet = 0; }
    }
    if (on >= 0) segs.push({ s: on * 0.02, e: F * 0.02 });
    return { segs: segs, active: act / F, dur: n / sr };
  };

  /* ---------- 2. align lines to real speech ---------- */
  K.align = function (lines, vad, dur, outro) {
    var L = lines.map(function (x) { return Object.assign({}, x, { s0: x.start, e0: x.end }); });
    var ok = vad && vad.segs && vad.segs.length && vad.active < 0.85;
    var on = ok ? vad.segs.map(function (g) { return g.s; }) : [];
    var stop = outro > 1 ? Math.min(dur, outro) : dur, prev = -1;
    L.forEach(function (x) {
      var best = null, bd = 1.2;
      on.forEach(function (t) { var d = Math.abs(t - x.s0); if (d < bd && t > prev + 0.25 && t >= x.s0 - 0.3 && t < stop) { bd = d; best = t; } });
      x.start = best != null ? best : Math.max(x.s0, prev + 0.25);
      x.synced = best != null; prev = x.start;
    });
    L.forEach(function (x, i) {
      var nx = L[i + 1], cap = Math.min(stop, nx ? nx.start - 0.05 : dur), se = null;
      /* voice window = where the actor's mouth is actually talking (VAD), never the AI's guessed length */
      if (ok) vad.segs.forEach(function (g) { if (g.s >= x.start - 0.05 && g.s < cap && g.s < x.e0 + 0.4) se = Math.max(se || 0, Math.min(cap, g.e)); });
      if (se == null) se = Math.min(cap, x.start + Math.max(0.6, x.e0 - x.s0));
      x.speechEnd = se;
      x.end = Math.max(x.start + 0.6, Math.min(cap, se + 0.15));
      x.win = Math.max(0.6, Math.min(cap, se + 0.3) - x.start);
    });
    return L;
  };

  /* ---------- speed up a voice WITHOUT changing its pitch (WSOLA) ---------- */
  K.stretch = function (ctx, buf, rate) {
    if (!buf || !(rate > 1.02 || rate < 0.98)) return buf; /* 17 Dec 2026: also slows a short line so it fills the actor's talking time */
    var N = 1024, Hs = 512, Ha = Hs * rate, tol = 200, x = buf.getChannelData(0), n = x.length;
    var outLen = Math.floor(n / rate) + N, y = new Float32Array(outLen), w = new Float32Array(N);
    for (var i = 0; i < N; i++) w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
    var prev = 0, k = 0;
    for (var o = 0; o + N < outLen; o += Hs, k++) {
      var a = Math.round(k * Ha), best = a;
      if (k > 0) {
        var nat = prev + Hs, bc = -Infinity;
        for (var d = -tol; d <= tol; d += 4) {
          var p = a + d; if (p < 0 || p + N > n) continue; var c = 0;
          for (var j = 0; j < N; j += 4) c += x[p + j] * x[nat + j];
          if (c > bc) { bc = c; best = p; }
        }
      }
      if (best + N > n) break;
      for (var j2 = 0; j2 < N; j2++) y[o + j2] += x[best + j2] * w[j2];
      prev = best;
    }
    var len = Math.max(1, Math.min(outLen, Math.floor(n / rate))), b = ctx.createBuffer(1, len, buf.sampleRate);
    b.getChannelData(0).set(y.subarray(0, len)); return b;
  };

  /* ---------- 3. faces ---------- */
  var DET = null;
  async function detector() {
    if (DET) return DET;
    var V = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0";
    var m = await import(V + "/vision_bundle.mjs");
    var fs = await m.FilesetResolver.forVisionTasks(V + "/wasm");
    DET = await m.FaceDetector.createFromOptions(fs, { baseOptions: { modelAssetPath: "/kolabku/models/face.tflite" }, runningMode: "IMAGE", minDetectionConfidence: 0.5 });
    return DET;
  }
  K.faces = async function (url, times) {
    var d = await detector(), v = document.createElement("video");
    v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = url;
    await new Promise(function (r) { v.onloadeddata = r; v.onerror = r; setTimeout(r, 8000); });
    var W = v.videoWidth, H = v.videoHeight; if (!W) return [];
    var k = Math.min(1, 640 / Math.max(W, H)), c = document.createElement("canvas"); c.width = Math.round(W * k); c.height = Math.round(H * k);
    var g = c.getContext("2d"), out = [];
    for (var i = 0; i < times.length; i++) {
      var t = times[i];
      v.currentTime = Math.max(0, Math.min((v.duration || t) - 0.05, t));
      await new Promise(function (r) { var f = function () { v.removeEventListener("seeked", f); r(); }; v.addEventListener("seeked", f); setTimeout(r, 2500); });
      g.drawImage(v, 0, 0, c.width, c.height);
      var res; try { res = d.detect(c); } catch (e) { res = { detections: [] }; }
      var fc = (res.detections || []).map(function (x) { var b = x.boundingBox; return { x: b.originX / c.width, y: b.originY / c.height, w: b.width / c.width, h: b.height / c.height }; })
        .filter(function (b) { return b.w > 0.04 && b.y + b.h / 2 > 0.16; }); // skip tiny faces and the title band
      out.push({ t: t, faces: fc });
    }
    v.removeAttribute("src"); v.load();
    return out;
  };
  /* speaker face for a line: nearest scan, then nearest to the AI's speaker position (sx), else gender side, else biggest */
  K.speaker = function (scans, line) {
    if (!scans || !scans.length) return null;
    var mid = (line.start + line.end) / 2, sc = null, bd = 9;
    scans.forEach(function (s) { var d = s.t < line.start ? line.start - s.t : s.t > line.end ? s.t - line.end : Math.abs(s.t - mid) * 0.01; if (s.faces.length && d < bd) { bd = d; sc = s; } });
    if (!sc || bd > 1.5 || !sc.faces.length) return null;
    var F = sc.faces.slice();
    if (F.length === 1) return { face: F[0], all: F };
    if (line.sx != null && line.sx >= 0) { F.sort(function (a, b) { return Math.abs(a.x + a.w / 2 - line.sx) - Math.abs(b.x + b.w / 2 - line.sx); }); return { face: F[0], all: sc.faces }; }
    F.sort(function (a, b) { return b.w * b.h - a.w * a.h; });
    return { face: F[0], all: sc.faces };
  };

  /* ---------- 4. speech bubble ---------- */
  function rr(cx, x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }
  K.bubble = function (cx, R, W, H, text, spk, t, wrap, fnt) {
    var f = spk.face, map = function (b) { return { x: R.x + b.x * R.w, y: R.y + b.y * R.h, w: b.w * R.w, h: b.h * R.h }; };
    var fb = map(f), all = spk.all.map(map);
    var mouth = { x: fb.x + fb.w / 2, y: fb.y + fb.h * 0.78 };
    cx.font = fnt(800, 40, text);
    var lines = wrap(cx, text, W * 0.5), tw = 0; lines.forEach(function (l) { tw = Math.max(tw, cx.measureText(l).width); });
    var bw = tw + 48, bh = lines.length * 48 + 30, gap = 26;
    var cands = [
      { x: fb.x - bw - gap, y: fb.y - bh * 0.4 }, { x: fb.x + fb.w + gap, y: fb.y - bh * 0.4 },
      { x: fb.x - bw * 0.7, y: fb.y - bh - gap }, { x: fb.x + fb.w - bw * 0.3, y: fb.y - bh - gap },
      { x: mouth.x - bw / 2, y: fb.y - bh - gap }, { x: fb.x - bw - gap, y: fb.y + fb.h * 0.5 }, { x: fb.x + fb.w + gap, y: fb.y + fb.h * 0.5 }
    ];
    var best = null, bc = 1e18;
    cands.forEach(function (c) {
      var x = Math.max(14, Math.min(W - bw - 14, c.x)), y = Math.max(H * 0.2, Math.min(H * 0.86 - bh, c.y)), cost = 0;
      all.forEach(function (a) { var ox = Math.max(0, Math.min(x + bw, a.x + a.w * 1.1) - Math.max(x, a.x - a.w * 0.1)), oy = Math.max(0, Math.min(y + bh, a.y + a.h * 1.15) - Math.max(y, a.y - a.h * 0.15)); cost += ox * oy * 50; });
      cost += Math.abs(x - c.x) * 3 + Math.abs(y - c.y) * 3;
      cost += Math.hypot(x + bw / 2 - mouth.x, y + bh / 2 - mouth.y);
      if (cost < bc) { bc = cost; best = { x: x, y: y }; }
    });
    var x = best.x, y = best.y, pop = Math.min(1, t * 7), cxm = x + bw / 2, cym = y + bh / 2;
    cx.save(); cx.translate(cxm, cym); cx.scale(0.85 + 0.15 * pop, 0.85 + 0.15 * pop); cx.translate(-cxm, -cym);
    // tail toward the mouth
    var bx = Math.max(x + 24, Math.min(x + bw - 24, mouth.x)), by = mouth.y > y + bh ? y + bh : y, ex = bx + (mouth.x - bx) * 0.55, ey = by + (mouth.y - by) * 0.55;
    if (mouth.x < x || mouth.x > x + bw) { bx = mouth.x < x ? x : x + bw; by = Math.max(y + 20, Math.min(y + bh - 20, mouth.y)); ex = bx + (mouth.x - bx) * 0.5; ey = by + (mouth.y - by) * 0.5; }
    var hz = Math.abs(ex - bx) > Math.abs(ey - by);
    cx.lineWidth = 5; cx.strokeStyle = "#111"; cx.fillStyle = "#fff";
    cx.beginPath(); if (hz) { cx.moveTo(bx, by - 14); cx.lineTo(ex, ey); cx.lineTo(bx, by + 14); } else { cx.moveTo(bx - 14, by); cx.lineTo(ex, ey); cx.lineTo(bx + 14, by); }
    cx.closePath(); cx.fill(); cx.stroke();
    rr(cx, x, y, bw, bh, 26); cx.fill(); cx.stroke();
    cx.beginPath(); if (hz) { cx.moveTo(bx, by - 11); cx.lineTo(bx, by + 11); } else { cx.moveTo(bx - 11, by); cx.lineTo(bx + 11, by); } cx.lineWidth = 7; cx.strokeStyle = "#fff"; cx.stroke();
    cx.fillStyle = "#111"; cx.textAlign = "center"; cx.textBaseline = "middle";
    lines.forEach(function (l, i) { cx.fillText(l, x + bw / 2, y + 15 + 24 + i * 48); });
    cx.restore();
  };

  /* ---------- 5. auto-cut to a target length ---------- */
  K.cut = function (keep, moments, target, dur) {
    var tot = function (a) { return a.reduce(function (s, x) { return s + x.end - x.start; }, 0); };
    if (!target || tot(keep) <= target) return keep;
    var inKeep = function (m) { var r = []; keep.forEach(function (k) { var s = Math.max(k.start, m.start), e = Math.min(k.end, m.end); if (e - s >= 0.4) r.push({ start: s, end: e, score: m.score }); }); return r; };
    var M = []; (moments || []).forEach(function (m) { M = M.concat(inKeep({ start: +m.start || 0, end: Math.min(dur, +m.end || 0), score: +m.score || 0 })); });
    if (!M.length) { var out = [], left = target; keep.forEach(function (k) { if (left <= 0.4) return; var e = Math.min(k.end, k.start + left); out.push({ start: k.start, end: e }); left -= e - k.start; }); return out; }
    var first = M.slice().sort(function (a, b) { return a.start - b.start; })[0];
    M.sort(function (a, b) { return b.score - a.score; });
    var pick = [], used = 0;
    if (first.end - first.start <= target * 0.45) { pick.push(first); used = first.end - first.start; M = M.filter(function (m) { return m !== first; }); } // always keep the opening hook
    // the best moment (punchline) always comes with the beat right before it (its setup)
    var byTime = M.slice().sort(function (a, b) { return a.start - b.start; }), top = M[0], ti = byTime.indexOf(top), setup = ti > 0 ? byTime[ti - 1] : null;
    [top, setup].forEach(function (m) { if (m && pick.indexOf(m) < 0) { var d = m.end - m.start; if (used + d <= target + 0.3) { pick.push(m); used += d; } } });
    M.forEach(function (m) { if (pick.indexOf(m) >= 0) return; var d = m.end - m.start; if (used + d <= target + 0.3) { pick.push(m); used += d; } });
    if (!pick.length) pick = [{ start: M[0].start, end: M[0].start + target }];
    pick.sort(function (a, b) { return a.start - b.start; });
    var merged = []; pick.forEach(function (x) { var l = merged[merged.length - 1]; if (l && x.start <= l.end + 0.15) l.end = Math.max(l.end, x.end); else merged.push({ start: x.start, end: x.end }); });
    return merged;
  };

  window.KKS = K;
})();
