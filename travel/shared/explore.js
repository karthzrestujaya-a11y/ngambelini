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
      }).join("") + "</div>" +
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
        '<a class="nbn-switch rev" href="/" aria-label="' + esc(L("Tukar ke Shop", "Switch to Shop")) + '"><i></i><span>Explore</span></a>' +
        '<p class="exf-hi">' + esc(nm ? L("Hai, ", "Hello, ") + nm + "!" : L("Hai!", "Hello!")) + "</p>" +
        '<p class="exf-sub">' + esc(L("Cari trip seterusnya", "Find your next trip")) + "</p>" +
        '<h1 class="exf-title">' + esc(L("Jelajah Travel", "Explore Travel")) + "</h1>" +
      "</div>" +
      '<form class="ex-search exf-search" role="search"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
        '<input list="exTowns" name="q" autocomplete="off" placeholder="' + esc(L("Taip destinasi", "Type a destination")) + '" aria-label="' + esc(L("Cari destinasi", "Search destination")) + '"><datalist id="exTowns">' + towns + "</datalist></form>" +
      '<h2 class="ex-h">' + esc(L("Negara", "Countries")) + "</h2>" +
      '<div class="ex-row">' + COUNTRIES.map(function (k) {
        return '<a class="ex-card ex-ctry" href="' + (k.c === C ? "#country" : SITE[k.c] + "#country") + '"><img loading="lazy" alt="" src="' + BASE + k.img + '.jpg"><b>' + esc(L(k.ms, k.en)) + "</b><small>" + esc(L(k.sub_ms, k.sub_en)) + "</small></a>";
      }).join("") + "</div>" +
      '<div class="ex-hrow"><h2 class="ex-h">' + esc(L("Lokasi popular", "Popular locations")) + '</h2><a href="#popular">' + esc(L("Lihat semua \u203a", "See all \u203a")) + "</a></div>" +
      '<div class="ex-row">' + popular.slice(0, 6).map(function (p) {
        return '<a class="ex-pop exf-pop" href="' + placeHref(p) + '"' + placeAttrs(p) + ' style="background-image:linear-gradient(180deg,transparent 35%,#091224d0),url(' + BASE + p[2] + '.jpg)"><b>' + esc(p[0]) + "</b><small>" + esc(L(cName(p[1]).ms, cName(p[1]).en) + " \u00b7 " + L(p[3], p[4])) + "</small></a>";
      }).join("") + "</div>" +
      '<h2 class="ex-h">' + esc(L("Pautan pantas", "Quick links")) + "</h2>" +
      '<div class="exn">' +
        '<a class="exn-row" href="' + "#jumaat" + '"><span>' + esc(L("Waktu solat & masjid sekitar anda", "Prayer & mosques near you")) + "</span><b>" + esc(L("Masjid \u203a", "Mosques \u203a")) + "</b></a>" +
        '<a class="exn-row" href="' + (C === "MY" ? "#road" : "#alerts") + '"><span>' + esc(L(C === "MY" ? "Jalan raya, R&R & cuaca" : "Cuaca & jalan perjalanan", C === "MY" ? "Highways, R&R & weather" : "Weather & road conditions")) + "</span><b>" + esc(L("Semak \u203a", "Check \u203a")) + "</b></a>" +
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
      '<div class="hub-chips">' + chips.map(function (t) { return '<a href="#' + esc(t.h) + '">' + esc(t.label) + "</a>"; }).join("") + "</div>" +
      '<details class="hub-dest"><summary><b>' + esc(destH) + " (" + towns.length + ")</b><span>" + esc(destS) + " \u203a</span></summary>" +
        '<form class="ex-search" role="search"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
        '<input list="hubTowns" name="q" autocomplete="off" placeholder="' + esc(L("Taip destinasi", "Type a destination")) + '" aria-label="' + esc(L("Cari destinasi", "Search destination")) + '"><datalist id="hubTowns">' +
        towns.map(function (t) { return '<option value="' + esc(t.name) + '">'; }).join("") + "</datalist></form>" +
        order.map(function (g) {
          return (g ? '<h3 class="ex-g">' + esc(g) + "</h3>" : "") + groups[g].map(function (t) {
            var sub = [t.region || t.state || "", t.count ? t.count + " " + L("tempat", "places") : ""].filter(Boolean).join(" \u00b7 ");
            return '<div class="ex-town"><span><b>' + esc(t.name) + "</b><small>" + esc(sub) + '</small></span><a class="btn small ghost" href="#plan" data-town="' + esc(t.name) + '">Plan</a><a class="btn small ghost" href="#eat" data-town="' + esc(t.name) + '">' + esc(L("Makan", "Eat")) + "</a></div>";
          }).join("");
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
          return '<a class="ex-pop" href="' + placeHref(p) + '"' + placeAttrs(p) + ' style="background-image:linear-gradient(180deg,transparent 40%,#091224cc),url(' + BASE + p[2] + '.jpg)"><b>' + esc(p[0]) + "</b><small>" + esc(L(cName(p[1]).ms, cName(p[1]).en) + " · " + L(p[3], p[4])) + "</small></a>";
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
  function addGps() {
    var n = (location.hash || "#home").slice(1).split("?")[0];
    if (n !== "eat" && n !== "map") return;
    var v = document.getElementById("view"); if (!v || v.querySelector(".gps-row")) return;
    var sel = v.querySelector("select"); if (!sel) return;
    var x = ctx(), L = x.L;
    var host = sel.closest(".row") || sel;
    host.insertAdjacentHTML("afterend", '<div class="gps-row"><button type="button" class="btn ghost small gps-btn"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/></svg>' + esc(L("Guna lokasi semasa", "Use my location")) + '</button><small class="muted gps-msg">' + esc(L("Lokasi hanya untuk pilih bandar terdekat. Tidak disimpan atau dikongsi.", "Location is only used to pick the nearest town. Not saved or shared.")) + "</small></div>");
    var b = v.querySelector(".gps-btn"), m = v.querySelector(".gps-msg");
    b.addEventListener("click", function () {
      if (!navigator.geolocation) { m.textContent = L("Telefon ini tidak menyokong lokasi. Pilih bandar sendiri.", "This phone has no location. Pick a town."); return; }
      b.disabled = true; m.textContent = L("Mencari lokasi\u2026", "Finding your location\u2026");
      navigator.geolocation.getCurrentPosition(function (pos) {
        b.disabled = false;
        var la = pos.coords.latitude, lo = pos.coords.longitude, best = null, bd = 1e9;
        (x.towns || []).forEach(function (t) { var a = parseFloat(t.lat), o = parseFloat(t.lng); if (isNaN(a) || isNaN(o)) return; var d = km(la, lo, a, o); if (d < bd) { bd = d; best = t; } });
        if (!best || bd > 150) { m.textContent = L("Tiada bandar kami berhampiran anda. Pilih bandar sendiri.", "None of our towns is near you. Pick a town."); return; }
        x.setTown(best.name); m.textContent = L("Bandar terdekat: ", "Nearest town: ") + best.name + " (" + Math.round(bd) + " km)";
        var r = x.route; if (typeof r === "function") r();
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
    if (n === "home" || n === "") { b.textContent = "NBN Travel"; sm.textContent = "Ngam Beli Ni"; }
    else { b.innerHTML = BRAND[0]; sm.innerHTML = BRAND[1]; }
  }
  window.addEventListener("hashchange", brandSwap);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", brandSwap); else brandSwap();
  window.NBN_FX = window.NBN_FX || {};
  window.NBN_FX.explore = { views: { popular: viewPopular, country: viewCountry, place: viewPlace } };
})();
