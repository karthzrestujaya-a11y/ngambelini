// Google Play app check, shared by NBN (ngambelini.com, /travel/) and KolabKu (/kolabku/). Load it early in <head>.
// 30 Dec 2026 (Kaarti): inside the Google Play apps nothing digital may be bought through toyyibPay, Stripe or any
// other non-Play payment (Play Billing rule). Websites and iPhone Safari keep their payment as now.
// In the app: NBN Travel buys through Google Play Billing (travel/shared/playbill.js), KolabKu through kolabku/play-billing.js.
// Play app = opened by one of our apps (referrer android-app://com.ngambelini.* or com.restujaaya.*), launch URL
// ?source=android, Digital Goods API present (only exposed inside a Play TWA), or a flag set earlier in this tab.
// Pages hide web-payment things with CSS: html.play-app .web-pay (or [data-web-pay]) is display:none.
(function () {
  var d = document.documentElement, p = false, F = ["play-app", "nbn-play", "kk-play"];
  try {
    p = /^android-app:\/\/com\.(ngambelini|restujaaya)\./.test(document.referrer || "") || /[?&]source=android\b/.test(location.search) ||
      ("getDigitalGoodsService" in window) || F.some(function (k) { return sessionStorage.getItem(k) === "1"; });
    if (p) F.forEach(function (k) { sessionStorage.setItem(k, "1"); });
  } catch (e) {}
  window.NBN_PLAY = p;
  window.PLAY_APP = p;
  if (!p) return;
  d.classList.add("play-app", "nbn-play", "kk-play");
  try {
    var s = document.createElement("style");
    s.textContent = "html.play-app .web-pay,html.play-app [data-web-pay]{display:none!important}";
    (document.head || d).appendChild(s);
  } catch (e) {}
  // Safety net: no toyyibPay / Stripe checkout from inside the Play app, even if a web button slipped through.
  var BAD = /toyyibpay\.com|stripe\.com|\/functions\/v1\/kolabku-pay\b/i;
  function webPay(url, body) {
    url = String(url || "");
    if (BAD.test(url)) return true;
    // travel-pay: "create" makes a toyyibPay bill; Google Play purchases use other actions
    if (/\/functions\/v1\/travel-pay\b/.test(url) && typeof body === "string" && /"action"\s*:\s*"create"/.test(body)) return true;
    return false;
  }
  try {
    var f0 = window.fetch;
    if (f0) window.fetch = function (input, init) {
      var u = typeof input === "string" ? input : (input && input.url) || "";
      if (webPay(u, init && init.body)) return Promise.reject(new Error("Not available in the Google Play app"));
      return f0.apply(this, arguments);
    };
  } catch (e) {}
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest && e.target.closest("a[href]");
    if (a && BAD.test(a.href)) { e.preventDefault(); e.stopPropagation(); }
  }, true);
})();
