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
    var ch = []; for (var c = 0; c < buf.numberOfChannels; c++) ch.push(buf.getChannelData(c));
    return K.voicePCM(ch, buf.sampleRate);
  };
  /* ch = array of Float32Array channels. Returns talking segments (segs) plus extra start points (ons) found
     INSIDE continuous talk: short real pauses and voice changes (pitch jump, e.g. man -> woman), with a pitch track (pt)
     so align() can tell which way the voice changed. All on the phone, no server. */
  K.voicePCM = function (ch, sr) {
    var n = ch[0].length, hop = Math.round(sr * 0.02), F = Math.floor(n / hop), env = new Float32Array(F), nc = ch.length;
    for (var f = 0; f < F; f++) {
      var s = 0, o = f * hop;
      for (var i = 0; i < hop; i++) { var v = 0; for (var c = 0; c < nc; c++) v += ch[c][o + i]; v /= nc; s += v * v; }
      env[f] = Math.sqrt(s / hop);
    }
    var srt = Array.from(env).sort(function (a, b) { return a - b; });
    var floor = srt[Math.floor(F * 0.15)] || 0, peak = srt[Math.floor(F * 0.98)] || 0;
    if (peak < 1e-4) return { segs: [], ons: [], active: 0, dur: n / sr };
    var thr = Math.max(floor * 2.5, floor + (peak - floor) * 0.12), segs = [], on = -1, quiet = 0, act = 0;
    for (f = 0; f < F; f++) {
      var hot = env[f] > thr; if (hot) act++;
      if (hot) { if (on < 0) on = f; quiet = 0; }
      else if (on >= 0 && ++quiet > 12) { var e = f - quiet; if ((e - on) * 0.02 >= 0.15) segs.push({ s: on * 0.02, e: e * 0.02 + 0.02 }); on = -1; quiet = 0; }
    }
    if (on >= 0) segs.push({ s: on * 0.02, e: F * 0.02 });
    var out = { segs: segs, ons: [], active: act / F, dur: n / sr };
    try { extra(out, ch, sr, env, thr, F); } catch (e) { out.ons = []; }
    return out;
  };
  /* pitch every 20 ms (8 kHz copy, autocorrelation 70-400 Hz), only where someone talks; 0 = no clear voice */
  function pitchTrack(ch, sr, env, thr, F) {
    var k = sr / 8000, n8 = Math.floor(ch[0].length / k), x = new Float32Array(n8), nc = ch.length, cap = Math.min(F, 50 * 240);
    for (var i = 0; i < n8; i++) { var a = Math.floor(i * k), b = Math.max(a + 1, Math.floor((i + 1) * k)), s = 0; for (var j = a; j < b; j++) for (var c = 0; c < nc; c++) s += ch[c][j]; x[i] = s / ((b - a) * nc); }
    var P = new Float32Array(F), N = 320, lo = 20, hi = 114;
    for (var f = 0; f < cap; f++) {
      if (!(env[f] > thr * 0.6)) continue;
      var o = f * 160; if (o + N + hi >= n8) break;
      var m = 0; for (i = 0; i < N; i++) m += x[o + i]; m /= N;
      var e0 = 0; for (i = 0; i < N; i++) { var d = x[o + i] - m; e0 += d * d; } if (e0 < 1e-6) continue;
      var best = 0, bl = 0;
      for (var l = lo; l < hi; l++) {
        var mb = 0; for (i = 0; i < N; i++) mb += x[o + l + i]; mb /= N;
        var cr = 0, eb = 0; for (i = 0; i < N; i++) { var p = x[o + i] - m, q = x[o + l + i] - mb; cr += p * q; eb += q * q; }
        var r = cr / Math.sqrt(e0 * eb + 1e-12); if (r > best) { best = r; bl = l; }
      }
      if (best > 0.6) P[f] = 8000 / bl;
    }
    return P;
  }
  function med(P, a, b) { var v = []; for (var i = Math.max(0, a); i < Math.min(P.length, b); i++) if (P[i] > 0) v.push(P[i]); if (v.length < 8) return 0; v.sort(function (p, q) { return p - q; }); return v[v.length >> 1]; }
  /* log pitch change across frame f: median of the 0.5 s after / the 0.5 s before (0 = not enough voice) */
  function pjump(P, f) { var b = med(P, f - 25, f), a = med(P, f, f + 25); return a && b ? Math.log(a / b) : 0; }
  K.pjump = function (vad, t) { return vad && vad.pt ? pjump(vad.pt, Math.round(t / 0.02)) : 0; };
  function extra(out, ch, sr, env, thr, F) {
    var P = pitchTrack(ch, sr, env, thr, F), ons = [], f, segs = out.segs;
    out.pt = P;
    var inSeg = function (fr) { var t = fr * 0.02; return segs.some(function (g) { return t > g.s + 0.2 && t < g.e - 0.2; }); };
    /* a) short real pauses inside talk (>= 60 ms clearly quiet): a new person usually starts right after one */
    var pz = [];
    for (f = 0; f < F; f++) {
      if (!(env[f] < thr * 0.35) || !inSeg(f)) continue;
      var g = f; while (g < F && env[g] < thr * 0.35) g++;
      if (g - f >= 3) { var u = g; while (u < F && env[u] < thr) u++; if (u < F && u - g < 8) pz.push(u * 0.02); }
      f = g;
    }
    /* b) the voice changes (pitch jumps up or down and stays) = often a different person. Its start is moved
       back to a short pause just before it (pitch windows see the change a little late) */
    var J = new Float32Array(F); for (f = 25; f < F - 25; f++) if (P[f] > 0 || P[f - 1] > 0) J[f] = pjump(P, f);
    for (f = 25; f < F - 25; f++) {
      var a = Math.abs(J[f]); if (a < 0.3 || !inSeg(f)) continue;
      var isMax = true; for (var d = -25; d <= 25 && isMax; d++) if (d && Math.abs(J[f + d]) > a + 1e-6 && Math.sign(J[f + d]) === Math.sign(J[f])) isMax = false;
      if (!isMax) continue;
      /* exact switch point: where the frames before sound like the old voice and after like the new one */
      var mb = Math.log(med(P, f - 25, f)), ma = Math.log(med(P, f, f + 25)), bk = f, bs = -1;
      for (var k = f - 20; k <= f + 20; k++) {
        var sc = 0;
        for (var q = f - 25; q < f + 25; q++) if (P[q] > 0) { var lp = Math.log(P[q]), nearA = Math.abs(lp - ma) < Math.abs(lp - mb); if (q < k ? !nearA : nearA) sc++; }
        if (sc > bs) { bs = sc; bk = k; }
      }
      var s0 = bk; while (s0 < bk + 10 && !(P[s0] > 0)) s0++;
      var t = s0 * 0.02, pb = null; pz.forEach(function (q) { if (q >= t - 0.45 && q <= t + 0.1) pb = pb == null ? q : Math.min(pb, q); });
      var sg = J[f] > 0 ? 1 : -1;
      ons.push({ t: pb != null ? pb : t, k: "voice", dir: sg });
      var f2 = f; while (f2 < F - 26 && f2 < f + 50 && J[f2] * sg >= 0.3) f2++; f = Math.max(f + 12, f2);
    }
    out.ons = ons;
  }

  /* ---------- 2. align lines to real speech ---------- */
  K.align = function (lines, vad, dur, outro) {
    var L = lines.map(function (x) { return Object.assign({}, x, { s0: x.start, e0: x.end }); });
    var ok = vad && vad.segs && vad.segs.length && vad.active < 0.85;
    var on = ok ? vad.segs.map(function (g) { return g.s; }) : [], vc = ok ? vad.ons || [] : [];
    var stop = outro > 1 ? Math.min(dur, outro) : dur, prev = -1;
    L.forEach(function (x, i) {
      /* nearest real start (after a pause) to the AI's time. When the AI says the speaker changes here
         (man <-> woman), the point where the voice really goes up (to a woman) or down (to a man) also counts:
         continuous talk has no pause between two people, so the pause check alone misses them */
      var px = L[i - 1], want = px && x.g && px.g && x.g !== px.g ? (x.g === "f" ? 1 : -1) : 0, best = null, bd = 1.2;
      /* a voice change just after a pause is the same start: keep the pause */
      var cs = on.concat(want ? vc.filter(function (c) { return c.dir === want && !on.some(function (g) { return c.t >= g && c.t - g < 0.7; }); }).map(function (c) { return c.t; }) : []);
      cs.forEach(function (t) { var d = Math.abs(t - x.s0); if (d < bd && t > prev + 0.25 && t < stop) { bd = d; best = t; } });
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
