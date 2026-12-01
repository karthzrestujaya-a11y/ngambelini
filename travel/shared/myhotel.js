/* NBN_FX.myhotel — "My hotel" step for the AI trip planner + per-user sub-ID tagging of Involve Asia links.
 *
 * WHAT IT DOES
 *  1. formHtml(ctx) / bind(el, ctx) / get(): a collapsible "🏨 Hotel saya" block for the plan form (TH, ID, MY).
 *     The user either types hotel name + check-in/check-out dates (+ optional booking ref, never required, never sent),
 *     or snaps/uploads a screenshot/PDF of the booking confirmation -> POST /api/booking (travel-ai action "booking",
 *     counts as 1 scan in the AI quota). The AI returns only hotel name, address, city, dates and times;
 *     guest names, booking numbers, prices and card info are dropped (server prompt + client whitelist).
 *     Saved ONLY on this device (ctx.store / localStorage), one entry per country+town ("trip"), auto-deleted
 *     30 days after check-out. get() returns { name, area, checkin, checkout, checkin_time, checkout_time } or null
 *     -> the app sends it as body.hotel with /api/plan.
 *     bind() fires a "myhotel:change" CustomEvent on el (detail = get() + nights) so the app can pre-set the days.
 *  2. tagLink(url, ctx, page?): appends Involve Asia sub IDs to invl.me / invl.app / invol.co / involve.asia links:
 *     aff_sub = country (th|id|my), aff_sub2 = town slug, aff_sub3 = anonymous short user hash ("u" + 7 chars) or "guest",
 *     aff_sub4 = page/placement (optional, e.g. "deals", "hotel", "plan"). Never email or name. Non-Involve links unchanged.
 *     tagAll(root, ctx, page?) tags every <a> inside root; init(ctx) adds a click safety net that tags any Involve link
 *     clicked anywhere on the page (catches hard-coded links such as towns.json hotel_urls).
 *
 * API PATHS: /api/booking (travel-ai, action "booking" — needs `booking: 1` in deploy/static.js AI map). Plan uses /api/plan.
 * DATA FILES: none.
 */
