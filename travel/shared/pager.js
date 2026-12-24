/* NBN Travel — phone "app screens" (25 Dec 2026, Kaarti: on the phone it must feel like an app, not a long web page).
   Phones only (≤600px). Each tab's page is split into screens that fit between the top bar and the bottom tabs;
   swipe left/right (or tap the dots) to move between screens. Nothing is removed: the same blocks are moved
   into screens, so every button and link keeps working. A block taller than one screen (e.g. the restaurant
   list) scrolls inside its own screen. Desktop is unchanged. */
(function () {
  var MQ = window.matchMedia("(max-width:600px)");
  var view = document.getElementById("view");
  if (!view) return;
  var css = document.createElement("style");
  css.textContent =
    "@media (max-width:600px){" +
    "html.nbn-pg,html.nbn-pg body{height:100%;overflow:hidden;overscroll-behavior:none}" +
    "html.nbn-pg #view{position:fixed;left:0;right:0;top:var(--pg-top,64px);bottom:var(--pg-bot,72px);padding:0!important;margin:0!important;overflow:hidden;max-width:none!important}" +
    "#view .pg-track{display:flex;height:100%;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch}" +
    "#view .pg-track::-webkit-scrollbar{display:none}" +
    "#view .pg-scr{flex:0 0 100%;width:100%;height:100%;scroll-snap-align:start;scroll-snap-stop:always;overflow-y:auto;overflow-x:hidden;padding:10px 14px 30px;box-sizing:border-box;overscroll-behavior:contain}" +
    "#view .pg-dots{position:absolute;left:0;right:0;bottom:6px;display:flex;justify-content:center;gap:7px;pointer-events:none}" +
    "#view .pg-dots button{pointer-events:auto;width:8px;height:8px;padding:0;border:0;border-radius:6px;background:#14254b33;transition:width .2s,background .2s}" +
    "#view .pg-dots button.on{width:22px;background:#14254B}" +
    "#view .pg-dots button::after{content:'';position:absolute;inset:-12px}#view .pg-dots button{position:relative}" +
    "#view .pg-hint{position:absolute;right:10px;bottom:22px;font-size:12px;font-weight:700;color:#14254B;background:#FFE378;border-radius:12px;padding:4px 10px;box-shadow:0 2px 8px #14254b22;pointer-events:none;transition:opacity .4s}" +
    "}";
  document.head.appendChild(css);

  var busy = false, timer = 0, last = "";
  function bars() {
    var top = document.querySelector("header.top"), tabs = document.querySelector("nav.tabs");
    var t = top ? Math.round(top.getBoundingClientRect().bottom) : 64;
    var b = tabs ? Math.round(window.innerHeight - tabs.getBoundingClientRect().top) : 72;
    document.documentElement.style.setProperty("--pg-top", Math.max(0, t) + "px");
    document.documentElement.style.setProperty("--pg-bot", Math.max(0, b) + "px");
    return window.innerHeight - t - b;
  }
  function unwrap() {
    var tr = view.querySelector(":scope > .pg-track");
    if (!tr) return;
    var kids = [];
    tr.querySelectorAll(":scope > .pg-scr").forEach(function (s) { while (s.firstChild) kids.push(s.removeChild(s.firstChild)); });
    view.innerHTML = "";
    kids.forEach(function (k) { view.appendChild(k); });
  }
  function blocks(avail) {
    // direct children; a tall wrapper with several children is opened one level so it can be split
    var out = [];
    Array.prototype.slice.call(view.children).forEach(function (el) {
      if (el.matches("script,style,template")) return;
      var h = el.getBoundingClientRect().height;
      if (h > avail && el.children.length > 1 && el.children.length <= 6 && !el.matches("ul,ol,table,form")) {
        // keep the wrapper's look by cloning an empty shell around each piece
        Array.prototype.slice.call(el.children).forEach(function (c) {
          var shell = el.cloneNode(false); shell.removeAttribute("id"); shell.appendChild(c); out.push(shell);
        });
        el.remove();
      } else out.push(el);
    });
    return out;
  }
  function build() {
    if (!MQ.matches) { off(); return; }
    var hash = location.hash || "#home";
    busy = true;
    try {
      unwrap();
      document.documentElement.classList.remove("nbn-pg");
      var avail = bars() - 34; // room for padding + dots
      var list = blocks(avail);
      if (!list.length) return;
      var pages = [], cur = [], used = 0;
      list.forEach(function (el) {
        view.appendChild(el); // make sure it is measured in place
        var h = el.getBoundingClientRect().height + 12;
        if (cur.length && used + h > avail && used >= 130) { pages.push(cur); cur = []; used = 0; } // a short title stays with what follows
        cur.push(el); used += h;
      });
      if (cur.length) pages.push(cur);
      var track = document.createElement("div"); track.className = "pg-track";
      pages.forEach(function (p) { var s = document.createElement("div"); s.className = "pg-scr"; p.forEach(function (el) { s.appendChild(el); }); track.appendChild(s); });
      view.innerHTML = ""; view.appendChild(track);
      document.documentElement.classList.add("nbn-pg");
      if (pages.length > 1) {
        var dots = document.createElement("div"); dots.className = "pg-dots";
        dots.innerHTML = pages.map(function (_, i) { return '<button type="button" aria-label="' + (i + 1) + "/" + pages.length + '"' + (i ? "" : ' class="on"') + "></button>"; }).join("");
        view.appendChild(dots);
        dots.querySelectorAll("button").forEach(function (b, i) { b.addEventListener("click", function () { track.scrollTo({ left: i * track.clientWidth, behavior: "smooth" }); }); });
        var lang = (document.documentElement.lang || "ms").slice(0, 2);
        if (!sessionStorage.getItem("nbn-pg-hint")) {
          var hint = document.createElement("div"); hint.className = "pg-hint"; hint.textContent = lang === "ms" ? "Leret ›" : "Swipe ›";
          view.appendChild(hint); sessionStorage.setItem("nbn-pg-hint", "1");
          setTimeout(function () { hint.style.opacity = "0"; }, 2600);
        }
        track.addEventListener("scroll", function () {
          var i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
          dots.querySelectorAll("button").forEach(function (b, j) { b.classList.toggle("on", i === j); });
        }, { passive: true });
      }
      last = hash;
    } finally { setTimeout(function () { busy = false; }, 0); }
  }
  function off() {
    busy = true; unwrap(); document.documentElement.classList.remove("nbn-pg"); setTimeout(function () { busy = false; }, 0);
  }
  function soon() { clearTimeout(timer); timer = setTimeout(build, 350); }
  new MutationObserver(function (m) {
    if (busy) return;
    // only react to the app re-drawing the page (children of #view changed outside our track)
    if (m.some(function (r) { return r.target === view || !view.querySelector(".pg-track") || !view.querySelector(".pg-track").contains(r.target); })) soon();
  }).observe(view, { childList: true, subtree: true });
  window.addEventListener("hashchange", soon);
  window.addEventListener("resize", soon);
  if (MQ.addEventListener) MQ.addEventListener("change", soon);
  soon();
})();
