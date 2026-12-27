/* KolabKu plans & Stripe checkout (7 Dec 2026). Loaded after the main page script.
   Early bird (8 Dec): set window.KK_EARLY_BIRD = true before this script to show the bonus line. No counter shown (Kaarti's rule). */
(function () {
  var SB_URL = "https://okotkpoagvnrktpsftap.supabase.co", SB_KEY = "sb_publishable_Ipx8aDVVWev3uP3SV1ljaw_VL5gkkxJ";
  var sb = window.supabase.createClient(SB_URL, SB_KEY);
  var PAY = SB_URL + "/functions/v1/kolabku-pay";
  var PRICES = {
    MY: { lite: "RM9.95", starter: "RM18.95", pro: "RM49.91", extra: "RM13.91" },
    ID: { lite: "Rp32.000", starter: "Rp68.000", pro: "Rp167.000", extra: "Rp41.000" },
    PH: { lite: "₱131", starter: "₱248", pro: "₱653", extra: "₱158" },
    TH: { lite: "฿77", starter: "฿149", pro: "฿347", extra: "฿95" },
    VN: { lite: "59.000₫", starter: "122.000₫", pro: "248.000₫", extra: "68.000₫" },
    BR: { lite: "R$13,10", starter: "R$24,80", pro: "R$59,90", extra: "R$16,70" },
    IN: { lite: "₹77", starter: "₹149", pro: "₹599", extra: "₹239" }, // India (Tamil Nadu), 17 Dec 2026
    INTL: { lite: "US$2.93", starter: "US$4.91", pro: "US$11.93", extra: "US$3.92" } // International (English), 27 Dec 2026: SG SA AE MX CO TR EG NG TW BD LK, charged in USD
  };
  var L = {
    en: { l: "Lite", ld: "20 slang voice dubs a month · no AI video", t: "⭐ Plans", m: "/month", s: "Starter", p: "Pro", x: "1 extra AI video", sd: "30 voice dubs · 2 AI videos · 5 photo edits a month", pd: "100 voice dubs · 5 AI videos · 15 photo edits a month", xd: "One-off, no plan needed", b: "Choose", promo: "🎉 Launch offer: 50% off your first Starter month with code LAUNCH50 (until 31 Jan 2027).", note: "Pay by card, Apple Pay, Google Pay (and FPX / GrabPay in Malaysia). Cancel anytime with Manage plan below.", mg: "Manage plan", mgw: "Opening your plan…", mgn: "No card plan found on this account. If you paid in the Android app, cancel it in Google Play.", wait: "Opening secure payment…", ok: "✅ Payment received. Credits added!", cancel: "Payment cancelled. No charge was made.", eb: "🎁 Early-bird bonus: +10 dubs + 1 premium video for the first 100 payers, and your price stays the same for 12 months.", ebok: "🎁 You are an early bird! +10 dubs and 1 premium video added. Your price is locked for 12 months." },
    ms: { l: "Lite", ld: "20 alih suara slanga sebulan · tiada video AI", t: "⭐ Pelan", m: "/bulan", s: "Starter", p: "Pro", x: "1 video AI tambahan", sd: "30 alih suara · 2 video AI · 5 sunting gambar sebulan", pd: "100 alih suara · 5 video AI · 15 sunting gambar sebulan", xd: "Sekali bayar, tak perlu pelan", b: "Pilih", promo: "🎉 Tawaran pelancaran: diskaun 50% bulan pertama Starter dengan kod LAUNCH50 (sehingga 31 Jan 2027).", note: "Bayar dengan kad, Apple Pay, Google Pay, FPX atau GrabPay. Boleh batal bila-bila masa dengan Urus pelan di bawah.", mg: "Urus pelan", mgw: "Membuka pelan anda…", mgn: "Tiada pelan kad dalam akaun ni. Kalau bayar dalam app Android, batal dalam Google Play.", wait: "Membuka bayaran selamat…", ok: "✅ Bayaran diterima. Kredit ditambah!", cancel: "Bayaran dibatalkan. Tiada caj.", eb: "🎁 Bonus awal: +10 alih suara + 1 video premium untuk 100 pembayar pertama, dan harga kekal 12 bulan.", ebok: "🎁 Korang early bird! +10 alih suara dan 1 video premium ditambah. Harga dikunci 12 bulan." },
    id: { l: "Lite", ld: "20 dubbing suara slang per bulan · tanpa video AI", t: "⭐ Paket", m: "/bulan", s: "Starter", p: "Pro", x: "1 video AI tambahan", sd: "30 dubbing suara · 2 video AI · 5 edit foto per bulan", pd: "100 dubbing suara · 5 video AI · 15 edit foto per bulan", xd: "Sekali bayar, tanpa paket", b: "Pilih", promo: "🎉 Promo peluncuran: diskon 50% bulan pertama Starter dengan kode LAUNCH50 (sampai 31 Jan 2027).", note: "Bayar pakai kartu, Apple Pay atau Google Pay. Bisa berhenti kapan saja lewat Kelola paket di bawah.", mg: "Kelola paket", mgw: "Membuka paketmu…", mgn: "Tidak ada paket kartu di akun ini. Kalau bayar di aplikasi Android, batalkan di Google Play.", wait: "Membuka pembayaran aman…", ok: "✅ Pembayaran diterima. Kredit ditambahkan!", cancel: "Pembayaran dibatalkan. Tidak ada tagihan.", eb: "🎁 Bonus early bird: +10 dubbing + 1 video premium untuk 100 pembayar pertama, dan harga tetap 12 bulan.", ebok: "🎁 Kamu early bird! +10 dubbing dan 1 video premium ditambahkan. Harga dikunci 12 bulan." },
    fil: { l: "Lite", ld: "20 slang voice dub kada buwan · walang AI video", t: "⭐ Plans", m: "/buwan", s: "Starter", p: "Pro", x: "1 extra AI video", sd: "30 voice dub · 2 AI video · 5 photo edit kada buwan", pd: "100 voice dub · 5 AI video · 15 photo edit kada buwan", xd: "Isang bayad lang, walang plan", b: "Piliin", promo: "🎉 Launch offer: 50% off sa unang buwan ng Starter gamit ang code LAUNCH50 (hanggang 31 Ene 2027).", note: "Magbayad gamit ang card, Apple Pay o Google Pay. Puwedeng mag-cancel anumang oras gamit ang Manage plan sa ibaba.", mg: "Manage plan", mgw: "Binubuksan ang plan mo…", mgn: "Walang card plan sa account na ito. Kung sa Android app ka nagbayad, i-cancel sa Google Play.", wait: "Binubuksan ang secure na bayad…", ok: "✅ Natanggap ang bayad. Nadagdag na ang credits!", cancel: "Na-cancel ang bayad. Walang nasingil.", eb: "🎁 Early-bird bonus: +10 dub + 1 premium video para sa unang 100 magbabayad, at hindi magbabago ang presyo mo sa loob ng 12 buwan.", ebok: "🎁 Early bird ka! +10 dub at 1 premium video ang nadagdag. Naka-lock ang presyo mo sa loob ng 12 buwan." },
    th: { l: "Lite", ld: "พากย์เสียงภาษาถิ่น 20 ครั้งต่อเดือน · ไม่มีวิดีโอ AI", t: "⭐ แพ็กเกจ", m: "/เดือน", s: "Starter", p: "Pro", x: "วิดีโอ AI เพิ่ม 1 คลิป", sd: "พากย์เสียง 30 ครั้ง · วิดีโอ AI 2 คลิป · แต่งรูป 5 รูป ต่อเดือน", pd: "พากย์เสียง 100 ครั้ง · วิดีโอ AI 5 คลิป · แต่งรูป 15 รูป ต่อเดือน", xd: "จ่ายครั้งเดียว ไม่ต้องสมัครแพ็กเกจ", b: "เลือก", promo: "🎉 โปรเปิดตัว: ลด 50% เดือนแรกของ Starter ด้วยโค้ด LAUNCH50 (ถึง 31 ม.ค. 2027)", note: "จ่ายด้วยบัตร, Apple Pay หรือ Google Pay ยกเลิกได้ทุกเมื่อที่ปุ่ม จัดการแพ็กเกจ ด้านล่าง", mg: "จัดการแพ็กเกจ", mgw: "กำลังเปิดแพ็กเกจของคุณ…", mgn: "ไม่พบแพ็กเกจที่จ่ายด้วยบัตรในบัญชีนี้ ถ้าจ่ายในแอป Android ให้ยกเลิกใน Google Play", wait: "กำลังเปิดหน้าชำระเงินที่ปลอดภัย…", ok: "✅ ได้รับเงินแล้ว เพิ่มเครดิตให้แล้ว!", cancel: "ยกเลิกการชำระเงินแล้ว ไม่มีการเรียกเก็บเงิน", eb: "🎁 โบนัสคนแรก: พากย์เพิ่ม 10 ครั้ง + วิดีโอพรีเมียม 1 คลิป สำหรับผู้ชำระ 100 คนแรก และราคาคงที่ 12 เดือน", ebok: "🎁 คุณคือ Early bird! เพิ่มพากย์ 10 ครั้งและวิดีโอพรีเมียม 1 คลิปแล้ว ล็อกราคา 12 เดือน" },
    vi: { l: "Lite", ld: "20 lần lồng tiếng địa phương mỗi tháng · không có video AI", t: "⭐ Gói", m: "/tháng", s: "Starter", p: "Pro", x: "Thêm 1 video AI", sd: "30 lần lồng tiếng · 2 video AI · 5 lần chỉnh ảnh mỗi tháng", pd: "100 lần lồng tiếng · 5 video AI · 15 lần chỉnh ảnh mỗi tháng", xd: "Trả một lần, không cần gói", b: "Chọn", promo: "🎉 Ưu đãi ra mắt: giảm 50% tháng đầu gói Starter với mã LAUNCH50 (đến 31/01/2027).", note: "Thanh toán bằng thẻ, Apple Pay hoặc Google Pay. Huỷ bất cứ lúc nào bằng nút Quản lý gói bên dưới.", mg: "Quản lý gói", mgw: "Đang mở gói của bạn…", mgn: "Không tìm thấy gói trả bằng thẻ trong tài khoản này. Nếu bạn trả trong app Android, hãy huỷ trong Google Play.", wait: "Đang mở trang thanh toán an toàn…", ok: "✅ Đã nhận thanh toán. Đã cộng lượt!", cancel: "Đã huỷ thanh toán. Không bị trừ tiền.", eb: "🎁 Ưu đãi sớm: +10 lượt lồng tiếng + 1 video cao cấp cho 100 người trả tiền đầu tiên, giữ nguyên giá 12 tháng.", ebok: "🎁 Bạn là early bird! Đã cộng 10 lượt lồng tiếng và 1 video cao cấp. Giá được giữ 12 tháng." },
    pt: { l: "Lite", ld: "20 dublagens com gíria por mês · sem vídeo de IA", t: "⭐ Planos", m: "/mês", s: "Starter", p: "Pro", x: "1 vídeo de IA extra", sd: "30 dublagens · 2 vídeos de IA · 5 edições de foto por mês", pd: "100 dublagens · 5 vídeos de IA · 15 edições de foto por mês", xd: "Pagamento único, sem plano", b: "Escolher", promo: "🎉 Oferta de lançamento: 50% off no primeiro mês do Starter com o código LAUNCH50 (até 31/01/2027).", note: "Pague com cartão, Apple Pay ou Google Pay. Cancele quando quiser em Gerenciar plano abaixo.", mg: "Gerenciar plano", mgw: "Abrindo seu plano…", mgn: "Nenhum plano no cartão nesta conta. Se pagou no app Android, cancele no Google Play.", wait: "Abrindo pagamento seguro…", ok: "✅ Pagamento recebido. Créditos adicionados!", cancel: "Pagamento cancelado. Nada foi cobrado.", eb: "🎁 Bônus early bird: +10 dublagens + 1 vídeo premium para os 100 primeiros pagantes, e seu preço fica igual por 12 meses.", ebok: "🎁 Você é early bird! +10 dublagens e 1 vídeo premium adicionados. Seu preço fica travado por 12 meses." },
    ta: { l: "Lite", ld: "மாதம் 20 பேச்சு வழக்கு குரல் டப் · AI வீடியோ இல்லை", t: "⭐ திட்டங்கள்", m: "/மாதம்", s: "Starter", p: "Pro", x: "கூடுதல் 1 AI வீடியோ", sd: "மாதம் 30 குரல் டப் · 2 AI வீடியோ · 5 புகைப்பட எடிட்", pd: "மாதம் 100 குரல் டப் · 5 AI வீடியோ · 15 புகைப்பட எடிட்", xd: "ஒரு முறை கட்டணம், திட்டம் தேவையில்லை", b: "தேர்வு செய்", promo: "🎉 அறிமுக சலுகை: LAUNCH50 குறியீட்டுடன் Starter முதல் மாதம் 50% தள்ளுபடி (31 ஜன 2027 வரை).", note: "கார்டு, Apple Pay அல்லது Google Pay மூலம் பணம் செலுத்துங்கள். கீழே உள்ள Manage plan மூலம் எப்போது வேண்டுமானாலும் ரத்து செய்யலாம்.", mg: "Manage plan", mgw: "உங்கள் திட்டம் திறக்கப்படுகிறது…", mgn: "இந்த account-ல் card plan இல்லை. Android app-ல் பணம் செலுத்தியிருந்தால் Google Play-ல் ரத்து செய்யுங்கள்.", wait: "பாதுகாப்பான கட்டணப் பக்கம் திறக்கப்படுகிறது…", ok: "✅ பணம் பெறப்பட்டது. கிரெடிட்கள் சேர்க்கப்பட்டன!", cancel: "கட்டணம் ரத்து செய்யப்பட்டது. எந்தத் தொகையும் வசூலிக்கப்படவில்லை.", eb: "🎁 முன்னோடி போனஸ்: முதல் 100 பேருக்கு +10 டப் + 1 பிரீமியம் வீடியோ, உங்கள் விலை 12 மாதங்களுக்கு மாறாது.", ebok: "🎁 நீங்கள் முன்னோடி! +10 டப் மற்றும் 1 பிரீமியம் வீடியோ சேர்க்கப்பட்டன. உங்கள் விலை 12 மாதங்களுக்கு நிலையானது." }
  };
  function lang() { var l = (document.documentElement.lang || "en").slice(0, 3); return L[l] ? l : (L[l.slice(0, 2)] ? l.slice(0, 2) : "en"); }
  // International (English) is stored as "EN": prices and checkout in US dollars (server maps INTL -> usd).
  // The app stores Tamil Nadu as "ta-IN": that is India, so price and charge in INR (server also accepts "ta-IN").
  function ctry() { var c = localStorage.getItem("kk-country"); if (c === "ta-IN") c = "IN"; if (/^(EN|SG|SA|AE|MX|CO|TR|EG|NG|TW|BD|LK)$/.test(c || "")) c = "INTL"; return PRICES[c] ? c : "MY"; }
  function note(msg) { try { if (window.kkToast) return window.kkToast(msg); } catch (e) {} alert(msg); }

  async function go(plan) {
    var t = L[lang()];
    var s = (await sb.auth.getSession()).data.session; if (!s) { note("Please log in first."); return; }
    note(t.wait);
    try {
      var r = await fetch(PAY, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + s.access_token, apikey: SB_KEY }, body: JSON.stringify({ action: "checkout", plan: plan, country: ctry() }) });
      var j = await r.json(); if (j.url) location.href = j.url; else note(j.error || "Payment error");
    } catch (e) { note("Payment error: " + e.message); }
  }

  // 27 Dec 2026: "Manage plan" opens the Stripe billing portal (change card, cancel) for card payers on the website / iPhone.
  // Android app payers cancel in Google Play (this file is not loaded in the Play app).
  async function manage() {
    var t = L[lang()];
    var s = (await sb.auth.getSession()).data.session; if (!s) { note("Please log in first."); return; }
    note(t.mgw);
    try {
      var r = await fetch(PAY, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + s.access_token, apikey: SB_KEY }, body: JSON.stringify({ action: "portal" }) });
      var j = await r.json(); if (j.url) location.href = j.url; else note(j.none ? t.mgn : (j.error || "Payment error"));
    } catch (e) { note("Payment error: " + e.message); }
  }

  function render() {
    var box = document.getElementById("kkPlans"); if (!box) return;
    var t = L[lang()], p = PRICES[ctry()];
    function row(k, name, price, per, desc) {
      return '<div style="border:1px solid #3a3547;border-radius:14px;padding:12px;margin-top:10px;display:flex;align-items:center;gap:10px">'
        + '<div style="flex:1"><b>' + name + '</b> <span style="color:#ff3d6e;font-weight:800">' + price + '</span><span class="small mute">' + per + '</span><div class="small mute">' + desc + '</div></div>'
        + '<button type="button" class="btn" data-plan="' + k + '" style="width:auto;margin:0;padding:10px 16px">' + t.b + '</button></div>';
    }
    box.innerHTML = '<h2>' + t.t + '</h2><p class="small" style="color:#f5c542">' + t.promo + '</p>' + (window.KK_EARLY_BIRD ? '<p class="small" style="color:#7ee0a1">' + t.eb + '</p>' : '')
      + row("lite", t.l, p.lite, t.m, t.ld) + row("starter", t.s, p.starter, t.m, t.sd) + row("pro", t.p, p.pro, t.m, t.pd) + row("extra", t.x, p.extra, "", t.xd)
      + '<p class="small mute" style="margin-top:10px">' + t.note + '</p>'
      + '<button type="button" class="btn alt" id="kkManage" style="min-height:44px">' + t.mg + '</button>';
    var mb = document.getElementById("kkManage"); if (mb) mb.onclick = manage;
    box.querySelectorAll("[data-plan]").forEach(function (b) { b.onclick = function () { go(b.getAttribute("data-plan")); }; });
  }

  function mount() {
    var acc = document.getElementById("mCredits"); if (!acc || document.getElementById("kkPlans")) return;
    var card = document.createElement("div"); card.className = "card"; card.id = "kkPlans";
    var accountCard = acc.closest(".card"); accountCard.parentNode.insertBefore(card, accountCard);
    render();
    // re-render when language or country changes
    new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("#cPills .pill")) setTimeout(render, 30); }, true);
    // "top up" links and no-credit messages go to Plans
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href*="KolabKu%20top%20up"]');
      if (a) { e.preventDefault(); openPlans(); }
    }, true);
  }
  function openPlans() { var b = document.querySelector('#tabs button[data-t="more"]'); if (b) b.click(); setTimeout(function () { var p = document.getElementById("kkPlans"); if (p) p.scrollIntoView({ behavior: "smooth" }); }, 100); }
  window.kkOpenPlans = openPlans;

  async function afterReturn() {
    var q = new URLSearchParams(location.search), id = q.get("paid");
    if (q.get("pay") === "cancel") { note(L[lang()].cancel); history.replaceState(null, "", location.pathname); return; }
    if (!id) return;
    for (var i = 0; i < 6; i++) {
      var s = (await sb.auth.getSession()).data.session; if (s) {
        try {
          var r = await fetch(PAY, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + s.access_token, apikey: SB_KEY }, body: JSON.stringify({ action: "confirm", session_id: id }) });
          var j = await r.json(); if (j.paid) { note(j.early_bird ? L[lang()].ebok : L[lang()].ok); try { if (window.kkLoadMe) window.kkLoadMe(); } catch (e) {} history.replaceState(null, "", location.pathname); return; }
        } catch (e) {}
      }
      await new Promise(function (r) { setTimeout(r, 1500); });
    }
  }

  function start() { mount(); afterReturn(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
