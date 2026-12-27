/* NBN Travel – 11-country app, place search part (25 Dec 2026). Halal ON = halal food, mosques, prayer places + attractions/shopping/transport.
   Halal OFF = everything (all food, pubs, temples, churches, mosques ...). */
(function () {
  var LANG = (function () { try { return ((localStorage.getItem("nbn_lang") || localStorage.getItem("nbnt_lang") || "ms").replace(/"/g, "")) === "en" ? "en" : "ms"; } catch (e) { return "ms"; } })();
  var HAL = true; try { HAL = localStorage.getItem("nbn-world-halal") !== "0"; } catch (e) {}
  var CTRY = [
    ["ALL", "Semua", "All", "🌏"], ["TH", "Thailand", "Thailand", "🇹🇭"], ["ID", "Indonesia", "Indonesia", "🇮🇩"],
    ["SG", "Singapura", "Singapore", "🇸🇬"], ["BN", "Brunei", "Brunei", "🇧🇳"], ["VN", "Vietnam", "Vietnam", "🇻🇳"],
    ["KH", "Kemboja", "Cambodia", "🇰🇭"], ["JP", "Jepun", "Japan", "🇯🇵"], ["KR", "Korea Selatan", "South Korea", "🇰🇷"],
    ["CN", "China", "China", "🇨🇳"], ["IN", "India", "India", "🇮🇳"]
  ];
  var KIND = {
    halal: ["Makanan halal", "Halal food", "🍛", "halal", "Halal", "Halal"],
    food: ["Makanan bukan halal", "Non-halal food", "🍜", "nonhalal", "Bukan halal", "Non-halal"],
    eat: ["Makanan (halal belum disahkan)", "Food (halal not confirmed)", "🍽️", "other", "Halal belum disahkan", "Halal not confirmed"],
    pub: ["Pub & hiburan malam", "Pubs & nightlife", "🍸", "pub", "Pub", "Pub"],
    mosque: ["Masjid", "Mosques", "🕌", "mosque", "Masjid", "Mosque"],
    prayer: ["Surau / bilik solat", "Prayer rooms", "🧎", "mosque", "Surau", "Prayer"],
    temple: ["Kuil / tokong", "Temples", "🛕", "temple", "Kuil", "Temple"],
    church: ["Gereja", "Churches", "⛪", "church", "Gereja", "Church"],
    attraction: ["Tarikan", "Attractions", "📍", "other", "Tarikan", "Attraction"],
    shopping: ["Beli-belah", "Shopping", "🛍️", "other", "Beli-belah", "Shopping"],
    transport: ["Pengangkutan", "Transport", "✈️", "other", "Pengangkutan", "Transport"]
  };
  var ON_KINDS = ["halal", "mosque", "prayer", "attraction", "shopping", "transport"];
  var INFO = {}, CNT = {}, BY = {}, LOADING = {}, DATA = [], st = { c: "TH", town: "", kind: "", q: "", n: 40 };
  var $ = function (id) { return document.getElementById(id); };
  function L(ms, en) { return LANG === "en" ? en : ms; }
  function esc(s) { return String(s || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function cname(c) { var x = CTRY.find(function (k) { return k[0] === c; }); return x ? L(x[1], x[2]) : c; }
  function visible(p) { return HAL ? ON_KINDS.indexOf(p.k) >= 0 : true; }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  function pool() { var src = st.c === "ALL" ? DATA : (BY[st.c] || []); return src.filter(function (p) { return visible(p); }); }
  function nVis(c) { var o = CNT[c] || {}, n = 0; for (var k in o) if (!HAL || ON_KINDS.indexOf(k) >= 0) n += o[k]; return n; }
  function load(c, cb) {
    var cs = c === "ALL" ? CTRY.slice(1).map(function (k) { return k[0]; }) : [c];
    var need = cs.filter(function (x) { return !BY[x]; });
    if (!need.length) { DATA = []; cs.forEach(function (x) { DATA = DATA.concat(BY[x]); }); return cb(); }
    $("list").innerHTML = '<div class="empty">' + esc(L("Memuat tempat…", "Loading places…")) + "</div>"; $("count").textContent = "";
    Promise.all(need.map(function (x) { return LOADING[x] || (LOADING[x] = fetch("data/places-" + x + ".json?v=2612251700").then(function (r) { return r.json(); }).then(function (d) { BY[x] = d; })); }))
      .then(function () { load(c, cb); })
      .catch(function () { $("list").innerHTML = '<div class="empty">' + esc(L("Gagal memuat. Cuba lagi.", "Could not load. Try again.")) + "</div>"; });
  }
  function applyLang() {
    document.documentElement.lang = LANG;
    document.querySelectorAll("[data-ms]").forEach(function (e) { e.textContent = e.getAttribute("data-" + LANG); });
    $("lang").textContent = LANG === "en" ? "BM" : "EN";
    $("q").placeholder = L("Cari nama tempat, bandar atau negara", "Search place, town or country");
  }
  function drawHalal() {
    $("hsw").setAttribute("aria-checked", HAL ? "true" : "false");
    $("hbox").classList.toggle("off", !HAL);
    $("hlab").innerHTML = HAL ? "🟢 <b>" + L("Halal: HIDUP", "Halal: ON") + "</b>" : "⚪ <b>" + L("Halal: MATI", "Halal: OFF") + "</b>";
    $("hsub").textContent = HAL
      ? L("Makanan halal, masjid, surau, tarikan, beli-belah & pengangkutan.", "Halal food, mosques, prayer rooms, attractions, shopping & transport.")
      : L("Semua tempat: semua makanan, pub, kuil, gereja, masjid & lain-lain.", "Everything: all food, pubs, temples, churches, mosques & more.");
  }
  function drawCtry() {
    $("ctry").innerHTML = CTRY.map(function (k) {
      var n = k[0] === "ALL" ? CTRY.slice(1).reduce(function (s, x) { return s + nVis(x[0]); }, 0) : nVis(k[0]);
      return '<button class="chip' + (st.c === k[0] ? " on" : "") + '" data-c="' + k[0] + '">' + k[3] + " " + esc(L(k[1], k[2])) + " (" + n + ")</button>";
    }).join("");
    $("ctry").querySelectorAll("[data-c]").forEach(function (b) {
      b.onclick = function () { st.c = b.dataset.c; st.town = ""; st.n = 40; drawHalal(); drawCtry(); drawInfo(); load(st.c, drawAll); };
    });
  }
  function drawSelects() {
    var p = pool(), towns = {}, kinds = {};
    p.forEach(function (x) { towns[x.t] = (towns[x.t] || 0) + 1; kinds[x.k] = (kinds[x.k] || 0) + 1; });
    var tl = Object.keys(towns).sort();
    if (st.town && !towns[st.town]) st.town = "";
    if (st.kind && !kinds[st.kind]) st.kind = "";
    $("town").innerHTML = '<option value="">' + esc(L("Semua bandar", "All towns")) + " (" + tl.length + ")</option>" +
      tl.map(function (t) { return '<option value="' + esc(t) + '"' + (t === st.town ? " selected" : "") + ">" + esc(t) + " (" + towns[t] + ")</option>"; }).join("");
    $("kind").innerHTML = '<option value="">' + esc(L("Semua jenis", "All types")) + "</option>" +
      Object.keys(KIND).filter(function (k) { return kinds[k]; }).map(function (k) {
        return '<option value="' + k + '"' + (k === st.kind ? " selected" : "") + ">" + KIND[k][2] + " " + esc(L(KIND[k][0], KIND[k][1])) + " (" + kinds[k] + ")</option>";
      }).join("");
  }
  function mapUrl(p) { return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(p.n.replace(/\s*\(.*?\)\s*/g, " ") + " " + p.t + " " + cname(p.c)); }
  function drawList() {
    var q = norm(st.q).trim();
    var r = pool().filter(function (p) {
      if (st.town && p.t !== st.town) return false;
      if (st.kind && p.k !== st.kind) return false;
      if (q) { var hay = norm(p.n + " " + p.t + " " + cname(p.c) + " " + p.c + " " + L(KIND[p.k][0], KIND[p.k][1])); return q.split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; }); }
      return true;
    });
    $("count").textContent = r.length + " " + L("tempat", "places");
    if (!r.length) {
      var all = q && st.c !== "ALL" ? '<button class="chip more" id="allc">\ud83c\udf0f ' + esc(L("Cari di semua negara", "Search all countries")) + "</button>" : "";
      $("list").innerHTML = '<div class="empty">' + esc(L("Tiada tempat dijumpai. Cuba perkataan lain" + (HAL ? " atau matikan Halal." : "."), "No places found. Try another word" + (HAL ? " or turn Halal off." : "."))) + "</div>" + all;
      var ab = $("allc"); if (ab) ab.onclick = function () { st.c = "ALL"; st.town = ""; st.n = 40; drawHalal(); drawCtry(); drawInfo(); load("ALL", drawAll); };
      return;
    }
    $("list").innerHTML = r.slice(0, st.n).map(function (p) {
      var K = KIND[p.k];
      return '<div class="card"><div class="ic" aria-hidden="true">' + K[2] + '</div><div class="tx"><b>' + esc(p.n) + "</b>" +
        '<small><span class="tag t-' + K[3] + '">' + esc(L(K[4], K[5])) + "</span>" + esc(p.t) + " · " + esc(cname(p.c)) + "</small>" +
        (p.d ? "<p>" + esc(p.d) + "</p>" : "") +
        '<div class="acts"><a target="_blank" rel="noopener" href="' + mapUrl(p) + '">🗺️ ' + esc(L("Peta", "Map")) + "</a>" +
        (p.s ? '<a class="ghost" target="_blank" rel="noopener" href="' + esc(p.s) + '">' + esc(L("Sumber", "Source")) + "</a>" : "") + "</div></div></div>";
    }).join("") + (r.length > st.n ? '<button class="chip more" id="more">' + esc(L("Tunjuk lagi", "Show more")) + " (" + (r.length - st.n) + ")</button>" : "");
    var m = $("more"); if (m) m.onclick = function () { st.n += 40; drawList(); };
  }
  function drawInfo() {
    var x = INFO[st.c], el = $("info");
    var shops = (window.nbnShops && st.c !== "ALL" && !window.NBN_BOOK) ? window.nbnShops.html(st.c, LANG) : "";
    try { window.dispatchEvent(new CustomEvent("nbnworld", { detail: st.c })); } catch (e) {}
    if (!x) { el.innerHTML = shops; return; }
    var i = LANG === "en" ? 1 : 0;
    el.innerHTML = '<div class="info"><h2>' + esc(cname(st.c)) + " · " + esc(L("Info penting", "Key info")) + "</h2><dl>" +
      "<dt>🛂</dt><dd><b>" + esc(L("Masuk negara", "Entry")) + "</b>" + esc(x.entry[i]) + "</dd>" +
      "<dt>☪️</dt><dd><b>" + esc(L("Badan halal", "Halal body")) + "</b>" + esc(x.halal[i]) + "</dd>" +
      "<dt>💳</dt><dd><b>" + esc(L("Mata wang & bayar", "Money & paying")) + "</b>" + esc(x.cur) + ". " + esc(x.pay[i]) + "</dd>" +
      "<dt>⚠️</dt><dd><b>" + esc(L("Keselamatan", "Safety")) + '</b><span class="' + (x.warn ? "warn" : "") + '">' + esc(x.safe[i]) + "</span></dd></dl>" +
      '<div class="acts"><a target="_blank" rel="noopener" href="' + esc(x.link) + '">🔗 ' + esc(L("Laman rasmi / borang", "Official site / form")) + "</a>" +
      '<a class="ghost" target="_blank" rel="noopener" href="' + esc(x.adv) + '">Wisma Putra</a></div>' +
      '<div class="src">' + esc(L("Sumber:", "Sources:")) + " " + x.src.map(function (u, n) { return '<a target="_blank" rel="noopener" href="' + esc(u) + '">' + (n + 1) + "</a>"; }).join(" · ") +
      " · " + esc(L("Semak semula sebelum terbang.", "Check again before you fly.")) + "</div></div>" + shops;
  }
  window.nbnWorld = { c: st.c, set: function (c) { st.c = c; st.town = ""; st.n = 40; drawHalal(); drawCtry(); drawInfo(); load(st.c, drawAll); }, lang: function () { return LANG; } };
  Object.defineProperty(window.nbnWorld, "c", { get: function () { return st.c; } });
  function drawAll() { drawHalal(); drawCtry(); drawInfo(); drawSelects(); drawList(); }
  $("hsw").onclick = function () { HAL = !HAL; try { localStorage.setItem("nbn-world-halal", HAL ? "1" : "0"); } catch (e) {} st.n = 40; drawAll(); };
  $("lang").onclick = function () { LANG = LANG === "en" ? "ms" : "en"; try { localStorage.setItem("nbn_lang", LANG); localStorage.setItem("nbnt_lang", JSON.stringify(LANG)); } catch (e) {} applyLang(); drawAll(); };
  $("town").onchange = function () { st.town = this.value; st.n = 40; drawList(); };
  $("kind").onchange = function () { st.kind = this.value; st.n = 40; drawList(); };
  var tm; $("q").oninput = function () { var v = this.value; clearTimeout(tm); tm = setTimeout(function () { st.q = v; st.n = 40; drawList(); }, 150); };
  var qs = new URLSearchParams(location.search); if (qs.get("c")) st.c = qs.get("c").toUpperCase(); if (qs.get("q")) { st.q = qs.get("q"); $("q").value = st.q; }
  applyLang();
  Promise.all([fetch("data/counts.json?v=2612251700").then(function (r) { return r.json(); }), fetch("data/info.json?v=2612251700").then(function (r) { return r.json(); }).catch(function () { return {}; })]).then(function (a) { CNT = a[0]; INFO = a[1]; drawHalal(); drawCtry(); drawInfo(); load(st.c, drawAll); }).catch(function () { $("list").innerHTML = '<div class="empty">' + esc(L("Gagal memuat. Cuba lagi.", "Could not load. Try again.")) + "</div>"; });
})();
