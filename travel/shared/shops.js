/* NBN Travel – Shops per country (27 Dec 2026, Kaarti: "split the shops by the 11 countries and put them in each country").
   Only Involve Asia offers that are approved for NBN, placed only in the countries each offer accepts
   (regions checked on each offer page in Involve Asia, 27 Dec 2026). "International" offers = no region lock.
   Malaysia's Shopee rewards card stays as it is (shopcb.js). No price comparison. */
(function () {
  var ALL = ["MY", "TH", "ID", "BN", "SG", "VN", "KH", "JP", "KR", "CN", "IN"];
  // [name, Involve link, colour, category (ms,en), countries]
  var SHOPS = [
    ["AliExpress", "https://invl.me/clo642f", "#E62E04", ["Pasar raya online", "Marketplace"], ALL],
    ["Taobao", "https://invl.me/clogdhq", "#FF5000", ["Pasar raya online", "Marketplace"], ALL],
    ["Shein", "https://miniurl.app/clo6438", "#111111", ["Fesyen", "Fashion"], ["MY", "SG", "TH", "JP", "KR"]],
    ["Bernardelli", "https://invl.me/clo648x", "#6B4F3A", ["Fesyen", "Fashion"], ALL],
    ["Juice Store", "https://invl.me/clo649a", "#111111", ["Fesyen", "Fashion"], ["MY", "SG", "TH", "ID", "CN"]],
    ["Poplook", "https://invl.me/clo649k", "#C2185B", ["Fesyen", "Fashion"], ["MY", "SG"]],
    ["Love Bonito", "https://invl.me/clo647e", "#111111", ["Fesyen", "Fashion"], ["MY"]],
    ["JD Sports", "https://invl.me/clo5mfc", "#111111", ["Sukan", "Sports"], ["MY"]],
    ["Sasa", "https://invl.me/clo63wq", "#E4007F", ["Kecantikan", "Beauty"], ALL],
    ["Olive Young", "https://invl.me/clo63w4", "#7AC143", ["Kecantikan", "Beauty"], ALL],
    ["Foreo", "https://invl.me/clo649i", "#E6007E", ["Kecantikan", "Beauty"], ALL],
    ["Stylevana", "https://miniurl.app/clo63vu", "#111111", ["Kecantikan", "Beauty"], ["MY", "SG", "VN"]],
    ["Sephora", "https://invl.me/clo5mes", "#111111", ["Kecantikan", "Beauty"], ["MY"]],
    ["Kiehl's", "https://invl.us/clogdhu", "#1A1A1A", ["Kecantikan", "Beauty"], ["MY"]],
    ["Total Image", "https://invl.me/clo649r", "#E4002B", ["Kesihatan", "Health"], ["MY"]],
    ["Pai Wellness", "https://invl.me/clo6495", "#2E7D32", ["Kesihatan", "Health"], ["MY"]],
    ["Xiaomi", "https://invl.me/clo5mfg", "#FF6900", ["Gajet", "Gadgets"], ["MY"]],
    ["Eat Cake Today", "https://invl.me/clogdhx", "#D81B60", ["Hadiah & kek", "Gifts & cakes"], ["MY"]],
    ["Corvan", "https://invol.co/clo6491", "#0F766E", ["Gajet", "Gadgets"], ["MY"]]
  ];
  var KEY = "sb_publishable_Ipx8aDVVWev3uP3SV1ljaw_VL5gkkxJ";
  function sid() { try { return localStorage.getItem("nbn-sid") || ""; } catch (e) { return ""; } }
  function log(d) {
    try {
      var s = sid(); if (s.length < 8) return;
      fetch("https://okotkpoagvnrktpsftap.supabase.co/rest/v1/events", { method: "POST", keepalive: true,
        headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ sid: s, ev: "buy", src: window.nbnSrc ? window.nbnSrc("direct") : "direct", detail: String(d).slice(0, 120) }) }).catch(function () {});
    } catch (e) {}
  }
  function lang() { try { return ((localStorage.getItem("nbn_lang") || localStorage.getItem("nbnt_lang") || "ms").replace(/"/g, "")) === "en" ? "en" : "ms"; } catch (e) { return "ms"; } }
  function esc(s) { return String(s || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function link(u, cc, n) {
    var sub = sid() || "guest";
    return u + (u.indexOf("?") < 0 ? "?" : "&") + "aff_sub=" + encodeURIComponent(sub.slice(0, 40)) + "&aff_sub2=" + encodeURIComponent("travel-" + cc.toLowerCase() + "-" + n.toLowerCase().replace(/[^a-z]/g, ""));
  }
  function list(cc) { return SHOPS.filter(function (s) { return s[4].indexOf(cc) >= 0; }); }
  function html(cc, lg) {
    var L = function (ms, en) { return (lg || lang()) === "en" ? en : ms; }, items = list(cc);
    if (!items.length) return "";
    return '<section class="nbn-shops" data-cc="' + cc + '"><p class="nsh-k">🛍️ ' + esc(L("KEDAI ONLINE", "ONLINE SHOPS")) + "</p>" +
      '<h3 class="nsh-h">' + esc(L("Kedai yang hantar ke negara ini", "Shops that deliver here")) + "</h3>" +
      '<p class="nsh-p">' + esc(L("Beli macam biasa melalui butang ini. Harga sama.", "Shop as usual through these buttons. Same price.")) + "</p>" +
      '<div class="nsh-g">' + items.map(function (s) {
        return '<a class="nsh-i" target="_blank" rel="noopener sponsored" href="' + esc(s[1]) + '" data-n="' + esc(s[0]) + '">' +
          '<span class="nsh-l" style="background:' + s[2] + '">' + esc(s[0].replace(/[^A-Za-z]/g, "").slice(0, 2).toUpperCase()) + "</span>" +
          '<span class="nsh-t"><b>' + esc(s[0]) + "</b><small>" + esc(L(s[3][0], s[3][1])) + "</small></span></a>";
      }).join("") + "</div>" +
      '<p class="nsh-f">' + esc(L("Sesetengah pautan memberi NBN komisen kecil tanpa kos tambahan kepada anda.", "Some links earn NBN a small commission at no extra cost to you.")) + "</p></section>";
  }
  function wire(root) {
    if (!root || root._nshWired) return; root._nshWired = 1;
    root.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest(".nbn-shops a.nsh-i"); if (!a) return;
      var sec = a.closest(".nbn-shops"), cc = sec ? sec.dataset.cc : "XX", n = a.dataset.n;
      var s = SHOPS.find(function (x) { return x[0] === n; });
      if (s) a.href = link(s[1], cc, n);
      log("shop " + cc + " " + n);
    }, true);
  }
  window.nbnShops = { list: list, html: html, wire: wire, ALL: ALL };
  var css = document.createElement("style");
  css.textContent =
    ".nbn-shops{margin:14px 16px;padding:16px;border-radius:20px;background:#fff;box-shadow:0 6px 18px rgba(20,40,75,.10);border:2px solid #0A2A6622}" +
    ".nsh-k{margin:0;font-size:11px;font-weight:800;letter-spacing:.6px;color:#8B1A1A}.nsh-h{margin:4px 0 4px;font-size:18px;color:#0A2A66}" +
    ".nsh-p{margin:0 0 10px;font-size:13px;color:#55607a;line-height:1.45}" +
    ".nsh-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}" +
    ".nsh-i{display:flex;align-items:center;gap:10px;min-height:56px;padding:8px 10px;border:1.5px solid #E3E6EE;border-radius:14px;text-decoration:none;color:#0A2A66;background:#fff;min-width:0}" +
    ".nsh-l{flex:none;width:38px;height:38px;border-radius:10px;color:#fff;font-weight:900;font-size:14px;display:flex;align-items:center;justify-content:center}" +
    ".nsh-t{min-width:0}.nsh-t b{display:block;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nsh-t small{display:block;font-size:12px;color:#6B7280}" +
    ".nsh-f{margin:10px 0 0;font-size:12px;color:#6B7280}" +
    "main .nbn-shops{margin:10px 0}";
  document.head.appendChild(css);
  wire(document);
  /* Malaysia start screen (simple.js) does not call fxHome: add the shops under it */
  function addToStart() {
    var st = document.querySelector("#view .nbn-start");
    if (!st || st.querySelector(".nbn-shops")) return;
    var lg = window.FX ? (function () { try { return window.FX().lang; } catch (e) { return lang(); } })() : lang();
    var w = document.createElement("div"); w.innerHTML = html(window.NBN_COUNTRY || "MY", lg === "en" ? "en" : "ms");
    var sec = w.firstChild; if (!sec) return;
    sec.style.margin = "14px 0 0"; sec.style.textAlign = "left";
    var note = st.querySelector(".st-note"); if (note) st.insertBefore(sec, note); else st.appendChild(sec);
  }
  if (window.MutationObserver) {
    var mo = new MutationObserver(function () { addToStart(); });
    var hook = function () { var v = document.getElementById("view"); if (v) { mo.observe(v, { childList: true, subtree: false }); addToStart(); } };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", hook); else hook();
  }
  /* Country apps (/travel/ = TH, /travel/my/, /travel/id/): add under the Shopee rewards card / trip starter on Home */
  var prevHome = window.fxHome;
  if (typeof prevHome === "function" || document.getElementById("view")) {
    window.fxHome = async function (el) {
      if (prevHome) await prevHome(el);
      var n = (location.hash || "#home").slice(1).split("?")[0] || "home";
      if (n !== "home" || el.querySelector(".nbn-shops")) return;
      try {
        var cc = window.NBN_COUNTRY || "MY", lg = window.FX ? window.FX().lang : lang();
        var w = document.createElement("div"); w.innerHTML = html(cc, lg === "en" ? "en" : "ms");
        var sec = w.firstChild; if (!sec) return;
        var anchor = el.querySelector("#cbCard") || el.querySelector("#tsCard");
        if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(sec, anchor.nextSibling); else el.appendChild(sec);
      } catch (e) { console.warn("shops", e); }
    };
  }
})();
