// NBN Travel – shop owner page (Thai / Malay / English). Talks to merchant.js routes.
(function () {
  "use strict";
  var T = {
    th: { page: "สำหรับร้านค้า", n_home: "หน้าแรก", n_eat: "อาหาร", n_com: "ชุมชน", n_trip: "ทริป", n_map: "แผนที่",
      title: "ลงร้านของคุณกับ NBN Travel", subtitle: "ให้นักท่องเที่ยวชาวมาเลเซียหาร้านของคุณเจอ",
      unavailable: "ขออภัย ระบบเข้าสู่ระบบยังไม่เปิดให้ใช้ในตอนนี้ กรุณาลองใหม่ภายหลัง หรือติดต่อ hello@ngambelini.com",
      failed: "เข้าสู่ระบบไม่สำเร็จ กรุณาลองอีกครั้ง",
      why_h: "ทำไมต้องเข้าร่วม", why1: "ชาวมาเลเซียมาเที่ยวไทยหลายล้านคนต่อปี และต้องการหาร้านอาหาร ที่พัก และร้านแลกเงิน",
      why2: "ร้านฮาลาลที่มีใบรับรองจะได้เครื่องหมาย ✔ ที่ลูกค้ามุสลิมไว้ใจ", why3: "แสดงชื่อ ที่อยู่ โทรศัพท์ และ LINE ของร้านคุณ",
      why4: "เพิ่มโปรโมชั่นพิเศษสำหรับนักท่องเที่ยว (Hunter Deal)",
      price_h: "ราคา", p_trial_t: "ช่วงทดลอง", p_trial: "ฟรี {m} เดือน", p_ver_t: "หลังจากนั้น (Verified)", p_ver: "🇹🇭 {y} บาท (≈RM{rm})/ปี · 🇮🇩 Rp{idr} (≈RM{rm})/ปี · 🇲🇾 RM66/ปี",
      p_feat_t: "Featured (ไม่บังคับ)", p_feat: "🇹🇭 {f} บาท (≈RM{rm})/เดือน · 🇮🇩 Rp{idr} (≈RM{rm})/เดือน · 🇲🇾 RM66/เดือน", p_feat_note: "แสดงอันดับแรก · {s} ที่ต่อเมือง แยกฮาลาลและไม่ฮาลาล · 💳 ช่องทางชำระเงิน: เร็วๆ นี้ (ก่อนหมดช่วงทดลองฟรี)",
      login_h: "เข้าสู่ระบบเพื่อลงร้าน", google: "ดำเนินการต่อด้วย Google", line: "ดำเนินการต่อด้วย LINE",
      pilot_note: "ทดลองใช้ (Pilot): เข้าสู่ระบบด้วยชื่อและอีเมล", your_name: "ชื่อของคุณ", your_email: "อีเมล", pilot_btn: "เข้าสู่ระบบ",
      hello: "สวัสดี", logout: "ออกจากระบบ", my_shops: "ร้านของฉัน", no_shops: "ยังไม่มีร้าน เพิ่มร้านแรกของคุณด้านล่าง",
      add_shop: "เพิ่มร้าน", edit_shop: "แก้ไขร้าน", f_name: "ชื่อร้าน", f_town: "เมือง (เช่น Hat Yai)", f_cat: "ประเภท",
      c_food: "ร้านอาหาร", c_cafe: "คาเฟ่", c_hotel: "โรงแรม / ที่พัก", c_money: "ร้านแลกเงิน", c_attr: "สถานที่ท่องเที่ยว", c_shop: "ร้านค้า",
      f_halal: "ฮาลาลหรือไม่", halal: "ฮาลาล", nonhalal: "ไม่ฮาลาล", f_cuisine: "ประเภทอาหาร",
      cu_malay: "มาเลย์", cu_siam: "ไทย (สยาม)", cu_chinese: "จีน", cu_indian: "อินเดีย", cu_western: "ตะวันตก", cu_other: "อื่นๆ",
      f_addr: "ที่อยู่ / ย่าน", f_phone: "โทรศัพท์", f_line: "LINE ID", f_photo: "รูปร้าน (ไม่เกิน 2MB)",
      f_cert: "รูปใบรับรองฮาลาล (ถ้ามี)", f_cert_note: "เราจะตรวจสอบก่อนแสดงเครื่องหมาย ✔", f_deal: "Hunter Deal (ถ้ามี)",
      f_deal_note: "เช่น ส่วนลด 10% เมื่อแสดงแอป NBN", save: "บันทึก", cancel: "ยกเลิก", saved: "บันทึกแล้ว รอการตรวจสอบ",
      st_pending: "รอตรวจสอบ", st_approved: "อนุมัติแล้ว", st_rejected: "ไม่อนุมัติ", trial_end: "ทดลองฟรีถึง",
      req_feat: "ขอ Featured", feat_req: "ส่งคำขอ Featured แล้ว", feat_on: "Featured ถึง", edit: "แก้ไข",
      e_login_required: "กรุณาเข้าสู่ระบบ", e_halal_required: "กรุณาเลือก ฮาลาล หรือ ไม่ฮาลาล", e_name_town_required: "กรุณากรอกชื่อร้านและเมือง",
      e_photo_too_large: "รูปใหญ่เกินไป (ไม่เกิน 2MB)", e_cert_photo_too_large: "รูปใบรับรองใหญ่เกินไป", e_slots_full: "ที่ Featured ในเมืองนี้เต็มแล้ว",
      e_name_email_required: "กรุณากรอกชื่อและอีเมลให้ถูกต้อง", e_generic: "เกิดข้อผิดพลาด กรุณาลองอีกครั้ง", legal: "นโยบายความเป็นส่วนตัวและข้อกำหนด"
    },
    ms: { page: "Untuk peniaga", n_home: "Utama", n_eat: "Makan", n_com: "Komuniti", n_trip: "Trip", n_map: "Peta",
      title: "Senaraikan kedai anda di NBN Travel", subtitle: "Biar pelancong Malaysia jumpa kedai anda di Thailand, Indonesia dan Malaysia",
      unavailable: "Maaf, log masuk belum dibuka buat masa ini. Sila cuba lagi nanti atau hubungi hello@ngambelini.com",
      failed: "Log masuk tidak berjaya. Sila cuba lagi.",
      why_h: "Kenapa sertai", why1: "Berjuta rakyat Malaysia melancong ke Thailand setiap tahun dan perlukan kedai makan, hotel dan pengurup wang",
      why2: "Kedai halal yang bersijil dapat tanda ✔ yang dipercayai pelanggan Muslim", why3: "Paparkan nama, alamat, telefon dan LINE kedai anda",
      why4: "Tambah tawaran istimewa untuk pelancong (Hunter Deal)",
      price_h: "Harga", p_trial_t: "Tempoh percubaan", p_trial: "Percuma {m} bulan", p_ver_t: "Selepas itu (Verified)", p_ver: "🇹🇭 {y} baht (≈RM{rm})/tahun · 🇮🇩 Rp{idr} (≈RM{rm})/tahun · 🇲🇾 RM66/tahun",
      p_feat_t: "Featured (pilihan)", p_feat: "🇹🇭 {f} baht (≈RM{rm})/bulan · 🇮🇩 Rp{idr} (≈RM{rm})/bulan · 🇲🇾 RM66/bulan", p_feat_note: "Tersenarai paling atas · {s} tempat setiap bandar, berasingan Halal dan Bukan halal · 💳 Cara bayaran: akan datang (sebelum tempoh percuma tamat)",
      login_h: "Log masuk untuk daftar kedai", google: "Teruskan dengan Google", line: "Teruskan dengan LINE",
      pilot_note: "Perintis (pilot): log masuk dengan nama dan e-mel", your_name: "Nama anda", your_email: "E-mel", pilot_btn: "Log masuk",
      hello: "Hai", logout: "Log keluar", my_shops: "Kedai saya", no_shops: "Belum ada kedai. Tambah kedai pertama anda di bawah.",
      add_shop: "Tambah kedai", edit_shop: "Kemas kini kedai", f_name: "Nama kedai", f_town: "Bandar (cth. Hat Yai)", f_cat: "Jenis",
      c_food: "Restoran", c_cafe: "Kafe", c_hotel: "Hotel / penginapan", c_money: "Pengurup wang", c_attr: "Tarikan", c_shop: "Kedai",
      f_halal: "Halal atau tidak", halal: "Halal", nonhalal: "Bukan halal", f_cuisine: "Jenis masakan",
      cu_malay: "Melayu", cu_siam: "Siam", cu_chinese: "Cina", cu_indian: "India", cu_western: "Barat", cu_other: "Lain-lain",
      f_addr: "Alamat / kawasan", f_phone: "Telefon", f_line: "LINE ID", f_photo: "Gambar kedai (maks 2MB)",
      f_cert: "Gambar sijil halal (jika ada)", f_cert_note: "Kami semak dahulu sebelum tanda ✔ dipaparkan", f_deal: "Hunter Deal (jika ada)",
      f_deal_note: "Cth. diskaun 10% bila tunjuk app NBN", save: "Simpan", cancel: "Batal", saved: "Disimpan. Menunggu semakan.",
      st_pending: "Menunggu semakan", st_approved: "Diluluskan", st_rejected: "Ditolak", trial_end: "Percuma hingga",
      req_feat: "Mohon Featured", feat_req: "Permohonan Featured dihantar", feat_on: "Featured hingga", edit: "Ubah",
      e_login_required: "Sila log masuk", e_halal_required: "Sila pilih Halal atau Bukan halal", e_name_town_required: "Sila isi nama kedai dan bandar",
      e_photo_too_large: "Gambar terlalu besar (maks 2MB)", e_cert_photo_too_large: "Gambar sijil terlalu besar", e_slots_full: "Tempat Featured di bandar ini sudah penuh",
      e_name_email_required: "Sila isi nama dan e-mel yang betul", e_generic: "Ada masalah. Sila cuba lagi.", legal: "Privasi & terma"
    },
    en: { page: "For shop owners", n_home: "Home", n_eat: "Eat", n_com: "Community", n_trip: "Trip", n_map: "Map",
      title: "List your shop on NBN Travel", subtitle: "Help Malaysian travellers find your shop in Thailand, Indonesia and Malaysia",
      unavailable: "Sorry, login is not open yet. Please try again later or contact hello@ngambelini.com",
      failed: "Login did not complete. Please try again.",
      why_h: "Why join", why1: "Millions of Malaysians visit Thailand every year and need food, hotels and money changers",
      why2: "Certified halal shops get the ✔ mark Muslim customers trust", why3: "Show your shop's name, address, phone and LINE",
      why4: "Add a special offer for travellers (Hunter Deal)",
      price_h: "Pricing", p_trial_t: "Trial", p_trial: "Free {m} months", p_ver_t: "After that (Verified)", p_ver: "🇹🇭 {y} baht (≈RM{rm})/year · 🇮🇩 Rp{idr} (≈RM{rm})/year · 🇲🇾 RM66/year",
      p_feat_t: "Featured (optional)", p_feat: "🇹🇭 {f} baht (≈RM{rm})/month · 🇮🇩 Rp{idr} (≈RM{rm})/month · 🇲🇾 RM66/month", p_feat_note: "Shown first · {s} spots per town, separate Halal and Non-halal · 💳 Payment: coming soon (before the free period ends)",
      login_h: "Log in to list your shop", google: "Continue with Google", line: "Continue with LINE",
      pilot_note: "Pilot: log in with name and email", your_name: "Your name", your_email: "Email", pilot_btn: "Log in",
      hello: "Hi", logout: "Log out", my_shops: "My shops", no_shops: "No shops yet. Add your first shop below.",
      add_shop: "Add a shop", edit_shop: "Edit shop", f_name: "Shop name", f_town: "Town (e.g. Hat Yai)", f_cat: "Type",
      c_food: "Restaurant", c_cafe: "Cafe", c_hotel: "Hotel / stay", c_money: "Money changer", c_attr: "Attraction", c_shop: "Shop",
      f_halal: "Halal or not", halal: "Halal", nonhalal: "Non-halal", f_cuisine: "Cuisine",
      cu_malay: "Malay", cu_siam: "Siamese (Thai)", cu_chinese: "Chinese", cu_indian: "Indian", cu_western: "Western", cu_other: "Other",
      f_addr: "Address / area", f_phone: "Phone", f_line: "LINE ID", f_photo: "Shop photo (max 2MB)",
      f_cert: "Halal certificate photo (if any)", f_cert_note: "We check it before showing the ✔ mark", f_deal: "Hunter Deal (optional)",
      f_deal_note: "E.g. 10% off when showing the NBN app", save: "Save", cancel: "Cancel", saved: "Saved. Waiting for review.",
      st_pending: "Waiting for review", st_approved: "Approved", st_rejected: "Not approved", trial_end: "Free until",
      req_feat: "Request Featured", feat_req: "Featured requested", feat_on: "Featured until", edit: "Edit",
      e_login_required: "Please log in", e_halal_required: "Please choose Halal or Non-halal", e_name_town_required: "Please fill in shop name and town",
      e_photo_too_large: "Photo too large (max 2MB)", e_cert_photo_too_large: "Certificate photo too large", e_slots_full: "Featured spots in this town are full",
      e_name_email_required: "Please enter a valid name and email", e_generic: "Something went wrong. Please try again.", legal: "Privacy & terms"
    }
  };
  var $ = function (id) { return document.getElementById(id); };
  var lang = "ms"; // the language picked here, then the app's language, then Thai for Thai phones
  try { var app = (localStorage.getItem("nbn_lang") || "").replace(/"/g, ""); lang = app ? (T[app] ? app : "en") : /^th/i.test(navigator.language) ? "th" : "ms"; } catch (e) {}
  try { var saved = localStorage.getItem("nbn_mlang"); if (T[saved]) lang = saved; } catch (e) {}
  var price = { trial_days: 90, verified_thb_year: 500, featured_thb_month: 500, featured_slots_per_section: 3, rm: 65, idr: "290,000" };
  var me = null;

  function t(k) {
    var s = (T[lang][k] || T.en[k] || k);
    if (k === "p_ver" || k === "p_feat") s = s.replace(/ · /g, "\n").replace("🇹🇭", "Thailand:").replace("🇮🇩", "Indonesia:").replace("🇲🇾", "Malaysia:"); // one country per line
    return s.replace("💳 ", "").replace("{m}", Math.round(price.trial_days / 30)).replace("{y}", price.verified_thb_year)
      .replace("{f}", price.featured_thb_month).replace("{s}", price.featured_slots_per_section).replace(/\{rm\}/g, price.rm || 65).replace(/\{idr\}/g, price.idr || "290,000");
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function applyLang() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-t]").forEach(function (el) { el.textContent = t(el.getAttribute("data-t")); });
    document.querySelectorAll("#langs button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-l") === lang); });
    $("formTitle").textContent = t($("sId").value ? "edit_shop" : "add_shop");
    renderShops();
  }
  function api(method, url, data) {
    return fetch(url, { method: method, credentials: "same-origin", headers: data ? { "Content-Type": "application/json" } : {}, body: data ? JSON.stringify(data) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, status: r.status, data: j }; }); });
  }
  function errText(r) { var k = "e_" + ((r.data && r.data.error) || "generic"); return T[lang][k] ? t(k) : t("e_generic"); }

  function readFile(input) {
    return new Promise(function (resolve, reject) {
      var f = input.files && input.files[0]; if (!f) return resolve(null);
      var rd = new FileReader();
      rd.onload = function () {
        var img = new Image();
        img.onload = function () { // shrink to max 1280px JPEG to stay under 2MB
          var max = 1280, w = img.width, h = img.height, k = Math.min(1, max / Math.max(w, h));
          var c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL("image/jpeg", 0.82));
        };
        img.onerror = function () { reject(new Error("bad_image")); };
        img.src = rd.result;
      };
      rd.onerror = reject; rd.readAsDataURL(f);
    });
  }

  function isFoodCat(v) { return v === "restaurant" || v === "cafe"; }
  function syncFood() {
    var food = isFoodCat($("sCat").value);
    $("foodBox").classList.toggle("hidden", !food);
    var h = document.querySelector("input[name=halal]:checked");
    $("certBox").classList.toggle("hidden", !(food && h && h.value === "1"));
  }

  function renderShops() {
    if (!me) return;
    var list = me.shops || [];
    $("noShops").classList.toggle("hidden", list.length > 0);
    $("shops").innerHTML = list.map(function (s) {
      var feat = s.featured ? '<span class="badge b-feat">★ ' + esc(t("feat_on")) + " " + esc(new Date(s.featured_until).toISOString().slice(0, 10)) + "</span>"
        : s.featured_status === "requested" ? '<span class="badge b-feat">' + esc(t("feat_req")) + "</span>"
        : '<button class="btn small gold" data-feat="' + esc(s.id) + '">' + esc(t("req_feat")) + "</button>";
      return '<div class="shop" data-shop="' + esc(s.id) + '"><b>' + esc(s.name) + "</b> · " + esc(s.town) + "<br>" +
        '<span class="badge b-' + esc(s.status) + '" data-status="' + esc(s.status) + '">' + esc(t("st_" + s.status)) + "</span>" +
        '<span class="badge ' + (s.halal ? "b-halal" : "b-nonhalal") + '">' + esc(t(s.halal ? "halal" : "nonhalal")) + "</span>" +
        '<div class="muted">' + esc(t("trial_end")) + ' <span class="trial-date">' + esc(s.trial_until_date || "") + "</span></div>" +
        '<div class="feat-msg">' + feat + '</div><button class="btn small ghost" data-edit="' + esc(s.id) + '">' + esc(t("edit")) + "</button>" +
        '<div class="err"></div></div>';
    }).join("");
  }

  function loadMe() {
    return api("GET", "/api/merchant/me").then(function (r) {
      me = r.ok ? r.data : null;
      $("login").classList.toggle("hidden", !!me);
      $("account").classList.toggle("hidden", !me);
      $("formCard").classList.toggle("hidden", !me);
      if (me) {
        $("ownerName").textContent = me.name || "";
        $("ownerEmail").textContent = me.email || "";
        if (me.pricing) price = me.pricing;
        applyLang();
      }
    });
  }

  function resetForm() {
    $("shopForm").reset(); $("sId").value = ""; $("cancelEdit").classList.add("hidden");
    $("formTitle").textContent = t("add_shop"); syncFood();
  }
  function editShop(id) {
    var s = (me.shops || []).find(function (x) { return x.id === id; }); if (!s) return;
    $("sId").value = s.id; $("sName").value = s.name; $("sTown").value = s.town;
    $("sCat").value = s.category === "halal_restaurant" ? "restaurant" : s.category;
    document.querySelectorAll("input[name=halal]").forEach(function (r) { r.checked = (r.value === "1") === !!s.halal; });
    $("sCuisine").value = s.cuisine || "other"; $("sAddr").value = s.address || ""; $("sPhone").value = s.phone || "";
    $("sLine").value = s.line_id || ""; $("sDeal").value = s.hunter_deal || "";
    $("formTitle").textContent = t("edit_shop"); $("cancelEdit").classList.remove("hidden"); syncFood();
    $("formCard").scrollIntoView({ behavior: "smooth" });
  }

  // ---------- events ----------
  document.querySelectorAll("#langs button").forEach(function (b) {
    b.addEventListener("click", function () { lang = b.getAttribute("data-l"); try { localStorage.setItem("nbn_mlang", lang); } catch (e) {} applyLang(); });
  });
  $("sCat").addEventListener("change", syncFood);
  document.querySelectorAll("input[name=halal]").forEach(function (r) { r.addEventListener("change", syncFood); });
  $("cancelEdit").addEventListener("click", resetForm);

  $("pilotForm").addEventListener("submit", function (e) {
    e.preventDefault(); $("pilotErr").textContent = "";
    api("POST", "/api/merchant/pilot-login", { name: $("pName").value, email: $("pEmail").value }).then(function (r) {
      if (!r.ok) { $("pilotErr").textContent = errText(r); return; }
      loadMe();
    });
  });
  $("logout").addEventListener("click", function () { api("POST", "/api/merchant/logout").then(function () { me = null; loadMe(); }); });

  $("shopForm").addEventListener("submit", function (e) {
    e.preventDefault(); $("formErr").textContent = ""; $("formOk").textContent = "";
    var cat = $("sCat").value, food = isFoodCat(cat);
    var h = document.querySelector("input[name=halal]:checked");
    if (food && !h) { $("formErr").textContent = t("e_halal_required"); return; }
    var halal = food ? h.value === "1" : false;
    if (cat === "restaurant" && halal) cat = "halal_restaurant";
    $("saveBtn").disabled = true;
    Promise.all([readFile($("sPhoto")), food && halal ? readFile($("sCert")) : Promise.resolve(null)]).then(function (ph) {
      var data = { name: $("sName").value, town: $("sTown").value, category: cat, address: $("sAddr").value, phone: $("sPhone").value,
        line_id: $("sLine").value, hunter_deal: $("sDeal").value };
      if (food) { data.halal = halal; data.cuisine = $("sCuisine").value; }
      if ($("sId").value) data.id = $("sId").value;
      data.lang = lang;
      data.country = (window.__idTowns || []).indexOf($("sTown").value) >= 0 ? "ID" : (window.__myTowns || []).indexOf($("sTown").value) >= 0 ? "MY" : "TH";
      if (ph[0]) data.photo = ph[0];
      if (ph[1]) data.cert_photo = ph[1];
      return api("POST", "/api/merchant/shop", data);
    }).then(function (r) {
      $("saveBtn").disabled = false;
      if (!r.ok) { $("formErr").textContent = errText(r); return; }
      resetForm(); $("formOk").textContent = t("saved"); loadMe();
    }).catch(function () { $("saveBtn").disabled = false; $("formErr").textContent = t("e_generic"); });
  });

  $("shops").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.edit) return editShop(b.dataset.edit);
    if (b.dataset.feat) {
      b.disabled = true;
      api("POST", "/api/merchant/featured-request", { shop_id: b.dataset.feat }).then(function (r) {
        if (!r.ok) { b.disabled = false; b.closest(".shop").querySelector(".err").textContent = errText(r); return; }
        loadMe();
      });
    }
  });

  // ---------- start ----------
  var qs = new URLSearchParams(location.search);
  if (qs.get("login") === "unavailable") $("unavailable").classList.remove("hidden");
  if (qs.get("login") === "failed") $("failed").classList.remove("hidden");
  applyLang(); syncFood();
  fetch("/api/config").then(function (r) { return r.json(); }).then(function (c) { if (c && c.merchant) { price = c.merchant; applyLang(); } }).catch(function () {});
  Promise.all([fetch("data/towns.json").then(function (r) { return r.json(); }).catch(function () { return []; }), fetch("id/data/towns.json").then(function (r) { return r.json(); }).catch(function () { return []; }), fetch("my/data/towns.json").then(function (r) { return r.json(); }).catch(function () { return []; })]).then(function (res) {
    window.__myTowns = (res[2] || []).map(function (x) { return x.town; });
    window.__idTowns = (res[1] || []).map(function (x) { return x.town; });
    var names = (res[0] || []).map(function (x) { return x.name + " (Thailand)"; }).concat((res[1] || []).map(function (x) { return x.town + " (Indonesia)"; })).concat((res[2] || []).map(function (x) { return x.town + " (Malaysia)"; }));
    $("townList").innerHTML = names.map(function (n) { return '<option value="' + esc(n.replace(/ \((Thailand|Indonesia|Malaysia)\)$/, "")) + '" label="' + esc(n) + '">'; }).join("");
  });
  api("GET", "/api/merchant/pilot-available").then(function (r) { if (r.ok && r.data === true) $("pilotForm").classList.remove("hidden"); });
  loadMe();
})();
