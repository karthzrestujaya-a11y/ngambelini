/* KolabKu Google Play Billing (25 Dec 2026). Only loaded inside the Play app (html.kk-play).
   Prices come from Google Play; purchase via Payment Request "https://play.google.com/billing";
   the token is checked by the server (functions/v1/kolabku-play) before credits are added.
   The Stripe page (pay.js) is never shown in the Play app. */
(function () {
  var SB_URL = "https://okotkpoagvnrktpsftap.supabase.co", SB_KEY = "sb_publishable_Ipx8aDVVWev3uP3SV1ljaw_VL5gkkxJ";
  var FN = SB_URL + "/functions/v1/kolabku-play", METHOD = "https://play.google.com/billing";
  var SKU = [["kk_lite_monthly", "l", "ld", true], ["kk_starter_monthly", "s", "sd", true], ["kk_pro_monthly", "p", "pd", true], ["kk_extra_video", "x", "xd", false]];
  var L = {
    en: { t: "Plans", l: "Lite", s: "Starter", p: "Pro", x: "1 extra AI video", ld: "20 slang voice dubs a month", sd: "30 voice dubs · 2 AI videos · 5 photo edits a month", pd: "100 voice dubs · 5 AI videos · 15 photo edits a month", xd: "One-off, no plan needed", b: "Choose", m: "/month", note: "Paid through Google Play. Cancel any time in Google Play.", ok: "Payment received. Credits added!", cancel: "Payment cancelled. No charge was made.", err: "Could not finish the payment. Please try again.", na: "Google Play payment is not available on this device." },
    ms: { t: "Pelan", l: "Lite", s: "Starter", p: "Pro", x: "1 video AI tambahan", ld: "20 alih suara slanga sebulan", sd: "30 alih suara · 2 video AI · 5 sunting gambar sebulan", pd: "100 alih suara · 5 video AI · 15 sunting gambar sebulan", xd: "Sekali bayar, tak perlu pelan", b: "Pilih", m: "/bulan", note: "Dibayar melalui Google Play. Batal bila-bila masa dalam Google Play.", ok: "Bayaran diterima. Kredit ditambah!", cancel: "Bayaran dibatalkan. Tiada caj.", err: "Bayaran tak berjaya. Sila cuba lagi.", na: "Bayaran Google Play tiada pada peranti ini." },
    id: { t: "Paket", l: "Lite", s: "Starter", p: "Pro", x: "1 video AI tambahan", ld: "20 dubbing suara slang per bulan", sd: "30 dubbing · 2 video AI · 5 edit foto per bulan", pd: "100 dubbing · 5 video AI · 15 edit foto per bulan", xd: "Sekali bayar, tanpa paket", b: "Pilih", m: "/bulan", note: "Dibayar lewat Google Play. Bisa berhenti kapan saja di Google Play.", ok: "Pembayaran diterima. Kredit ditambahkan!", cancel: "Pembayaran dibatalkan. Tidak ada tagihan.", err: "Pembayaran gagal. Coba lagi.", na: "Pembayaran Google Play tidak tersedia di perangkat ini." },
    fil: { t: "Plans", l: "Lite", s: "Starter", p: "Pro", x: "1 extra AI video", ld: "20 slang voice dub kada buwan", sd: "30 voice dub · 2 AI video · 5 photo edit kada buwan", pd: "100 voice dub · 5 AI video · 15 photo edit kada buwan", xd: "Isang bayad lang", b: "Piliin", m: "/buwan", note: "Bayad sa Google Play. Puwedeng mag-cancel sa Google Play.", ok: "Natanggap ang bayad. Nadagdag ang credits!", cancel: "Na-cancel ang bayad. Walang nasingil.", err: "Hindi natapos ang bayad. Subukan ulit.", na: "Walang Google Play payment sa device na ito." },
    th: { t: "แพ็กเกจ", l: "Lite", s: "Starter", p: "Pro", x: "วิดีโอ AI เพิ่ม 1 คลิป", ld: "พากย์เสียง 20 ครั้งต่อเดือน", sd: "พากย์ 30 · วิดีโอ AI 2 · แต่งรูป 5 ต่อเดือน", pd: "พากย์ 100 · วิดีโอ AI 5 · แต่งรูป 15 ต่อเดือน", xd: "จ่ายครั้งเดียว", b: "เลือก", m: "/เดือน", note: "ชำระผ่าน Google Play ยกเลิกได้ใน Google Play", ok: "ได้รับเงินแล้ว เพิ่มเครดิตแล้ว!", cancel: "ยกเลิกแล้ว ไม่มีการเรียกเก็บเงิน", err: "ชำระเงินไม่สำเร็จ ลองอีกครั้ง", na: "อุปกรณ์นี้ใช้ Google Play ชำระเงินไม่ได้" },
    vi: { t: "Gói", l: "Lite", s: "Starter", p: "Pro", x: "Thêm 1 video AI", ld: "20 lần lồng tiếng mỗi tháng", sd: "30 lồng tiếng · 2 video AI · 5 chỉnh ảnh mỗi tháng", pd: "100 lồng tiếng · 5 video AI · 15 chỉnh ảnh mỗi tháng", xd: "Trả một lần", b: "Chọn", m: "/tháng", note: "Thanh toán qua Google Play. Huỷ bất cứ lúc nào trong Google Play.", ok: "Đã nhận thanh toán. Đã cộng lượt!", cancel: "Đã huỷ. Không bị trừ tiền.", err: "Thanh toán không thành công. Thử lại.", na: "Thiết bị này không hỗ trợ thanh toán Google Play." },
    pt: { t: "Planos", l: "Lite", s: "Starter", p: "Pro", x: "1 vídeo de IA extra", ld: "20 dublagens por mês", sd: "30 dublagens · 2 vídeos IA · 5 edições por mês", pd: "100 dublagens · 5 vídeos IA · 15 edições por mês", xd: "Pagamento único", b: "Escolher", m: "/mês", note: "Pago pelo Google Play. Cancele quando quiser no Google Play.", ok: "Pagamento recebido. Créditos adicionados!", cancel: "Pagamento cancelado. Nada foi cobrado.", err: "Não foi possível pagar. Tente de novo.", na: "Pagamento Google Play indisponível neste aparelho." },
    ta: { t: "திட்டங்கள்", l: "Lite", s: "Starter", p: "Pro", x: "கூடுதல் 1 AI வீடியோ", ld: "மாதம் 20 குரல் டப்", sd: "மாதம் 30 டப் · 2 AI வீடியோ · 5 புகைப்பட எடிட்", pd: "மாதம் 100 டப் · 5 AI வீடியோ · 15 புகைப்பட எடிட்", xd: "ஒரு முறை கட்டணம்", b: "தேர்வு செய்", m: "/மாதம்", note: "Google Play வழியாக கட்டணம். Google Play-இல் எப்போது வேண்டுமானாலும் ரத்து செய்யலாம்.", ok: "பணம் பெறப்பட்டது. கிரெடிட்கள் சேர்க்கப்பட்டன!", cancel: "ரத்து செய்யப்பட்டது. கட்டணம் இல்லை.", err: "கட்டணம் முடியவில்லை. மீண்டும் முயலவும்.", na: "இந்த சாதனத்தில் Google Play கட்டணம் இல்லை." }
  };
  function lang() { var l = (document.documentElement.lang || "en").slice(0, 3); return L[l] ? l : (L[l.slice(0, 2)] ? l.slice(0, 2) : "en"); }
  function note(m) { try { if (window.kkToast) return window.kkToast(m); if (window.toast) return window.toast(m); } catch (e) {} }
  var sb = window.supabase && window.supabase.createClient(SB_URL, SB_KEY), svc = null, prices = {};

  async function getSvc() {
    if (svc) return svc;
    if (!("getDigitalGoodsService" in window)) return null;
    try { svc = await window.getDigitalGoodsService(METHOD); } catch (e) { svc = null; }
    return svc;
  }
  async function verify(productId, token) {
    var s = (await sb.auth.getSession()).data.session; if (!s) throw new Error("login");
    var r = await fetch(FN, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + s.access_token, apikey: SB_KEY }, body: JSON.stringify({ productId: productId, purchaseToken: token }) });
    var j = await r.json(); if (!j.ok) throw new Error(j.error || "verify"); return j;
  }
  async function buy(sku, consumable) {
    var t = L[lang()], d = await getSvc(); if (!d || !window.PaymentRequest) { note(t.na); return; }
    var s = sb && (await sb.auth.getSession()).data.session; if (!s) { note("Please log in first."); return; }
    var resp;
    try {
      var pr = new PaymentRequest([{ supportedMethods: METHOD, data: { sku: sku } }], { total: { label: "KolabKu", amount: { currency: "USD", value: "0" } } });
      resp = await pr.show();
    } catch (e) { note(t.cancel); return; }
    try {
      var token = resp.details.purchaseToken || resp.details.token;
      await verify(sku, token);
      if (consumable && d.consume) { try { await d.consume(token); } catch (e) {} }
      await resp.complete("success");
      note(t.ok); try { if (window.kkLoadMe) window.kkLoadMe(); } catch (e) {}
    } catch (e) { try { await resp.complete("fail"); } catch (x) {} note(t.err); }
  }
  // purchases paid but not yet credited (app closed mid-way): check again
  async function restore() {
    var d = await getSvc(); if (!d || !d.listPurchases) return;
    try { var list = await d.listPurchases(); for (var i = 0; i < list.length; i++) { try { await verify(list[i].itemId, list[i].purchaseToken); if (list[i].itemId === "kk_extra_video" && d.consume) await d.consume(list[i].purchaseToken); } catch (e) {} } } catch (e) {}
  }
  async function render() {
    var box = document.getElementById("kkPlayPlans"); if (!box) return;
    var t = L[lang()], d = await getSvc();
    if (d && !Object.keys(prices).length) {
      try { (await d.getDetails(SKU.map(function (x) { return x[0]; }))).forEach(function (it) { prices[it.itemId] = it.price ? new Intl.NumberFormat(undefined, { style: "currency", currency: it.price.currency, currencyDisplay: "narrowSymbol" }).format(+it.price.value) : ""; }); } catch (e) {}
    }
    if (!d) { box.innerHTML = '<h2>' + t.t + '</h2><p class="small mute">' + t.na + '</p>'; return; }
    box.innerHTML = '<h2>' + t.t + '</h2>' + SKU.map(function (x) {
      return '<div style="border:1px solid #e6e1ea;border-radius:14px;padding:12px;margin-top:10px;display:flex;align-items:center;gap:10px"><div style="flex:1"><b>' + t[x[1]] + '</b> <span style="color:#E0335F;font-weight:800">' + (prices[x[0]] || "") + '</span><span class="small mute">' + (x[3] ? t.m : "") + '</span><div class="small mute">' + t[x[2]] + '</div></div>'
        + '<button type="button" class="btn" data-sku="' + x[0] + '" data-c="' + (x[3] ? 0 : 1) + '" style="width:auto;min-height:44px;margin:0;padding:10px 16px">' + t.b + '</button></div>';
    }).join("") + '<p class="small mute" style="margin-top:10px">' + t.note + '</p>';
    box.querySelectorAll("[data-sku]").forEach(function (b) { b.onclick = function () { buy(b.getAttribute("data-sku"), b.getAttribute("data-c") === "1"); }; });
  }
  function mount() {
    var acc = document.getElementById("mCredits"); if (!acc || document.getElementById("kkPlayPlans")) return;
    var card = document.createElement("div"); card.className = "card"; card.id = "kkPlayPlans";
    var ac = acc.closest(".card"); ac.parentNode.insertBefore(card, ac);
    render(); restore();
    new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  }
  window.kkOpenPlans = function () { var b = document.querySelector('#tabs button[data-t="more"]'); if (b) b.click(); setTimeout(function () { var p = document.getElementById("kkPlayPlans"); if (p) p.scrollIntoView({ behavior: "smooth" }); }, 100); };
  window.kkPlayBuy = buy;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
  setTimeout(mount, 1500);
})();
