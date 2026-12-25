/* NBN Travel shared module: EXTRAS (TH / ID / MY)
 * Routes:
 *   #share   Photo post maker: pick photo, crop 1:1 / 4:5 / 9:16, brighten, NBN Travel frame + logo (/icons/icon-512.png),
 *            optional hunter badge, AI caption (POST /api/caption -> travel-ai action "caption", sends country).
 *            2 free posts, then photo pack (POST /api/checkout {product:"photo_pack", country}) or Trip Pass. Image work runs on the phone.
 *   #invite  Invite friends: code = first 6 chars of user id (same as static.js), WhatsApp link
 *            https://ngambelini.com/travel/<id/|my/|>?ref=CODE, points for the inviter.
 *            /api/extras/invite/claim {code, country} and GET /api/extras/invite/stats  (SQL: supabase/travel_extras.sql)
 *            A ?ref= in the URL is kept in localStorage ("nbn_travel_ref") and claimed once after login (init()).
 *   #docs    Document pack: photos kept ONLY on this phone (IndexedDB "nbn_travel" / store "docs", same DB as the Thai app),
 *            never uploaded. Per-country checklist (ticks saved with ctx.store).
 *   #shop    Trip shopping list per country. Every item opens a Shopee search through NBN's Shopee affiliate redirect
 *            (same method as ngambelini.com index.html shopeeDirect(): shope.ee/an_redir + affiliate_id + sub_id).
 *            Shopee terms 6.2(e): no other shops' links on this page.
 *            Also the official promo codes box (config promo_codes, optional per-country field "country").
 *   #customs Balik Malaysia customs checklist. TH + ID use the Thai list (data/safe.json -> balik_malaysia) adapted per country;
 *            MY shows the domestic notes. Unsure items are marked "semak dengan Kastam".
 * Data files: ../data/safe.json (Thai app data; read-only). Everything else is inline below.
 */