(function () {
  window.NBN_FX = window.NBN_FX || {};
  var KEY = "myhotel";
  var last = { el: null, ctx: null };
  var liveCtx = null;

  function Lx(ctx, ms, en) { return ctx && ctx.L ? ctx.L(ms, en) : (ctx && ctx.lang === "en" ? en : ms); }
  function E(ctx, s) { return ctx && ctx.esc ? ctx.esc(s) : String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function q(el, id) { return el.querySelector("#" + id); }
  function townOf(ctx) { return String((ctx && ctx.town) || "").trim(); }
  function tripKey(ctx) { return String((ctx && ctx.country) || "TH") + "|" + townOf(ctx); }

  // ---------- device-only storage ----------
  function readAll(ctx) {
    var all = null;
    try { all = ctx && ctx.store ? ctx.store.get(KEY, {}) : JSON.parse(localStorage.getItem("nbn_fx_" + KEY) || "{}"); } catch (e) { all = {}; }
    all = all && typeof all === "object" ? all : {};
    // auto-expire: drop entries 30 days after check-out (or 60 days after saving if no dates)
    var now = Date.now(), changed = false;
    Object.keys(all).forEach(function (k) {
      var h = all[k] || {}; var end = h.checkout ? Date.parse(h.checkout + "T23:59:59") + 30 * 864e5 : (h.saved || 0) + 60 * 864e5;
      if (!end || end < now) { delete all[k]; changed = true; }
    });
    if (changed) writeAll(ctx, all);
    return all;
  }
  function writeAll(ctx, all) {
    try { if (ctx && ctx.store) ctx.store.set(KEY, all); else localStorage.setItem("nbn_fx_" + KEY, JSON.stringify(all)); } catch (e) {}
  }
  function load(ctx) { return readAll(ctx)[tripKey(ctx)] || null; }
  function save(ctx, h) {
    var all = readAll(ctx); var k = tripKey(ctx);
    if (!h || !h.name) delete all[k]; else all[k] = Object.assign({}, h, { saved: Date.now() });
    writeAll(ctx, all);
  }

  // ---------- helpers ----------
  var DATE = /^\d{4}-\d{2}-\d{2}$/, TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
  function cleanTxt(s, n) { return String(s == null ? "" : s).replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, n || 80); }
  function cleanDate(s) { s = String(s || "").trim(); return DATE.test(s) ? s : ""; }
  function cleanTime(s) { s = String(s || "").trim().replace(".", ":"); if (/^\d:\d\d$/.test(s)) s = "0" + s; return TIME.test(s) ? s : ""; }
  function nights(a, b) { if (!a || !b) return 0; var n = Math.round((Date.parse(b) - Date.parse(a)) / 864e5); return n > 0 && n < 60 ? n : 0; }

  function readForm(el) {
    if (!el) return null;
    return {
      name: cleanTxt((q(el, "mhName") || {}).value, 80), area: cleanTxt((q(el, "mhArea") || {}).value, 120),
      checkin: cleanDate((q(el, "mhIn") || {}).value), checkout: cleanDate((q(el, "mhOut") || {}).value),
      checkin_time: cleanTime((q(el, "mhInT") || {}).value), checkout_time: cleanTime((q(el, "mhOutT") || {}).value),
      ref: cleanTxt((q(el, "mhRef") || {}).value, 40) // device only, never sent
    };
  }
  function fill(el, h) {
    h = h || {};
    [["mhName", "name"], ["mhArea", "area"], ["mhIn", "checkin"], ["mhOut", "checkout"], ["mhInT", "checkin_time"], ["mhOutT", "checkout_time"], ["mhRef", "ref"]]
      .forEach(function (p) { var i = q(el, p[0]); if (i) i.value = h[p[1]] || ""; });
  }
  function payload(h) {
    if (!h || !h.name) return null;
    return { name: h.name, area: h.area || "", checkin: h.checkin || "", checkout: h.checkout || "", checkin_time: h.checkin_time || "", checkout_time: h.checkout_time || "" };
  }

  // image -> jpeg data URL (big enough to read small print); PDF -> data URL as is
  function readFile(file) {
    return new Promise(function (resolve, reject) {
      if (/pdf$/i.test(file.type)) {
        if (file.size > 2e6) return reject(new Error("too_big"));
        var fr = new FileReader(); fr.onload = function () { resolve(fr.result); }; fr.onerror = reject; fr.readAsDataURL(file); return;
      }
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var s = Math.min(1, 1600 / Math.max(img.width, img.height)); var c = document.createElement("canvas");
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); var d = c.toDataURL("image/jpeg", 0.8); if (d.length > 2.7e6) d = c.toDataURL("image/jpeg", 0.6); resolve(d);
      };
      img.onerror = reject; img.src = url;
    });
  }

  // ---------- form ----------
  function formHtml(ctx) {
    var h = load(ctx) || {};
    var has = !!h.name;
    var lbl = function (ms, en) { return '<label class="small muted">' + Lx(ctx, ms, en) + "</label>"; };
    return '<details class="card" id="mhBox"' + (has ? " open" : "") + '><summary>🏨 ' + Lx(ctx, "Hotel saya (pilihan)", "My hotel (optional)") +
      '<span class="small muted" id="mhSum">' + (has ? " · " + E(ctx, h.name) : "") + "</span></summary>" +
      '<p class="small muted">' + Lx(ctx, "Dah tempah hotel? AI akan mula & habiskan setiap hari di hotel anda, dan pilih tempat dekat.", "Booked a hotel? The AI will start and end each day at your hotel and pick places nearby.") + "</p>" +
      '<div class="row"><label class="btn small gold" style="margin:0">📷 ' + Lx(ctx, "Imbas pengesahan tempahan", "Scan booking confirmation") +
      '<input type="file" id="mhFile" accept="image/*,application/pdf" hidden></label><span class="small muted">' + Lx(ctx, "atau taip di bawah", "or type below") + "</span></div>" +
      '<div id="mhMsg" class="small muted" style="margin:6px 0"></div>' +
      lbl("Nama hotel", "Hotel name") + '<input id="mhName" maxlength="80" placeholder="' + Lx(ctx, "cth: Lee Gardens Plaza Hotel", "e.g. Lee Gardens Plaza Hotel") + '">' +
      lbl("Kawasan / alamat (pilihan)", "Area / address (optional)") + '<input id="mhArea" maxlength="120" placeholder="' + Lx(ctx, "cth: dekat Lee Garden, pusat bandar", "e.g. near Lee Garden, town centre") + '">' +
      '<div class="row"><div style="flex:1">' + lbl("Daftar masuk", "Check-in") + '<input type="date" id="mhIn"></div>' +
      '<div style="flex:1">' + lbl("Daftar keluar", "Check-out") + '<input type="date" id="mhOut"></div></div>' +
      '<div class="row"><div style="flex:1">' + lbl("Masa masuk (pilihan)", "Check-in time (optional)") + '<input type="time" id="mhInT" placeholder="15:00"></div>' +
      '<div style="flex:1">' + lbl("Masa keluar (pilihan)", "Check-out time (optional)") + '<input type="time" id="mhOutT" placeholder="12:00"></div></div>' +
      lbl("No. tempahan (pilihan, simpan dalam telefon ini sahaja)", "Booking ref (optional, kept on this phone only)") + '<input id="mhRef" maxlength="40" autocomplete="off">' +
      '<div class="row" style="margin-top:8px"><button type="button" class="btn small ghost" id="mhClear">🗑 ' + Lx(ctx, "Padam hotel", "Remove hotel") + "</button></div>" +
      '<p class="small muted">🔒 ' + Lx(ctx, "Disimpan dalam telefon ini sahaja. Imbasan: AI baca nama hotel, alamat & tarikh sahaja — nama tetamu, no. tempahan, harga & kad tidak disimpan. Imbasan guna 1 kuota imbas.", "Saved on this phone only. Scans: the AI reads only hotel name, address & dates — guest names, booking numbers, prices & cards are not kept. A scan uses 1 scan from your quota.") + "</p></details>";
  }

  function bind(el, ctx) {
    if (!el) return;
    last.el = el; last.ctx = ctx; liveCtx = ctx || liveCtx;
    var box = q(el, "mhBox") || el;
    fill(box, load(ctx));
    var msg = q(box, "mhMsg"), sum = q(box, "mhSum");
    function changed() {
      var h = readForm(box); save(ctx, h);
      if (sum) sum.textContent = h.name ? " · " + h.name : "";
      var out = q(box, "mhOut"), inp = q(box, "mhIn"); if (out && inp && inp.value) out.min = inp.value;
      try { el.dispatchEvent(new CustomEvent("myhotel:change", { detail: Object.assign({ nights: nights(h.checkin, h.checkout) }, payload(h)) })); } catch (e) {}
    }
    ["mhName", "mhArea", "mhIn", "mhOut", "mhInT", "mhOutT", "mhRef"].forEach(function (id) { var i = q(box, id); if (i) i.addEventListener("change", changed); });
    var clr = q(box, "mhClear"); if (clr) clr.onclick = function () { fill(box, {}); changed(); if (msg) msg.textContent = ""; };
    var file = q(box, "mhFile");
    if (file) file.onchange = async function () {
      var f = file.files && file.files[0]; file.value = ""; if (!f) return;
      if (!ctx.me) { if (ctx.askLogin) ctx.askLogin(); return; }
      if (msg) msg.textContent = "⏳ " + Lx(ctx, "AI sedang baca tempahan…", "AI is reading your booking…");
      try {
        var data = await readFile(f);
        var r = await ctx.api("/api/booking", { image: data, country: ctx.country, town: townOf(ctx), lang: ctx.lang === "en" ? "en" : "ms" });
        if (r && r.quota && ctx.me) ctx.me.quota = r.quota;
        var o = (r && r.result) || {};
        if (!o.hotel_name) { if (msg) msg.textContent = "⚠ " + Lx(ctx, "Tak dapat baca nama hotel. Cuba gambar lebih jelas atau taip sendiri.", "Couldn't read the hotel name. Try a clearer picture or type it in."); return; }
        // whitelist only — anything else the AI returns is ignored
        var area = cleanTxt([o.address, o.city].filter(Boolean).join(", "), 120);
        var cur = readForm(box);
        fill(box, { name: cleanTxt(o.hotel_name, 80), area: area, checkin: cleanDate(o.checkin_date), checkout: cleanDate(o.checkout_date),
          checkin_time: cleanTime(o.checkin_time), checkout_time: cleanTime(o.checkout_time), ref: cur.ref });
        changed();
        if (msg) msg.textContent = "✅ " + Lx(ctx, "Siap. Semak tarikh & nama hotel di bawah.", "Done. Please check the hotel name & dates below.");
      } catch (e) {
        if (msg) msg.textContent = "";
        var st = e && e.status, code = e && (e.data && e.data.error || e.message);
        if (code === "too_big" || st === 413) ctx.toast && ctx.toast(Lx(ctx, "Fail terlalu besar. Guna tangkapan skrin.", "File too big. Use a screenshot."));
        else if (st === 402) ctx.toast && ctx.toast(Lx(ctx, "Kuota imbas habis. Taip nama hotel & tarikh sendiri (percuma), atau dapatkan Pas Trip.", "Scan quota used up. Type the hotel & dates yourself (free), or get the Trip Pass."));
        else if (st === 401) { if (ctx.askLogin) ctx.askLogin(); }
        else ctx.toast && ctx.toast(Lx(ctx, "AI sibuk. Cuba lagi atau taip sendiri.", "AI is busy. Try again or type it in."));
      }
    };
  }

  // body.hotel for /api/plan (null when no hotel given)
  function get(ctx) {
    var c = ctx || last.ctx;
    var h = last.el && q(last.el, "mhName") ? readForm(last.el) : (c ? load(c) : null);
    return payload(h);
  }

  // ---------- Involve Asia sub-ID tagging ----------
  var INVOLVE = /(^|\.)(invl\.me|invl\.app|invol\.co|involve\.asia)$/i;
  function slug(s, n) { return String(s || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, n || 40); }
  function userHash(ctx) {
    var id = ctx && ctx.me && ctx.me.id; if (!id) return "guest";
    var h = 0x811c9dc5, s = "nbn-travel|" + id; // FNV-1a 32-bit: short, one-way, no email/name
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return "u" + ("000000" + h.toString(36)).slice(-7);
  }
  function tagLink(url, ctx, page) {
    ctx = ctx || liveCtx;
    try {
      var u = new URL(String(url), location.href);
      if (!INVOLVE.test(u.hostname)) return url;
      u.searchParams.set("aff_sub", slug((ctx && ctx.country) || "th", 4) || "th");
      u.searchParams.set("aff_sub2", slug(townOf(ctx), 40) || "na");
      u.searchParams.set("aff_sub3", userHash(ctx));
      if (page) u.searchParams.set("aff_sub4", slug(page, 30)); else u.searchParams.delete("aff_sub4");
      return u.toString();
    } catch (e) { return url; }
  }
  function tagAll(root, ctx, page) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll("a[href]").forEach(function (a) { var t = tagLink(a.getAttribute("href"), ctx, page || a.getAttribute("data-sub") || ""); if (t !== a.getAttribute("href")) a.setAttribute("href", t); });
  }

  window.NBN_FX.myhotel = {
    formHtml: formHtml, bind: bind, get: get, tagLink: tagLink, tagAll: tagAll, userHash: userHash,
    nights: function (ctx) { var h = get(ctx); return h ? nights(h.checkin, h.checkout) : 0; },
    init: function (ctx) {
      liveCtx = ctx;
      if (window.__nbnMyhotelClick) return; window.__nbnMyhotelClick = true;
      // safety net: tag any Involve link at click time (capture phase, before navigation)
      document.addEventListener("click", function (ev) {
        var a = ev.target && ev.target.closest ? ev.target.closest("a[href]") : null; if (!a) return;
        var href = a.getAttribute("href"); var page = a.getAttribute("data-sub") || (location.hash || "#home").slice(1).split("/")[0];
        var t = tagLink(href, liveCtx, page); if (t !== href) a.setAttribute("href", t);
      }, true);
    }
  };
})();
