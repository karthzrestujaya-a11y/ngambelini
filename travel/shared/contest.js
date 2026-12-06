/* NBN Travel — "Foto Trip Terbaik" photo contest (6 Dec 2026 – 31 Jan 2027). Route: #contest
   Skill contest: winners chosen by the NBN judging team on written criteria (no lucky draw, no chance).
   Prize: iPhone 18 Pro Max if 1,200 paid Trip Pass members are reached; otherwise a Hat Yai trip for 2 + 5 x RM500 travel vouchers.
   Entry needs a Trip Pass paid in the contest period (checked in the database too). Max 5 entries per member. */
(function () {
  var TARGET = 1200;
  var TAG = "#NBNTripTerbaik";

  function log(ev, d) {
    try {
      fetch("https://okotkpoagvnrktpsftap.supabase.co/rest/v1/events", { method: "POST", keepalive: true,
        headers: { "apikey": "sb_publishable_Ipx8aDVVWev3uP3SV1ljaw_VL5gkkxJ", "Content-Type": "application/json", "Prefer": "return=minimal" },
        body: JSON.stringify({ sid: localStorage.getItem("nbn-sid") || "", ev: ev, src: window.nbnSrc ? window.nbnSrc("direct") : "direct", detail: String(d || "").slice(0, 120) }) }).catch(function () {});
    } catch (e) {}
  }
  function rpc(name) {
    if (!window.NBN_SB) return Promise.resolve(null);
    return window.NBN_SB.rpc(name).then(function (r) { return r && !r.error ? r.data : null; }, function () { return null; });
  }

  function terms(L) {
    var T = [
      ["Penganjur: Restu Jaaya Dot Net Sdn Bhd (202501003440), pemilik NBN – Ngam Beli Ni (ngambelini.com).", "Organiser: Restu Jaaya Dot Net Sdn Bhd (202501003440), owner of NBN – Ngam Beli Ni (ngambelini.com)."],
      ["Tempoh: 6 Disember 2026 hingga 31 Januari 2027, 11:59 malam (waktu Malaysia).", "Period: 6 December 2026 to 31 January 2027, 11:59pm (Malaysia time)."],
      ["Layak: pemastautin Malaysia berumur 18 tahun ke atas, ada akaun NBN dan membeli Pas Trip NBN dalam tempoh peraduan. Pekerja penganjur dan keluarga terdekat mereka tidak layak.", "Eligible: Malaysian residents aged 18+, with an NBN account, who buy an NBN Trip Pass during the contest period. The organiser's staff and their immediate families are not eligible."],
      ["Cara masuk: kongsi foto trip anda di Facebook, Instagram atau TikTok (akaun awam) dengan tag @ngambelini dan " + TAG + ", kemudian hantar pautan post di halaman ini. Maksimum 5 penyertaan setiap ahli.", "How to enter: post your trip photo on Facebook, Instagram or TikTok (public account) tagging @ngambelini and " + TAG + ", then submit the post link on this page. Maximum 5 entries per member."],
      ["Foto mesti diambil sendiri oleh peserta, asli, dan tidak mengandungi kandungan lucah, kebencian, jenama pihak ketiga yang menonjol atau wajah orang lain tanpa izin mereka.", "Photos must be taken by the entrant, original, and must not contain offensive or hateful content, prominent third-party brands, or other people's faces without their consent."],
      ["Ini peraduan kemahiran, bukan cabutan bertuah. Pemenang dipilih oleh panel juri NBN berdasarkan: kreativiti (10 markah), cerita/kapsyen (10 markah) dan rasa perjalanan (10 markah). Keputusan juri adalah muktamad. Tiada unsur nasib.", "This is a skill contest, not a lucky draw. Winners are chosen by the NBN judging panel on: creativity (10 points), story/caption (10 points) and travel feel (10 points). The judges' decision is final. No element of chance."],
      ["Hadiah: jika 1,200 ahli Pas Trip berbayar dicapai dalam tempoh peraduan, Tempat 1 menang 1 unit iPhone 18 Pro Max 256GB (RM5,999). Jika tidak dicapai, Tempat 1 menang trip Hat Yai untuk 2 orang (nilai sehingga RM1,500) dan Tempat 2–6 masing-masing menang baucar perjalanan RM500. Kiraan ahli dipaparkan secara langsung di halaman ini.", "Prizes: if 1,200 paid Trip Pass members are reached during the contest period, 1st place wins 1 iPhone 18 Pro Max 256GB (RM5,999). If not reached, 1st place wins a Hat Yai trip for 2 (worth up to RM1,500) and places 2–6 each win a RM500 travel voucher. The member count is shown live on this page."],
      ["Pemenang diumumkan selewat-lewatnya 15 Februari 2027 di halaman ini dan media sosial NBN, dan dihubungi melalui emel/WhatsApp. Pemenang perlu membalas dalam 14 hari dan menunjukkan kad pengenalan, jika tidak hadiah diberi kepada peserta seterusnya.", "Winners are announced by 15 February 2027 on this page and NBN's social media, and contacted by email/WhatsApp. Winners must reply within 14 days and show their IC, or the prize goes to the next entrant."],
      ["Hadiah tidak boleh ditukar kepada wang tunai. Penganjur boleh menggantikan hadiah dengan nilai yang sama jika ia tidak lagi tersedia.", "Prizes cannot be exchanged for cash. The organiser may replace a prize with one of equal value if it becomes unavailable."],
      ["Dengan menyertai, anda membenarkan NBN berkongsi semula foto anda (dengan kredit nama) untuk promosi NBN. Data peribadi digunakan hanya untuk peraduan ini mengikut Notis Privasi NBN.", "By entering, you allow NBN to repost your photo (with name credit) to promote NBN. Personal data is used only for this contest under the NBN Privacy Notice."],
      ["Penyertaan palsu, berulang atau yang melanggar syarat akan dibatalkan. Peraduan ini tidak ditaja atau dikaitkan dengan Apple, Facebook, Instagram atau TikTok.", "Fake, repeated or rule-breaking entries will be removed. This contest is not sponsored by or connected with Apple, Facebook, Instagram or TikTok."]
    ];
    return "<ol class='ct-terms'>" + T.map(function (t) { return "<li>" + L(t[0], t[1]) + "</li>"; }).join("") + "</ol>";
  }

  async function view(el, ctx) {
    var L = ctx.L, esc = ctx.esc;
    document.body.classList.remove("is-front");
    log("contest_view", "");
    var pg = (await rpc("contest_progress")) || { members: 0, target: TARGET, entries: 0 };
    var me = ctx.me ? await rpc("contest_me") : null;
    var pct = Math.min(100, Math.round((pg.members / TARGET) * 100));
    var unlocked = pg.members >= TARGET;

    var action;
    var signup = '<button class="ct-btn ct-signup" data-ctsign>' + esc(L("Daftar PERCUMA dulu ➜", "Sign up FREE first ➜")) + "</button>" +
      '<p class="ct-fine ct-perks">' + esc(L("✔ 1 plan trip AI percuma  ✔ Simpan plan anda  ✔ Dapat berita peraduan", "✔ 1 free AI trip plan  ✔ Save your plan  ✔ Get contest updates")) + "</p>";
    if (!ctx.me) action = signup;
    else if (!me || !me.paid) action = '<button class="ct-btn" id="ctPass">' + esc(L("Beli Pas Trip (RM5.92) untuk sertai", "Get the Trip Pass (RM5.92) to join")) + "</button>" +
      '<p class="ct-fine">' + esc(L("Pas Trip 7 hari: plan AI sehingga 7 hari, imbas menu, terjemah, mod konvoi + layak masuk peraduan.", "7-day Trip Pass: AI plans up to 7 days, menu scan, translate, convoy mode + contest entry.")) + "</p>";
    else if (me.entries >= 5) action = '<p class="ct-ok">' + esc(L("✅ Anda sudah hantar 5 penyertaan. Semoga berjaya!", "✅ You've sent 5 entries. Good luck!")) + "</p>";
    else action = '<form id="ctForm" class="ct-form"><label>' + esc(L("Pautan post anda (Facebook / Instagram / TikTok)", "Your post link (Facebook / Instagram / TikTok)")) + '</label>' +
      '<input name="url" type="url" required placeholder="https://www.instagram.com/p/...">' +
      '<label>' + esc(L("Lokasi foto", "Photo location")) + '</label><input name="town" maxlength="80" placeholder="Hat Yai">' +
      '<label>' + esc(L("Cerita ringkas (pilihan)", "Short story (optional)")) + '</label><textarea name="cap" maxlength="300" rows="2"></textarea>' +
      '<button class="ct-btn" type="submit">' + esc(L("Hantar penyertaan", "Submit entry")) + "</button>" +
      '<p class="ct-fine">' + esc(L("Penyertaan anda: " + me.entries + "/5", "Your entries: " + me.entries + "/5")) + "</p></form>";

    el.innerHTML = '<div class="ct-page">' +
      '<div class="ct-hero"><p class="ct-kick">' + esc(L("PERADUAN FOTO NBN TRAVEL", "NBN TRAVEL PHOTO CONTEST")) + "</p>" +
        "<h1>" + esc(L("Foto Trip Terbaik 🏆", "Best Trip Photo 🏆")) + "</h1>" +
        "<p>" + esc(L("Kongsi momen trip terbaik anda. Juri kami pilih pemenang.", "Share your best trip moment. Our judges pick the winner.")) + "</p>" +
        '<p class="ct-dates">' + esc(L("6 Dis 2026 – 31 Jan 2027", "6 Dec 2026 – 31 Jan 2027")) + "</p>" +
        (ctx.me ? "" : '<div class="ct-herocta">' + signup + "</div>") + "</div>" +

      '<section class="ct-card"><h2>' + esc(L("🎁 Hadiah", "🎁 Prizes")) + "</h2>" +
        '<div class="ct-prize' + (unlocked ? " on" : "") + '"><b>📱 iPhone 18 Pro Max 256GB</b><small>' + esc(L("Dibuka bila 1,200 ahli Pas Trip", "Unlocks at 1,200 Trip Pass members")) + "</small></div>" +
        '<div class="ct-bar"><i style="width:' + Math.max(2, pct) + '%"></i></div>' +
        '<p class="ct-count"><b>' + pg.members.toLocaleString("en-MY") + "</b> / 1,200 " + esc(L("ahli", "members")) + " · " + pct + "%</p>" +
        '<p class="ct-fine">' + esc(L("Jika tidak capai 1,200: trip Hat Yai untuk 2 orang (Tempat 1) + 5 baucar perjalanan RM500 (Tempat 2–6).", "If 1,200 is not reached: a Hat Yai trip for 2 (1st place) + 5 × RM500 travel vouchers (places 2–6).")) + "</p></section>" +

      '<section class="ct-card"><h2>' + esc(L("📸 Cara sertai", "📸 How to join")) + '</h2><ol class="ct-steps">' +
        "<li>" + esc(L("Beli Pas Trip NBN (RM5.92, 7 hari).", "Get the NBN Trip Pass (RM5.92, 7 days).")) + "</li>" +
        "<li>" + esc(L("Plan trip dengan NBN Travel, pergi & ambil foto terbaik.", "Plan your trip with NBN Travel, go & take your best photo.")) + "</li>" +
        "<li>" + esc(L("Post di Facebook, Instagram atau TikTok (awam), tag @ngambelini & " + TAG + ".", "Post it on Facebook, Instagram or TikTok (public), tag @ngambelini & " + TAG + ".")) + "</li>" +
        "<li>" + esc(L("Hantar pautan post di bawah.", "Submit the post link below.")) + "</li></ol>" + action + "</section>" +

      '<section class="ct-card"><h2>' + esc(L("⚖️ Cara juri menilai", "⚖️ How judges score")) + "</h2>" +
        '<p class="ct-fine" style="font-size:14px">' + esc(L("Kreativiti 10 + Cerita/kapsyen 10 + Rasa perjalanan 10 = 30 markah. Dinilai oleh panel juri NBN. Bukan cabutan bertuah.", "Creativity 10 + Story/caption 10 + Travel feel 10 = 30 points. Scored by the NBN judging panel. Not a lucky draw.")) + "</p></section>" +

      '<details class="ct-card"><summary><b>' + esc(L("📄 Terma & Syarat", "📄 Terms & Conditions")) + "</b></summary>" + terms(L) + "</details>" +
      '<button class="ct-share" id="ctShare">' + esc(L("📲 Kongsi peraduan ini", "📲 Share this contest")) + "</button>" +
      '<a class="ct-back" href="#home">‹ ' + esc(L("Kembali ke NBN Travel", "Back to NBN Travel")) + "</a></div>";

    var b;
    el.querySelectorAll("[data-ctsign]").forEach(function (x) { x.onclick = function () { log("contest_signup", ""); ctx.askLogin(function () { ctx.route(); }); }; });
    if (ctx.me && (!me || !me.paid)) { var a = document.createElement("a"); a.className = "ct-free"; a.href = "#home"; a.textContent = L("Belum sedia? Plan trip percuma dulu ›", "Not ready? Plan a free trip first ›"); var pb = el.querySelector("#ctPass"); if (pb && pb.parentNode) pb.parentNode.insertBefore(a, pb.nextSibling); }
    if ((b = el.querySelector("#ctPass"))) b.onclick = function () { log("contest_pass", ""); if (typeof window.checkout === "function") window.checkout("pass"); else ctx.showPassOffer("plans"); };
    var f = el.querySelector("#ctForm");
    if (f) f.onsubmit = async function (e) {
      e.preventDefault();
      var url = (f.url.value || "").trim();
      if (!/^https:\/\/(www\.|m\.|vm\.|vt\.)?(facebook\.com|fb\.watch|instagram\.com|tiktok\.com)\//i.test(url)) return ctx.toast(L("Sila tampal pautan post Facebook, Instagram atau TikTok.", "Please paste a Facebook, Instagram or TikTok post link."));
      f.querySelector("button").disabled = true;
      var r = await window.NBN_SB.from("contest_entries").insert({ post_url: url, town: (f.town.value || "").trim().slice(0, 80) || null, caption: (f.cap.value || "").trim().slice(0, 300) || null });
      if (r.error) { f.querySelector("button").disabled = false; return ctx.toast(/duplicate|unique/i.test(r.error.message) ? L("Pautan ini sudah dihantar.", "This link was already submitted.") : L("Tidak dapat hantar. Pastikan Pas Trip anda aktif.", "Couldn't submit. Make sure your Trip Pass is paid.")); }
      log("contest_entry", url.slice(0, 80)); ctx.toast(L("Penyertaan diterima! 🎉", "Entry received! 🎉")); view(el, ctx);
    };
    el.querySelector("#ctShare").onclick = function () {
      var text = L("Peraduan Foto Trip Terbaik NBN: menang iPhone 18 Pro Max! Plan trip percuma & sertai di sini:", "NBN Best Trip Photo contest: win an iPhone 18 Pro Max! Plan your trip free & join here:");
      var u = "https://ngambelini.com/travel/#contest";
      log("contest_share", "");
      if (navigator.share && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)) navigator.share({ text: text, url: u }).catch(function () {});
      else window.open("https://wa.me/?text=" + encodeURIComponent(text + " " + u), "_blank");
    };
  }

  window.NBN_FX = window.NBN_FX || {};
  window.NBN_FX.contest = { views: { contest: view } };

  // Small banner on the travel home (above the trip card) and the trip page
  var prev = window.fxHome;
  window.fxHome = async function (el) {
    if (prev) await prev(el);
    var n = (location.hash || "#home").slice(1).split("?")[0] || "home";
    if (n !== "home") return;
    try {
      var L = window.FX().L;
      var a = document.createElement("a"); a.className = "ct-banner"; a.href = "#contest";
      a.innerHTML = "<b>🏆 " + L("Peraduan Foto Trip: menang iPhone 18 Pro Max", "Trip Photo Contest: win an iPhone 18 Pro Max") + "</b><small>" + L("Tamat 31 Jan · Lihat cara sertai ›", "Ends 31 Jan · See how to join ›") + "</small>";
      var card = el.querySelector("#tsCard"); if (card) card.parentNode.insertBefore(a, card); else el.prepend(a);
    } catch (e) {}
  };

  var css = document.createElement("style");
  css.textContent =
    ".ct-page{padding:12px 16px 120px;max-width:560px;margin:0 auto}" +
    ".ct-hero{border-radius:22px;padding:20px;background:linear-gradient(160deg,#0A2A66,#3b1d86);color:#fff}" +
    ".ct-hero h1{margin:4px 0;font-size:28px;color:#fff}.ct-hero p{margin:4px 0;font-size:14px;opacity:.92}.ct-kick{font-size:11px!important;letter-spacing:1px;font-weight:800;color:#FFC21A}" +
    ".ct-dates{display:inline-block;margin-top:8px!important;background:#ffffff22;border-radius:12px;padding:4px 10px;font-weight:700}" +
    ".ct-card{margin:12px 0;padding:14px;border-radius:16px;background:#fff;box-shadow:0 3px 10px rgba(20,40,75,.08)}.ct-card h2{margin:0 0 8px;font-size:17px;color:#0A2A66}" +
    ".ct-prize{padding:12px;border-radius:12px;background:#f6f8fc;border:2px dashed #b9c3d8}.ct-prize.on{border:2px solid #16a34a;background:#eafaf0}.ct-prize b{display:block;font-size:16px}.ct-prize small{color:#6b7590}" +
    ".ct-bar{height:14px;border-radius:8px;background:#eef1f6;margin:10px 0 4px;overflow:hidden}.ct-bar i{display:block;height:100%;background:linear-gradient(90deg,#FFC21A,#16a34a)}" +
    ".ct-count{margin:0;font-size:14px;color:#0A2A66}" +
    ".ct-steps{margin:0 0 12px;padding-left:20px;font-size:14px;line-height:1.6}" +
    ".ct-herocta{margin-top:14px}.ct-herocta .ct-btn{background:#22C55E;color:#fff;box-shadow:0 4px 14px rgba(0,0,0,.25)}.ct-herocta .ct-perks{color:#fff;opacity:.95}.ct-signup{background:#22C55E;color:#fff}.ct-free{display:block;text-align:center;margin-top:10px;font-weight:700;color:#0A2A66}" +
    ".ct-btn{display:block;width:100%;margin-top:10px;padding:14px;border:0;border-radius:14px;background:#FFC21A;color:#0A2A66;font-size:16px;font-weight:800;cursor:pointer}" +
    ".ct-form label{display:block;font-size:13px;font-weight:700;color:#0A2A66;margin-top:8px}.ct-form input,.ct-form textarea{width:100%;box-sizing:border-box;padding:10px;border:1px solid #cfd6e4;border-radius:10px;font-size:15px;margin-top:4px}" +
    ".ct-fine{font-size:12px;color:#6b7590;margin:6px 0 0}.ct-ok{font-weight:700;color:#16a34a}" +
    ".ct-terms{font-size:13px;line-height:1.5;padding-left:18px;color:#33405e}.ct-terms li{margin:6px 0}" +
    ".ct-share{display:block;width:100%;margin-top:12px;padding:14px;border:2px solid #25D366;border-radius:14px;background:#fff;color:#128C7E;font-size:16px;font-weight:800;cursor:pointer}" +
    ".ct-back{display:block;margin-top:14px;text-align:center;color:#0A2A66}" +
    ".ct-banner{display:block;margin:14px 16px 0;padding:12px 14px;border-radius:16px;background:linear-gradient(135deg,#3b1d86,#0A2A66);color:#fff;text-decoration:none}.ct-banner b{display:block;font-size:15px}.ct-banner small{font-size:12px;color:#FFC21A}";
  document.head.appendChild(css);
})();
