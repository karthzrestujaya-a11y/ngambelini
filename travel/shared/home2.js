/* 14 Dec 2026 (Kaarti): simple Utama. Short page: hero + search, 2 big buttons, short trip form, countries.
   Shopee card lives in the Duit Balik tab; popular places, quick links and suggestions stay in the Menu.
   Runs after the home page is drawn (wraps fxHome, loaded after shopcb.js). */
(function () {
  var prev = window.fxHome;
  window.fxHome = async function (el) {
    if (prev) await prev(el);
    var n = (location.hash || "#home").slice(1).split("?")[0] || "home";
    if (n !== "home") return;
    try {
      var ctx = window.FX ? window.FX() : null, L = ctx ? ctx.L : function (m) { return m; };
      el.classList.add("home2");
      // 1. Shopee card -> its own tab
      var cb = el.querySelector("#cbCard"); if (cb) cb.remove();
      var duoCb = el.querySelector(".duo-cb");
      if (duoCb) { duoCb.setAttribute("href", "#cashback"); duoCb.onclick = null; }
      // 2. keep only the "Negara" row after the forms; the rest is in the Menu
      var sec = el.querySelector("section.exf");
      if (sec) {
        var kids = [].slice.call(sec.children), seenCountries = false, cut = false;
        kids.forEach(function (k) {
          if (cut) { k.remove(); return; }
          if (k.classList.contains("ex-h") && seenCountries) { cut = true; k.remove(); return; }
          if (k.classList.contains("ex-hrow") && seenCountries) { cut = true; k.remove(); return; }
          if (k.classList.contains("ex-row") && !seenCountries && k.previousElementSibling && k.previousElementSibling.classList.contains("ex-h")) seenCountries = true;
        });
        if (!sec.querySelector(".h2-more")) {
          var more = document.createElement("button"); more.type = "button"; more.className = "h2-more";
          more.innerHTML = "<span>" + L("Lagi: destinasi popular, waktu solat, cuaca, sempadan", "More: popular places, prayer times, weather, border") + "</span><b>☰ " + L("Menu", "Menu") + "</b>";
          more.onclick = function () { var m = document.getElementById("menuBtn"); if (m) m.click(); };
          sec.appendChild(more);
        }
      }
      // 2b. one destination box only (the trip form); the hero search was a second one
      var hs = el.querySelector('.exf-search'); if (hs && el.querySelector('#tsCard')) hs.remove();
      // 3. short trip form: only destination + button; the rest opens on tap
      var ts = el.querySelector("#tsCard");
      if (ts && !ts.querySelector(".h2-opt")) {
        ts.classList.add("h2-short");
        var go = ts.querySelector(".ts-go");
        var opt = document.createElement("button"); opt.type = "button"; opt.className = "h2-opt";
        opt.textContent = L("+ Tarikh, makanan, bajet & siapa ikut", "+ Dates, food, budget & who's going");
        opt.onclick = function () { ts.classList.remove("h2-short"); opt.remove(); };
        if (go) ts.insertBefore(opt, go);
      }
    } catch (e) { console.warn("home2", e); }
  };
  var css = document.createElement("style");
  css.textContent =
    "#waSusila,#waQR{display:none!important}" + // WhatsApp float covered the page; chat link stays at the end of Utama
    ".home2 #tsCard.h2-short .ts-dates,.home2 #tsCard.h2-short .ts-q,.home2 #tsCard.h2-short .ts-taps{display:none}" +
    ".home2 .h2-opt{display:block;width:100%;margin:2px 0 10px;padding:10px 12px;border:1px dashed #b9c4d8;border-radius:12px;background:#f6f8fc;color:#0A2A66;font-weight:700;font-size:14px;text-align:left;cursor:pointer}" +
    ".home2 .h2-more{display:flex;justify-content:space-between;align-items:center;gap:10px;width:calc(100% - 32px);margin:14px 16px 6px;padding:14px 16px;border:0;border-radius:16px;background:#fff;box-shadow:0 2px 10px rgba(20,40,75,.08);color:#55607a;font-size:13.5px;text-align:left;cursor:pointer}" +
    ".home2 .h2-more b{flex:none;color:#0A2A66;font-size:14px}";
  document.head.appendChild(css);
})();
