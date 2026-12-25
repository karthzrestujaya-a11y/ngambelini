/* NBN one page (6 Dec 2026): Shopee cash back lives inside the travel home.
   ngambelini.com now opens /travel/. This card sits under the trip starter:
   paste a Shopee link -> the cash back engine (/?shop=1&paste=...) shows the cash back and the Buy button;
   "My Tabung" opens the member's cash back balance. Cash back is on Shopee only (no cash back on travel). */
(function () {
  function log(ev, d) {
    try {
      var sid = localStorage.getItem("nbn-sid") || "";
      fetch("https://okotkpoagvnrktpsftap.supabase.co/rest/v1/events", { method: "POST", keepalive: true,
        headers: { apikey: "sb_publishable_Ipx8aDVVWev3uP3SV1ljaw_VL5gkkxJ", Authorization: "Bearer sb_publishable_Ipx8aDVVWev3uP3SV1ljaw_VL5gkkxJ", "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ sid: sid || null, ev: ev, src: window.nbnSrc ? window.nbnSrc("direct") : "direct", detail: d || null }) }).catch(function () {});
    } catch (e) {}
  }
  function cardHTML(L, esc) {
    return '<form class="cb-card" id="cbCard" autocomplete="off">' +
      '<p class="cb-kick">🛒 ' + esc(L("REWARDS ON SHOPEE", "REWARDS ON SHOPEE")) + "</p>" +
      '<h3 class="cb-h">' + esc(L("Beli kat Shopee? Dapat ganjaran.", "Buying on Shopee? Get money back.")) + "</h3>" +
      '<p class="cb-p">' + esc(L("Tampal link produk Shopee di sini. Kami tunjuk ganjaran, beli macam biasa, ganjaran masuk ke Ganjaran saya.", "Paste a Shopee product link here. We show the rewards, you buy as usual, rewards go into My Rewards.")) + "</p>" +
      '<div class="cb-row"><input class="cb-in" name="u" type="url" inputmode="url" placeholder="https://shopee.com.my/..." aria-label="Shopee link">' +
      '<button class="cb-go" type="submit">' + esc(L("Semak", "Check")) + "</button></div>" +
      '<div class="cb-links"><a href="/?shop=1&amp;tab=wallet" class="cb-tab">💰 ' + esc(L("Ganjaran saya", "My Rewards")) + ' ›</a>' +
      '<a href="/?shop=1" class="cb-all">' + esc(L("Cari barang lain", "Search other items")) + " ›</a></div></form>";
  }
  var prevHome = window.fxHome;
  window.fxHome = async function (el) {
    if (prevHome) await prevHome(el);
    var n = (location.hash || "#home").slice(1).split("?")[0] || "home";
    if (n !== "home" || el.querySelector("#cbCard")) return;
    try {
      var ctx = window.FX(), L = ctx.L, esc = ctx.esc;
      var anchor = el.querySelector("#tsCard") || el.querySelector(".exf-search") || el.firstElementChild;
      var w = document.createElement("div"); w.innerHTML = cardHTML(L, esc);
      var card = w.firstChild;
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(card, anchor.nextSibling); else el.prepend(card);
      card.onsubmit = function (e) {
        e.preventDefault();
        var u = (card.u.value || "").trim();
        if (!/shopee\.com\.my|shope\.ee|shp\.ee/i.test(u)) { ctx.toast(L("Tampal link produk Shopee (shopee.com.my).", "Paste a Shopee product link (shopee.com.my).")); return; }
        log("search", "travelcb");
        location.href = "/?shop=1&paste=" + encodeURIComponent(u.slice(0, 600));
      };
      card.querySelector(".cb-tab").onclick = function () { log("visit", "travel_tabung"); };
      /* 14 Dec 2026 (Kaarti): both offers side by side at the top, so Shopee cash back is not hidden under the trip form */
      if (!el.querySelector("#nbnDuo")) {
        var duo = document.createElement("div"); duo.id = "nbnDuo"; duo.className = "nbn-duo";
        duo.innerHTML = '<p class="duo-h">' + esc(L("Jalan-jalan + Ganjaran", "Travel + Rewards")) + '</p>' +
          '<div class="duo-row"><a href="#tsCard" class="duo-b duo-trip"><span>✈️</span><b>' + esc(L("Plan trip", "Plan a trip")) + '</b><small>' + esc(L("Percuma, guna AI", "Free, with AI")) + '</small></a>' +
          '<a href="#cbCard" class="duo-b duo-cb"><span>🛒</span><b>' + esc(L("Ganjaran Shopee", "Shopee rewards")) + '</b><small>' + esc(L("Beli biasa, dapat duit", "Buy as usual, get money")) + '</small></a></div>';
        var ts = el.querySelector("#tsCard");
        var at = ts || card;
        at.parentNode.insertBefore(duo, at);
        duo.querySelectorAll(".duo-b").forEach(function (x) {
          x.onclick = function (e) { e.preventDefault(); var t = el.querySelector(x.getAttribute("href")); log("visit", x.classList.contains("duo-cb") ? "duo_cashback" : "duo_trip");
            if (t) { t.scrollIntoView({ behavior: "smooth", block: "start" }); if (x.classList.contains("duo-cb")) { var i = t.querySelector(".cb-in"); if (i) setTimeout(function () { try { i.focus({ preventScroll: true }); } catch (_) {} }, 500); } } };
        });
      }
    } catch (e) { console.warn("shopcb", e); }
  };
  /* 14 Dec 2026: "Ganjaran" tab (#cashback) - its own page in the 5-tab bar, same card + how it works */
  window.NBN_FX = window.NBN_FX || {};
  window.NBN_FX.cashback = { views: { cashback: function (el, ctx) {
    var L = ctx.L, esc = ctx.esc;
    var step = function (n, ms, en) { return '<li><b>' + n + '</b><span>' + esc(L(ms, en)) + '</span></li>'; };
    el.innerHTML = '<section class="cbx"><h1>' + esc(L("Ganjaran Shopee", "Rewards on Shopee")) + '</h1>' +
      '<p class="cbx-sub">' + esc(L("Beli macam biasa kat Shopee, dapat ganjaran. Percuma.", "Buy on Shopee as usual and get money back. Free.")) + '</p>' +
      cardHTML(L, esc) +
      '<h2 class="cbx-h2">' + esc(L("Macam mana?", "How it works")) + '</h2><ol class="cbx-steps">' +
      step(1, "Tampal link produk Shopee dan tekan Semak.", "Paste a Shopee product link and tap Check.") +
      step(2, "Tekan Beli dan beli macam biasa di Shopee.", "Tap Buy and shop on Shopee as usual.") +
      step(3, "Bila Shopee sahkan order, ganjaran masuk ke Ganjaran saya, kemudian dikeluarkan ke DuitNow.", "When Shopee confirms the order, rewards go into My Rewards, then you withdraw to DuitNow.") +
      '</ol></section>';
    var card = el.querySelector("#cbCard");
    card.onsubmit = function (e) {
      e.preventDefault();
      var u = (card.u.value || "").trim();
      if (!/shopee\.com\.my|shope\.ee|shp\.ee/i.test(u)) { ctx.toast(L("Tampal link produk Shopee (shopee.com.my).", "Paste a Shopee product link (shopee.com.my).")); return; }
      log("search", "travelcb_tab");
      location.href = "/?shop=1&paste=" + encodeURIComponent(u.slice(0, 600));
    };
    card.querySelector(".cb-tab").onclick = function () { log("visit", "travel_tabung_tab"); };
    log("visit", "cashback_tab");
  } } };
  var css = document.createElement("style");
  css.textContent =
    ".cb-card{margin:14px 16px;padding:16px;border-radius:20px;background:linear-gradient(160deg,#fff 0%,#FFF6D6 100%);box-shadow:0 6px 18px rgba(20,40,75,.10);border:2px solid #EE4D2D33}" +
    ".cb-kick{margin:0;font-size:11px;font-weight:800;letter-spacing:.6px;color:#EE4D2D}" +
    ".cb-h{margin:4px 0 6px;font-size:18px;color:#0A2A66}.cb-p{margin:0 0 10px;font-size:13px;color:#55607a;line-height:1.45}" +
    ".cb-row{display:flex;gap:8px}.cb-in{flex:1;min-width:0;padding:11px 12px;border:1px solid #cfd6e4;border-radius:12px;font-size:15px}" +
    ".cb-go{flex:none;padding:0 16px;border:0;border-radius:12px;background:#EE4D2D;color:#fff;font-weight:800;font-size:15px;cursor:pointer}" +
    ".nbn-duo{margin:14px 16px 4px}.duo-h{margin:0 0 8px;font-size:19px;font-weight:800;color:#0A2A66;text-align:center}.duo-row{display:grid;grid-template-columns:1fr 1fr;gap:10px}" +
    ".duo-b{display:flex;flex-direction:column;align-items:center;gap:2px;padding:14px 8px;border-radius:18px;text-decoration:none;text-align:center;box-shadow:0 6px 16px rgba(20,40,75,.12)}.duo-b span{font-size:26px;width:46px;height:46px;border-radius:50%;background:rgba(255,255,255,.95);display:flex;align-items:center;justify-content:center;margin-bottom:4px}.duo-b b{font-size:15px}.duo-b small{font-size:12px;opacity:.9}" +
    ".duo-trip{background:#0A2A66;color:#fff}.duo-cb{background:#EE4D2D;color:#fff}#tsCard,#cbCard{scroll-margin-top:80px}" +
    ".cbx{padding:16px 16px 90px}.cbx h1{margin:0 0 4px;font-size:22px;color:#0A2A66}.cbx-sub{margin:0 0 12px;color:#55607a;font-size:14px}.cbx .cb-card{margin:0}.cbx-h2{margin:18px 0 8px;font-size:17px;color:#0A2A66}.cbx-steps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}.cbx-steps li{display:flex;gap:10px;align-items:flex-start;background:#fff;border-radius:14px;padding:10px 12px;box-shadow:0 2px 8px rgba(20,40,75,.08);font-size:14px;line-height:1.4}.cbx-steps b{flex:none;width:26px;height:26px;border-radius:50%;background:#EE4D2D;color:#fff;display:flex;align-items:center;justify-content:center;font-size:13px}" +
    ".cb-links{display:flex;justify-content:space-between;margin-top:10px;font-size:13.5px;font-weight:700}.cb-links a{color:#0A2A66;text-decoration:none}";
  document.head.appendChild(css);
})();
