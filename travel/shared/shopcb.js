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
      '<p class="cb-kick">🛒 ' + esc(L("CASH BACK SHOPEE", "SHOPEE CASH BACK")) + "</p>" +
      '<h3 class="cb-h">' + esc(L("Beli kat Shopee? Dapat duit balik.", "Buying on Shopee? Get money back.")) + "</h3>" +
      '<p class="cb-p">' + esc(L("Tampal link produk Shopee di sini. Kami tunjuk cash back, beli macam biasa, duit balik masuk Tabung anda.", "Paste a Shopee product link here. We show the cash back, you buy as usual, money goes into your Tabung.")) + "</p>" +
      '<div class="cb-row"><input class="cb-in" name="u" type="url" inputmode="url" placeholder="https://shopee.com.my/..." aria-label="Shopee link">' +
      '<button class="cb-go" type="submit">' + esc(L("Semak", "Check")) + "</button></div>" +
      '<div class="cb-links"><a href="/?shop=1&amp;tab=wallet" class="cb-tab">💰 ' + esc(L("Tabung saya", "My Tabung")) + ' ›</a>' +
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
    } catch (e) { console.warn("shopcb", e); }
  };
  var css = document.createElement("style");
  css.textContent =
    ".cb-card{margin:14px 16px;padding:16px;border-radius:20px;background:linear-gradient(160deg,#fff 0%,#FFF6D6 100%);box-shadow:0 6px 18px rgba(20,40,75,.10);border:2px solid #EE4D2D33}" +
    ".cb-kick{margin:0;font-size:11px;font-weight:800;letter-spacing:.6px;color:#EE4D2D}" +
    ".cb-h{margin:4px 0 6px;font-size:18px;color:#0A2A66}.cb-p{margin:0 0 10px;font-size:13px;color:#55607a;line-height:1.45}" +
    ".cb-row{display:flex;gap:8px}.cb-in{flex:1;min-width:0;padding:11px 12px;border:1px solid #cfd6e4;border-radius:12px;font-size:15px}" +
    ".cb-go{flex:none;padding:0 16px;border:0;border-radius:12px;background:#EE4D2D;color:#fff;font-weight:800;font-size:15px;cursor:pointer}" +
    ".cb-links{display:flex;justify-content:space-between;margin-top:10px;font-size:13.5px;font-weight:700}.cb-links a{color:#0A2A66;text-decoration:none}";
  document.head.appendChild(css);
})();
