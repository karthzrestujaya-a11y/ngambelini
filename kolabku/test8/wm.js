/* KolabKu watermark. Every video gets a small "KolabKu · AI · ngambelini.com" tag.
   Paying users (any row in kk_payments) can switch the KolabKu tag off in More,
   but a small "AI-generated" mark always stays (AI content must be labelled). */
(function () {
  var SB_URL = "https://okotkpoagvnrktpsftap.supabase.co", SB_KEY = "sb_publishable_Ipx8aDVVWev3uP3SV1ljaw_VL5gkkxJ";
  var sb = window.supabase.createClient(SB_URL, SB_KEY);
  var PAID = false;
  var TXT = {
    en: ["Remove KolabKu tag from my videos", "Paid plans only. Free videos always carry a small KolabKu tag. A small “AI-generated” mark always stays.", "Adding KolabKu tag…"],
    ms: ["Buang tag KolabKu dari video saya", "Untuk pelan berbayar sahaja. Video percuma sentiasa ada tag kecil KolabKu. Tanda kecil “AI-generated” sentiasa kekal.", "Menambah tag KolabKu…"],
    id: ["Hapus tag KolabKu dari video saya", "Khusus paket berbayar. Video gratis selalu ada tag kecil KolabKu. Tanda kecil “AI-generated” selalu tetap ada.", "Menambahkan tag KolabKu…"],
    fil: ["Alisin ang KolabKu tag sa mga video ko", "Para lang sa may bayad na plan. Laging may maliit na KolabKu tag ang libreng video. Laging may maliit na “AI-generated” na marka.", "Nilalagay ang KolabKu tag…"],
    th: ["เอาแท็ก KolabKu ออกจากวิดีโอของฉัน", "เฉพาะแพ็กเกจที่จ่ายเงินเท่านั้น วิดีโอฟรีจะมีแท็ก KolabKu เล็กๆ เสมอ เครื่องหมาย “AI-generated” เล็กๆ จะยังอยู่เสมอ", "กำลังใส่แท็ก KolabKu…"],
    vi: ["Bỏ nhãn KolabKu khỏi video của tôi", "Chỉ dành cho gói trả phí. Video miễn phí luôn có nhãn KolabKu nhỏ. Dấu nhỏ “AI-generated” luôn được giữ lại.", "Đang thêm nhãn KolabKu…"],
    pt: ["Remover a marca KolabKu dos meus vídeos", "Só nos planos pagos. Vídeos grátis sempre têm uma pequena marca KolabKu. Uma pequena marca “AI-generated” sempre fica.", "Adicionando a marca KolabKu…"],
    ta: ["என் வீடியோக்கள்ல இருந்து KolabKu tag-ஐ எடு", "கட்டண திட்டத்துக்கு மட்டும். இலவச வீடியோவில் எப்பவும் சின்ன KolabKu tag இருக்கும். சின்ன “AI-generated” குறி எப்பவும் இருக்கும்.", "KolabKu tag சேர்க்கிறோம்…"],
    tr: ["KolabKu etiketini videolarımdan kaldır", "Yalnızca ücretli planlarda. Ücretsiz videolarda hep küçük bir KolabKu etiketi olur. Küçük “AI-generated” işareti her zaman kalır.", "KolabKu etiketi ekleniyor…"]
  };
  function t() { var l = (document.documentElement.lang || "en"); return TXT[l] || TXT[l.slice(0, 2)] || TXT.en; }
  function tagOn() { return !(PAID && localStorage.getItem("kk-notag") === "1"); }
  window.kkTagOn = tagOn;

  // Draw the tag on any canvas frame (top-left, clear of TikTok's right-side buttons and bottom caption).
  function drawAiOnly(cx, W) {
    var s = W / 1080, pad = 18 * s, x = 36 * s, y = 150 * s, h = 46 * s, txt = "AI-generated";
    cx.save(); cx.textAlign = "left"; cx.textBaseline = "middle";
    cx.font = "700 " + Math.round(26 * s) + "px system-ui,Segoe UI,Roboto,sans-serif";
    var w = cx.measureText(txt).width + pad * 2, r = h / 2;
    cx.globalAlpha = 0.8; cx.fillStyle = "rgba(0,0,0,.55)";
    cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); cx.fill();
    cx.globalAlpha = 0.95; cx.fillStyle = "#fff"; cx.fillText(txt, x + pad, y + h / 2 + 1);
    cx.restore();
  }
  function drawTag(cx, W, H) {
    if (!tagOn()) { drawAiOnly(cx, W); return; }
    var s = W / 1080, pad = 22 * s, x = 36 * s, y = 150 * s;
    cx.save();
    cx.textAlign = "left"; cx.textBaseline = "middle";
    cx.font = "800 " + Math.round(34 * s) + "px system-ui,Segoe UI,Roboto,sans-serif";
    var a = "KolabKu", b = " · AI · ngambelini.com";
    var wa = cx.measureText(a).width;
    cx.font = "600 " + Math.round(28 * s) + "px system-ui,Segoe UI,Roboto,sans-serif";
    var wb = cx.measureText(b).width, h = 58 * s;
    cx.globalAlpha = 0.82; cx.fillStyle = "rgba(0,0,0,.55)";
    var w = wa + wb + pad * 2, r = h / 2;
    cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); cx.fill();
    cx.globalAlpha = 0.95;
    cx.font = "800 " + Math.round(34 * s) + "px system-ui,Segoe UI,Roboto,sans-serif";
    cx.fillStyle = "#ff3d6e"; cx.fillText(a, x + pad, y + h / 2 + 1);
    cx.font = "600 " + Math.round(28 * s) + "px system-ui,Segoe UI,Roboto,sans-serif";
    cx.fillStyle = "#f5c451"; cx.fillText(b, x + pad + wa, y + h / 2 + 1);
    cx.restore();
  }
  window.kkTag = drawTag;

  // Re-record an AI video (from photo->video) with the tag burnt in.
  async function stamp(url) {
    var v = document.createElement("video");
    v.crossOrigin = "anonymous"; v.playsInline = true; v.muted = false; v.src = url;
    await new Promise(function (ok, no) { v.onloadedmetadata = ok; v.onerror = function () { no(new Error("load")); }; });
    var W = v.videoWidth || 720, H = v.videoHeight || 1280;
    var c = document.createElement("canvas"); c.width = W; c.height = H; var cx = c.getContext("2d");
    var ac = new (window.AudioContext || window.webkitAudioContext)();
    var src = ac.createMediaElementSource(v), dest = ac.createMediaStreamDestination(); src.connect(dest);
    var stream = new MediaStream(c.captureStream(30).getVideoTracks().concat(dest.stream.getAudioTracks()));
    var mime = ["video/mp4;codecs=avc1,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find(function (m) { return window.MediaRecorder && MediaRecorder.isTypeSupported(m); }) || "";
    var rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 8e6 } : {}), chunks = [];
    rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    /* 27 Dec 2026: the copy started with ~0.7 s of black (recording began before the first picture was decoded). Wait for a real frame and paint it before recording. */
    await new Promise(function (ok) { if (v.readyState >= 2) ok(); else { v.oncanplay = ok; setTimeout(ok, 4000); } });
    try { v.currentTime = 0; await new Promise(function (ok) { var d = false; function f() { if (!d) { d = true; ok(); } } v.addEventListener("seeked", f, { once: true }); setTimeout(f, 800); }); } catch (e) {}
    function paint() { if (v.readyState >= 2) { cx.drawImage(v, 0, 0, W, H); drawTag(cx, W, H); } }
    for (var pi = 0; pi < 4; pi++) { paint(); await new Promise(function (ok) { requestAnimationFrame(ok); }); }
    rec.start(250); await v.play();
    await new Promise(function (ok) {
      (function loop() {
        if (v.ended) { ok(); return; }
        paint(); if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(loop); else requestAnimationFrame(loop);
      })();
      v.addEventListener("ended", function () { ok(); }, { once: true }); /* requestVideoFrameCallback stops at the end, so the loop alone never sees it */
      setTimeout(ok, ((v.duration || 30) + 8) * 1000);
    });
    await new Promise(function (ok) { rec.onstop = ok; rec.stop(); });
    try { ac.close(); } catch (e) {}
    var type = (mime || "video/webm").split(";")[0];
    var blob = new Blob(chunks, { type: type });
    if (window.kkFixMp4Blob) blob = await window.kkFixMp4Blob(blob, v.duration);
    return new File([blob], "KolabKu_" + Date.now() + (type.indexOf("mp4") >= 0 ? ".mp4" : ".webm"), { type: type });
  }

  // When an AI photo->video result appears, swap in a tagged copy (with the tag off, the “AI-generated” mark is still burnt in).
  function watchPhotoVideo() {
    var out = document.getElementById("pOut"); if (!out) return;
    new MutationObserver(async function () {
      var vid = out.querySelector("video:not([data-kk])"); if (!vid) return;
      vid.setAttribute("data-kk", "1");
      var a = out.querySelector("a[download]"), url = vid.src;
      if (a) { a.style.opacity = ".5"; a.style.pointerEvents = "none"; a.textContent = "⏳ " + t()[2]; }
      try {
        var f = await stamp(url), u = URL.createObjectURL(f);
        vid.src = u; vid.setAttribute("data-kk", "1"); vid.setAttribute("data-kkdone", "1");
        if (a) { a.href = u; a.download = f.name; a.style.opacity = ""; a.style.pointerEvents = ""; a.textContent = "⬇️ Download video"; }
      } catch (e) {
        vid.setAttribute("data-kkdone", "1");
        if (a) { a.style.opacity = ""; a.style.pointerEvents = ""; a.textContent = "⬇️ Download video"; }
      }
    }).observe(out, { childList: true, subtree: true });
  }

  function mountSwitch() {
    var plans = document.getElementById("kkPlans") || (document.getElementById("mCredits") || {}).closest && document.getElementById("mCredits").closest(".card");
    if (!plans || document.getElementById("kkTagBox")) return;
    var d = document.createElement("div"); d.className = "card"; d.id = "kkTagBox";
    plans.parentNode.insertBefore(d, plans.nextSibling);
    function render() {
      var x = t();
      d.innerHTML = '<label style="display:flex;gap:10px;align-items:center;cursor:pointer"><input type="checkbox" id="kkNoTag" ' + (localStorage.getItem("kk-notag") === "1" && PAID ? "checked " : "") + (PAID ? "" : "disabled ") + 'style="width:20px;height:20px"><b>' + x[0] + '</b></label><p class="small mute" style="margin:6px 0 0">' + x[1] + '</p>';
      document.getElementById("kkNoTag").onchange = function () { localStorage.setItem("kk-notag", this.checked ? "1" : "0"); };
    }
    render();
    new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    window.kkTagRender = render;
  }

  async function checkPaid() {
    try {
      var s = (await sb.auth.getSession()).data.session; if (!s) { PAID = false; return; }
      var r = await sb.from("kk_payments").select("ref").eq("user_id", s.user.id).limit(1);
      PAID = !!(r.data && r.data.length);
    } catch (e) { PAID = false; }
    if (window.kkTagRender) window.kkTagRender();
  }

  function init() { watchPhotoVideo(); setTimeout(mountSwitch, 800); checkPaid(); sb.auth.onAuthStateChange(function () { checkPaid(); }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
