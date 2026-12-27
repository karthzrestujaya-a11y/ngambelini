/* NBN Travel – the same 5 tabs on /travel/world/ (27 Dec 2026): Utama · Tempah · Ganjaran · Makan · Saya.
   Utama: country picker + key info (folded) + 2 small cards. Tempah / Ganjaran / Saya come from shared/book.js. Makan = the place search. */
(function () {
  var B = window.NBN_BOOK; if (!B) return;
  var $ = function (id) { return document.getElementById(id); };
  var TABS = ["home", "deals", "cashback", "eat", "me"];
  function tab() { var h = (location.hash || "#home").slice(1).split("?")[0]; return TABS.indexOf(h) >= 0 ? h : "home"; }
  function draw() {
    var cc = B.cur(), L = B.L;
    $("pick").innerHTML = B.picker(cc); B.bindPicker($("pick"));
    $("infoT").textContent = B.C[cc][0] + " " + B.cname(cc) + " · " + L("Info penting", "Key info");
    $("infoD").hidden = !$("info").innerHTML;
    var two = B.utama(cc), tmp = document.createElement("div"); tmp.innerHTML = two;
    var cards = tmp.querySelector(".nbk-two"); $("homeCards").innerHTML = cards ? cards.outerHTML : "";
    $("wdeals").innerHTML = '<div class="nbk-head"><h1>' + L("Tempah", "Book") + " · " + B.C[cc][0] + " " + B.cname(cc) + "</h1></div>" + B.tempah(cc);
    $("shopsBox").innerHTML = '<div class="nbk-head"><h1>' + L("Ganjaran", "Rewards") + "</h1></div>" + (B.shops(cc) || '<p class="nbk-p">' + L("Tiada kedai lagi untuk negara ini.", "No shops for this country yet.") + "</p>");
    if (window.nbnShops && window.nbnShops.wire) window.nbnShops.wire(document);
    $("meBox").innerHTML = B.saya(cc);
  }
  function show() {
    var t = tab();
    TABS.forEach(function (k) { $("t-" + k).hidden = k !== t; });
    [].slice.call(document.querySelectorAll(".wtabs a")).forEach(function (a) { a.classList.toggle("on", a.dataset.t === t); if (a.dataset.t === t) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    window.scrollTo(0, 0);
  }
  window.addEventListener("nbnworld", function () { draw(); });
  window.addEventListener("hashchange", show);
  var lb = $("lang"); if (lb) lb.addEventListener("click", function () { setTimeout(draw, 0); });
  draw(); show();
})();
