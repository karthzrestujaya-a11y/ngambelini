/* KolabKu "All sizes + Download all" (25 Dec 2026).
   Runs on the phone: takes the finished 9:16 video and records square (1:1) and wide (16:9)
   copies in one play-through, using a blurred copy of the video as the background.
   Adds itself under every finished video (slang video #rOut, photo video #pOut, slideshow #slOut). */
(function () {
  "use strict";
  var SIZES = [
    { k: "916", label: "Portrait 9:16", w: 0, h: 0 },
    { k: "11", label: "Square 1:1", w: 720, h: 720 },
    { k: "169", label: "Wide 16:9", w: 1280, h: 720 }
  ];
  function pickMime() {
    var c = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
    for (var i = 0; i < c.length; i++) { try { if (window.MediaRecorder && MediaRecorder.isTypeSupported(c[i])) return c[i]; } catch (e) {} }
    return "";
  }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function css() {
    if (document.getElementById("kkAsCss")) return;
    var s = el("style"); s.id = "kkAsCss";
    s.textContent =
      ".kkAs{margin:14px 0 4px;padding:12px;border:1px solid #f1d3dc;border-radius:14px;background:#fff}" +
      ".kkAs h4{margin:0 0 4px;font-size:15px}.kkAs p{margin:0 0 10px;font-size:13px;color:#6b6478}" +
      ".kkAs .kkAsGo,.kkAs .kkAsAll{display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;border:0;border-radius:12px;background:#E0335F;color:#fff;font-family:inherit;font-weight:600;font-size:15px;cursor:pointer}" +
      ".kkAs .kkAsGo[disabled]{opacity:.6}" +
      ".kkAs .kkAsBar{height:6px;border-radius:3px;background:#f6e3e9;overflow:hidden;margin:10px 0 4px}.kkAs .kkAsBar i{display:block;height:100%;width:0;background:#E0335F;transition:width .3s}" +
      ".kkAs .kkAsRow{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0}" +
      ".kkAs .kkAsRow a{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:56px;border:1px solid #e9dfe4;border-radius:12px;color:#1E1B2E;text-decoration:none;font-size:12px;padding:6px;text-align:center}" +
      ".kkAs .kkAsRow a b{display:block;margin:0 auto 4px;border:2px solid #E0335F;border-radius:3px}" +
      ".kkAs .kkAsErr{color:#b3261e}";
    document.head.appendChild(s);
  }
  function T(t) { try { if (window.kkTr) return window.kkTr(t); } catch (e) {} return t; }

  async function makeSizes(src, onPct) {
    var mime = pickMime();
    if (!mime || !HTMLCanvasElement.prototype.captureStream) throw new Error("no recorder");
    var v = document.createElement("video");
    if (!/^blob:|^data:/.test(src)) v.crossOrigin = "anonymous";
    v.src = src; v.playsInline = true; v.setAttribute("playsinline", ""); v.preload = "auto";
    v.style.cssText = "position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0";
    document.body.appendChild(v);
    await new Promise(function (res, rej) { v.onloadedmetadata = res; v.onerror = function () { rej(new Error("load")); }; setTimeout(function () { rej(new Error("load timeout")); }, 20000); });
    var dur = v.duration || 0;
    // sound: video -> Web Audio -> recorder only (not the speaker)
    var AC = window.AudioContext || window.webkitAudioContext, ac = null, dest = null;
    try { ac = new AC(); var srcN = ac.createMediaElementSource(v); dest = ac.createMediaStreamDestination(); srcN.connect(dest); } catch (e) { ac = null; dest = null; }
    var tiny = document.createElement("canvas"); tiny.width = 20; tiny.height = 20; var tx = tiny.getContext("2d");
    var small = document.createElement("canvas"); small.width = 160; small.height = 160; var sx = small.getContext("2d"); sx.imageSmoothingEnabled = true; sx.imageSmoothingQuality = "high";
    var jobs = SIZES.slice(1).map(function (s) {
      var c = document.createElement("canvas"); c.width = s.w; c.height = s.h;
      var x = c.getContext("2d"); x.imageSmoothingEnabled = true; x.fillStyle = "#000"; x.fillRect(0, 0, s.w, s.h);
      var st = c.captureStream(30);
      if (dest) dest.stream.getAudioTracks().forEach(function (t) { st.addTrack(t); });
      var rec = new MediaRecorder(st, { mimeType: mime, videoBitsPerSecond: 3500000 });
      var chunks = []; rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      return { s: s, c: c, x: x, rec: rec, chunks: chunks };
    });
    function draw() {
      var vw = v.videoWidth || 720, vh = v.videoHeight || 1280;
      // tiny copy for the blurred background
      var bs = Math.max(tiny.width / vw, tiny.height / vh);
      tx.drawImage(v, (tiny.width - vw * bs) / 2, (tiny.height - vh * bs) / 2, vw * bs, vh * bs);
      sx.drawImage(tiny, 0, 0, small.width, small.height);
      jobs.forEach(function (j) {
        var W = j.s.w, H = j.s.h, x = j.x;
        x.drawImage(small, 0, 0, W, H);
        x.fillStyle = "rgba(0,0,0,.35)"; x.fillRect(0, 0, W, H);
        var k = Math.min(W / vw, H / vh), dw = vw * k, dh = vh * k;
        x.drawImage(v, (W - dw) / 2, (H - dh) / 2, dw, dh);
      });
    }
    v.currentTime = 0;
    await new Promise(function (r) { if (v.readyState >= 2) r(); else v.oncanplay = r; });
    await new Promise(function (r) { var d = false; function f() { if (d) return; d = true; r(); } v.addEventListener("seeked", f, { once: true }); setTimeout(f, 800); });
    // paint the first picture a few times before recording, so the copies never start on a black frame
    for (var wi = 0; wi < 4; wi++) { draw(); await new Promise(function (r) { requestAnimationFrame(r); }); }
    jobs.forEach(function (j) { j.rec.start(1000); });
    for (var wj = 0; wj < 3; wj++) { draw(); await new Promise(function (r) { requestAnimationFrame(r); }); }
    if (ac && ac.state === "suspended") { try { await ac.resume(); } catch (e) {} }
    await v.play();
    await new Promise(function (res) {
      var stop = false;
      v.onended = function () { stop = true; res(); };
      (function loop() {
        if (stop) return; draw();
        if (dur && onPct) onPct(Math.min(99, v.currentTime / dur * 100));
        if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(loop); else requestAnimationFrame(loop);
      })();
      setTimeout(function () { if (!stop) { stop = true; res(); } }, (dur + 8) * 1000);
    });
    draw();
    var out = await Promise.all(jobs.map(function (j) {
      return new Promise(function (res) { j.rec.onstop = function () { res(j); }; try { j.rec.requestData(); } catch (e) {} j.rec.stop(); setTimeout(function () { res(j); }, 4000); });
    }));
    try { v.pause(); v.remove(); if (ac) ac.close(); } catch (e) {}
    var ext = mime.indexOf("mp4") >= 0 ? "mp4" : "webm";
    var res = [];
    for (var i = 0; i < out.length; i++) {
      var j = out[i]; if (!j.chunks.length) throw new Error("empty " + j.s.k);
      var b = new Blob(j.chunks, { type: mime.split(";")[0] });
      if (ext === "mp4" && window.kkFixMp4Blob) { try { b = await Promise.race([window.kkFixMp4Blob(b, dur), new Promise(function (r) { setTimeout(function () { r(b); }, 6000); })]); } catch (e) {} }
      res.push({ s: j.s, blob: b, ext: ext });
    }
    return res;
  }

  function attach(box, video) {
    if (!video || box.querySelector(".kkAs")) return;
    css();
    var base = "KolabKu_" + (Date.now() % 100000);
    var dl0 = box.querySelector("a[download]");
    if (dl0 && dl0.getAttribute("download")) base = dl0.getAttribute("download").replace(/\.[^.]+$/, "") || base;
    var w = el("div", "kkAs");
    w.appendChild(el("h4", null, T("All sizes")));
    w.appendChild(el("p", null, T("Make square (1:1) and wide (16:9) copies for Instagram, Facebook and YouTube.")));
    var go = el("button", "kkAsGo", T("Make all sizes")); go.type = "button"; w.appendChild(go);
    var anchor = box.querySelector(".rsBar") || box.querySelector("a[download]");
    if (anchor && anchor.parentNode === box) box.insertBefore(w, anchor.nextSibling); else box.appendChild(w);
    go.onclick = async function () {
      go.disabled = true; go.textContent = T("Making sizes…");
      var bar = el("div", "kkAsBar"); var bi = el("i"); bar.appendChild(bi); w.insertBefore(bar, go.nextSibling);
      var note = el("p", null, T("Keep this screen open until it's done.")); w.insertBefore(note, bar.nextSibling);
      try { if (window.track) window.track("kk_allsizes_start"); } catch (e) {}
      try {
        var src = video.currentSrc || video.src;
        var list = await makeSizes(src, function (p) { bi.style.width = p + "%"; });
        bar.remove(); note.remove(); go.remove();
        var files = [];
        var orig = await (await fetch(src)).blob();
        var oext = /mp4/.test(orig.type) || /\.mp4/i.test(src) ? "mp4" : (/webm/.test(orig.type) ? "webm" : "mp4");
        files.push({ label: SIZES[0].label, k: "916", name: base + "_9x16." + oext, blob: orig });
        list.forEach(function (r) { files.push({ label: r.s.label, k: r.s.k, name: base + "_" + (r.s.k === "11" ? "1x1" : "16x9") + "." + r.ext, blob: r.blob }); });
        var row = el("div", "kkAsRow");
        files.forEach(function (f) {
          var a = el("a"); a.href = URL.createObjectURL(f.blob); a.download = f.name;
          var ic = el("b"); ic.style.width = f.k === "916" ? "12px" : f.k === "11" ? "18px" : "26px"; ic.style.height = f.k === "916" ? "21px" : f.k === "11" ? "18px" : "15px";
          a.appendChild(ic); a.appendChild(document.createTextNode(T(f.label))); row.appendChild(a); f.a = a;
        });
        w.appendChild(row);
        // quality check each size before it can be downloaded
        if (window.kkQC) { files.forEach(function (f) { f.a.style.opacity = ".5"; f.a.style.pointerEvents = "none"; }); for (var qi = 0; qi < files.length; qi++) { var f = files[qi], dim = f.k === "11" ? { w: 1, h: 1 } : f.k === "169" ? { w: 16, h: 9 } : { w: 9, h: 16 }; var q = await window.kkQC(f.blob, dim); f.qc = q; f.a.style.opacity = ""; f.a.style.pointerEvents = ""; var m = el("span", null, q.ok ? "\u2713" : "\u26a0"); m.style.cssText = "font-size:12px;color:" + (q.ok ? "#1d7a46" : "#b3261e"); f.a.appendChild(m); } window.__kkSizesQC = files.map(function (f) { return [f.k, f.qc && f.qc.ok, f.qc && f.qc.info, f.qc && f.qc.fails]; }); }
        var all = el("button", "kkAsAll", T("Download all")); all.type = "button"; w.appendChild(all);
        all.onclick = function () {
          try { if (window.track) window.track("kk_download_all"); } catch (e) {}
          var fl = files.map(function (f) { return new File([f.blob], f.name, { type: f.blob.type }); });
          var can = false; try { can = !!(navigator.canShare && navigator.canShare({ files: fl })); } catch (e) {}
          var touch = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "");
          if (can && touch) { navigator.share({ files: fl }).catch(function () { seq(); }); } else seq();
          function seq() { files.forEach(function (f, i) { setTimeout(function () { f.a.click(); }, i * 700); }); }
        };
        try { if (window.track) window.track("kk_allsizes_ok"); } catch (e) {}
      } catch (e) {
        try { if (window.clog) window.clog("allsizes: " + (e && e.message)); } catch (x) {}
        bar.remove(); note.remove();
        go.disabled = false; go.textContent = T("Make all sizes");
        var er = el("p", "kkAsErr", T("Could not make the other sizes on this phone. Try Chrome or Safari.")); w.appendChild(er);
      }
    };
  }

  function scan() {
    var r = document.getElementById("rOut"); if (r) attach(r, r.querySelector("video#newV"));
    var p = document.getElementById("pOut"); if (p) attach(p, p.querySelector("video"));
    var s = document.getElementById("slOut"); if (s) attach(s, s.querySelector("video"));
  }
  function start() {
    scan();
    ["rOut", "pOut", "slOut"].forEach(function (id) { var n = document.getElementById(id); if (n) new MutationObserver(scan).observe(n, { childList: true }); });
  }
  window.kkAllSizes = makeSizes;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
