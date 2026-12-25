/* NBN Travel: Google Play Billing for the Trip Pass and photo pack (25 Dec 2026).
   Only used inside the Google Play app (window.NBN_PLAY, set by /playapp.js). On the web toyyibPay stays.
   Buy through the Digital Goods API + Payment Request ("https://play.google.com/billing"); the purchase token
   is checked by the travel-pay function (action "play"), which marks the same travel_orders / travel_profiles
   record that toyyibPay uses, so the pass unlocks the same way whichever way the user paid.
   Play product ids (create in Play Console, price in MYR): nbn_trip_pass_week (RM5.92 launch / RM8.98 normal),
   nbn_photo_pack_10 (RM3.94). Both are consumable (can be bought again). */
(function () {
  var METHOD = "https://play.google.com/billing";
  var SB_URL = "https://okotkpoagvnrktpsftap.supabase.co", SB_KEY = "sb_publishable_Ipx8aDVVWev3uP3SV1ljaw_VL5gkkxJ";
  var SKU = { pass: "nbn_trip_pass_week", photo_pack: "nbn_photo_pack_10" };
  var svc = null, prices = {};
  function ms() { try { return (document.documentElement.lang || "ms").indexOf("en") !== 0; } catch (e) { return true; } }
  function L(a, b) { return ms() ? a : b; }
  function toast(m) { try { if (window.toast) return window.toast(m); } catch (e) {} }
  async function getSvc() {
    if (svc) return svc;
    if (!("getDigitalGoodsService" in window)) return null;
    try { svc = await window.getDigitalGoodsService(METHOD); } catch (e) { svc = null; }
    return svc;
  }
  async function session() { var sb = window.NBN_SB; if (!sb) return null; return (await sb.auth.getSession()).data.session; }
  async function verify(productId, token) {
    var s = await session(); if (!s) throw new Error("login");
    var r = await fetch(SB_URL + "/functions/v1/travel-pay", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + s.access_token, apikey: SB_KEY },
      body: JSON.stringify({ action: "play", productId: productId, purchaseToken: token }) });
    var j = await r.json(); if (!j.ok) throw new Error(j.error || "verify"); return j;
  }
  async function loadPrices() {
    var d = await getSvc(); if (!d || Object.keys(prices).length) return prices;
    try { (await d.getDetails([SKU.pass, SKU.photo_pack])).forEach(function (it) {
      if (it.price) prices[it.itemId] = new Intl.NumberFormat(undefined, { style: "currency", currency: it.price.currency }).format(Number(it.price.value));
    }); } catch (e) {}
    return prices;
  }
  async function buy(product) {
    var sku = SKU[product === "photo_pack" ? "photo_pack" : "pass"], d = await getSvc();
    if (!d || !window.PaymentRequest) { toast(L("Pembelian Google Play tidak tersedia pada peranti ini.", "Google Play purchases are not available on this device.")); return false; }
    if (!(await session())) { toast(L("Sila log masuk dahulu.", "Please log in first.")); if (window.askLogin) window.askLogin(function () { buy(product); }); return false; }
    var resp;
    try {
      var pr = new PaymentRequest([{ supportedMethods: METHOD, data: { sku: sku } }], { total: { label: "NBN Travel", amount: { currency: "MYR", value: "0" } } });
      resp = await pr.show();
    } catch (e) { toast(L("Dibatalkan. Tiada caj.", "Cancelled. No charge.")); return false; }
    try {
      var token = resp.details.purchaseToken || resp.details.token;
      await verify(sku, token);
      if (d.consume) { try { await d.consume(token); } catch (e) {} }
      await resp.complete("success");
      toast(product === "photo_pack" ? L("Pek foto aktif!", "Photo pack added!") : L("Pas Trip aktif 7 hari!", "Trip Pass active for 7 days!"));
      try { if (window.closeModal) window.closeModal(); if (window.refreshMe) await window.refreshMe(); if (window.route) window.route(); } catch (e) {}
      return true;
    } catch (e) {
      try { await resp.complete("fail"); } catch (x) {}
      toast(L("Bayaran diterima tetapi belum disahkan. Buka app semula untuk cuba lagi.", "Payment received but not confirmed yet. Reopen the app to retry."));
      return false;
    }
  }
  // paid but not credited (app closed mid-way): check again on open
  async function restore() {
    var d = await getSvc(); if (!d || !d.listPurchases || !(await session())) return;
    try { var list = await d.listPurchases(); for (var i = 0; i < list.length; i++) {
      try { await verify(list[i].itemId, list[i].purchaseToken); if (d.consume) await d.consume(list[i].purchaseToken); } catch (e) {} } } catch (e) {}
  }
  window.NBN_PLAYBILL = { buy: buy, prices: loadPrices, sku: SKU, available: async function () { return !!(await getSvc()) && !!window.PaymentRequest; } };
  if (window.NBN_PLAY) setTimeout(restore, 2500);
})();
