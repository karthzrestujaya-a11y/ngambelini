// Set when the page runs inside the Google Play app (TWA). Play does not allow selling digital passes there
// through toyyibPay, so in the app the Trip Pass and photo pack are bought with Google Play Billing (travel/shared/playbill.js).
(function () {
  var p = false;
  try {
    p = /^android-app:\/\/com\.ngambelini\.(app|travel)\b/.test(document.referrer) || /[?&]source=android\b/.test(location.search) || sessionStorage.getItem("nbn-play") === "1";
    if (p) sessionStorage.setItem("nbn-play", "1");
  } catch (e) {}
  window.NBN_PLAY = p;
  if (p) document.documentElement.classList.add("nbn-play");
})();