(function () {
  window.NBN_FX = window.NBN_FX || {};

  var SHOPEE_AFF = "12111910001"; // same id as ngambelini.com index.html / v2.html (SHOPEE_AFF)
  var CNAME = { TH: ["Thailand", "Thailand"], ID: ["Indonesia", "Indonesia"], MY: ["Malaysia", "Malaysia"] };
  var CPATH = { TH: "", ID: "id/", MY: "my/" };
  var FLAG = { TH: "🇹🇭", ID: "🇮🇩", MY: "🇲🇾" };

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function T(ctx, ms, en) { return ctx.L(ms, en); }
  function dataBase(ctx) { return ctx.country === "TH" ? "data/" : "../data/"; }

  async function getCfg(ctx) {
    if (ctx.cfg) return ctx.cfg;
    try { ctx.cfg = await ctx.api("/api/config"); } catch (e) { ctx.cfg = {}; }
    return ctx.cfg || {};
  }
  function handleErr(ctx, e, onPay) {
    if (e && e.status === 401) return ctx.askLogin();
    if (e && e.status === 402) return onPay ? onPay() : null;
    if (e && e.status === 503 && /datang|soon/i.test(e.message || "")) return ctx.toast(T(ctx, "Bayaran akan dibuka tidak lama lagi.", "Payment opens soon."));
    if (e && e.status === 429) return ctx.toast(T(ctx, "Had hari ini dicapai.", "Today's limit reached."));
    ctx.toast(e && e.message === "ai_busy" ? T(ctx, "AI sibuk. Cuba lagi sebentar.", "AI is busy. Try again shortly.") : T(ctx, "Ralat. Cuba lagi.", "Error. Try again."));
  }
  async function checkout(ctx, product) {
    if (!ctx.me) return ctx.askLogin();
    if (window.NBN_PLAY) return window.NBN_PLAYBILL ? window.NBN_PLAYBILL.buy(product) : null;
    try {
      var r = await ctx.api("/api/checkout", { product: product, country: ctx.country });
      if (r && r.url) { location.href = r.url; return; }
      ctx.toast(T(ctx, "Ralat bayaran.", "Payment error."));
    } catch (e) { handleErr(ctx, e); }
  }
  function readImage(file, max) {
    return new Promise(function (resolve, reject) {
      var img = new Image(); var url = URL.createObjectURL(file);
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = reject; img.src = url;
    });
  }
  function toDataUrl(img, max, q) {
    var s = Math.min(1, max / Math.max(img.width, img.height)); var c = document.createElement("canvas");
    c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", q);
  }

  // ---------- 1. Photo share ----------
  var LOGO = null;
  function logo() {
    if (LOGO) return LOGO;
    LOGO = new Promise(function (res) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { res(null); }; i.src = "/icons/icon-512.png"; });
    return LOGO;
  }
  var RATIOS = { "11": [1080, 1080], "45": [1080, 1350], "916": [1080, 1920] };
  // Draw the post. o = {img, fmt, bright, frame, badge, level, country}
  function render(canvas, o, lg) {
    var wh = RATIOS[o.fmt] || RATIOS["45"]; var W = wh[0], H = wh[1]; canvas.width = W; canvas.height = H;
    var x = canvas.getContext("2d"); var bar = o.frame ? 120 : 0;
    x.fillStyle = "#111"; x.fillRect(0, 0, W, H);
    x.filter = "brightness(" + o.bright + ") contrast(1.05) saturate(1.08)";
    var s = Math.max(W / o.img.width, (H - bar) / o.img.height); var dw = o.img.width * s, dh = o.img.height * s;
    x.drawImage(o.img, (W - dw) / 2, (H - bar - dh) / 2, dw, dh); x.filter = "none";
    if (o.badge && o.level) {
      var bt = "🏅 Pemburu Halal " + o.level; x.font = "bold 32px system-ui"; var bw = x.measureText(bt).width + 30;
      x.fillStyle = "rgba(231,198,90,0.93)"; x.fillRect(W - 50 - bw, 50, bw, 70); x.fillStyle = "#5E1010";
      x.fillText(bt, W - 50 - bw + 15, 97);
    }
    if (o.frame) {
      x.strokeStyle = "#C9A227"; x.lineWidth = 18; x.strokeRect(9, 9, W - 18, H - 18);
      x.strokeStyle = "#E7C65A"; x.lineWidth = 3; x.setLineDash([12, 8]); x.strokeRect(30, 30, W - 60, H - 60); x.setLineDash([]);
      x.fillStyle = "#8B1E1E"; x.fillRect(0, H - bar, W, bar);
      var tx = 50; if (lg) { x.drawImage(lg, 36, H - bar + 16, 88, 88); tx = 140; }
      x.fillStyle = "#E7C65A"; x.font = "bold 42px system-ui"; x.fillText("NBN Travel " + CNAME[o.country][1], tx, H - 48);
      x.fillStyle = "#fff"; x.font = "26px system-ui"; x.textAlign = "right"; x.fillText("ngambelini.com/travel", W - 40, H - 48); x.textAlign = "left";
    }
  }
  async function shareCanvas(ctx, canvas, text) {
    var blob = await new Promise(function (r) { canvas.toBlob(r, "image/jpeg", 0.9); });
    var file = new File([blob], "nbn-travel.jpg", { type: "image/jpeg" });
    try { await navigator.clipboard.writeText(text); } catch (e) {}
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text: text }); return; } catch (e) {} }
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "nbn-travel.jpg"; a.click();
    ctx.toast(T(ctx, "Gambar dimuat turun & kapsyen disalin.", "Image downloaded & caption copied."));
  }
  function quotaText(ctx) {
    var q = ctx.me && ctx.me.quota; if (!q) return "";
    return '<div class="quota"><span>' + (q.pass ? "🎫 " + T(ctx, "Pas aktif", "Pass active") : T(ctx, "Percuma", "Free")) + "</span><span>🖼 " + (q.photo_posts_left || 0) + " " + T(ctx, "foto lagi", "photos left") + "</span></div>";
  }
  async function payBox(ctx, box) {
    var cfg = await getCfg(ctx); var pp = cfg.photo_pack || { price: 3.94, photos: 10 };
    var pass = cfg.pass || { launch_promo_active: true, launch_price: 5.92 }; var pr = pass.launch_promo_active ? pass.launch_price : pass.normal_price;
    box.innerHTML = '<div class="card frame"><b>' + T(ctx, "Foto percuma sudah habis.", "Free photos used up.") + '</b><p class="small">' +
      T(ctx, "Pilih satu:", "Pick one:") + '</p><div class="row"><button class="btn gold" id="xBuyPhotos">🖼 ' + T(ctx, "Pek", "Pack") + " " + pp.photos + " " + T(ctx, "foto", "photos") + " RM" + Number(pp.price).toFixed(2) +
      '</button><button class="btn ghost" id="xBuyPass">🎫 ' + T(ctx, "Pas Trip 7 hari", "7-day Trip Pass") + " RM" + Number(pr).toFixed(2) + "</button></div></div>";
    $("#xBuyPhotos", box).onclick = function () { checkout(ctx, "photo_pack"); };
    $("#xBuyPass", box).onclick = function () { checkout(ctx, "pass"); };
    if (window.NBN_PLAY && window.NBN_PLAYBILL) window.NBN_PLAYBILL.prices().then(function (p) { try {
      var a = p[window.NBN_PLAYBILL.sku.photo_pack], b = p[window.NBN_PLAYBILL.sku.pass];
      if (a) $("#xBuyPhotos", box).textContent = $("#xBuyPhotos", box).textContent.replace(/RM[0-9.]+/, a);
      if (b) $("#xBuyPass", box).textContent = $("#xBuyPass", box).textContent.replace(/RM[0-9.]+/, b);
    } catch (e) {} });
  }
  async function viewShare(el, ctx) {
    if (!ctx.me) { el.innerHTML = '<h1>🖼 ' + T(ctx, "Buat post foto", "Make a photo post") + '</h1><p class="muted">' + T(ctx, "Log masuk dahulu.", "Please log in first.") + "</p>"; return ctx.askLogin(); }
    var st = { img: null, fmt: ctx.store.get("x_fmt") || "45", bright: 1.08, frame: true, badge: !!ctx.me.level, level: ctx.me.level, country: ctx.country };
    el.innerHTML = '<h1>🖼 ' + T(ctx, "Buat post foto", "Make a photo post") + "</h1>" + quotaText(ctx) +
      '<p class="muted">' + T(ctx, "Pilih foto, kemas di telefon (potong, cerahkan, bingkai NBN), dan AI tulis kapsyen. 2 foto percuma, kemudian pek foto atau Pas Trip.", "Pick a photo, touch it up on your phone (crop, brighten, NBN frame) and AI writes the caption. 2 free photos, then a photo pack or the Trip Pass.") + "</p>" +
      '<div class="card"><input type="file" accept="image/*" id="xImg">' +
      '<div class="seg" style="margin-top:8px">' + [["11", "1:1"], ["45", "4:5"], ["916", "9:16"]].map(function (f) { return '<button class="pill' + (st.fmt === f[0] ? " on" : "") + '" data-fmt="' + f[0] + '">' + f[1] + "</button>"; }).join("") + "</div>" +
      '<label>☀️ ' + T(ctx, "Cerah", "Brightness") + '</label><input type="range" id="xBright" min="0.9" max="1.4" step="0.02" value="1.08" style="width:100%">' +
      '<label class="small"><input type="checkbox" id="xFrame" checked> ' + T(ctx, "Bingkai & logo NBN Travel", "NBN Travel frame & logo") + "</label>" +
      (ctx.me.level ? '<br><label class="small"><input type="checkbox" id="xBadge" checked> 🏅 ' + T(ctx, "Lencana Pemburu Halal", "Halal Hunter badge") + "</label>" : "") +
      '<canvas id="xPrev" style="max-width:100%;max-height:60vh;margin:8px auto 0;border-radius:10px;display:none"></canvas>' +
      '<label>' + T(ctx, "Tempat", "Place") + '</label><input id="xPlace" placeholder="' + T(ctx, "cth: nama tempat", "e.g. place name") + '">' +
      '<label>' + T(ctx, "Rasa", "Mood") + '</label><input id="xMood" placeholder="' + T(ctx, "cth: seronok, sedap", "e.g. fun, delicious") + '">' +
      '<button class="btn" id="xMake" style="margin-top:8px">✨ ' + T(ctx, "Kapsyen AI & siap", "AI caption & finish") + '</button></div><div id="xRes"></div>';
    var prev = $("#xPrev", el);
    function draw() { if (!st.img) return; logo().then(function (lg) { render(prev, st, lg); prev.style.display = "block"; }); }
    $("#xImg", el).onchange = async function () { var f = this.files[0]; if (!f) return; try { st.img = await readImage(f); draw(); } catch (e) { ctx.toast(T(ctx, "Foto tak dapat dibaca.", "Could not read the photo.")); } };
    $$("[data-fmt]", el).forEach(function (b) { b.onclick = function () { st.fmt = b.dataset.fmt; ctx.store.set("x_fmt", st.fmt); $$("[data-fmt]", el).forEach(function (o) { o.classList.toggle("on", o === b); }); draw(); }; });
    $("#xBright", el).oninput = function () { st.bright = Number(this.value); draw(); };
    $("#xFrame", el).onchange = function () { st.frame = this.checked; draw(); };
    if ($("#xBadge", el)) $("#xBadge", el).onchange = function () { st.badge = this.checked; draw(); };
    $("#xMake", el).onclick = async function () {
      if (!st.img) return ctx.toast(T(ctx, "Pilih foto dulu.", "Pick a photo first."));
      var res = $("#xRes", el); var btn = this; btn.disabled = true;
      try {
        var r = await ctx.api("/api/caption", { place: $("#xPlace", el).value, town: ctx.town, mood: $("#xMood", el).value, lang: ctx.lang, country: ctx.country });
        if (r.quota) ctx.me.quota = r.quota;
        var out = document.createElement("canvas"); render(out, st, await logo());
        var cap = (r.result && r.result.caption) || "";
        res.innerHTML = '<div class="card frame"><img src="' + out.toDataURL("image/jpeg", 0.85) + '" style="width:100%;border-radius:10px" alt=""><p class="result">' + ctx.esc(cap) + '</p><button class="btn" id="xShare">📤 ' + T(ctx, "Kongsi (kapsyen disalin)", "Share (caption copied)") + "</button></div>" + quotaText(ctx);
        $("#xShare", res).onclick = function () { shareCanvas(ctx, out, cap); };
      } catch (e) { handleErr(ctx, e, function () { payBox(ctx, res); }); }
      btn.disabled = false;
    };
  }

  // ---------- 2. Invite friends ----------
  var REF_KEY = "nbn_travel_ref";
  function inviteCode(me) { return me && me.invite_code ? me.invite_code : me && me.id ? String(me.id).slice(0, 6).toUpperCase() : ""; }
  function inviteLink(ctx, code) { return "https://ngambelini.com/travel/" + CPATH[ctx.country] + "?ref=" + encodeURIComponent(code); }
  async function claimRef(ctx) {
    var code = ""; try { code = localStorage.getItem(REF_KEY) || ""; } catch (e) {}
    if (!code || !ctx.me) return;
    if (code === inviteCode(ctx.me)) { try { localStorage.removeItem(REF_KEY); } catch (e) {} return; }
    try {
      var r = await ctx.api("/api/extras/invite/claim", { code: code, country: ctx.country });
      try { localStorage.removeItem(REF_KEY); } catch (e) {}
      if (r && r.ok) ctx.toast(T(ctx, "Selamat datang! Kawan anda dapat mata jemputan.", "Welcome! Your friend got invite points."));
    } catch (e) { if (e && e.status && e.status !== 401 && e.status < 500) { try { localStorage.removeItem(REF_KEY); } catch (x) {} } }
  }
  async function viewInvite(el, ctx) {
    el.innerHTML = '<h1>🤝 ' + T(ctx, "Ajak kawan", "Invite friends") + "</h1>";
    if (!ctx.me) { el.innerHTML += '<p class="muted">' + T(ctx, "Log masuk untuk dapatkan kod jemputan anda.", "Log in to get your invite code.") + "</p>"; return ctx.askLogin(); }
    var code = inviteCode(ctx.me); var link = inviteLink(ctx, code);
    var msg = T(ctx, "Jom guna NBN Travel " + CNAME[ctx.country][0] + " " + FLAG[ctx.country] + " — plan trip, cari makan & tips sempadan. Guna link saya: ", "Try NBN Travel " + CNAME[ctx.country][1] + " " + FLAG[ctx.country] + " — trip plans, food finder & border tips. Use my link: ") + link;
    el.innerHTML += '<div class="card frame"><p>' + T(ctx, "Kod jemputan anda", "Your invite code") + ': <b style="font-size:22px">' + ctx.esc(code) + "</b></p>" +
      '<p class="small">' + T(ctx, "Kawan daftar guna link anda = anda dapat 10 mata (maks 5 kawan sehari). Mata naikkan tahap Pemburu Halal anda.", "A friend who joins with your link = 10 points for you (max 5 friends a day). Points raise your Halal Hunter level.") + "</p>" +
      '<div class="row"><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(msg) + '">💬 WhatsApp</a><button class="btn ghost" id="xCopy">📋 ' + T(ctx, "Salin link", "Copy link") + "</button>" +
      (navigator.share ? '<button class="btn ghost" id="xNat">📤 ' + T(ctx, "Kongsi", "Share") + "</button>" : "") + "</div>" +
      '<p class="small muted" style="word-break:break-all">' + ctx.esc(link) + '</p></div><div id="xStats" class="card"><p class="small muted">…</p></div>' +
      '<p class="small muted">' + T(ctx, "Hanya akaun baru (2 hari) dikira, sekali sahaja, bukan diri sendiri. Tiada wang tunai — mata sahaja.", "Only new accounts (2 days) count, once, never yourself. No cash — points only.") + "</p>";
    $("#xCopy", el).onclick = async function () { try { await navigator.clipboard.writeText(link); ctx.toast(T(ctx, "Link disalin.", "Link copied.")); } catch (e) { prompt("", link); } };
    if ($("#xNat", el)) $("#xNat", el).onclick = function () { navigator.share({ text: msg }).catch(function () {}); };
    try {
      var s = await ctx.api("/api/extras/invite/stats");
      $("#xStats", el).innerHTML = '<div class="row"><div style="flex:1"><b style="font-size:22px">' + (s.joined || 0) + '</b><br><span class="small">' + T(ctx, "kawan sertai", "friends joined") + '</span></div><div style="flex:1"><b style="font-size:22px">' + (s.points || 0) + '</b><br><span class="small">' + T(ctx, "mata jemputan", "invite points") + "</span></div></div>";
    } catch (e) { $("#xStats", el).innerHTML = '<p class="small muted">' + T(ctx, "Statistik akan datang.", "Stats coming soon.") + "</p>"; }
  }

  // ---------- 4. Document pack (phone only) ----------
  function idb() { return new Promise(function (res, rej) { var r = indexedDB.open("nbn_travel", 1); r.onupgradeneeded = function () { r.result.createObjectStore("docs"); }; r.onsuccess = function () { res(r.result); }; r.onerror = rej; }); }
  async function docGet() { var db = await idb(); return new Promise(function (res) { var out = {}; var c = db.transaction("docs").objectStore("docs").openCursor(); c.onsuccess = function () { var cur = c.result; if (cur) { out[cur.key] = cur.value; cur.continue(); } else res(out); }; c.onerror = function () { res(out); }; }); }
  async function docPut(k, v) { var db = await idb(); return new Promise(function (res) { var tx = db.transaction("docs", "readwrite"); v == null ? tx.objectStore("docs").delete(k) : tx.objectStore("docs").put(v, k); tx.oncomplete = res; tx.onerror = res; }); }
  // Photo slots. Keys shared across countries (same IndexedDB as the Thai app), so a passport photo saved once shows everywhere.
  var SLOTS = {
    TH: [["passport", "Pasport", "Passport"], ["tdac", "TDAC QR", "TDAC QR"], ["grant", "Geran kereta", "Car grant"], ["licence", "Lesen fizikal", "Physical licence"], ["insurance", "Insurans Thai", "Thai insurance"], ["customs", "Borang kastam kenderaan", "Vehicle customs form"], ["receipts", "Resit (insurans/denda)", "Receipts (insurance/fines)"]],
    ID: [["passport", "Pasport", "Passport"], ["allindo", "Kad ketibaan All Indonesia", "All Indonesia arrival card"], ["ticket", "Tiket pulang", "Return ticket"], ["travelins", "Insurans perjalanan", "Travel insurance"], ["licence", "Lesen fizikal", "Physical licence"], ["grant", "Geran kereta (Kalimantan)", "Car grant (Kalimantan)"]],
    MY: [["ic", "MyKad", "MyKad (IC)"], ["mykid", "MyKid anak-anak", "Children's MyKid"], ["licence", "Lesen memandu", "Driving licence"], ["carins", "Insurans kereta & cukai jalan", "Car insurance & road tax"], ["grant", "Geran kereta", "Car grant"], ["booking", "Tempahan hotel / tiket", "Hotel / ticket booking"]]
  };
  var CHECK = {
    TH: [["Pasport sah sekurang-kurangnya 6 bulan", "Passport valid at least 6 months"], ["TDAC untuk setiap orang (percuma, laman rasmi tdac.immigration.go.th)", "TDAC for every person (free, official site tdac.immigration.go.th)"],
      ["Memandu: geran asal kereta", "Driving: original car grant"], ["Memandu: insurans wajib Thai + Endorsement 101 insurans Malaysia", "Driving: Thai compulsory insurance + Malaysian insurer's Endorsement 101"],
      ["Memandu: lesen FIZIKAL (MyJPJ tidak diterima) + IDP digalakkan", "Driving: PHYSICAL licence (MyJPJ not accepted) + IDP recommended"], ["Borang kastam kenderaan — simpan sampai keluar", "Vehicle customs form — keep until you exit"]],
    ID: [["Pasport sah sekurang-kurangnya 6 bulan dari tarikh tiba", "Passport valid at least 6 months from arrival"], ["Kad ketibaan All Indonesia (percuma, isi sehingga 3 hari sebelum tiba)", "All Indonesia arrival card (free, up to 3 days before arrival)"],
      ["Tiket pulang / tiket keluar", "Return / onward ticket"], ["Bali sahaja: levi pelancong melalui Love Bali rasmi", "Bali only: tourist levy via official Love Bali"],
      ["Memandu ke Kalimantan: lesen fizikal + dokumen kenderaan atas nama pemilik + Vehicle Declaration di Bea Cukai", "Driving to Kalimantan: physical licence + vehicle documents in owner's name + Vehicle Declaration at Bea Cukai"]],
    MY: [["MyKad (IC) setiap orang dewasa", "MyKad (IC) for every adult"], ["MyKid / sijil lahir anak-anak", "Children's MyKid / birth certificate"], ["Insurans kereta & cukai jalan masih sah", "Car insurance & road tax still valid"],
      ["Lesen memandu sah", "Valid driving licence"], ["Ke Sabah / Sarawak: MyKad atau pasport untuk imigresen", "To Sabah / Sarawak: MyKad or passport for immigration"]]
  };
  async function renderSlots(ctx, box) {
    var have = {}; try { have = await docGet(); } catch (e) {}
    box.innerHTML = SLOTS[ctx.country].map(function (s) {
      var k = s[0]; return '<div class="item"><div style="flex:1"><b>' + T(ctx, s[1], s[2]) + "</b> " + (have[k] ? "✅" : "") + "</div>" +
        (have[k] ? '<button class="btn small" data-show="' + k + '">' + T(ctx, "Tunjuk", "Show") + '</button><button class="btn small ghost" data-del="' + k + '">🗑</button>'
          : '<label class="btn small ghost" style="margin:0">📷<input type="file" accept="image/*" data-add="' + k + '" hidden></label>') + "</div>";
    }).join("");
    $$("[data-add]", box).forEach(function (i) { i.onchange = async function () { if (!i.files[0]) return; try { var img = await readImage(i.files[0]); await docPut(i.dataset.add, toDataUrl(img, 1600, 0.85)); } catch (e) { ctx.toast(T(ctx, "Tak dapat simpan.", "Could not save.")); } renderSlots(ctx, box); }; });
    $$("[data-del]", box).forEach(function (b) { b.onclick = async function () { if (!confirm(T(ctx, "Padam foto ini dari telefon?", "Delete this photo from the phone?"))) return; await docPut(b.dataset.del, null); renderSlots(ctx, box); }; });
    $$("[data-show]", box).forEach(function (b) { b.onclick = function () { ctx.modal('<img src="' + have[b.dataset.show] + '" style="width:100%;border-radius:12px" alt="">'); }; });
  }
  async function viewDocs(el, ctx) {
    var done = ctx.store.get("x_docs_done") || {};
    el.innerHTML = '<h1>📁 ' + T(ctx, "Pek dokumen", "Document pack") + " " + FLAG[ctx.country] + "</h1>" +
      '<div class="banner">🔒 ' + T(ctx, "Foto dokumen disimpan dalam telefon ini SAHAJA — tidak dimuat naik ke pelayan kami. Padam app/data pelayar = foto hilang. Jangan guna telefon orang lain.", "Document photos are kept on THIS phone ONLY — never uploaded to our server. Clearing the browser data deletes them. Don't use someone else's phone.") + "</div>" +
      "<h2>✅ " + T(ctx, "Senarai semak", "Checklist") + '</h2><div class="card">' + CHECK[ctx.country].map(function (c, i) {
        return '<label class="item"><input type="checkbox" data-ck="' + i + '"' + (done[i] ? " checked" : "") + '> <span style="flex:1">' + T(ctx, c[0], c[1]) + "</span></label>";
      }).join("") + "</div><h2>📷 " + T(ctx, "Foto dokumen", "Document photos") + '</h2><div class="card" id="xSlots"></div>' +
      '<p class="small muted">' + T(ctx, "Foto ialah salinan untuk rujukan sahaja — bawa dokumen asal.", "Photos are reference copies only — carry the originals.") + "</p>";
    $$("[data-ck]", el).forEach(function (cb) { cb.onchange = function () { done[cb.dataset.ck] = cb.checked; ctx.store.set("x_docs_done", done); }; });
    if (!window.indexedDB) { $("#xSlots", el).innerHTML = '<p class="muted">' + T(ctx, "Pelayar ini tidak boleh simpan foto.", "This browser can't store photos.") + "</p>"; return; }
    renderSlots(ctx, $("#xSlots", el));
  }

  // ---------- 5. Trip shopping list (Shopee affiliate) + 3. promo codes ----------
  function subId(ctx) { return ctx.me && ctx.me.id ? String(ctx.me.id).replace(/-/g, "").slice(0, 12) : "guest"; }
  function shopeeSearch(ctx, kw) {
    var url = "https://shopee.com.my/search?keyword=" + encodeURIComponent(kw);
    return "https://shope.ee/an_redir?origin_link=" + encodeURIComponent(url) + "&affiliate_id=" + SHOPEE_AFF + "&sub_id=" + subId(ctx);
  }
  // [icon, ms, en, shopee keyword, countries]
  var SHOP = [
    ["🧴", "Sunblock", "Sunscreen", "sunblock spf50", "TH ID MY"],
    ["🔋", "Power bank (bawa dalam beg tangan jika naik kapal terbang)", "Power bank (carry-on only if flying)", "power bank 10000mah", "TH ID MY"],
    ["🔌", "Adapter plag perjalanan (soket Thai lain dari Malaysia)", "Travel plug adapter (Thai sockets differ from Malaysia)", "universal travel adapter", "TH"],
    ["🔌", "Adapter plag perjalanan (soket Indonesia 2 pin bulat)", "Travel plug adapter (Indonesia uses round 2-pin)", "travel adapter europe plug", "ID"],
    ["🍪", "Snek untuk perjalanan", "Travel snacks", "snek perjalanan", "TH ID MY"],
    ["💊", "Kit ubat (demam, cirit-birit, plaster)", "Medicine kit (fever, diarrhoea, plasters)", "travel first aid kit", "TH ID MY"],
    ["☂️", "Payung / baju hujan (musim hujan)", "Umbrella / raincoat (rainy season)", "payung lipat", "TH ID MY"],
    ["🧕", "Sejadah & telekung lipat", "Foldable prayer mat & telekung", "sejadah travel lipat", "TH ID MY"],
    ["😴", "Bantal leher (bas / kapal terbang)", "Neck pillow (bus / flight)", "neck pillow travel", "TH ID MY"],
    ["📱", "Sarung telefon kalis air (pantai / pulau)", "Waterproof phone pouch (beach / islands)", "waterproof phone pouch", "TH ID MY"],
    ["🧳", "Beg organizer & kunci TSA", "Packing organiser & TSA lock", "luggage organizer", "TH ID"],
    ["🚗", "Pemegang telefon & pengecas kereta", "Car phone holder & car charger", "car phone holder", "TH MY"],
    ["🧊", "Cooler bag (bekal & air)", "Cooler bag (food & drinks)", "cooler bag", "MY"],
    ["🦟", "Losyen nyamuk", "Mosquito repellent", "mosquito repellent", "TH ID MY"]
  ];
  async function viewShop(el, ctx) {
    var cfg = await getCfg(ctx);
    var items = SHOP.filter(function (s) { return s[4].indexOf(ctx.country) > -1; });
    var promos = (cfg.promo_codes || []).filter(function (p) { return !p.country || p.country === ctx.country; });
    el.innerHTML = '<h1>' + T(ctx, "Barang trip", "Trip shopping list") + "</h1>" +
      '<p class="muted">' + T(ctx, "Beli siap-siap sebelum bertolak. Tekan Cari untuk buka Shopee.", "Buy before you go. Tap Search to open Shopee.") + "</p>" +
      '<div class="shoplist">' + items.map(function (s) {
        return '<a class="shoprow" target="_blank" rel="noopener sponsored" href="' + shopeeSearch(ctx, s[3]) + '" aria-label="' + ctx.esc(T(ctx, "Cari di Shopee: ", "Search on Shopee: ") + T(ctx, s[1], s[2])) + '"><span>' + ctx.esc(T(ctx, s[1], s[2])) + '</span><i class="shop-go">' + T(ctx, "Cari ›", "Search ›") + "</i></a>";
      }).join("") + "</div>" +
      '<p class="small muted">' + T(ctx, "Pautan Shopee ialah pautan afiliasi NBN — harga sama untuk anda, NBN mungkin dapat komisen. Semak harga & penjual sebelum beli.", "Shopee links are NBN affiliate links — same price for you, NBN may earn a commission. Check price & seller before buying.") + "</p>" +
      "<h2>" + T(ctx, "Kod promo rasmi", "Official promo codes") + '</h2><div class="card">' + (promos.length ? promos.map(function (p) {
        return '<div class="item"><b>' + ctx.esc(p.partner || "") + "</b> <code>" + ctx.esc(p.code || "") + '</code> <span class="small muted">' + ctx.esc(p.desc || "") + "</span></div>";
      }).join("") : '<p class="muted">' + T(ctx, "Kod promo rasmi akan datang.", "Official promo codes coming soon.") + "</p>") + "</div>";
  }

  // ---------- 6. Balik Malaysia customs ----------
  // ID adaptations of Thai list items (keyed by item_en). null = hide for ID.
  var ID_OVR = {
    "Fruits (durian, mangosteen, mango, guava, lemon etc.)": { ms: "Buah-buahan", en: "Fruits", rule: "Need an MAQIS import permit plus a phytosanitary certificate from the exporting country, regardless of quantity. Can be seized without a permit. / Perlu permit import MAQIS dan sijil fitosanitari dari negara asal, tak kira kuantiti. Tanpa permit boleh dirampas.", uncertain: false },
    "E-cigarettes / vape": null,
    "Ketum (kratom)": { rule: "Ketum is controlled in Malaysia. Do not bring back leaves, drinks or products. / Ketum dikawal di Malaysia. Jangan bawa balik daun, air atau produk ketum.", uncertain: true }
  };
  var ID_EXTRA = [
    { ms: "Trip pendek ke Batam (kurang 72 jam)", en: "Short Batam trip (under 72 hours)", rule: "Duty-free allowance for Malaysians applies only after 72 hours abroad, so a day or overnight Batam trip may get none — check with Customs. / Elaun bebas cukai untuk rakyat Malaysia hanya selepas 72 jam di luar negara, jadi trip sehari/semalam ke Batam mungkin tiada elaun — semak dengan Kastam.", uncertain: true },
    { ms: "Rokok kretek & tembakau Indonesia", en: "Indonesian kretek & tobacco", rule: "Counts toward the tobacco allowance above; excess is taxed. Declare if unsure — check with Customs. / Dikira dalam had tembakau di atas; lebihan kena duti. Isytihar jika ragu — semak dengan Kastam.", uncertain: true },
    { ms: "Pulang ikut darat Tebedu (Sarawak)", en: "Returning by land via Tebedu (Sarawak)", rule: "Drivers declare the vehicle and customs check bags. / Pemandu isytihar kenderaan dan kastam periksa beg.", uncertain: false }
  ];
  var MY_NOTES = [
    ["Trip dalam Malaysia: tiada pemeriksaan kastam biasa.", "Trips inside Malaysia: no normal customs check."],
    ["Ke Sabah / Sarawak: ada pemeriksaan imigresen — bawa MyKad atau pasport.", "To Sabah / Sarawak: there is immigration — bring MyKad or passport."],
    ["Balik dari pulau bebas cukai (Langkawi, Labuan, Tioman): ada had barang bebas cukai yang dibawa keluar — semak dengan Kastam.", "Leaving duty-free islands (Langkawi, Labuan, Tioman): limits apply to duty-free goods you take out — check with Customs."],
    ["Buah, tumbuhan & haiwan ke Sabah/Sarawak mungkin perlu permit — semak dengan MAQIS.", "Fruit, plants & animals into Sabah/Sarawak may need permits — check with MAQIS."]
  ];
  // short tag for each item (Figma 411:5098); the full rule opens below the row
  var CTAG = { "Cigarettes / tobacco": "had", "Alcohol": "had", "Gifts, souvenirs and other goods": "had", "Indonesian kretek & tobacco": "had", "Cash": "dec", "Returning by land via Tebedu (Sarawak)": "dec",
    "Fruits (durian, mangosteen, mango, guava, lemon etc.)": "per", "Fruits": "per", "Rice, meat, poultry, eggs": "per", "Plants, seeds, soil": "per", "Animals, birds, pets, live fish": "per", "Fireworks and firecrackers": "per",
    "Airsoft, replica guns, knives, body armour": "ban", "Ketum (kratom)": "ban", "E-cigarettes / vape": "ban" };
  function ruleText(ctx, rule) { var p = String(rule || "").split(" / "); return p.length > 1 ? (ctx.lang === "ms" ? p.slice(1).join(" / ") : p[0]) : String(rule || ""); } // rules are "English / Malay" (same as data/safe.json)
  function custRow(ctx, ms, en, rule, unc, src) {
    var t = { had: [T(ctx, "Had", "Limit"), "y"], dec: [T(ctx, "Isytihar", "Declare"), "y"], per: ["Permit", "y"], ban: [T(ctx, "Dilarang", "Banned"), "r"] }[CTAG[en]] || [T(ctx, "Semak", "Check"), "y"];
    return NBN_UI.row({ t: ctx.esc(T(ctx, ms, en)), r: NBN_UI.tag(t[0], t[1]), body: ctx.esc(ruleText(ctx, rule)) + (src ? ' <a href="' + ctx.esc(src) + '" target="_blank" rel="noopener">' + T(ctx, "sumber", "source") + "</a>" : "") + (unc ? "<br><b>" + T(ctx, "semak dengan Kastam", "check with Customs") + "</b>" : "") });
  }
  async function viewCustoms(el, ctx) {
    el.innerHTML = "<h1>" + T(ctx, "Balik Malaysia", "Balik Malaysia") + "</h1>";
    if (ctx.country === "MY") {
      el.innerHTML += '<div class="card">' + MY_NOTES.map(function (n) { return '<div class="item"><div style="flex:1">' + ctx.esc(T(ctx, n[0], n[1])) + "</div></div>"; }).join("") + "</div>" +
        '<p class="small muted">' + T(ctx, "Ke Thailand atau Indonesia? Buka app negara itu untuk senarai Balik Malaysia penuh.", "Going to Thailand or Indonesia? Open that country's app for the full Balik Malaysia list.") + "</p>";
      return;
    }
    var list = [];
    try { var r = await fetch(dataBase(ctx) + "safe.json"); var safe = r.ok ? await r.json() : null; list = (safe && safe.balik_malaysia) || []; } catch (e) {}
    var rows = [], top = "";
    list.forEach(function (b) {
      var o = ctx.country === "ID" && Object.prototype.hasOwnProperty.call(ID_OVR, b.item_en) ? ID_OVR[b.item_en] : undefined;
      if (o === null) return;
      if (/^Minimum time abroad/.test(b.item_en)) {
        top = '<div class="hl">' + NBN_UI.icon("clock", 22) + "<div><b>" + T(ctx, "Bebas cukai selepas 72 jam", "Duty-free after 72 hours") + "</b><small>" + ctx.esc(ruleText(ctx, b.rule)) + "</small></div></div>"; return;
      }
      var x = Object.assign({}, b, o ? { item_ms: o.ms || b.item_ms, item_en: o.en || b.item_en, rule: o.rule || b.rule, uncertain: o.uncertain != null ? o.uncertain : b.uncertain } : {});
      rows.push(custRow(ctx, x.item_ms, x.item_en, x.rule, x.uncertain, x.source_url));
    });
    if (ctx.country === "ID") ID_EXTRA.forEach(function (x) { rows.push(custRow(ctx, x.ms, x.en, x.rule, x.uncertain, null)); });
    el.innerHTML += top + '<h2 class="hi">' + NBN_UI.icon("bag", 20) + T(ctx, "Semak sebelum lintas", "Check before you cross") + "</h2>" +
      '<div class="card">' + (rows.join("") || '<p class="muted">' + T(ctx, "Senarai tidak dapat dimuat.", "Could not load the list.") + "</p>") + "</div>" +
      '<p class="small muted">' + T(ctx, "Peraturan boleh berubah. Rujuk Kastam (JKDM) & MAQIS untuk jawapan muktamad.", "Rules can change. Ask Customs (JKDM) & MAQIS for the final answer.") + "</p>";
  }

  NBN_FX.extras = {
    views: { share: viewShare, invite: viewInvite, docs: viewDocs, shop: viewShop, customs: viewCustoms },
    tiles: [
      { hash: "share", icon: "🖼", ms: "Post foto", en: "Photo post", sub_ms: "Bingkai + kapsyen AI", sub_en: "Frame + AI caption" },
      { hash: "invite", icon: "🤝", ms: "Ajak kawan", en: "Invite", sub_ms: "Dapat mata", sub_en: "Earn points" },
      { hash: "docs", icon: "📁", ms: "Dokumen", en: "Documents", sub_ms: "Simpan dalam telefon", sub_en: "Kept on phone" },
      { hash: "shop", icon: "🛍", ms: "Barang trip", en: "Trip shopping", sub_ms: "Senarai & Shopee", sub_en: "List & Shopee" },
      { hash: "customs", icon: "🇲🇾", ms: "Balik Malaysia", en: "Balik Malaysia", sub_ms: "Had kastam", sub_en: "Customs limits" }
    ],
    init: function (ctx) {
      try { var m = location.search.match(/[?&]ref=([A-Za-z0-9]{6})/); if (m) localStorage.setItem(REF_KEY, m[1].toUpperCase()); } catch (e) {}
      if (ctx.me) claimRef(ctx);
    },
    // The lead should call this after login / refreshMe (see patches/extras.md) so a stored ?ref= is claimed.
    afterLogin: function (ctx) { return claimRef(ctx); }
  };
})();
