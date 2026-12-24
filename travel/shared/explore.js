/* NBN Travel — Figma "Explore front": photo header, search, Countries, Popular locations, Recommended.
   UI only. Links go to routes that already exist (#plan, #map, country sites). Loaded after wire.js. */
(function () {
  var C = window.NBN_COUNTRY || "TH";
  var BASE = C === "TH" ? "img/explore/" : "../img/explore/";
  // warm the 6 Country hub thumbnails (7 KB each) as soon as Explore loads, so the cards never show empty
  ["plan", "eat", "road", "guide", "community", "trip"].forEach(function (n) { var i = new Image(); i.src = BASE.replace("explore/", "hub/t/") + n + ".jpg"; });
  var SITE = { MY: "/travel/my/", TH: "/travel/", ID: "/travel/id/" };
  var COUNTRIES = [
    { c: "MY", ms: "Malaysia", en: "Malaysia", img: "kl", sub_ms: "62 destinasi", sub_en: "62 destinations" },
    { c: "TH", ms: "Thailand", en: "Thailand", img: "bangkok", sub_ms: "94 bandar", sub_en: "94 towns" },
    { c: "ID", ms: "Indonesia", en: "Indonesia", img: "jakarta", sub_ms: "21 destinasi", sub_en: "21 destinations" }
  ];
  // name, country, photo, tagline
  var PLACES = [
    ["Hat Yai", "TH", "hatyai", "Makan & beli-belah", "Food & shopping"],
    ["Bangkok", "TH", "bangkok", "Bandar & budaya", "City & culture"],
    ["Phuket", "TH", "phuket", "Pantai & pulau", "Beaches & islands"],
    ["Kuala Lumpur", "MY", "kl", "Bandar & makan", "City & food"],
    ["Penang", "MY", "penang", "Warisan & kulinari", "Heritage & food"],
    ["Ipoh", "MY", "ipoh", "Kopi & bandar lama", "Coffee & old town"],
    ["Sabah", "MY", "sabah", "Gunung & laut", "Mountains & sea"],
    ["Sarawak", "MY", "sarawak", "Alam & budaya", "Nature & culture"],
    ["Jakarta", "ID", "jakarta", "Bandar & beli-belah", "City & shopping"],
    ["Bandung", "ID", "bandung", "Alam & kafe", "Nature & cafes"],
    ["Padang", "ID", "padang", "Nasi Padang & alam", "Food & nature"]
  ];
  var HERO = { TH: "phuket", MY: "kl", ID: "jakarta" };
  var REC = ["Penang", "Sabah", "Bandung", "Ipoh", "Padang", "Sarawak"];

  function ctx() { return window.FX(); }
  // 25 Dec 2026: 10-country place search (/travel/world/)
  function WORLD() { var x = ctx(), L = x.L; return '<a class="ex-card ex-ctry" href="/travel/world/"><span style="display:flex;align-items:center;justify-content:center;height:122px;border-radius:12px;margin-bottom:8px;background:#8B1A1A;font-size:44px" aria-hidden="true">\ud83c\udf0f</span><b>' + esc(L("10 negara", "10 countries")) + "</b><small>" + esc(L("Cari tempat", "Find places")) + "</small></a>"; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var ALIAS = { "Sabah": "Kota Kinabalu", "Sarawak": "Kuching" };
  function townOf(name, x) {
    name = ALIAS[name] || name;
    var t = (x.towns || []).find(function (t) { return t.name === name; }) ||
      (x.towns || []).find(function (t) { return (t.name || "").toLowerCase().indexOf(name.toLowerCase()) >= 0 || name.toLowerCase().indexOf((t.name || "").toLowerCase()) >= 0; });
    return t ? t.name : null;
  }
  function placeHref(p) { return (p[1] === C ? "" : SITE[p[1]]) + "#place?n=" + encodeURIComponent(p[0]); }
  function placeAttrs() { return ""; }
  function cName(c) { var x = COUNTRIES.find(function (k) { return k.c === c; }); return x; }

  function bindTowns(root, x) {
    root.querySelectorAll("[data-town]").forEach(function (a) {
      a.addEventListener("click", function () { var t = townOf(a.dataset.town, x); if (t) x.setTown(t); });
    });
  }

  function exploreHTML(x) {
    var L = x.L;
    var popular = PLACES.filter(function (p) { return p[1] === C; });
    var towns = (x.towns || []).map(function (t) { return '<option value="' + esc(t.name) + '">'; }).join("");
    var groups = {}, order = [];
    (x.towns || []).forEach(function (t) { var g = t.group || t.state || t.region || ""; if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(t); });
    var label = { TH: ["Bandar Thailand", "Thailand towns"], MY: ["Destinasi", "Destinations"], ID: ["Destinasi Indonesia", "Indonesia destinations"] }[C];
    return '<section class="ex">' +
      '<p class="ex-sub">' + esc(L("Cari trip seterusnya", "Find your next trip")) + "</p>" +
      '<h1 class="ex-title">' + esc(L("Jelajah " + cName(C).ms, "Explore " + cName(C).en)) + "</h1>" +
      '<form class="ex-search" role="search"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
        '<input list="exTowns" name="q" autocomplete="off" placeholder="' + esc(L("Taip destinasi", "Type a destination")) + '" aria-label="' + esc(L("Cari destinasi", "Search destination")) + '"><datalist id="exTowns">' + towns + "</datalist></form>" +
      '<div class="ex-hrow"><h2 class="ex-h">' + esc(L("Negara", "Countries")) + "</h2></div>" +
      '<div class="ex-row">' + COUNTRIES.map(function (k) {
        return '<a class="ex-card ex-ctry' + (k.c === C ? " on" : "") + '" href="' + (k.c === C ? "#country" : SITE[k.c] + "#country") + '"><img loading="lazy" alt="" src="' + BASE + k.img + '.jpg"><b>' + esc(L(k.ms, k.en)) + "</b><small>" + esc(L(k.sub_ms, k.sub_en)) + "</small></a>";
      }).join("") + WORLD() + "</div>" +
      '<div class="ex-hrow"><h2 class="ex-h">' + esc(L("Lokasi popular", "Popular locations")) + '</h2><a href="#popular">' + esc(L("Lihat semua \u203a", "See all \u203a")) + "</a></div>" +
      '<div class="ex-row">' + popular.map(function (p) {
        return '<a class="ex-card" href="' + placeHref(p) + '"' + placeAttrs(p) + '><img loading="lazy" alt="" src="' + BASE + p[2] + '.jpg"><b>' + esc(p[0]) + "</b><small>" + esc(L(cName(p[1]).ms, cName(p[1]).en)) + "</small></a>";
      }).join("") + "</div>" +
      '<div class="ex-hrow"><h2 class="ex-h">' + esc(L("Tempah", "Book")) + '</h2><a href="#deals">' + esc(L("Pilih destinasi \u203a", "Choose destination \u203a")) + "</a></div>" +
      '<a class="ex-list" href="#deals"><span><b>' + esc(L("Hotel, tiket & tour", "Hotels, tickets & tours")) + "</b><small>" + esc(L("Rakan kongsi tempahan kami", "Our booking partners")) + "</small></span><i>\u203a</i></a>" +
      '<p class="muted small">' + esc(L("Harga dan bayaran di laman rakan kongsi.", "Prices and payment on the partner site.")) + "</p>" +
      '<h2 class="ex-h">' + esc(L(label[0], label[1])) + " (" + (x.towns || []).length + ")</h2>" +
      '<details class="ex-towns"><summary>' + esc(L("Tunjuk semua", "Show all")) + "</summary>" + order.map(function (g) {
        return (g ? '<h3 class="ex-g">' + esc(g) + "</h3>" : "") + groups[g].map(function (t) {
          var sub = [t.region || t.state || "", t.count ? t.count + " " + L("tempat", "places") : ""].filter(Boolean).join(" \u00b7 ");
          return '<div class="ex-town"><span><b>' + esc(t.name) + "</b><small>" + esc(sub) + '</small></span><a class="btn small ghost" href="#plan" data-town="' + esc(t.name) + '">Plan</a><a class="btn small ghost" href="#eat" data-town="' + esc(t.name) + '">' + esc(L("Makan", "Eat")) + "</a></div>";
        }).join("");
      }).join("") + "</details>" +
      '<a class="ex-list" href="#guide"><span><b>' + esc(L("Panduan " + cName(C).ms, cName(C).en + " guide")) + "</b><small>" + esc(L("Kereta, hotel, ibadat & bantuan", "Driving, hotels, prayer & help")) + "</small></span><i>\u203a</i></a>" +
      '<h2 class="ex-h">' + esc(L("Semua fungsi", "All features")) + "</h2>" +
      "</section>";
  }

  function bindSearch(root, x) {
    var f = root.querySelector(".ex-search"); if (!f) return;
    f.addEventListener("submit", function (e) {
      e.preventDefault(); var q = (f.q.value || "").trim(); if (!q) return;
      var t = townOf(q, x); if (t) { x.setTown(t); location.hash = "plan"; return; }
      var p = PLACES.find(function (p) { return p[0].toLowerCase().indexOf(q.toLowerCase()) >= 0; });
      if (p) { location.href = placeHref(p); return; }
      var m = root.querySelector(".ex-nores");
      if (!m) { f.insertAdjacentHTML("afterend", '<p class="ex-nores muted" role="status"></p>'); m = root.querySelector(".ex-nores"); }
      m.textContent = x.L("Tiada hasil untuk \"" + q + "\". Cuba nama bandar lain.", "No result for \"" + q + "\". Try another town name.");
    });
    f.q.addEventListener("input", function () { var m = root.querySelector(".ex-nores"); if (m) m.textContent = ""; });
    f.q.addEventListener("change", function () { if (townOf(f.q.value, x)) f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event("submit")); });
  }

  // Figma "NBN Travel · Explore front": photo header, Countries, Popular, Recommended (Utama)
  function frontHTML(x) {
    var L = x.L, me = x.me || {}, nm = (me.name || me.display_name || "").split(" ")[0];
    var popular = PLACES.filter(function (p) { return p[1] === C; }).concat(PLACES.filter(function (p) { return p[1] !== C; }));
    var towns = (x.towns || []).map(function (t) { return '<option value="' + esc(t.name) + '">'; }).join("");
    return '<section class="ex exf">' +
      '<div class="exf-hero" style="background-image:linear-gradient(180deg,#09122466 0%,#14254bd9 100%),url(' + BASE + HERO[C] + '.jpg)">' +
        "" +
        '<p class="exf-hi">' + esc(nm ? L("Hai, ", "Hello, ") + nm + "!" : L("Hai!", "Hello!")) + "</p>" +
        '<p class="exf-sub">' + esc(L("Cari trip seterusnya", "Find your next trip")) + "</p>" +
        '<h1 class="exf-title">' + esc(L("Jelajah Travel", "Explore Travel")) + "</h1>" +
      "</div>" +
      '<form class="ex-search exf-search" role="search"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
        '<input list="exTowns" name="q" autocomplete="off" placeholder="' + esc(L("Taip destinasi", "Type a destination")) + '" aria-label="' + esc(L("Cari destinasi", "Search destination")) + '"><datalist id="exTowns">' + towns + "</datalist></form>" +
      '<h2 class="ex-h">' + esc(L("Negara", "Countries")) + "</h2>" +
      '<div class="ex-row">' + COUNTRIES.map(function (k) {
        return '<a class="ex-card ex-ctry" href="' + (k.c === C ? "#country" : SITE[k.c] + "#country") + '"><img loading="lazy" alt="" src="' + BASE + k.img + '.jpg"><b>' + esc(L(k.ms, k.en)) + "</b><small>" + esc(L(k.sub_ms, k.sub_en)) + "</small></a>";
      }).join("") + WORLD() + "</div>" +
      '<div class="ex-hrow"><h2 class="ex-h">' + esc(L("Lokasi popular", "Popular locations")) + '</h2><a href="#popular">' + esc(L("Lihat semua \u203a", "See all \u203a")) + "</a></div>" +
      '<div class="ex-row">' + popular.slice(0, 6).map(function (p) {
        return '<a class="ex-pop exf-pop" href="' + placeHref(p) + '"' + placeAttrs(p) + ' style="background-image:linear-gradient(180deg,transparent 35%,#091224d0),url(' + BASE + p[2] + '.jpg)"><b>' + esc(p[0]) + "</b><small>" + esc(L(cName(p[1]).ms, cName(p[1]).en) + " \u00b7 " + L(p[3], p[4])) + "</small></a>";
      }).join("") + "</div>" +
      '<h2 class="ex-h">' + esc(L("Pautan pantas", "Quick links")) + "</h2>" +
      '<div class="exn">' +
        '<a class="exn-row" href="#jumaat?me"><span>' + esc(L("Waktu solat & masjid sekitar anda", "Prayer & mosques near you")) + "</span><b>" + esc(L("Masjid \u203a", "Mosques \u203a")) + "</b></a>" +
        '<a class="exn-row" href="#alerts?me"><span>' + esc(L("Cuaca di lokasi anda", "Weather where you are")) + "</span><b>" + esc(L("Semak \u203a", "Check \u203a")) + "</b></a>" +
        (C === "MY" ? '<a class="exn-row" href="#road"><span>' + esc(L("Jalan raya & R&R", "Highways & R&R")) + "</span><b>" + esc(L("Semak \u203a", "Check \u203a")) + "</b></a>" : "") +
        '<a class="exn-row" href="#guide"><span>' + esc(L("Panduan perjalanan percuma", "Free travel guide")) + "</span><b>" + esc(L("Buka \u203a", "Open \u203a")) + "</b></a>" +
      "</div>" +
      '<h2 class="ex-h">' + esc(L("Disyorkan", "Recommended")) + "</h2>" +
      '<div class="ex-row">' + REC.map(function (n) {
        var p = PLACES.find(function (q) { return q[0] === n; });
        return '<a class="ex-card exf-rec" href="' + placeHref(p) + '"' + placeAttrs(p) + '><img loading="lazy" alt="" src="' + BASE + p[2] + '.jpg"><b>' + esc(p[0]) + "</b><small>" + esc(L(cName(p[1]).ms, cName(p[1]).en)) + "</small></a>";
      }).join("") + "</div>" +
      '<a class="ex-list" href="#country"><span><b>' + esc(L("Semua tentang " + cName(C).ms, "All about " + cName(C).en)) + "</b><small>" + esc(L("Bandar, makan, sempadan, panduan & semua fungsi", "Towns, food, border, guide & all features")) + "</small></span><i>\u203a</i></a>" +
      "</section>";
  }

  // Utama (#home) = Explore front only. The old home content moves to the country page (#country).
  var orig = window.fxHome;
  window.fxHome = async function (el) {
    var n = (location.hash || "#home").slice(1).split("?")[0] || "home";
    if (n === "home") {
      try { var x = ctx(); el.innerHTML = frontHTML(x); var f = el.querySelector(".ex"); bindSearch(f, x); bindTowns(f, x); document.body.classList.add("is-front"); return; }
      catch (e) { console.warn("explore", e); }
    }
    if (orig) await orig(el);
  };
  // Country hub (Figma 520:5602 TH, 523:5602 MY, 523:5664 ID): functions first, all functions, then destinations.
  // Every link is a route the app already has (taken from the old feature tiles), so nothing is lost.
  var HSV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var HIC = {
    plan: HSV + '<path d="M9 18 3 21V6l6-3 6 3 6-3v15l-6 3z"/><path d="M9 3v15M15 6v15"/></svg>',
    eat: HSV + '<path d="M4 3v8a3 3 0 0 0 3 3v7M7 3v5M10 3v8a3 3 0 0 1-3 3"/><path d="M17 21V3c-2 1.5-3 4-3 7v4h3"/></svg>',
    road: HSV + '<path d="M5 21 9 3M19 21 15 3M12 4v3M12 11v3M12 18v2"/></svg>',
    guide: HSV + '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7M8 11h5"/></svg>',
    community: HSV + '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01"/></svg>',
    trip: HSV + '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/></svg>'
  };
  var CHIP_ORDER = { MY: ["map", "group", "talk", "stories", "challenges", "jumaat", "alerts", "ramadan", "share", "invite", "docs", "shop", "customs", "kids"],
    TH: ["map", "group", "queue", "talk", "stories", "challenges", "jumaat", "alerts", "ramadan", "share", "invite", "docs", "shop", "customs"],
    ID: ["map", "group", "talk", "stories", "challenges", "jumaat", "alerts", "ramadan", "share", "invite", "docs", "shop", "customs", "events"] };
  // "Semua fungsi": icon tiles in small groups (3 Dec 2026, replaces the plain grey pills)
  var FIC = {
    map: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    queue: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    alerts: '<path d="M7 18a5 5 0 1 1 .9-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 7.9"/><path d="m13 12-2 4h3l-2 4"/>',
    safe: '<path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6z"/><path d="m9 12 2 2 4-4"/>',
    help: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="m5.6 5.6 4 4M14.4 14.4l4 4M18.4 5.6l-4 4M9.6 14.4l-4 4"/>',
    docs: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    shop: '<path d="M6 7h12l-1 13H7z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
    customs: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10M10 20v-5h4v5"/>',
    events: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>',
    jumaat: '<path d="M4 21V11a8 8 0 0 1 16 0v10z"/><path d="M12 3v2M9 21v-5a3 3 0 0 1 6 0v5"/>',
    ramadan: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/><path d="m17 4 .6 1.4L19 6l-1.4.6L17 8l-.6-1.4L15 6l1.4-.6z"/>',
    talk: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
    stories: '<path d="M3 5h6a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H3zM21 5h-6a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h7z"/>',
    challenges: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M10 17h4"/>',
    share: '<path d="M4 8h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13" r="3.5"/>',
    invite: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M19 8v6M16 11h6"/>',
    deals: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
    scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16"/>',
    merchant: '<path d="M4 9 5 4h14l1 5"/><path d="M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 9M5 11v9h14v-9M10 20v-5h4v5"/>',
    kids: '<circle cx="12" cy="12" r="9"/><path d="M9 10h.01M15 10h.01M8.5 14.5a4.5 4.5 0 0 0 7 0"/>',
    other: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'
  };
  var FGROUP = [
    ["trip", ["map", "queue", "alerts", "safe", "help", "docs", "shop", "customs", "events", "cal", "kids"], "Persediaan & keselamatan", "Prepare & stay safe"],
    ["faith", ["jumaat", "ramadan"], "Ibadah", "Prayer"],
    ["social", ["talk", "stories", "challenges", "share", "invite"], "Komuniti", "Community"],
    ["save", ["deals", "scan", "merchant"], "Jimat & kedai", "Deals & shops"]
  ];
  FIC.cal = FIC.events;
  function chipGroups(chips, L) {
    var used = {}, out = "";
    var groups = FGROUP.map(function (g) {
      var list = chips.filter(function (t) { return g[1].indexOf(t.h) >= 0; });
      list.forEach(function (t) { used[t.h] = 1; });
      return [g[0], list, L(g[2], g[3])];
    });
    var rest = chips.filter(function (t) { return !used[t.h]; });
    if (rest.length) groups.push(["other", rest, L("Lain-lain", "More")]);
    groups.forEach(function (g) {
      if (!g[1].length) return;
      out += '<div class="hub-fg hub-fg-' + g[0] + '"><h3>' + esc(g[2]) + '</h3><div class="hub-fgrid">' + g[1].map(function (t) {
        return '<a href="#' + esc(t.h) + '"><i>' + HSV + (FIC[t.h] || FIC.other) + "</svg></i><span>" + esc(t.label) + "</span></a>";
      }).join("") + "</div></div>";
    });
    return '<div class="hub-feats">' + out + "</div>";
  }
  function hubHTML(x, tiles) {
    var L = x.L, nm = L(cName(C).ms, cName(C).en), road = { MY: "road", TH: "cross", ID: "entry" }[C];
    var mains = [
      ["plan", "plan", L("Plan & AI", "Plan & AI"), L("Rancang perjalanan", "Plan your trip")],
      ["eat", "eat", L("Makan & Ibadah", "Food & prayer"), L("Makan, surau & masjid", "Food, surau & mosques")],
      [road, "road", C === "MY" ? L("Jalan & R&R", "Roads & R&R") : L("Jalan & Sempadan", "Roads & border"), C === "MY" ? L("Lebuhraya & hentian", "Highways & stops") : C === "TH" ? L("Lintasan, jalan & R&R", "Crossings, roads & R&R") : L("Perjalanan & lintasan", "Travel & crossings")],
      ["guide", "guide", L("Panduan", "Guide"), L("Hotel, bantuan & acara", "Hotels, help & events")],
      ["community", "community", L("Komuniti", "Community"), L("Forum, cerita & foto", "Forum, stories & photos")],
      ["group", "trip", L("Trip Saya", "My trip"), L("Kumpulan & dokumen", "Group & documents")]
    ];
    var mainSet = { plan: 1, eat: 1, guide: 1, community: 1, group: 1 }; mainSet[road] = 1; // no chip repeats a main card
    var seen = {}, chips = [];
    tiles.forEach(function (t) { if (!mainSet[t.h] && !seen[t.h]) { seen[t.h] = 1; chips.push(t); } });
    var ord = CHIP_ORDER[C] || [];
    chips.sort(function (a, b) { var i = ord.indexOf(a.h), j = ord.indexOf(b.h); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); });
    var towns = x.towns || [], groups = {}, order = [];
    towns.forEach(function (t) { var g = t.group || t.state || t.region || ""; if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(t); });
    var destH = C === "TH" ? L("Bandar seluruh Thailand", "Towns across Thailand") : L("Destinasi seluruh " + nm, "Destinations across " + nm);
    var destS = C === "TH" ? L("Cari atau lihat semua bandar", "Search or see all towns") : L("Cari atau lihat semua destinasi", "Search or see all destinations");
    return '<section class="hub">' +
      "<h1>" + esc(nm) + "</h1>" +
      '<p class="hub-sub">' + esc(L("Pilih apa yang anda mahu buat di " + nm + ".", "Choose what you want to do in " + nm + ".")) + "</p>" +
      '<h2 class="hub-h">' + esc(L("Terus ke fungsi", "Go straight to")) + "</h2>" +
      '<div class="hub-main">' + mains.map(function (m) {
        return '<a class="hub-card" href="#' + m[0] + '"><img class="hub-ph" alt="" width="144" height="144" decoding="async" src="' + BASE.replace("explore/", "hub/t/") + m[1] + '.jpg"><b>' + esc(m[2]) + "</b><small>" + esc(m[3]) + "</small></a>";
      }).join("") + "</div>" +
      '<h2 class="hub-h">' + esc(L("Semua fungsi", "All features")) + "</h2>" +
      chipGroups(chips, L) +
      '<details class="hub-dest"><summary><i class="hub-di">' + HSV + '<path d="M9 18 3 21V6l6-3 6 3 6-3v15l-6 3z"/><path d="M9 3v15M15 6v15"/></svg></i><span class="hub-dt"><b>' + esc(destH) + " (" + towns.length + ")</b><span>" +
        esc(towns.length > 3 ? towns.slice(0, 3).map(function (t) { return t.name; }).join(", ") + " +" + (towns.length - 3) : destS) +
        '</span></span><em class="hub-dgo">' + esc(L("Lihat", "View")) + ' <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></em></summary>' +
        '<form class="ex-search" role="search"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
        '<input list="hubTowns" name="q" autocomplete="off" placeholder="' + esc(L("Taip destinasi", "Type a destination")) + '" aria-label="' + esc(L("Cari destinasi", "Search destination")) + '"><datalist id="hubTowns">' +
        towns.map(function (t) { return '<option value="' + esc(t.name) + '">'; }).join("") + "</datalist></form>" +
        order.map(function (g) {
          return '<div class="hub-dg">' + (g ? '<h3 class="ex-g">' + esc(g) + ' <small>' + groups[g].length + "</small></h3>" : "") + groups[g].map(function (t) {
            var reg = t.region || t.state || ""; if (reg === g) reg = ""; // the state is already the card title
            var sub = [reg, t.count ? t.count + " " + L("tempat", "places") : ""].filter(Boolean).join(" \u00b7 ");
            return '<div class="ex-town"><span><b>' + esc(t.name) + "</b>" + (sub ? "<small>" + esc(sub) + "</small>" : "") + '</span><a class="btn small ghost" href="#plan" data-town="' + esc(t.name) + '">Plan</a><a class="btn small ghost" href="#eat" data-town="' + esc(t.name) + '">' + esc(L("Makan", "Eat")) + "</a></div>";
          }).join("") + "</div>";
        }).join("") + "</details>" +
      "</section>";
  }
  async function viewCountry(el, x) {
    // build the old country page off-screen (never shown), only to read its features and notices
    var old = document.createElement("div");
    var home = (0, eval)("views").home; await home(old); if (orig) await orig(old);
    // collect the feature tiles the old page rendered (same routes, same labels), plus the ID calendar link
    var tiles = [];
    old.querySelectorAll("a.tile[href^='#']").forEach(function (a) {
      var c = a.cloneNode(true); c.querySelectorAll("span,small").forEach(function (n) { n.remove(); });
      var lab = c.textContent.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F1E6}-\u{1F1FF}\uFE0F\u200D]/gu, "").trim();
      if (lab) tiles.push({ h: a.getAttribute("href").slice(1), label: lab });
    });
    if (old.querySelector("a[href='#events']")) tiles.push({ h: "events", label: x.L("Kalendar", "Calendar") });
    // features that were only in the old footer or menu, so every old function is reachable from the hub
    if (C === "TH") { tiles.push({ h: "scan", label: x.L("Imbas menu/harga", "Scan menu/price") }); tiles.push({ h: "merchant", label: x.L("Daftar kedai", "List your shop") }); }
    tiles.push({ h: "help", label: x.L("Bantuan", "Help") });
    // keep the old notices (Halal Hunters, Friday prayer, free guide, monsoon, school holidays): same elements, moved under the function cards
    var notes = [], grid = old.querySelector(".grid6");
    if (grid) [].slice.call(old.children).forEach(function (n) {
      if (n === grid || (n.compareDocumentPosition(grid) & 4) === 0) return; // only nodes before the old feature grid
      if (n.matches(".hero,.ex,h1,h2,.grid6")) return;
      notes.push(n);
    });
    el.innerHTML = hubHTML(x, tiles);
    if (notes.length) {
      var box = document.createElement("div"); box.className = "hub-notes";
      notes.forEach(function (n) {
        var w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT, null), t, l = [];
        while ((t = w.nextNode())) l.push(t);
        l.forEach(function (t) { t.nodeValue = t.nodeValue.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F1E6}-\u{1F1FF}\uFE0F\u200D]/gu, ""); });
        box.appendChild(n);
      });
      var main = el.querySelector(".hub-main"); if (main) main.parentNode.insertBefore(box, main.nextSibling);
      box.insertAdjacentHTML("beforebegin", '<h2 class="hub-h hub-nh"><i>' + HSV + '<path d="M3 10v4a1 1 0 0 0 1 1h3l6 4V5L7 9H4a1 1 0 0 0-1 1z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg></i>' + esc(x.L("Makluman", "Updates")) + "</h2>");
      // each notice gets an icon type (drawn in CSS) from its text, so the card layout itself is untouched
      [].slice.call(box.querySelectorAll(":scope>*:not(.fxcards),:scope>.fxcards>*")).forEach(function (c) {
        var s = c.textContent.toLowerCase();
        c.setAttribute("data-ni", /pemburu|hunter|misi|mission/.test(s) ? "hunt" : /jumaat|friday|zohor|masjid|mosque/.test(s) ? "pray" :
          /monsun|monsoon|cuaca|weather|hujan|rain|banjir|flood|gempa/.test(s) ? "wx" : /cuti|holiday|jalan|road|sesak|traffic|waze/.test(s) ? "road" :
          /percuma|free|pas trip|trip pass|rm\d/.test(s) ? "pass" : "info");
      });
    }
    var hub = el.querySelector(".hub"); bindSearch(hub, x); bindTowns(hub, x);
    document.body.classList.add("is-home", "is-hub");
  }
  window.addEventListener("hashchange", function () { var n = (location.hash || "#home").slice(1).split("?")[0]; if (n !== "country" && n !== "place") document.body.classList.remove("is-home", "is-hub"); if (n !== "place") document.body.classList.remove("is-place"); if (n !== "home" && n !== "") document.body.classList.remove("is-front"); });

  // "Lihat semua" — Destinasi popular grid with country chips (Figma 413:5226)
  function viewPopular(el, x) {
    var L = x.L, f = "ALL";
    function draw() {
      var list = PLACES.filter(function (p) { return f === "ALL" || p[1] === f; });
      el.innerHTML = '<h1>' + esc(L("Destinasi popular", "Popular destinations")) + "</h1>" +
        '<div class="pills">' + [["ALL", "Semua", "All"]].concat(COUNTRIES.map(function (k) { return [k.c, k.ms, k.en]; })).map(function (c) {
          return '<button class="pill' + (f === c[0] ? " on" : "") + '" data-f="' + c[0] + '">' + esc(L(c[1], c[2])) + "</button>";
        }).join("") + "</div>" +
        '<div class="ex-grid">' + list.map(function (p) {
          return '<a class="ex-pop ex-strip" href="' + placeHref(p) + '"' + placeAttrs(p) + ' style="background-image:url(' + BASE + p[2] + '.jpg)"><span><b>' + esc(p[0]) + "</b><small>" + esc(L(cName(p[1]).ms, cName(p[1]).en) + " · " + L(p[3], p[4])) + "</small></span></a>";
        }).join("") + "</div>";
      el.querySelectorAll("[data-f]").forEach(function (b) { b.onclick = function () { f = b.dataset.f; draw(); }; });
      bindTowns(el, x);
    }
    draw();
  }

  // Location page (#place?n=Name): photo, short info and the actions that already exist
  async function viewPlace(el, x) {
    var L = x.L, n = new URLSearchParams((location.hash.split("?")[1]) || "").get("n") || "";
    var p = PLACES.find(function (q) { return q[0] === n; });
    var t = townOf(n, x), tt = t && (x.towns || []).find(function (k) { return k.name === t; });
    if (!p && !t) { el.innerHTML = "<h1>" + esc(L("Tiada hasil", "No result")) + '</h1><p class="muted">' + esc(n) + '</p><a class="btn" href="#popular">' + esc(L("Lihat destinasi popular", "See popular destinations")) + "</a>"; return; }
    var name = p ? p[0] : t, img = p ? p[2] : HERO[C];
    var sub = [L(cName(C).ms, cName(C).en), p ? L(p[3], p[4]) : (tt && (tt.region || tt.state)) || ""].filter(Boolean).join(" \u00b7 ");
    var meta = tt && tt.count ? tt.count + " " + L("tempat dalam app", "places in the app") : "";
    // 3 Dec 2026: a town in the app opens with the whole country hub under its photo (no extra "Semua tentang" tap).
    // The town becomes the current town, so Plan & AI, Makan & Ibadah and the notes all follow it.
    if (t) {
      x.setTown(t);
      await viewCountry(el, x);
      var hub = el.querySelector(".hub"); if (!hub) return;
      var h = hub.querySelector("h1");
      var hs = hub.querySelector(".hub-sub"); if (hs) hs.textContent = L("Pilih apa yang anda mahu buat di " + name + ".", "Choose what you want to do in " + name + ".");
      hub.insertAdjacentHTML("afterbegin", '<div class="exp-hero" style="background-image:linear-gradient(180deg,transparent 30%,#091224d9),url(' + BASE + img + '.jpg)"><p>' + esc(sub + (meta ? " · " + meta : "")) + "</p></div>");
      if (h) { h.textContent = name; var hw = h.closest(".nbn-title") || h; var hero = hub.querySelector(".exp-hero"); hero.insertBefore(hw, hero.firstChild); } // keep the back button on the photo
      document.body.classList.add("is-place");
      return;
    }
    el.innerHTML = '<section class="ex">' +
      '<div class="exp-hero" style="background-image:linear-gradient(180deg,transparent 30%,#091224d9),url(' + BASE + img + '.jpg)"><h1>' + esc(name) + "</h1><p>" + esc(sub) + "</p></div>" +
      (meta ? '<p class="muted">' + esc(meta) + "</p>" : "") +
      (t ? "" : '<p class="muted">' + esc(L("Bandar ini belum ada senarai penuh. Pilih bandar terdekat dalam Plan atau Peta.", "This town has no full list yet. Pick a nearby town in Plan or Map.")) + "</p>") +
      (t ? '<div class="exp-acts">' +
        '<a class="btn" href="#plan" data-town="' + esc(t || "") + '">' + esc(L("Plan trip", "Plan trip")) + "</a>" +
        '<a class="btn ghost" href="#eat" data-town="' + esc(t || "") + '">' + esc(L("Makan halal & surau", "Halal food & prayer")) + "</a>" +
        '<a class="btn ghost" href="#map" data-town="' + esc(t || "") + '">' + esc(L("Lihat peta", "See map")) + "</a>" +
      "</div>" : '<a class="btn" href="#popular">' + esc(L("Lihat destinasi popular", "See popular destinations")) + "</a>") +
      '<a class="ex-list" href="#country"><span><b>' + esc(L("Semua tentang " + cName(C).ms, "All about " + cName(C).en)) + "</b><small>" + esc(L("Bandar, sempadan, panduan & semua fungsi", "Towns, border, guide & all features")) + "</small></span><i>\u203a</i></a>" +
      "</section>";
    el.querySelectorAll("[data-town]").forEach(function (a) { a.addEventListener("click", function () { if (a.dataset.town) x.setTown(a.dataset.town); }); });
  }

  // "Guna lokasi semasa" (Figma 473:5602): GPS only on tap, picks the nearest town, never sent anywhere
  function km(a, b, c, d) { var R = 6371, x = (c - a) * Math.PI / 180, y = (d - b) * Math.PI / 180; var h = Math.sin(x / 2) * Math.sin(x / 2) + Math.cos(a * Math.PI / 180) * Math.cos(c * Math.PI / 180) * Math.sin(y / 2) * Math.sin(y / 2); return 2 * R * Math.asin(Math.sqrt(h)); }
  // nearest town in any of the three countries: { c, name, d }. Only the town lists are downloaded; the position stays on the phone
  var ALL = null, PRE = { TH: "nbnt_", MY: "nbnm_", ID: "nbni_" };
  function nearest(la, lo) {
    ALL = ALL || Promise.all(Object.keys(SITE).map(function (c) {
      return fetch(SITE[c] + "data/towns.json").then(function (r) { return r.json(); }).then(function (l) { return l.map(function (t) { return { c: c, name: t.name || t.town, state: t.state, la: parseFloat(t.lat), lo: parseFloat(t.lng) }; }); })
        .catch(function () { ALL = null; return c === C ? (ctx().towns || []).map(function (t) { return { c: c, name: t.name, la: parseFloat(t.lat), lo: parseFloat(t.lng) }; }) : []; });
    })).then(function (a) { return [].concat.apply([], a); });
    return ALL.then(function (l) {
      var best = null;
      l.forEach(function (t) { if (isNaN(t.la) || isNaN(t.lo)) return; var d = km(la, lo, t.la, t.lo); if (!best || d < best.d) best = { c: t.c, name: t.name, state: t.state, la: t.la, lo: t.lo, d: d }; });
      return best && best.d <= 150 ? best : null;
    });
  }
  // open the same page (map or food) in the country the phone is in
  function goCountry(t, page, near) {
    try { localStorage.setItem(PRE[t.c] + "town", JSON.stringify(t.name)); if (near) sessionStorage.setItem("nbn_near", "1"); } catch (e) {}
    location.href = SITE[t.c] + "#" + page;
  }
  window.NBN_NEAR = { find: nearest, go: goCountry, km: km, site: SITE };
  function addCountries(v) {
    if ((location.hash || "").slice(1).split("?")[0] !== "map" || v.querySelector(".map-c")) return;
    var h = v.querySelector("h1,h2"); if (!h) return; h = h.closest(".nbn-title") || h;
    h.insertAdjacentHTML("afterend", '<div class="tb2 map-c">' + COUNTRIES.map(function (k) { return '<a href="' + SITE[k.c] + '#map"' + (k.c === C ? ' class="on" aria-current="true"' : "") + ">" + esc(k.en) + "</a>"; }).join("") + "</div>");
  }
  function addGps() {
    var n = (location.hash || "#home").slice(1).split("?")[0];
    if (n !== "eat" && n !== "map") return;
    var v = document.getElementById("view"); if (!v) return;
    addCountries(v); if (v.querySelector(".gps-row")) return;
    var sel = v.querySelector("select"); if (!sel) return;
    var x = ctx(), L = x.L;
    var host = sel.closest(".row") || sel;
    host.insertAdjacentHTML("afterend", '<div class="gps-row"><button type="button" class="btn ghost small gps-btn"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/></svg>' + esc(L("Guna lokasi semasa", "Use my location")) + '</button><small class="muted gps-msg">' + esc(L("Lokasi hanya untuk pilih bandar terdekat. Tidak disimpan atau dikongsi.", "Location is only used to pick the nearest town. Not saved or shared.")) + "</small></div>");
    var b = v.querySelector(".gps-btn"), m = v.querySelector(".gps-msg");
    b.addEventListener("click", function () {
      if (!navigator.geolocation) { m.textContent = L("Telefon ini tidak menyokong lokasi. Pilih bandar sendiri.", "This phone has no location. Pick a town."); return; }
      b.disabled = true; m.textContent = L("Mencari lokasi\u2026", "Finding your location\u2026");
      navigator.geolocation.getCurrentPosition(function (pos) {
        nearest(pos.coords.latitude, pos.coords.longitude).then(function (best) {
        b.disabled = false;
        if (best && best.c !== C) return goCountry(best, n);
        if (!best) { m.textContent = L("Tiada bandar kami berhampiran anda. Pilih bandar sendiri.", "None of our towns is near you. Pick a town."); return; }
        x.setTown(best.name); m.textContent = L("Bandar terdekat: ", "Nearest town: ") + best.name + " (" + Math.round(best.d) + " km)";
        var r = x.route; if (typeof r === "function") r();
        });
      }, function () { b.disabled = false; m.textContent = L("Lokasi tidak dibenarkan. Pilih bandar sendiri di atas.", "Location not allowed. Pick a town above."); }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 });
    });
  }
  function watchGps() { var v = document.getElementById("view"); if (v) new MutationObserver(addGps).observe(v, { childList: true }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watchGps); else watchGps();
  document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('.nbn-switch');if(!a||e.ctrlKey||e.metaKey||a.classList.contains('go'))return;e.preventDefault();var d=Math.max(0,a.offsetWidth-32);a.style.setProperty('--d',(a.classList.contains('rev')?-d:d)+'px');requestAnimationFrame(function(){a.classList.add('go')});var f=document.createElement('div');f.className='nbn-fade';document.body.appendChild(f);setTimeout(function(){f.classList.add('on')},180);setTimeout(function(){location.href=a.getAttribute('href')},480)});window.addEventListener('pageshow',function(){document.querySelectorAll('.nbn-fade').forEach(function(f){f.remove()});document.querySelectorAll('.nbn-switch.go').forEach(function(a){a.classList.remove('go')})});
  // Explore front (#home) is for all countries: neutral header there, country name on every other page
  var BRAND = null;
  function brandSwap() {
    var b = document.querySelector(".brand-txt b"), sm = document.querySelector(".brand-txt small"); if (!b || !sm) return;
    if (!BRAND) BRAND = [b.innerHTML, sm.innerHTML];
    var n = (location.hash || "#home").slice(1).split("?")[0];
    if (n === "home" || n === "" || /\?me$/.test(location.hash)) { b.textContent = "NBN: Travel & Jimat"; sm.textContent = "Ngam Beli Ni"; }
    else { b.innerHTML = BRAND[0]; sm.innerHTML = BRAND[1]; }
  }
  window.addEventListener("hashchange", brandSwap);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", brandSwap); else brandSwap();
  window.NBN_FX = window.NBN_FX || {};
  window.NBN_FX.explore = { views: { popular: viewPopular, country: viewCountry, place: viewPlace } };
})();
