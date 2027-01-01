/* KolabKu plan & Stripe checkout. Loaded after the main page script.
   1 Jan 2027 (Kaarti): one plan, RM14.90 for 50 clips a month, first video free; Lite, Starter, Pro, LAUNCH50 and early bird are gone. */
(function () {
  var SB_URL = "https://okotkpoagvnrktpsftap.supabase.co", SB_KEY = "sb_publishable_Ipx8aDVVWev3uP3SV1ljaw_VL5gkkxJ";
  var sb = window.supabase.createClient(SB_URL, SB_KEY);
  var PAY = SB_URL + "/functions/v1/kolabku-pay";
  // 1 Jan 2027 (Kaarti): one plan, 50 clips a month. Only Malaysia has a price so far; a country without one shows "coming soon".
  // To open a country: put its price in PLAN here and in CLIPS50 (functions/kolabku-pay). Each country shows its own currency only.
  var PLAN = { MY: "RM14.90" };
  var EXTRA = { MY: "RM13.91", ID: "Rp41.000", PH: "₱158", TH: "฿95", VN: "68.000₫", BR: "R$16,70", IN: "₹239" };
  var L = {
    en: {"t": "Plan", "n": "50 clips a month", "m": "/month", "d": "Each clip becomes ready 15 s and 30 s videos with slang captions and music, for up to 8 countries.", "soon": "The monthly price for your country is coming soon. Your first video is free now.", "x": "1 extra AI photo video", "xd": "One-off, no plan needed", "b": "Choose", "note": "Pay by card, Apple Pay or Google Pay. Cancel any time here.", "wait": "Opening secure payment…", "ok": "Payment received. Your 50 clips are ready.", "okx": "Payment received. Your AI video is added.", "cancel": "Payment cancelled. No charge was made.", "on": "Your plan is on", "left": "{n} of {of} clips left this month", "free1": "Your first video is free. Use your own clip.", "free0": "Your free video is used.", "stop": "Cancel plan", "sure": "Cancel your plan? You can use it until the end of the month you paid for.", "stopped": "Your plan stops on {d}. You will not be charged again.", "err": "Could not do that just now. Please try again.", "login": "Please log in first."},
    ms: {"t": "Pelan", "n": "50 klip sebulan", "m": "/bulan", "d": "Setiap klip jadi video 15 s dan 30 s siap guna, dengan kapsyen slanga dan muzik, sehingga 8 negara.", "soon": "Harga bulanan untuk negara anda akan datang. Video pertama anda percuma sekarang.", "x": "1 video gambar AI tambahan", "xd": "Sekali bayar, tak perlu pelan", "b": "Pilih", "note": "Bayar dengan kad, Apple Pay atau Google Pay. Boleh batal bila-bila masa di sini.", "wait": "Membuka bayaran selamat…", "ok": "Bayaran diterima. 50 klip anda sedia.", "okx": "Bayaran diterima. Video AI anda ditambah.", "cancel": "Bayaran dibatalkan. Tiada caj.", "on": "Pelan anda aktif", "left": "Baki {n} daripada {of} klip bulan ini", "free1": "Video pertama anda percuma. Guna klip anda sendiri.", "free0": "Video percuma anda sudah digunakan.", "stop": "Batal pelan", "sure": "Batal pelan anda? Anda boleh guna sampai hujung bulan yang sudah dibayar.", "stopped": "Pelan anda tamat pada {d}. Tiada caj lagi.", "err": "Tak berjaya sekarang. Sila cuba lagi.", "login": "Sila log masuk dahulu."},
    id: {"t": "Paket", "n": "50 klip per bulan", "m": "/bulan", "d": "Setiap klip jadi video 15 d dan 30 d siap pakai, dengan caption gaul dan musik, sampai 8 negara.", "soon": "Harga bulanan untuk negaramu segera hadir. Video pertamamu gratis sekarang.", "x": "1 video foto AI tambahan", "xd": "Sekali bayar, tanpa paket", "b": "Pilih", "note": "Bayar pakai kartu, Apple Pay atau Google Pay. Bisa berhenti kapan saja di sini.", "wait": "Membuka pembayaran aman…", "ok": "Pembayaran diterima. 50 klipmu siap.", "okx": "Pembayaran diterima. Video AI ditambahkan.", "cancel": "Pembayaran dibatalkan. Tidak ada tagihan.", "on": "Paketmu aktif", "left": "Sisa {n} dari {of} klip bulan ini", "free1": "Video pertamamu gratis. Pakai klipmu sendiri.", "free0": "Video gratismu sudah dipakai.", "stop": "Berhenti paket", "sure": "Berhenti dari paket ini? Masih bisa dipakai sampai akhir bulan yang sudah dibayar.", "stopped": "Paketmu berhenti pada {d}. Tidak ada tagihan lagi.", "err": "Belum berhasil. Coba lagi.", "login": "Silakan login dulu."},
    fil: {"t": "Plan", "n": "50 clip kada buwan", "m": "/buwan", "d": "Bawat clip ay nagiging handang 15 s at 30 s na video, may slang na caption at music, hanggang 8 bansa.", "soon": "Malapit na ang buwanang presyo para sa bansa mo. Libre ngayon ang unang video mo.", "x": "1 extra AI photo video", "xd": "Isang bayad lang, walang plan", "b": "Piliin", "note": "Magbayad gamit ang card, Apple Pay o Google Pay. Puwedeng mag-cancel dito anumang oras.", "wait": "Binubuksan ang secure na bayad…", "ok": "Natanggap ang bayad. Handa na ang 50 clip mo.", "okx": "Natanggap ang bayad. Nadagdag ang AI video mo.", "cancel": "Na-cancel ang bayad. Walang nasingil.", "on": "Naka-on ang plan mo", "left": "{n} sa {of} clip ang natitira ngayong buwan", "free1": "Libre ang unang video mo. Gamitin ang sarili mong clip.", "free0": "Nagamit mo na ang libreng video.", "stop": "I-cancel ang plan", "sure": "I-cancel ang plan mo? Magagamit mo pa ito hanggang matapos ang buwang binayaran mo.", "stopped": "Titigil ang plan mo sa {d}. Wala nang sisingilin.", "err": "Hindi nagawa ngayon. Subukan ulit.", "login": "Mag-log in muna."},
    th: {"t": "แพ็กเกจ", "n": "50 คลิปต่อเดือน", "m": "/เดือน", "d": "แต่ละคลิปกลายเป็นวิดีโอ 15 วิ และ 30 วิ พร้อมแคปชันภาษาบ้านๆ และเพลง ได้สูงสุด 8 ประเทศ", "soon": "ราคารายเดือนสำหรับประเทศของคุณกำลังจะมา ตอนนี้วิดีโอแรกฟรี", "x": "วิดีโอ AI จากรูปเพิ่ม 1 คลิป", "xd": "จ่ายครั้งเดียว ไม่ต้องมีแพ็กเกจ", "b": "เลือก", "note": "จ่ายด้วยบัตร Apple Pay หรือ Google Pay ยกเลิกได้ที่นี่ทุกเมื่อ", "wait": "กำลังเปิดหน้าชำระเงินที่ปลอดภัย…", "ok": "ได้รับเงินแล้ว 50 คลิปพร้อมใช้", "okx": "ได้รับเงินแล้ว เพิ่มวิดีโอ AI ให้แล้ว", "cancel": "ยกเลิกการชำระเงินแล้ว ไม่มีการเรียกเก็บเงิน", "on": "แพ็กเกจของคุณเปิดอยู่", "left": "เดือนนี้เหลือ {n} จาก {of} คลิป", "free1": "วิดีโอแรกฟรี ใช้คลิปของคุณเอง", "free0": "ใช้วิดีโอฟรีไปแล้ว", "stop": "ยกเลิกแพ็กเกจ", "sure": "ยกเลิกแพ็กเกจไหม? ยังใช้ได้จนจบเดือนที่จ่ายแล้ว", "stopped": "แพ็กเกจจะหยุดวันที่ {d} ไม่มีการเรียกเก็บเงินอีก", "err": "ตอนนี้ทำไม่ได้ ลองอีกครั้ง", "login": "เข้าสู่ระบบก่อน"},
    vi: {"t": "Gói", "n": "50 clip mỗi tháng", "m": "/tháng", "d": "Mỗi clip thành video 15 giây và 30 giây dùng ngay, có phụ đề tiếng lóng và nhạc, tối đa 8 nước.", "soon": "Giá theo tháng cho nước bạn sắp có. Video đầu tiên của bạn đang miễn phí.", "x": "Thêm 1 video AI từ ảnh", "xd": "Trả một lần, không cần gói", "b": "Chọn", "note": "Trả bằng thẻ, Apple Pay hoặc Google Pay. Huỷ tại đây bất cứ lúc nào.", "wait": "Đang mở trang thanh toán an toàn…", "ok": "Đã nhận thanh toán. 50 clip của bạn đã sẵn sàng.", "okx": "Đã nhận thanh toán. Đã thêm video AI.", "cancel": "Đã huỷ thanh toán. Không bị trừ tiền.", "on": "Gói của bạn đang bật", "left": "Tháng này còn {n} trong {of} clip", "free1": "Video đầu tiên miễn phí. Dùng clip của chính bạn.", "free0": "Bạn đã dùng video miễn phí.", "stop": "Huỷ gói", "sure": "Huỷ gói? Bạn vẫn dùng được đến hết tháng đã trả.", "stopped": "Gói của bạn dừng vào {d}. Không bị trừ tiền nữa.", "err": "Chưa làm được lúc này. Hãy thử lại.", "login": "Hãy đăng nhập trước."},
    pt: {"t": "Plano", "n": "50 clipes por mês", "m": "/mês", "d": "Cada clipe vira vídeos prontos de 15 s e 30 s, com legenda em gíria e música, para até 8 países.", "soon": "O preço mensal para o seu país chega em breve. Seu primeiro vídeo é grátis agora.", "x": "1 vídeo de foto com IA extra", "xd": "Pagamento único, sem plano", "b": "Escolher", "note": "Pague com cartão, Apple Pay ou Google Pay. Cancele aqui quando quiser.", "wait": "Abrindo pagamento seguro…", "ok": "Pagamento recebido. Seus 50 clipes estão prontos.", "okx": "Pagamento recebido. Seu vídeo de IA foi adicionado.", "cancel": "Pagamento cancelado. Nada foi cobrado.", "on": "Seu plano está ativo", "left": "Restam {n} de {of} clipes neste mês", "free1": "Seu primeiro vídeo é grátis. Use seu próprio clipe.", "free0": "Seu vídeo grátis já foi usado.", "stop": "Cancelar plano", "sure": "Cancelar o plano? Você pode usar até o fim do mês já pago.", "stopped": "Seu plano termina em {d}. Não haverá nova cobrança.", "err": "Não deu certo agora. Tente de novo.", "login": "Entre na sua conta primeiro."},
    ta: {"t": "திட்டம்", "n": "மாதம் 50 clip", "m": "/மாதம்", "d": "ஒவ்வொரு clip-உம் slang caption, music-உடன் 15 s, 30 s வீடியோ ஆகும். 8 நாடுகள் வரை.", "soon": "உங்க நாட்டுக்கான மாத விலை சீக்கிரம் வரும். முதல் வீடியோ இப்போ இலவசம்.", "x": "கூடுதல் 1 AI photo வீடியோ", "xd": "ஒரு முறை கட்டணம், திட்டம் தேவையில்லை", "b": "தேர்வு செய்", "note": "Card, Apple Pay அல்லது Google Pay. எப்போ வேணும்னாலும் இங்கேயே cancel பண்ணலாம்.", "wait": "பாதுகாப்பான payment page திறக்குது…", "ok": "பணம் வந்தாச்சு. உங்க 50 clip ready.", "okx": "பணம் வந்தாச்சு. AI வீடியோ சேர்த்தாச்சு.", "cancel": "Payment cancel ஆச்சு. பணம் எடுக்கல.", "on": "உங்க திட்டம் active", "left": "இந்த மாதம் {of}-ல {n} clip மீதி", "free1": "முதல் வீடியோ இலவசம். உங்க சொந்த clip-ஐ use பண்ணுங்க.", "free0": "உங்க இலவச வீடியோ முடிஞ்சது.", "stop": "திட்டத்தை cancel பண்ணு", "sure": "திட்டத்தை cancel பண்ணவா? கட்டின மாதம் முடியும் வரை use பண்ணலாம்.", "stopped": "உங்க திட்டம் {d} அன்று நிற்கும். இனி பணம் எடுக்கப்படாது.", "err": "இப்போ முடியல. மறுபடி try பண்ணுங்க.", "login": "முதல்ல login பண்ணுங்க."}
  };
  // Premium (1 Jan 2027). Order: name, lead line, what is inside, move-up button, on, who it is for, move-up note, test note
  var PM = {"en": ["Premium", "Everything in the 50 clips plan, plus every month:", ["30 voice dubs", "2 AI photo videos", "10 AI photo edits", "1 weekly check-up of your videos, every 7 days"], "Move up", "Your plan is on", "Best for selling in many countries", "The days left on your 50 clips plan come off your next bill.", "Test page. Nobody can pay here yet."], "ms": ["Premium", "Semua dalam pelan 50 klip, dan setiap bulan:", ["30 alih suara", "2 video gambar AI", "10 edit gambar AI", "1 semakan video anda setiap 7 hari"], "Naik taraf", "Pelan anda aktif", "Sesuai untuk jual ke banyak negara", "Baki hari pelan 50 klip anda ditolak dari bil seterusnya.", "Halaman ujian. Belum boleh bayar di sini."], "id": ["Premium", "Semua isi paket 50 klip, plus tiap bulan:", ["30 dubbing suara", "2 video foto AI", "10 edit foto AI", "1 cek mingguan videomu, tiap 7 hari"], "Naik paket", "Paketmu aktif", "Cocok untuk jualan ke banyak negara", "Sisa hari paket 50 klip dipotong dari tagihan berikutnya.", "Halaman uji coba. Belum bisa bayar di sini."], "fil": ["Premium", "Lahat ng nasa 50 clip na plan, at bawat buwan:", ["30 voice dub", "2 AI photo video", "10 AI photo edit", "1 check-up ng videos mo, kada 7 araw"], "Mag-upgrade", "Naka-on ang plan mo", "Para sa nagbebenta sa maraming bansa", "Ibabawas sa susunod na bill ang natitirang araw ng 50 clip plan mo.", "Test page ito. Hindi pa puwedeng magbayad dito."], "th": ["พรีเมียม", "ทุกอย่างในแพ็กเกจ 50 คลิป และทุกเดือนยังได้:", ["พากย์เสียง 30 คลิป", "วิดีโอ AI จากรูป 2 คลิป", "แต่งรูปด้วย AI 10 รูป", "ตรวจวิดีโอของคุณทุก 7 วัน"], "อัปเกรด", "แพ็กเกจของคุณเปิดอยู่", "เหมาะกับคนขายหลายประเทศ", "วันที่เหลือของแพ็กเกจ 50 คลิปจะหักจากบิลถัดไป", "หน้าทดสอบ ยังจ่ายเงินที่นี่ไม่ได้"], "vi": ["Premium", "Mọi thứ trong gói 50 clip, thêm mỗi tháng:", ["30 lần lồng tiếng", "2 video AI từ ảnh", "10 lần sửa ảnh bằng AI", "1 lần kiểm tra video của bạn mỗi 7 ngày"], "Nâng cấp", "Gói của bạn đang bật", "Hợp với người bán ở nhiều nước", "Số ngày còn lại của gói 50 clip được trừ vào hoá đơn sau.", "Trang thử. Chưa thể thanh toán ở đây."], "pt": ["Premium", "Tudo do plano de 50 clipes e, todo mês:", ["30 dublagens", "2 vídeos de foto com IA", "10 edições de foto com IA", "1 análise dos seus vídeos a cada 7 dias"], "Mudar", "Seu plano está ativo", "Ideal para vender em vários países", "Os dias restantes do plano de 50 clipes são descontados da próxima conta.", "Página de teste. Ainda não dá para pagar aqui."], "ta": ["Premium", "50 clip திட்டத்துல இருக்கிறது எல்லாம், கூடவே மாதம்:", ["30 voice dub", "2 AI photo வீடியோ", "10 AI photo edit", "7 நாளுக்கு ஒரு முறை உங்க வீடியோ check-up"], "மேல போ", "உங்க திட்டம் active", "பல நாடுகள்ல விற்கிறவங்களுக்கு", "50 clip திட்டத்துல மீதி நாள் அடுத்த bill-ல கழியும்.", "இது test page. இங்க இன்னும் பணம் கட்ட முடியாது."]};
  var PREMIUM = { MY: "RM39.20" }; // same country rule as PLAN above
  var TEST = !!window.KK_TEST; // the test page never opens a payment
  function lang() { var l = (document.documentElement.lang || "en").slice(0, 3); return L[l] ? l : (L[l.slice(0, 2)] ? l.slice(0, 2) : "en"); }
  function ctry() { return window.kkCtry ? window.kkCtry() : "MY"; } // set in the app page
  function note(msg) { try { if (window.kkToast) return window.kkToast(msg); } catch (e) {} alert(msg); }

  async function ask(body) {
    var s = (await sb.auth.getSession()).data.session; if (!s) throw new Error(L[lang()].login);
    var r = await fetch(PAY, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + s.access_token, apikey: SB_KEY }, body: JSON.stringify(body) });
    return r.json();
  }
  async function go(plan) {
    var t = L[lang()]; if (TEST) { note(PM[lang()][7]); return; } note(t.wait);
    try { var j = await ask({ action: "checkout", plan: plan, country: ctry() }); if (j.url) location.href = j.url; else note(j.error || t.err); }
    catch (e) { note(e.message || t.err); }
  }
  var mine = null; // the live subscription from Stripe: {active, cancelled, until}
  async function loadMine() {
    if (TEST) return;
    try { mine = await ask({ action: "my_plan" }); if (mine.active) { render(); if (window.kkLoadMe) window.kkLoadMe(); } } catch (e) {}
  }
  function day(iso) { try { return new Date(iso).toLocaleDateString(document.documentElement.lang || "en", { day: "numeric", month: "short", year: "numeric" }); } catch (e) { return String(iso || "").slice(0, 10); } }
  async function stop(b) {
    var t = L[lang()];
    if (!b.getAttribute("data-sure")) { b.setAttribute("data-sure", "1"); document.getElementById("kkStopQ").textContent = t.sure; b.classList.remove("alt"); return; } // second tap cancels
    b.disabled = true;
    try { var j = await ask({ action: "cancel" }); if (j.active && j.cancelled) { mine = j; render(); note(t.stopped.replace("{d}", day(j.until))); return; } note(j.error || t.err); } catch (e) { note(t.err); }
    b.disabled = false;
  }

  function render() {
    var box = document.getElementById("kkPlans"); if (!box) return;
    var t = L[lang()], c = ctry(), me = window.kkME || {}, q = me.clips, on = !!(q && q.plan) || !!(mine && mine.active), price = PLAN[c];
    var pt = PM[lang()], pmOn = !!(me.premium || (mine && mine.active && mine.plan === "premium")), pp = PREMIUM[c];
    function prem() {
      if (!pp && !pmOn) return "";
      return '<div class="kkPm' + (pmOn ? " on" : "") + '"><div class="kkPmT"><div><b>' + pt[0] + '</b>' + (pmOn ? '<span class="kkPmOn">' + pt[4] + '</span>' : ' <span class="kkPmP">' + pp + '</span><span class="small mute">' + t.m + '</span>') + '</div>'
        + (pmOn ? '' : '<button type="button" class="btn" data-plan="premium">' + (on ? pt[3] : t.b) + '</button>') + '</div>'
        + '<p>' + pt[1] + '</p><ul>' + pt[2].map(function (x) { return '<li>' + x + '</li>'; }).join("") + '</ul>'
        + (on && !pmOn ? '<p class="small mute">' + pt[6] + '</p>' : '') + '</div>';
    }
    function row(k, name, price, per, desc) {
      return '<div style="border:1px solid #3a3547;border-radius:14px;padding:12px;margin-top:10px;display:flex;align-items:center;gap:10px">'
        + '<div style="flex:1"><b>' + name + '</b> ' + (price ? '<span style="color:#ff3d6e;font-weight:800">' + price + '</span><span class="small mute">' + per + '</span>' : '') + '<div class="small mute">' + desc + '</div></div>'
        + (k && price ? '<button type="button" class="btn" data-plan="' + k + '" style="width:auto;margin:0;padding:10px 16px">' + t.b + '</button>' : '') + '</div>';
    }
    var left = q ? (q.plan ? t.left.replace("{n}", q.left).replace("{of}", q.of) : q.left > 0 ? t.free1 : t.free0) : "";
    var h = '<h2>' + t.t + '</h2>' + (left ? '<p class="small" id="kkLeft"><b>' + left + '</b></p>' : '');
    if (on) {
      h += pmOn ? prem() : row("", t.on, "", "", t.n + ". " + t.d) + prem();
      if (mine && mine.active) h += mine.cancelled ? '<p class="small mute">' + t.stopped.replace("{d}", day(mine.until)) + '</p>' : '<p class="small" id="kkStopQ"></p><button type="button" class="btn alt" id="kkStop">' + t.stop + '</button>';
    } else h += price ? row("clips50", t.n, price, t.m, t.d) : row("", t.n, "", "", t.d + " " + t.soon);
    if (!on) h += prem();
    if (EXTRA[c]) h += row("extra", t.x, EXTRA[c], "", t.xd);
    if (price || EXTRA[c]) h += '<p class="small mute" style="margin-top:10px">' + t.note + '</p>';
    box.innerHTML = h;
    box.querySelectorAll("[data-plan]").forEach(function (b) { b.onclick = function () { go(b.getAttribute("data-plan")); }; });
    var s = document.getElementById("kkStop"); if (s) s.onclick = function () { stop(s); };
  }
  window.kkPlansRender = render;
  (function () { var s = document.createElement("style"); s.textContent = ".kkPm{border:1px solid var(--pink,#E0335F);box-shadow:inset 0 0 0 1px var(--pink,#E0335F);border-radius:16px;padding:12px 12px 12px 14px;margin-top:10px;background:var(--card,#fff)}.kkPmT{display:flex;align-items:center;gap:12px}.kkPmT>div{flex:1}.kkPm b{font-size:16px}.kkPmP{color:var(--pink,#E0335F);font-weight:800;margin-left:2px}.kkPmOn{display:inline-block;margin-left:8px;padding:2px 10px;border-radius:99px;background:#E8F6F0;color:#14694C;font-size:13px;font-weight:700}#kkPlans .kkPm .btn{width:auto;margin:0;flex:none}.kkPm p{margin:6px 0 0;font-size:13.5px;line-height:1.4}.kkPm ul{margin:6px 0 0;padding:0;list-style:none;display:grid;gap:4px}.kkPm li{position:relative;padding-left:24px;font-size:14.5px;line-height:1.35;font-weight:600}.kkPm li:before{content:'';position:absolute;left:3px;top:3px;width:6px;height:11px;border:solid var(--pink,#E0335F);border-width:0 2.5px 2.5px 0;transform:rotate(45deg)}@media(min-width:620px){.kkPm ul{grid-template-columns:1fr 1fr}}"; document.head.appendChild(s); })();

  function mount() {
    var acc = document.getElementById("mCredits"); if (!acc || document.getElementById("kkPlans")) return;
    var card = document.createElement("div"); card.className = "card"; card.id = "kkPlans"; card.style.scrollMarginTop = "84px";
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
          var j = await r.json(); if (j.paid) { note(j.plan === "extra" ? L[lang()].okx : L[lang()].ok); try { if (window.kkLoadMe) window.kkLoadMe(); } catch (e) {} setTimeout(loadMine, 4000); history.replaceState(null, "", location.pathname); return; }
        } catch (e) {}
      }
      await new Promise(function (r) { setTimeout(r, 1500); });
    }
  }

  function start() { mount(); afterReturn(); setTimeout(loadMine, 2500); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
