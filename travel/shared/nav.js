/* NBN Travel — new navigation (Figma "Main navigation" + Menu drawer).
   UI only: every link points to a route that already exists in the app. No payment, login or data logic here.
   Loaded before wire.js and the app script, so the bar is ready before the first route(). */
(function () {
  var C = /\/id(\/|$)/.test(location.pathname) ? "ID" : /\/my(\/|$)/.test(location.pathname) ? "MY" : "TH";
  var I = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    eat: '<path d="M4 3v7a3 3 0 0 0 6 0V3"/><path d="M7 3v18"/><path d="M17 21V3c-2 1.5-3 4-3 7v4h3"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-3.5 3.2-5.5 6.5-5.5s6 2 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M18 14.8c2 .7 3.2 2.5 3.5 5.2"/>',
    trip: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 12h18"/>',
    map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14"/><path d="M15 6v14"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M14.8 9.2c-.5-.9-1.6-1.4-2.8-1.4-1.6 0-2.9.9-2.9 2.1 0 2.8 5.8 1.5 5.8 4.3 0 1.2-1.3 2.1-2.9 2.1-1.3 0-2.4-.6-2.9-1.5"/><path d="M12 6v1.8M12 16.2V18"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    menu: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
    x: '<path d="M6 6l12 12"/><path d="M18 6 6 18"/>'
  };
  function svg(k) { return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[k] + "</svg>"; }

  // iPhone zooms the page when a text box smaller than 16px is tapped, and stays zoomed. Pinch zoom still works there.
  if (/iPhone|iPad|iPod/.test(navigator.userAgent)) { var vp = document.querySelector("meta[name=viewport]"); if (vp) vp.content += ", maximum-scale=1"; }

  var community = "#community";
  // tab -> routes that light it up
  var TABS = [ /* 14 Dec 2026 (Kaarti): 5 tabs = Utama · Tempah · Duit Balik · Makan · Saya. Map, Community, Border etc. stay in the Menu. */
    { k: "home", icon: "home", ms: "Utama", en: "Home", also: ["country", "popular", "place", "plan", "group", "talk", "help", "map", "guide", "kids", "cal", "events", "cross", "safe", "queue", "customs", "entry", "road", "alerts"] },
    { k: "deals", icon: "trip", ms: "Tempah", en: "Book", also: ["shop", "docs"] },
    { k: "cashback", icon: "coin", ms: "Duit Balik", en: "Cash Back", also: [], centre: 1 },
    { k: "eat", icon: "eat", ms: "Makan", en: "Eat", also: ["scan", "jumaat", "ramadan"] },
    { k: "hunter", icon: "user", ms: "Saya", en: "Me", also: ["profile", "community", "forum", "stories", "challenges", "post", "convoy", "share", "invite", "pass", "paid", "merchant", "legal"] }
  ];

  // Menu drawer: "Semua fungsi" grouped like Figma. Only routes that exist for this country.
  var G = [
    ["Negara", "Country", [["country", "Semua tentang negara ini", "All about this country"], ["popular", "Destinasi popular", "Popular destinations"]]],
    ["Plan & AI", "Plan & AI", [["plan", "Plan trip", "Plan a trip"], ["talk", "Cakap (terjemah)", "Talk (translate)"], ["help", "Bantuan", "Help"]]],
    ["Makan & Ibadah", "Food & prayer", [["eat", "Makan halal", "Halal food"], C === "TH" && ["scan", "Imbas menu/harga", "Scan menu/price"], ["jumaat", "Solat Jumaat", "Friday prayer"], ["ramadan", "Ramadan & Raya", "Ramadan & Raya"]]],
    ["Peta", "Map", [["map", "Peta", "Map"]]],
    ["Jalan & Sempadan", "Roads & border", [
      C === "TH" && ["cross", "Sempadan", "Border"], C === "ID" && ["entry", "Masuk Indonesia", "Enter Indonesia"], C === "MY" && ["road", "Info jalan", "Road info"],
      C !== "MY" && ["safe", "Selamat", "Safety"], C !== "MY" && ["queue", "Barisan sempadan", "Border queue"],
      C !== "MY" && ["customs", "Kastam / balik Malaysia", "Customs / back to Malaysia"], ["docs", "Pek dokumen", "Document pack"], ["alerts", "Amaran cuaca", "Weather alerts"]]],
    ["Panduan", "Guide", [["guide", "Panduan", "Guide"], C === "MY" && ["kids", "Untuk anak-anak", "For kids"], C === "MY" && ["cal", "Kalendar cuti", "Holiday calendar"], C === "ID" && ["events", "Acara", "Events"]]],
    ["Trip Saya", "My trip", [["group", "Kumpulan", "Group"], ["shop", "Barang trip", "Trip gear"], ["deals", "Tempah", "Book"]]],
    ["Komuniti", "Community", [[community.replace(/^#/, ""), "Cerita", "Stories"], ["forum", "Forum", "Forum"], ["hunter", "Pemburu Halal", "Halal Hunters"], ["challenges", "Cabaran", "Challenges"], ["share", "Kongsi", "Share"], ["invite", "Jemput kawan", "Invite friends"], ["profile", "Profil", "Profile"], C === "TH" && ["post", "Tulis post", "Write a post"]]],
    C === "TH" && ["Untuk peniaga & info", "Merchants & info", [["merchant", "Daftar kedai", "List your shop"], ["legal", "Terma & privasi", "Terms & privacy"]]]
  ].filter(Boolean);

  function lang() { try { return (0, eval)("state").lang === "ms" ? "ms" : "en"; } catch (e) { return "ms"; } }
  function T(ms, en) { try { var f = (0, eval)("L"); if (typeof f === "function") return f(ms, en); } catch (e) {} return lang() === "ms" ? ms : en; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function href(h) { return /^\//.test(h) ? h : "#" + h; }

  function buildTabs() {
    var nav = document.querySelector("nav.tabs"); if (!nav) return;
    nav.classList.add("tabs5");
    nav.innerHTML = TABS.map(function (t) {
      return '<a href="' + (t.href || "#" + t.k) + '" data-tab="' + t.k + '"' + (t.centre ? ' class="centre"' : "") + "><span>" + svg(t.icon) + '</span><i data-ms="' + t.ms + '" data-en="' + t.en + '">' + t.ms + "</i></a>";
    }).join("");
  }
  function mark() {
    var name = (location.hash || "#home").slice(1).split("?")[0] || "home";
    document.querySelectorAll("nav.tabs a").forEach(function (a) {
      var t = TABS.find(function (x) { return x.k === a.dataset.tab; });
      a.classList.toggle("on", !!t && (t.k === name || t.also.indexOf(name) >= 0));
    });
  }
  function drawer() {
    var d = document.getElementById("nbnMenu");
    if (!d) { d = document.createElement("div"); d.id = "nbnMenu"; d.className = "nbn-menu"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); document.body.appendChild(d); }
    d.innerHTML = '<div class="nbn-menu-bg" data-close></div><aside class="nbn-menu-panel"><div class="nbn-menu-head"><b>' + T("Menu", "Menu") + '</b><button class="nbn-menu-x" data-close aria-label="' + T("Tutup", "Close") + '">' + svg("x") + "</button></div>" + langHTML() +
      G.map(function (g) {
        var items = g[2].filter(Boolean);
        return '<section><h3>' + esc(T(g[0], g[1])) + '</h3><div class="nbn-chips">' + items.map(function (it) { return '<a href="' + href(it[0]) + '" data-close>' + esc(T(it[1], it[2])) + "</a>"; }).join("") + "</div></section>";
      }).join("") + "</aside>";
    d.querySelectorAll("[data-close]").forEach(function (n) { n.addEventListener("click", close); });
    d.querySelectorAll("[data-lang]").forEach(function (n) { n.addEventListener("click", function () { setLang(n.getAttribute("data-lang")); }); });
    return d;
  }
  // Language lives in the Menu (Account), not in every header. Uses the app's own language button, so the same languages and saving apply.
  function st() { try { return (0, eval)("state"); } catch (e) { return null; } }
  function langHTML() {
    var S = st(), lb = document.getElementById("langBtn"); if (!S || !lb) return "";
    var ls = S.i18n ? ["ms", "en", "zh", "ta"] : ["ms", "en"], N = { ms: "Bahasa Melayu", en: "English", zh: "中文", ta: "தமிழ்" };
    return '<section class="nbn-acct"><h3>' + esc(T("Akaun", "Account")) + '</h3><p class="nbn-acct-l">' + esc(T("Bahasa", "Language")) + '</p><div class="nbn-chips">' +
      ls.map(function (l) { return '<button type="button" data-lang="' + l + '"' + (S.lang === l ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + ">" + N[l] + "</button>"; }).join("") + "</div></section>";
  }
  function setLang(l) {
    var S = st(), lb = document.getElementById("langBtn"); if (!S || !lb) return;
    for (var i = 0; i < 4 && S.lang !== l; i++) lb.click();
    var d = document.getElementById("nbnMenu"); if (d && d.classList.contains("open")) { drawer(); d.classList.add("open"); }
  }
  function open() { var d = drawer(); d.classList.add("open"); document.body.style.overflow = "hidden"; var x = d.querySelector(".nbn-menu-x"); if (x) x.focus(); }
  function close() { var d = document.getElementById("nbnMenu"); if (d) d.classList.remove("open"); document.body.style.overflow = ""; }
  function addMenuBtn() {
    var box = document.querySelector(".top-actions"); if (!box || document.getElementById("menuBtn")) return;
    var b = document.createElement("button"); b.id = "menuBtn"; b.className = "chip icon"; b.setAttribute("aria-label", "Menu"); b.innerHTML = svg("menu");
    b.addEventListener("click", open); box.appendChild(b);
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  // run after the app's own route() has toggled .on (it only knows exact names)
  window.addEventListener("hashchange", function () { var m = document.getElementById("modal"); if (m) m.hidden = true; close(); setTimeout(mark, 0); }); // a popup must not stay open over the next page
  // Figma inner-page header: back button before the page title (not on the 5 main tabs)
  var MAIN = ["home", "deals", "cashback", "eat", "hunter", ""];
  function addBack() {
    var name = (location.hash || "#home").slice(1).split("?")[0];
    var v = document.getElementById("view"); if (!v || MAIN.indexOf(name) >= 0) return;
    var h = v.querySelector("h1"); if (!h || v.querySelector(".nbn-back")) return;
    var tn = h.firstChild; if (tn && tn.nodeType === 3) { try { tn.nodeValue = tn.nodeValue.replace(/^[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}️‍\s]+/u, ""); } catch (e) {} }
    var tl = h.lastChild; if (tl && tl.nodeType === 3) { try { tl.nodeValue = tl.nodeValue.replace(/[\s\u{1F1E6}-\u{1F1FF}]+$/u, ""); } catch (e) {} }
    var b = document.createElement("button"); b.className = "nbn-back"; b.type = "button"; b.setAttribute("aria-label", T("Kembali", "Back"));
    b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>';
    b.addEventListener("click", function () { if (history.length > 1) history.back(); else location.hash = "home"; });
    var wrap = document.createElement("div"); wrap.className = "nbn-title"; h.parentNode.insertBefore(wrap, h); wrap.appendChild(b); wrap.appendChild(h);
  }
  // Figma look has no emoji: strip them from titles, labels, buttons and section headers (not from people's posts or dropdown options)
  var EMO = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{1F1E6}-\u{1F1FF}ℹ↔-↪⌚-⏿▪-◾⤴⤵〰〽㊗㊙️‍⃣]/gu;
  var CLEAN_IN = "h1,h2,h3,h4,label,button,summary,legend,th,b,strong,.btn,.chip,.pill,.tag,small";
  function cleanEmoji(root) {
    if (!root) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (t) {
      var p = t.parentElement; if (!p || p.closest("option,textarea,input,select,[contenteditable],.nbn-keep-emoji")) return;
      if (!p.closest(CLEAN_IN)) { NBN_UI.swap(t); return; }
      var v = t.nodeValue; if (!EMO.test(v)) return; EMO.lastIndex = 0;
      if (/^[\s\d]*$/.test(v.replace(EMO, "")) && NBN_UI.swap(t)) return; // "like 3", delete and camera buttons keep an icon
      var nv = v.replace(EMO, "").replace(/^\s+(?=\S)/, function (m) { return t.previousSibling ? " " : ""; }).replace(/ {2,}/g, " ");
      if (!nv.trim() && !(p.textContent.replace(v, "").trim())) return; // icon-only button: keep it usable
      t.nodeValue = nv;
    });
  }
  var cleanQ = 0;
  function cleanSoon() { if (cleanQ) return; cleanQ = requestAnimationFrame(function () { cleanQ = 0; cleanEmoji(document.getElementById("view")); }); }
  var viewEl = null;
  function watchView() { viewEl = document.getElementById("view"); if (viewEl) { new MutationObserver(function () { addBack(); cleanSoon(); }).observe(viewEl, { childList: true, subtree: true }); cleanSoon(); } }
  window.nbnNavMark = mark;
  function start() { buildTabs(); addMenuBtn(); mark(); watchView(); new MutationObserver(mark).observe(document.querySelector("nav.tabs") || document.body, { attributes: true, subtree: true, attributeFilter: ["class"] }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
