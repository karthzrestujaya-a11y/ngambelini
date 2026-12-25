/* NBN Travel — Trip starter (6 Dec 2026, preview build, not live until Kaarti says deploy).
   Home gets one simple card first: "Where are you going, and when?" + quick taps (food, budget, who).
   #trip then shows everything for that trip on one page:
     stay / getting there / SIM & insurance / things to do (partner links, commission only, no cash back),
     a rough RM cost estimate, "what do you still need?" Shopee list (the only part that earns Tabung cash back),
     "Send my plan to WhatsApp" (016, Susila.ai), and the full AI day-by-day plan as an optional button.
   Every step is logged to the events table so we can see where people drop off. */
(function () {
  var WA = "60164413310";
  var SHOPEE_AFF = "12111910001";
  var KEY = "nbn-trip-v1";
  var MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "");

  function get() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
  function put(t) { try { localStorage.setItem(KEY, JSON.stringify(t)); } catch (e) {} }

  /* ---- event log (same table and key as attrib.js) ---- */
  function log(ev, detail) {
    try {
      var sid = localStorage.getItem("nbn-sid") || "";
      fetch("https://okotkpoagvnrktpsftap.supabase.co/rest/v1/events", {
        method: "POST", keepalive: true,
        headers: { "apikey": "sb_publishable_Ipx8aDVVWev3uP3SV1ljaw_VL5gkkxJ", "Content-Type": "application/json", "Prefer": "return=minimal" },
        body: JSON.stringify({ sid: sid, ev: ev, src: window.nbnSrc ? window.nbnSrc("direct") : "direct", detail: String(detail || "").slice(0, 120) })
      }).catch(function () {});
    } catch (e) {}
  }

  /* ---- Shopee affiliate (direct), sub_id = member id so cash back reaches the right Tabung ---- */
  var SUB = "guest";
  try { var aj = new URLSearchParams(location.search).get("ajak"); if (aj && /^[a-z0-9]{6,12}$/i.test(aj)) localStorage.setItem("nbn-ajak", aj.toLowerCase()); } catch (e) {}
  var claimed = false;
  function nbnDev() { try { var d = localStorage.getItem("nbn-dev"); if (!d) { d = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); localStorage.setItem("nbn-dev", d); } return d; } catch (e) { return ""; } }
  function whoami() { // NBN_SB is created after this file loads, so ask at use time
    try {
      if (!window.NBN_SB) return Promise.resolve(SUB);
      return window.NBN_SB.auth.getSession().then(function (r) {
        var u = r && r.data && r.data.session && r.data.session.user; if (!u) return SUB;
        SUB = u.id.replace(/-/g, "").slice(0, 12);
        var code = localStorage.getItem("nbn-ajak");
        if (code && !claimed) { claimed = true; window.NBN_SB.rpc("set_referrer", { p_code: code, p_device: nbnDev() }).then(function () { localStorage.removeItem("nbn-ajak"); log("ref_claim", code); }, function () {}); }
        try { var sk = "nbn-sig-" + new Date().toISOString().slice(0, 10); if (!localStorage.getItem(sk)) { localStorage.setItem(sk, "1"); window.NBN_SB.rpc("note_signal", { p_device: nbnDev() }).then(function () {}, function () {}); } } catch (e) {}
        return SUB;
      }, function () { return SUB; });
    } catch (e) { return Promise.resolve(SUB); }
  }
  function shopee(keyword) {
    return "https://shope.ee/an_redir?origin_link=" + encodeURIComponent("https://shopee.com.my/search?keyword=" + keyword) + "&affiliate_id=" + SHOPEE_AFF + "&sub_id=" + encodeURIComponent(SUB);
  }

  /* ---- quick-tap options ---- */
  var FOOD = [["halal", "🕌 Halal sahaja", "🕌 Halal only"], ["mix", "🍽️ Semua", "🍽️ Anything"]];
  var BUDGET = [["low", "💰 Jimat", "💰 Budget"], ["mid", "💰💰 Sederhana", "💰💰 Mid"], ["high", "💰💰💰 Selesa", "💰💰💰 Comfort"]];
  var WHO = [["family", "👨‍👩‍👧 Keluarga", "👨‍👩‍👧 Family", 4], ["couple", "💑 Pasangan", "💑 Couple", 2], ["friends", "🧑‍🤝‍🧑 Kawan", "🧑‍🤝‍🧑 Friends", 3], ["solo", "🧍 Solo", "🧍 Solo", 1]];

  /* ---- things people usually forget (Shopee search words) ---- */
  var NEED = [
    ["powerbank", "🔋", "Power bank", "Power bank", "power bank 20000mah"],
    ["adapter", "🔌", "Adapter universal", "Universal adapter", "universal travel adapter"],
    ["lock", "🔒", "Kunci beg TSA", "Luggage lock (TSA)", "tsa luggage lock"],
    ["pouch", "👝", "Beg kalis air / pouch", "Waterproof pouch", "waterproof phone pouch"],
    ["pillow", "😴", "Bantal leher", "Neck pillow", "travel neck pillow"],
    ["sunblock", "🧴", "Sunblock", "Sunscreen", "sunscreen spf50"],
    ["organizer", "🧳", "Pouch susun beg", "Packing cubes", "packing cubes travel"],
    ["meds", "💊", "Kit ubat mini", "Mini first-aid kit", "travel first aid kit"]
  ];

  /* ---- rough cost model (RM). Shown clearly as an estimate. ---- */
  var HOTEL = { low: 100, mid: 200, high: 400 };   // per room per night
  var FOODC = { low: 35, mid: 60, high: 110 };      // per person per day
  var DO = { low: 20, mid: 50, high: 100 };         // per person per day
  function travelCost(ctx, town) {
    var c = ctx.country, g = (town && town.group) || "";
    if (c === "MY") return 120;
    if (c === "ID") return 600;
    return /Selatan|South/i.test(g) ? 150 : 400;     // return trip per person: bus/car to south Thailand, else flight
  }
  function nights(t) {
    if (!t.from || !t.to) return 3;
    var d = Math.round((new Date(t.to) - new Date(t.from)) / 864e5);
    return d > 0 && d < 60 ? d : 3;
  }
  function estimate(ctx, t, town) {
    var n = nights(t), pax = Math.max(1, +t.pax || 2), rooms = t.who === "family" ? Math.ceil(pax / 4) : Math.ceil(pax / 2);
    var lines = [
      ["stay", "🏨", "Hotel", "Hotel", HOTEL[t.budget] * rooms * n],
      ["go", "🚌", "Pergi & balik", "Travel there & back", travelCost(ctx, town) * pax],
      ["food", "🍜", "Makan", "Food", FOODC[t.budget] * pax * (n + 1)],
      ["do", "🎡", "Aktiviti", "Activities", DO[t.budget] * pax * (n + 1)],
      ["sim", "📶", "SIM data", "Data SIM", 25 * pax]
    ];
    var total = lines.reduce(function (s, l) { return s + l[4]; }, 0);
    return { n: n, pax: pax, rooms: rooms, lines: lines, total: total };
  }
  function rm(x) { return "RM" + Math.round(x).toLocaleString("en-MY"); }

  function fmtDate(s, lang) {
    if (!s) return "";
    try { return new Date(s + "T00:00:00").toLocaleDateString(lang === "ms" ? "ms-MY" : "en-GB", { day: "numeric", month: "short" }); } catch (e) { return s; }
  }

  /* ---- 1. Home card: where + when + quick taps ---- */
  function tapRow(name, opts, cur, L, esc) {
    return '<div class="ts-taps" data-name="' + name + '">' + opts.map(function (o) {
      return '<button type="button" class="ts-tap' + (o[0] === cur ? " on" : "") + '" data-v="' + o[0] + '">' + esc(L(o[1], o[2])) + "</button>";
    }).join("") + "</div>";
  }
  function cardHTML(ctx) {
    var L = ctx.L, esc = ctx.esc, t = get() || {};
    var today = new Date(); var iso = function (d) { return d.toISOString().slice(0, 10); };
    var towns = (ctx.towns || []).map(function (x) { return '<option value="' + esc(x.name) + '">'; }).join("");
    return '<form class="ts-card" id="tsCard" autocomplete="off">' +
      '<h2 class="ts-h">' + esc(L("Nak pergi mana, bila?", "Where are you going, and when?")) + "</h2>" +
      '<input class="ts-in" name="town" list="tsTowns" required placeholder="' + esc(L("cth. Hat Yai", "e.g. Hat Yai")) + '" value="' + esc(t.town || "") + '"><datalist id="tsTowns">' + towns + "</datalist>" +
      '<div class="ts-dates"><label>' + esc(L("Pergi", "From")) + '<input type="date" name="from" min="' + iso(today) + '" value="' + esc(t.from || "") + '"></label>' +
      '<label>' + esc(L("Balik", "To")) + '<input type="date" name="to" min="' + iso(today) + '" value="' + esc(t.to || "") + '"></label></div>' +
      '<p class="ts-q">' + esc(L("Makanan", "Food")) + "</p>" + tapRow("food", FOOD, t.food || "halal", L, esc) +
      '<p class="ts-q">' + esc(L("Bajet", "Budget")) + "</p>" + tapRow("budget", BUDGET, t.budget || "mid", L, esc) +
      '<p class="ts-q">' + esc(L("Siapa ikut?", "Who's going?")) + "</p>" + tapRow("who", WHO, t.who || "family", L, esc) +
      '<button class="ts-go" type="submit">' + esc(L("Tunjuk trip saya ›", "Show my trip ›")) + "</button>" +
      '<p class="ts-fine">' + esc(L("Percuma. Tak perlu log masuk.", "Free. No login needed.")) + "</p>" +
      "</form>";
  }
  function bindCard(root, ctx) {
    var f = root.querySelector("#tsCard"); if (!f) return;
    Array.prototype.forEach.call(f.querySelectorAll(".ts-taps"), function (row) {
      row.addEventListener("click", function (e) {
        var b = e.target.closest(".ts-tap"); if (!b) return;
        Array.prototype.forEach.call(row.querySelectorAll(".ts-tap"), function (x) { x.classList.toggle("on", x === b); });
      });
    });
    var logged = false;
    f.addEventListener("focusin", function () { if (!logged) { logged = true; log("trip_card", ctx.country); } });
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var pick = function (n) { var on = f.querySelector('.ts-taps[data-name="' + n + '"] .ts-tap.on'); return on ? on.dataset.v : ""; };
      var name = (f.town.value || "").trim();
      var town = (ctx.towns || []).find(function (x) { return x.name.toLowerCase() === name.toLowerCase(); });
      if (!town) { ctx.toast(ctx.L("Pilih destinasi dari senarai.", "Pick a destination from the list.")); f.town.focus(); return; }
      if (f.from.value && f.to.value && f.to.value < f.from.value) { ctx.toast(ctx.L("Tarikh balik mesti selepas tarikh pergi.", "Return date must be after the start date.")); return; }
      var who = pick("who"), w = WHO.find(function (x) { return x[0] === who; });
      var prev = get() || {};
      var t = { town: town.name, from: f.from.value, to: f.to.value, food: pick("food"), budget: pick("budget"), who: who, pax: prev.who === who && prev.pax ? prev.pax : (w ? w[3] : 2), need: prev.town === town.name ? (prev.need || []) : [] };
      put(t); ctx.setTown(town.name);
      log("trip_start", [t.town, t.from, t.to, t.food, t.budget, t.who].join("|"));
      location.hash = "trip";
    });
  }

  /* ---- 2. #trip page ---- */
  function linkBtn(href, label, sub, kind) {
    return '<a class="ts-link" href="' + href + '" target="_blank" rel="noopener sponsored" data-k="' + kind + '"><b>' + label + "</b>" + (sub ? "<small>" + sub + "</small>" : "") + '<i>' + "›" + "</i></a>";
  }
  function tripView(el, ctx) {
    whoami();
    var L = ctx.L, esc = ctx.esc, t = get();
    if (!t || !t.town) { location.hash = "home"; return; }
    var town = (ctx.towns || []).find(function (x) { return x.name === t.town; }) || { name: t.town };
    var P = (ctx.cfg && ctx.cfg.partners) || {};
    var on = function (k) { return P[k] && P[k].approved; };
    var pu = function (k) { return ctx.partnerUrl ? ctx.partnerUrl(k, town.name) : (P[k] && P[k].url) || "#"; };
    var E = estimate(ctx, t, town);
    var w = WHO.find(function (x) { return x[0] === t.who; }) || WHO[0];
    var dates = t.from ? fmtDate(t.from, ctx.lang) + (t.to ? " – " + fmtDate(t.to, ctx.lang) : "") : L("Tarikh belum pilih", "Dates not set");
    var book = L("Tempah di sini", "Book here");

    var stay = [];
    if (on("agoda")) stay.push(linkBtn(pu("agoda"), "Agoda", book, "agoda"));
    if (on("tripcom")) stay.push(linkBtn(pu("tripcom"), "Trip.com", book, "tripcom"));
    if (on("traveloka")) stay.push(linkBtn(pu("traveloka"), "Traveloka", book, "traveloka"));
    var go = [];
    if (on("twelvego")) go.push(linkBtn(pu("twelvego"), "12Go", L("Bas, kereta api, feri", "Bus, train, ferry"), "twelvego"));
    if (on("easybook")) go.push(linkBtn(pu("easybook"), "EasyBook", L("Bas & feri", "Bus & ferry"), "easybook"));
    if (on("busonline")) go.push(linkBtn(pu("busonline"), "BusOnlineTicket", L("Bas", "Bus"), "busonline"));
    if (on("airasia")) go.push(linkBtn(pu("airasia"), "AirAsia", L("Penerbangan", "Flights"), "airasia"));
    var sim = [];
    if (on("esim")) sim.push(linkBtn(pu("esim"), "Klook eSIM 5G", L("Aktif sebaik sampai", "Works when you land"), "esim"));
    if (on("travelinsurance") && ctx.country === "TH") sim.push(linkBtn(pu("travelinsurance"), L("Insurans perjalanan", "Travel insurance"), "CheckDi", "travelinsurance"));
    var todo = [];
    if (on("klook")) todo.push(linkBtn(pu("klook"), "Klook", L("Tour & tiket", "Tours & tickets"), "klook"));
    if (on("kkday")) todo.push(linkBtn(pu("kkday"), "KKday", L("Tour & tiket", "Tours & tickets"), "kkday"));

    var need = t.need || [];
    var sec = function (icon, ms, en, items) { return items.length ? '<section class="ts-sec"><h3>' + icon + " " + esc(L(ms, en)) + '</h3><div class="ts-links">' + items.join("") + "</div></section>" : ""; };

    el.innerHTML = '<div class="ts-page">' +
      '<a class="ts-back" href="#home">‹ ' + esc(L("Tukar trip", "Change trip")) + "</a>" +
      '<div class="ts-head"><h1>' + esc(town.name) + "</h1><p>" + esc(dates) + " · " + esc(L(w[1], w[2])) + " · " + E.pax + " " + esc(L("orang", "people")) +
        " · " + esc(t.food === "halal" ? L("Halal", "Halal") : L("Semua makanan", "Any food")) + "</p>" +
        '<div class="ts-pax">' + esc(L("Berapa orang?", "How many people?")) + ' <button type="button" data-p="-1" aria-label="Less">−</button><b>' + E.pax + '</b><button type="button" data-p="1" aria-label="More">+</button></div></div>' +

      '<section class="ts-sec ts-cost"><h3>🧮 ' + esc(L("Anggaran kos", "Cost estimate")) + "</h3>" +
        '<table>' + E.lines.map(function (l) { return "<tr><td>" + l[1] + " " + esc(L(l[2], l[3])) + "</td><td>" + rm(l[4]) + "</td></tr>"; }).join("") +
        '<tr class="ts-total"><td>' + esc(L("Jumlah", "Total")) + "</td><td>" + rm(E.total) + "</td></tr></table>" +
        '<p class="ts-fine">' + esc(L("Anggaran kasar untuk " + E.n + " malam, " + E.rooms + " bilik. Harga sebenar di laman tempahan.",
          "Rough estimate for " + E.n + " nights, " + E.rooms + " room(s). Real prices are on the booking sites.")) + "</p></section>" +

      sec("🏨", "Tempat tinggal", "Where to stay", stay) +
      sec("🚌", "Pergi ke sana", "Getting there", go) +
      sec("📶", "SIM & insurans", "SIM & insurance", sim) +
      sec("🎡", "Aktiviti", "Things to do", todo) +
      '<p class="ts-fine ts-nocb">' + esc(L("Tempahan hotel, bas & tour tiada ganjaran. Ganjaran Tabung hanya untuk belian Shopee di bawah.", "Hotel, bus & tour bookings have no rewards. Tabung rewards are for Shopee buys below only.")) + "</p>" +

      '<section class="ts-sec ts-need"><h3>🎒 ' + esc(L("Apa yang anda belum ada?", "What do you still need?")) + "</h3>" +
        '<p class="ts-fine">' + esc(L("Tanda yang belum ada, kami tunjuk di Shopee.", "Tick what you don't have and we'll show it on Shopee.")) + "</p>" +
        '<div class="ts-needs">' + NEED.map(function (n) {
          var has = need.indexOf(n[0]) > -1;
          return '<div class="ts-need-row' + (has ? " on" : "") + '"><label><input type="checkbox" data-n="' + n[0] + '"' + (has ? " checked" : "") + "> " + n[1] + " " + esc(L(n[2], n[3])) + "</label>" +
            (has ? '<a class="ts-shop" href="' + shopee(n[4]) + '" target="_blank" rel="noopener sponsored" data-n="' + n[0] + '">' + esc(L("Lihat di Shopee", "See on Shopee")) + ' <span class="ts-cb">💰 ' + esc(L("Ganjaran ke Tabung", "Rewards to Tabung")) + "</span></a>" : "") + "</div>";
        }).join("") + "</div></section>" +

      (t.who === "family" ? '<a class="ts-nl" href="https://nestlearn.one/?utm_source=nbn_trip" target="_blank" rel="noopener"><b>' + esc(L("🎮 Anak bosan dalam perjalanan? Main kuiz NestLearn", "🎮 Kids bored on the trip? Play NestLearn quizzes")) + "</b><small>" + esc(L("Darjah 4–6, ikut silibus SK, SJKC & SJKT. Daftar percuma, cuba seminggu.", "Standard 4–6, follows the SK, SJKC & SJKT syllabus. Free sign-up, try for a week.")) + "</small></a>" : "") +
      '<button class="ts-wa" type="button">' + esc(L("📲 Hantar plan saya ke WhatsApp", "📲 Send my plan to WhatsApp")) + "</button>" +
      '<p class="ts-fine" style="text-align:center">' + esc(L("Susila.ai (016-441 3310) hantar plan & senarai anda. Percuma.", "Susila.ai (016-441 3310) sends your plan & list. Free.")) + "</p>" +
      '<button class="ts-share" type="button">' + esc(L("👨‍👩‍👧 Kongsi dengan kawan & keluarga", "👨‍👩‍👧 Share with friends & family")) + "</button>" +
      '<p class="ts-fine" style="text-align:center">' + esc(L("Setiap kawan yang daftar = 1 plan AI percuma lagi untuk anda.", "Every friend who signs up = 1 more free AI plan for you.")) + "</p>" +
      '<a class="ts-full" href="#plan">' + esc(L("✨ Buat plan penuh hari demi hari (AI)", "✨ Make a full day-by-day plan (AI)")) + "</a>" +
      "</div>";

    el.querySelectorAll(".ts-pax button").forEach(function (b) {
      b.onclick = function () { t.pax = Math.min(20, Math.max(1, (+t.pax || E.pax) + (+b.dataset.p))); put(t); tripView(el, ctx); };
    });
    el.querySelectorAll(".ts-needs input").forEach(function (c) {
      c.onchange = function () {
        var n = c.dataset.n; t.need = (t.need || []).filter(function (x) { return x !== n; }); if (c.checked) t.need.push(n);
        put(t); log("trip_need", n + (c.checked ? "+" : "-")); var y = window.scrollY; tripView(el, ctx); window.scrollTo(0, y);
      };
    });
    el.addEventListener("click", function (e) {
      var a = e.target.closest("a.ts-link"); if (a) log("trip_book", a.dataset.k + "|" + town.name);
      var s = e.target.closest("a.ts-shop"); if (s) { s.href = s.href.replace(/sub_id=[^&]*/, "sub_id=" + encodeURIComponent(SUB)); log("buy", "trip " + s.dataset.n); }
      if (e.target.closest("a.ts-nl")) log("nl_click", "trip " + town.name);
    });
    el.querySelector(".ts-wa").onclick = function () { sendWA(ctx, t, town, E); };
    el.querySelector(".ts-share").onclick = function () { share(ctx, town); };
    el.querySelector(".ts-full").addEventListener("click", function () { log("trip_full", town.name); });
  }

  /* ---- 3. WhatsApp hand-off (customer messages first, so it is free and we get their number) ---- */
  function sendWA(ctx, t, town, E) {
    var L = ctx.L;
    var items = NEED.filter(function (n) { return (t.need || []).indexOf(n[0]) > -1; }).map(function (n) { return n[3]; });
    var msg = "Hi Susila.ai, please send my NBN Travel plan:\n" +
      "📍 " + town.name + "\n📅 " + (t.from ? t.from + (t.to ? " to " + t.to : "") : "dates not set") +
      "\n👥 " + E.pax + " people (" + t.who + ")\n🍽️ " + (t.food === "halal" ? "Halal only" : "Any food") +
      "\n💰 Budget: " + t.budget + " (estimate " + rm(E.total) + ")" +
      (items.length ? "\n🎒 I still need: " + items.join(", ") : "");
    var url = "https://wa.me/" + WA + "?text=" + encodeURIComponent(msg);
    log("trip_wa", town.name);
    if (MOBILE) { window.open(url, "_blank"); return; }
    ctx.modal('<div style="text-align:center"><b>' + ctx.esc(L("Imbas dengan telefon anda", "Scan with your phone")) + '</b>' +
      '<img src="/img/wa-016-qr.png" alt="WhatsApp QR 016-441 3310" style="width:200px;height:200px;display:block;margin:10px auto">' +
      '<p>' + ctx.esc(L("atau WhatsApp nombor ini:", "or WhatsApp this number:")) + '</p><p style="font-size:24px;font-weight:800;color:#128C7E">016-441 3310</p>' +
      '<a href="' + url + '" target="_blank" rel="noopener">' + ctx.esc(L("atau buka WhatsApp Web", "or open WhatsApp Web")) + "</a></div>");
  }

  /* ---- 4. Share with friends & family, sent from the member's own WhatsApp (never from 016) ---- */
  function share(ctx, town) { if (SUB !== "guest") return share2(ctx, town); whoami().then(function () { share2(ctx, town); }); }
  function share2(ctx, town) {
    var L = ctx.L;
    if (SUB === "guest") { log("share_login", town.name); return ctx.askLogin(function () { location.reload(); }); }
    var url = "https://ngambelini.com/travel/?ajak=" + SUB;
    var text = L("Saya plan trip ke " + town.name + " guna NBN Travel. Percuma: kira kos, makanan halal, tempat tinggal & bas, plan terus ke WhatsApp. Cuba:",
      "I'm planning a trip to " + town.name + " with NBN Travel. Free: trip cost, halal food, stay & bus, plan sent to WhatsApp. Try it:");
    log("share", town.name);
    if (navigator.share && MOBILE) { navigator.share({ text: text, url: url }).catch(function () {}); return; }
    window.open("https://wa.me/?text=" + encodeURIComponent(text + " " + url), "_blank");
  }

  /* ---- wiring ---- */
  window.NBN_FX = window.NBN_FX || {};
  window.NBN_FX.tripstart = { views: { trip: function (el, ctx) { document.body.classList.remove("is-front"); tripView(el, ctx); } } };
  var prevHome = window.fxHome;
  window.fxHome = async function (el) {
    if (prevHome) await prevHome(el);
    var n = (location.hash || "#home").slice(1).split("?")[0] || "home";
    if (n !== "home") return;
    try {
      var ctx = window.FX();
      var anchor = el.querySelector(".exf-search") || el.firstElementChild;
      var wrap = document.createElement("div"); wrap.innerHTML = cardHTML(ctx);
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(wrap.firstChild, anchor.nextSibling); else el.prepend(wrap.firstChild);
      bindCard(el, ctx);
    } catch (e) { console.warn("tripstart", e); }
  };

  var css = document.createElement("style");
  css.textContent =
    ".ts-card{margin:14px 16px;padding:16px;border-radius:20px;background:#fff;box-shadow:0 6px 18px rgba(20,40,75,.12);border:2px solid #FFD54A}" +
    ".ts-h{margin:0 0 10px;font-size:19px;color:#0A2A66}" +
    ".ts-in,.ts-dates input{width:100%;box-sizing:border-box;padding:11px 12px;border:1px solid #cfd6e4;border-radius:12px;font-size:16px}" +
    ".ts-dates{display:flex;gap:8px;margin-top:8px}.ts-dates label{flex:1;min-width:0;font-size:12px;color:#55607a}.ts-dates input{min-width:0;font-size:14px;padding:10px 6px}" +
    ".ts-q{margin:12px 0 6px;font-size:13px;font-weight:700;color:#0A2A66}" +
    ".ts-taps{display:flex;flex-wrap:wrap;gap:6px}.ts-tap{border:1px solid #cfd6e4;background:#f6f8fc;border-radius:20px;padding:8px 12px;font-size:14px;cursor:pointer}" +
    ".ts-tap.on{background:#0A2A66;color:#fff;border-color:#0A2A66}" +
    ".ts-go{display:block;width:100%;margin-top:14px;padding:14px;border:0;border-radius:14px;background:#FFC21A;color:#0A2A66;font-size:17px;font-weight:800;cursor:pointer}" +
    ".ts-fine{font-size:12px;color:#6b7590;margin:6px 0 0}" +
    ".ts-page{padding:12px 16px 120px;max-width:560px;margin:0 auto}.ts-back{font-size:14px;color:#0A2A66;text-decoration:none}" +
    ".ts-head{margin:8px 0 12px;padding:14px;border-radius:18px;background:linear-gradient(160deg,#0A2A66,#1d3f86);color:#fff}" +
    ".ts-head h1{margin:0;font-size:26px;color:#fff!important;padding-left:44px;min-height:36px;display:flex;align-items:center}.ts-head p{margin:4px 0 8px;font-size:14px;opacity:.9}" +
    ".ts-pax{font-size:14px;display:flex;align-items:center;gap:8px}.ts-pax button{width:32px;height:32px;border-radius:50%;border:0;font-size:18px;font-weight:800;cursor:pointer}" +
    ".ts-sec{margin:12px 0;padding:14px;border-radius:16px;background:#fff;box-shadow:0 3px 10px rgba(20,40,75,.08)}.ts-sec h3{margin:0 0 8px;font-size:16px;color:#0A2A66}" +
    ".ts-links{display:flex;flex-direction:column;gap:8px}" +
    ".ts-link{display:flex;align-items:center;gap:8px;padding:12px;border-radius:12px;background:#f6f8fc;text-decoration:none;color:#14254b}" +
    ".ts-link b{font-size:15px}.ts-link small{flex:1;font-size:12px;color:#6b7590}.ts-link i{font-style:normal;font-size:20px;color:#0A2A66}" +
    ".ts-cost table{width:100%;border-collapse:collapse;font-size:14px}.ts-cost td{padding:6px 2px;border-bottom:1px solid #eef1f6}.ts-cost td:last-child{text-align:right;font-weight:700}" +
    ".ts-total td{font-size:17px;color:#0A2A66;border-bottom:0}" +
    ".ts-nocb{margin:4px 4px 0}" +
    ".ts-need-row{padding:8px 0;border-bottom:1px solid #eef1f6}.ts-need-row label{font-size:15px;display:flex;gap:8px;align-items:center}.ts-need-row input{width:20px;height:20px}" +
    ".ts-shop{display:inline-flex;gap:8px;align-items:center;margin:6px 0 0 28px;padding:7px 12px;border-radius:10px;background:#EE4D2D;color:#fff;font-size:13px;font-weight:700;text-decoration:none}" +
    ".ts-cb{background:#16a34a;border-radius:8px;padding:2px 6px;font-size:11px}" +
    ".ts-nl{display:block;margin:12px 0 0;padding:14px;border-radius:16px;background:#EAF6FF;border:2px solid #7cc4f5;text-decoration:none;color:#0A2A66}.ts-nl b{display:block;font-size:15px}.ts-nl small{font-size:13px;color:#55607a}" +
    ".ts-share{display:block;width:100%;margin-top:14px;padding:14px;border:2px solid #25D366;border-radius:14px;background:#fff;color:#128C7E;font-size:16px;font-weight:800;cursor:pointer}" +
    ".ts-wa{display:block;width:100%;margin-top:14px;padding:15px;border:0;border-radius:14px;background:#25D366;color:#fff;font-size:17px;font-weight:800;cursor:pointer}" +
    ".ts-full{display:block;margin-top:12px;padding:13px;border-radius:14px;border:2px dashed #0A2A66;text-align:center;color:#0A2A66;font-weight:700;text-decoration:none}";
  document.head.appendChild(css);
})();
