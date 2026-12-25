/* KolabKu automatic quality check (25 Dec 2026).
   Every finished video is checked before the seller sees it: not blank, first frame not black,
   right size, sound present and as long as the picture (sync), no cut-off text.
   The video stays hidden behind "Checking quality…" until the check is done. */
(function () {
  var TX = {
    en: ["Checking quality…", "Quality check passed", "Quality check found a problem:", "Tap Make video again.", { blank: "picture is blank", black: "video starts black", size: "wrong size", audio: "sound missing or out of sync", text: "some text did not fit", short: "video too short" }],
    ms: ["Menyemak kualiti…", "Semakan kualiti lulus", "Semakan kualiti jumpa masalah:", "Tekan Buat video sekali lagi.", { blank: "gambar kosong", black: "video mula gelap", size: "saiz salah", audio: "bunyi hilang atau tak selari", text: "ada tulisan terpotong", short: "video terlalu pendek" }],
    id: ["Memeriksa kualitas…", "Cek kualitas lulus", "Cek kualitas menemukan masalah:", "Tekan Buat video lagi.", { blank: "gambar kosong", black: "video mulai gelap", size: "ukuran salah", audio: "suara hilang atau tidak sinkron", text: "ada teks terpotong", short: "video terlalu pendek" }],
    fil: ["Sinusuri ang kalidad…", "Pasado ang quality check", "May nakitang problema:", "Pindutin ulit ang Make video.", { blank: "blangko ang larawan", black: "itim ang simula", size: "maling sukat", audio: "walang tunog o hindi sabay", text: "may text na naputol", short: "masyadong maikli" }],
    th: ["กำลังตรวจคุณภาพ…", "ผ่านการตรวจคุณภาพ", "ตรวจพบปัญหา:", "กดทำวิดีโออีกครั้ง", { blank: "ภาพว่าง", black: "เริ่มต้นเป็นจอดำ", size: "ขนาดไม่ถูก", audio: "เสียงหายหรือไม่ตรง", text: "ข้อความถูกตัด", short: "วิดีโอสั้นเกินไป" }],
    vi: ["Đang kiểm tra chất lượng…", "Đạt kiểm tra chất lượng", "Phát hiện lỗi:", "Bấm Tạo video lại.", { blank: "hình trống", black: "video bắt đầu màu đen", size: "sai kích thước", audio: "mất tiếng hoặc lệch tiếng", text: "chữ bị cắt", short: "video quá ngắn" }],
    pt: ["Verificando qualidade…", "Qualidade aprovada", "A verificação achou um problema:", "Toque em Fazer vídeo de novo.", { blank: "imagem em branco", black: "vídeo começa preto", size: "tamanho errado", audio: "som faltando ou fora de sincronia", text: "texto cortado", short: "vídeo curto demais" }],
    ta: ["தரம் சரிபார்க்கப்படுகிறது…", "தர சோதனை தேறியது", "தர சோதனையில் சிக்கல்:", "மீண்டும் வீடியோ உருவாக்கு அழுத்தவும்.", { blank: "படம் காலியாக உள்ளது", black: "வீடியோ கருப்பாக தொடங்குகிறது", size: "தவறான அளவு", audio: "ஒலி இல்லை அல்லது ஒத்திசைவில்லை", text: "சில எழுத்துகள் வெட்டப்பட்டன", short: "வீடியோ மிகக் குறுகியது" }]
  };
  function tx() { var l = (document.documentElement.lang || "en"); return TX[l] || TX[l.slice(0, 2)] || TX.en; }
  function luma(v, c, x) {
    x.drawImage(v, 0, 0, c.width, c.height);
    var d = x.getImageData(0, 0, c.width, c.height).data, s = 0, s2 = 0, n = d.length / 4;
    for (var i = 0; i < d.length; i += 4) { var y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; s += y; s2 += y * y; }
    var m = s / n; return { mean: m, sd: Math.sqrt(Math.max(0, s2 / n - m * m)) };
  }
  function seek(v, t) { return new Promise(function (r) { var done = false; function f() { if (done) return; done = true; v.removeEventListener("seeked", f); setTimeout(r, 60); } v.addEventListener("seeked", f); v.currentTime = t; setTimeout(f, 2500); }); }
  // blob -> {ok, fails[], info}
  async function check(blob, want) {
    var fails = [], info = {};
    if (!blob || blob.size < 20000) return { ok: false, fails: ["blank"], info: { bytes: blob && blob.size } };
    var u = URL.createObjectURL(blob), v = document.createElement("video");
    v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = u;
    await new Promise(function (r) { v.onloadeddata = r; v.onerror = r; setTimeout(r, 8000); });
    var dur = v.duration;
    if (!isFinite(dur) || dur <= 0) { try { v.currentTime = 1e7; await new Promise(function (r) { v.ondurationchange = r; setTimeout(r, 3000); }); } catch (e) {} dur = v.duration; }
    info.w = v.videoWidth; info.h = v.videoHeight; info.dur = Math.round(dur * 10) / 10;
    if (!(dur > 1.5)) fails.push("short");
    var r = info.w / info.h, wr = want ? want.w / want.h : 9 / 16;
    if (!info.w || Math.abs(r - wr) > 0.02) fails.push("size");
    var c = document.createElement("canvas"); c.width = 36; c.height = 64; var x = c.getContext("2d", { willReadFrequently: true });
    try {
      await seek(v, 0.05); var f0 = luma(v, c, x); info.first = Math.round(f0.mean);
      if (f0.mean < 14 && f0.sd < 6) fails.push("black");
      var blanks = 0, pts = [0.25, 0.5, 0.75, 0.95];
      for (var i = 0; i < pts.length; i++) { await seek(v, Math.max(0.1, dur * pts[i] - 0.2)); var f = luma(v, c, x); if (f.sd < 4) blanks++; }
      if (blanks >= 3) fails.push("blank");
    } catch (e) { info.frameErr = String(e); }
    try {
      var AC = window.OfflineAudioContext || window.webkitOfflineAudioContext, ac = new AC(1, 44100, 44100);
      var ab = await ac.decodeAudioData(await blob.arrayBuffer());
      var ch = ab.getChannelData(0), e = 0, step = Math.max(1, Math.floor(ch.length / 20000));
      for (var k = 0; k < ch.length; k += step) e += ch[k] * ch[k];
      info.adur = Math.round(ab.duration * 10) / 10; info.rms = Math.round(Math.sqrt(e / (ch.length / step)) * 1000) / 1000;
      if (info.rms < 0.002 || Math.abs(ab.duration - dur) > 0.6) fails.push("audio");
    } catch (e) { info.adur = 0; if (!(want && want.silentOk)) fails.push("audio"); }
    if (window.__kkOverflow) { info.overflow = window.__kkOverflow; fails.push("text"); }
    URL.revokeObjectURL(u);
    return { ok: !fails.length, fails: fails, info: info };
  }
  window.kkQC = check;

  // Hold every new result video behind the check
  function badge(host, cls, html) { var b = host.querySelector(".kkQC"); if (!b) { b = document.createElement("div"); b.className = "kkQC"; host.parentNode.insertBefore(b, host.nextSibling); } b.className = "kkQC " + cls; b.innerHTML = html; return b; }
  function css() {
    if (document.getElementById("kkQCcss")) return; var s = document.createElement("style"); s.id = "kkQCcss";
    s.textContent = ".kkQC{margin:8px 0;padding:10px 12px;border-radius:12px;font-size:14px;font-weight:600;line-height:1.4}.kkQC.wait{background:#f6f1f8;color:#6b6478}.kkQC.pass{background:#e8f7ee;color:#1d7a46}.kkQC.fail{background:#fdecee;color:#b3261e}.kkQCHold video{filter:blur(14px) brightness(.8);pointer-events:none}";
    document.head.appendChild(s);
  }
  async function onNew(v) {
    if (v.getAttribute("data-qc")) return; v.setAttribute("data-qc", "1"); css();
    var wrapEl = v.closest(".kkVid") || v, t = tx(), links = document.querySelectorAll('#rOut a[download]');
    wrapEl.classList.add("kkQCHold"); links.forEach(function (a) { a.style.pointerEvents = "none"; a.style.opacity = ".5"; });
    badge(wrapEl, "wait", t[0]);
    var res; try { res = await check(await (await fetch(v.src)).blob()); } catch (e) { res = { ok: false, fails: ["blank"], info: {} }; }
    window.__kkQC = res; window.__kkOverflow = 0;
    wrapEl.classList.remove("kkQCHold"); links.forEach(function (a) { a.style.pointerEvents = ""; a.style.opacity = ""; });
    if (res.ok) badge(wrapEl, "pass", "\u2713 " + t[1] + " \u00b7 " + res.info.w + "\u00d7" + res.info.h + " \u00b7 " + res.info.dur + "s");
    else badge(wrapEl, "fail", "\u26a0 " + t[2] + " " + res.fails.map(function (f) { return t[4][f] || f; }).join(", ") + ". " + t[3]);
  }
  new MutationObserver(function () { var v = document.getElementById("newV"); if (v && v.src) onNew(v); }).observe(document.documentElement, { childList: true, subtree: true });
  // reset the cut-off-text counter at the start of each make
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("#bRender")) window.__kkOverflow = 0; }, true);
})();
