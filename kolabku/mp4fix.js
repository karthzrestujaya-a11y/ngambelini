/* KolabKu: write the real length into MP4s made by the browser recorder.
   Chrome's MediaRecorder writes a fragmented MP4 with duration 0, and some
   phones/WhatsApp then show only the first few seconds. This patches
   mvhd / tkhd / mdhd durations and adds an mehd box. No re-encode. */
(function (root) {
  function u32(b, o) { return ((b[o] << 24) >>> 0) + (b[o + 1] << 16) + (b[o + 2] << 8) + b[o + 3]; }
  function w32(b, o, v) { b[o] = (v >>> 24) & 255; b[o + 1] = (v >>> 16) & 255; b[o + 2] = (v >>> 8) & 255; b[o + 3] = v & 255; }
  function w64(b, o, v) { var hi = Math.floor(v / 4294967296), lo = v - hi * 4294967296; w32(b, o, hi); w32(b, o + 4, lo); }
  function typ(b, o) { return String.fromCharCode(b[o + 4], b[o + 5], b[o + 6], b[o + 7]); }
  function kids(b, start, end) {
    var out = [], o = start;
    while (o + 8 <= end) {
      var sz = u32(b, o); if (sz === 1 || sz < 8 || o + sz > end) break;
      out.push({ t: typ(b, o), o: o, s: sz }); o += sz;
    }
    return out;
  }
  function fix(bytes, seconds) {
    var b = bytes, top = kids(b, 0, b.length), moov = top.filter(function (x) { return x.t === "moov"; })[0];
    if (!moov || !(seconds > 0)) return b;
    var mk = kids(b, moov.o + 8, moov.o + moov.s), mvhd = mk.filter(function (x) { return x.t === "mvhd"; })[0];
    if (!mvhd) return b;
    var v = b[mvhd.o + 8], ts = v === 1 ? u32(b, mvhd.o + 28) : u32(b, mvhd.o + 20), mdur = Math.round(seconds * ts);
    if (v === 1) w64(b, mvhd.o + 32, mdur); else w32(b, mvhd.o + 24, mdur);
    mk.filter(function (x) { return x.t === "trak"; }).forEach(function (tr) {
      kids(b, tr.o + 8, tr.o + tr.s).forEach(function (c) {
        if (c.t === "tkhd") { var tv = b[c.o + 8]; if (tv === 1) w64(b, c.o + 36, mdur); else w32(b, c.o + 28, mdur); }
        if (c.t === "mdia") kids(b, c.o + 8, c.o + c.s).forEach(function (m) {
          if (m.t !== "mdhd") return;
          var hv = b[m.o + 8], mts = hv === 1 ? u32(b, m.o + 28) : u32(b, m.o + 20), d = Math.round(seconds * mts);
          if (hv === 1) w64(b, m.o + 32, d); else w32(b, m.o + 24, d);
        });
      });
    });
    var mvex = mk.filter(function (x) { return x.t === "mvex"; })[0];
    if (!mvex || kids(b, mvex.o + 8, mvex.o + mvex.s).some(function (x) { return x.t === "mehd"; })) return b;
    var mehd = new Uint8Array(20); w32(mehd, 0, 20); mehd.set([109, 101, 104, 100], 4); mehd[8] = 1; w64(mehd, 12, mdur);
    var out = new Uint8Array(b.length + 20), at = mvex.o + 8;
    out.set(b.subarray(0, at), 0); out.set(mehd, at); out.set(b.subarray(at), at + 20);
    w32(out, moov.o, moov.s + 20); w32(out, mvex.o, mvex.s + 20);
    return out;
  }
  function durationOf(blob) {
    return new Promise(function (res) {
      var v = document.createElement("video"), u = URL.createObjectURL(blob), done = false;
      function end(d) { if (done) return; done = true; URL.revokeObjectURL(u); res(d); }
      v.preload = "metadata"; v.muted = true;
      v.onloadedmetadata = function () {
        if (isFinite(v.duration) && v.duration > 0) return end(v.duration);
        v.ondurationchange = function () { if (isFinite(v.duration) && v.duration > 0) end(v.duration); };
        try { v.currentTime = 1e7; } catch (e) { end(0); }
      };
      v.onerror = function () { end(0); };
      setTimeout(function () { end(0); }, 8000);
      v.src = u;
    });
  }
  root.kkFixMp4 = fix;
  root.kkFixMp4Blob = async function (blob, seconds) {
    try {
      if (!/mp4/.test(blob.type)) return blob;
      var d = seconds > 0 ? seconds : await durationOf(blob);
      if (!(d > 0)) return blob;
      var b = new Uint8Array(await blob.arrayBuffer());
      return new Blob([fix(b, d)], { type: blob.type });
    } catch (e) { return blob; }
  };
  if (typeof module !== "undefined") module.exports = { fix: fix };
})(typeof window !== "undefined" ? window : globalThis);
