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
    "#view .pg-scr.pg-y{overflow-y:auto;-webkit-overflow-scrolling:touch}" +
    "#view .pg-scr{flex:0 0 100%;width:100%;height:100%;scroll-snap-align:start;scroll-snap-stop:always;overflow:hidden;padding:10px 14px 58px;box-sizing:border-box;overscroll-behavior:contain}" +
    "#view .pg-dots{position:absolute;left:0;right:0;bottom:30px;display:flex;align-items:center;justify-content:center;gap:7px;pointer-events:none}" +
    "#view .pg-dots button{pointer-events:auto;width:8px;height:8px;padding:0;border:0;border-radius:6px;background:#14254b33;transition:width .2s,background .2s}" +
    "#view .pg-dots button.on{width:22px;background:#14254B}" +
    "#view .pg-dots button::after{content:'';position:absolute;inset:-12px}#view .pg-dots button{position:relative}" +
    "#view .pg-dots .pg-ar{width:auto;height:26px;padding:0 12px;border-radius:13px;background:#14254B;color:#FFD23F;font:800 16px/26px system-ui}#view .pg-num{align-self:center;font:700 12px system-ui;color:#14254B;background:#fff;border-radius:10px;padding:3px 9px;box-shadow:0 1px 4px #14254b22}" +
    "#view .pg-eat{margin:0 0 8px}#view .pg-srch{width:100%;box-sizing:border-box;height:40px;border:1.5px solid #14254b33;border-radius:12px;padding:0 12px;font-size:15px;margin:0 0 8px;background:#fff}" +
    "#view .pg-eat #plist .place{position:relative;display:grid!important;grid-template-columns:auto minmax(0,1fr);column-gap:6px;align-items:center;padding:8px 32px 8px 12px!important;margin:0 0 7px!important;cursor:pointer;min-height:0}" +
    "#view .pg-eat #plist .place>*{display:none!important}" +
    "#view .pg-eat #plist .place>h3{display:block!important;grid-column:1/-1;font-size:15px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:0 0 3px}" +
    "#view .pg-eat #plist .place>h3 .badge{display:none}" +
    "#view .pg-eat #plist .place>div:nth-of-type(1){display:block!important;white-space:nowrap}" +
    "#view .pg-eat #plist .place>div:nth-of-type(1):empty{display:none!important}" +
    "#view .pg-eat #plist .place>.meta{display:block!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:0}" +
    "#view .pg-eat #plist .place::after{content:'›';position:absolute;right:12px;top:50%;transform:translateY(-50%);font-size:22px;color:#14254B}" +
    "#view .pg-eat #plist .place.pg-off{display:none!important}" +
    "#view .pg-lp{display:flex;align-items:center;justify-content:center;gap:12px;margin:4px 0 0}#view .pg-lp button{height:32px;min-width:44px;border:0;border-radius:16px;background:#14254B;color:#FFD23F;font:800 17px system-ui}#view .pg-lp button:disabled{opacity:.3}#view .pg-lp span{font:700 13px system-ui;color:#14254B}" +
    "#view .pg-none{text-align:center;color:#667;font-size:14px;padding:14px}" +
    ".pg-sheet{position:fixed;inset:0;z-index:49;background:#0007;display:flex;align-items:flex-end}.pg-sheet>div{background:#fff;width:100%;max-height:86vh;overflow:auto;border-radius:18px 18px 0 0;padding:14px 14px 24px;box-sizing:border-box}" +
    ".pg-sheet .pg-x{display:block;margin:0 0 6px auto;height:36px;min-width:44px;border:0;border-radius:18px;background:#FFE378;color:#14254B;font-weight:800}.pg-sheet .place{margin:0!important;box-shadow:none}" +
    "#view .pg-hint{position:absolute;right:10px;bottom:60px;font-size:12px;font-weight:700;color:#14254B;background:#FFE378;border-radius:12px;padding:4px 10px;box-shadow:0 2px 8px #14254b22;pointer-events:none;transition:opacity .4s}" +
    "}";
  document.head.appendChild(css);

  var busy = false, timer = 0, last = "", lastIdx = 0;
  function bars() {
    var top = document.querySelector("header.top"), tabs = document.querySelector("nav.tabs");
    var t = top ? Math.round(top.getBoundingClientRect().bottom) : 64;
    var b = tabs ? Math.round(window.innerHeight - tabs.getBoundingClientRect().top) : 72;
    document.documentElement.style.setProperty("--pg-top", Math.max(0, t) + "px");
    document.documentElement.style.setProperty("--pg-bot", Math.max(0, b) + "px");
  }
  // put split blocks back together (in order) before measuring again
  function unwrap() {
    var tr = view.querySelector(":scope > .pg-track");
    if (!tr) return;
    var kids = [];
    tr.querySelectorAll(":scope > .pg-scr").forEach(function (s) { while (s.firstChild) kids.push(s.removeChild(s.firstChild)); });
    var out = [];
    function join(el) {
      if (el._pgShellOf) { // a copy of a split block: give its pieces back to the original
        var o = el._pgShellOf;
        if (!o._pgStale) while (el.firstChild) o.appendChild(el.firstChild);
        return;
      }
      if (el._pgKids) { // original block: if the app redrew it, drop the old pieces held by copies
        var fresh = Array.prototype.some.call(el.children, function (c) { return el._pgKids.indexOf(c) < 0; });
        el._pgStale = fresh; el._pgKids = null;
      }
      out.push(el);
    }
    kids.forEach(join);
    kids.forEach(function (el) { if (el._pgStale !== undefined) delete el._pgStale; });
    // nested splits: copies inside copies are handled because shells only ever hold direct pieces
    view.innerHTML = "";
    out.forEach(function (k) { view.appendChild(k); });
  }
  function tall(s) { return s.scrollHeight > s.clientHeight + 1; }
  function newScr() { var d = document.createElement("div"); d.className = "pg-scr"; return d; }
  // split one block into a list of blocks (original keeps its id and the first piece)
  function split(el) {
    var parts = Array.prototype.slice.call(el.children);
    if (parts.length < 2 || el.matches("select,button,a,svg,table,img,input,textarea,.pg-eat")) return null;
    el._pgKids = parts.slice();
    var out = [el];
    parts.slice(1).forEach(function (c) { var sh = el.cloneNode(false); sh.removeAttribute("id"); sh._pgShellOf = el; sh.appendChild(c); out.push(sh); });
    return out;
  }
  // Makan: search box + small cards, a short list per page, tap a card to see all of it
  var eatQ = "", eatPage = 0;
  function eatPrep() {
    var pl = document.getElementById("plist");
    if (!/^#eat/.test(location.hash) || !pl) return;
    var old = pl.closest(".pg-eat"); if (old) { if (old._calc) { old._calc(); old._show(); } return; }
    var lang = (document.documentElement.lang || "ms").slice(0, 2), ms = lang === "ms";
    var box = document.createElement("div"); box.className = "pg-eat";
    pl.parentNode.insertBefore(box, pl);
    box.innerHTML = '<input class="pg-srch" type="search" placeholder="' + (ms ? "🔎 Cari nama atau kawasan" : "🔎 Search name or area") + '" aria-label="' + (ms ? "Cari tempat" : "Search places") + '">';
    box.appendChild(pl);
    var lp = document.createElement("div"); lp.className = "pg-lp";
    lp.innerHTML = '<button type="button" aria-label="' + (ms ? "Sebelum" : "Previous") + '">‹</button><span></span><button type="button" aria-label="' + (ms ? "Seterusnya" : "Next") + '">›</button>';
    box.appendChild(lp);
    var none = document.createElement("div"); none.className = "pg-none"; none.textContent = ms ? "Tiada padanan." : "No match."; none.hidden = true; box.insertBefore(none, lp);
    var inp = box.querySelector("input"); inp.value = eatQ;
    var cards = Array.prototype.slice.call(pl.querySelectorAll(":scope > .place"));
    var per = 6;
    function show() {
      busy = true;
      var q = eatQ.trim().toLowerCase();
      var hit = cards.filter(function (c) { return !q || c.textContent.toLowerCase().indexOf(q) >= 0; });
      var n = Math.max(1, Math.ceil(hit.length / per));
      if (eatPage >= n) eatPage = n - 1;
      cards.forEach(function (c) { c.classList.add("pg-off"); });
      hit.slice(eatPage * per, eatPage * per + per).forEach(function (c) { c.classList.remove("pg-off"); });
      none.hidden = hit.length > 0;
      lp.querySelector("span").textContent = (eatPage + 1) + " / " + n;
      var b = lp.querySelectorAll("button"); b[0].disabled = eatPage === 0; b[1].disabled = eatPage >= n - 1;
      lp.style.visibility = n > 1 ? "" : "hidden";
      var scr = box.closest(".pg-scr");
      if (scr && scr.scrollHeight > scr.clientHeight + 1 && per > 3) { per--; eatPage = 0; return show(); }
      setTimeout(function () { busy = false; }, 0);
    }
    // how many small cards fit: measure one; try to keep the list on the same screen as the title and filters
    box._calc = function () {
    cards.forEach(function (c) { c.classList.add("pg-off"); });
    if (cards[0]) {
      cards[0].classList.remove("pg-off");
      var ch = cards[0].getBoundingClientRect().height + 7;
      var cs = getComputedStyle(document.documentElement);
      var scrH = window.innerHeight - (parseInt(cs.getPropertyValue("--pg-top")) || 64) - (parseInt(cs.getPropertyValue("--pg-bot")) || 72) - 10 - 58;
      var above = Math.max(0, box.getBoundingClientRect().top - view.getBoundingClientRect().top);
      var fixed = 48 + 44 + 10;
      var same = Math.floor((scrH - above - fixed) / ch), alone = Math.floor((scrH - fixed) / ch);
      per = Math.max(3, Math.min(8, same >= 3 ? same : alone));
    }
    };
    box._calc(); box._show = show;
    box._fit = function () { var scr = box.closest(".pg-scr"); if (scr && scr.scrollHeight > scr.clientHeight + 1 && per > 3) show(); };
    show();
    inp.addEventListener("input", function () { eatQ = inp.value; eatPage = 0; show(); });
    lp.querySelectorAll("button")[0].addEventListener("click", function () { eatPage--; show(); });
    lp.querySelectorAll("button")[1].addEventListener("click", function () { eatPage++; show(); });
    pl.addEventListener("click", function (e) {
      var c = e.target.closest(".place"); if (!c || c.parentNode !== pl) return;
      if (c.closest(".pg-sheet")) return;
      if (e.target.closest("a,button,select,input") ) return;
      openSheet(c, ms);
    });
  }
  function openSheet(c, ms) {
    busy = true;
    var mark = document.createComment("pg"); c.parentNode.insertBefore(mark, c);
    var sh = document.createElement("div"); sh.className = "pg-sheet";
    sh.innerHTML = '<div role="dialog" aria-modal="true"><button type="button" class="pg-x">' + (ms ? "Tutup ✕" : "Close ✕") + "</button></div>";
    sh.firstChild.appendChild(c); document.body.appendChild(sh);
    setTimeout(function () { busy = false; }, 0);
    function close() {
      busy = true;
      if (mark.parentNode) mark.parentNode.replaceChild(c, mark);
      sh.remove(); document.removeEventListener("keydown", esc);
      setTimeout(function () { busy = false; }, 0);
    }
    function esc(e) { if (e.key === "Escape") close(); }
    sh.querySelector(".pg-x").addEventListener("click", close);
    sh.addEventListener("click", function (e) { if (e.target === sh) close(); });
    document.addEventListener("keydown", esc);
    window.addEventListener("hashchange", close, { once: true });
    sh.querySelector(".pg-x").focus();
  }
  function build() {
    if (!MQ.matches) { off(); return; }
    var hash = location.hash || "#home";
    var keep = hash === last ? lastIdx : 0;
    busy = true;
    try {
      unwrap();
      document.documentElement.classList.remove("nbn-pg");
      bars();
      if (MQ.matches) eatPrep();
      var list = Array.prototype.slice.call(view.children).filter(function (el) { return !el.matches("script,style,template"); });
      if (!list.length) return;
      var track = document.createElement("div"); track.className = "pg-track";
      view.innerHTML = ""; view.appendChild(track);
      document.documentElement.classList.add("nbn-pg");
      var first = newScr(); track.appendChild(first);
      list.forEach(function (el) { first.appendChild(el); });
      var guard = 0;
      for (var i = 0; i < track.children.length && guard < 4000; i++) {
        var s = track.children[i];
        while (tall(s) && guard++ < 4000) {
          var lim = s.getBoundingClientRect().top + s.clientHeight - 58; // keep room for the dots
          var kids = Array.prototype.slice.call(s.children), cut = -1;
          for (var k = 0; k < kids.length; k++) { if (kids[k].getBoundingClientRect().bottom > lim) { cut = k; break; } }
          if (cut < 0) cut = kids.length - 1;
          if (cut === 0) { // first block alone is too tall: open it up
            var pieces = split(kids[0]);
            if (!pieces) break; // cannot be split any more
            var ref = kids[0].nextSibling;
            pieces.forEach(function (pc) { s.insertBefore(pc, ref); });
            continue;
          }
          // almost empty screen: open up the next block instead of moving it away
          var usedH = kids[cut].getBoundingClientRect().top - s.getBoundingClientRect().top;
          /* 25 Dec 2026: short phones (e.g. 360x720) - a block that only just does not fit stays on this screen,
             which scrolls a little, instead of leaving a big empty space and moving to the next screen */
          var over = kids[cut].getBoundingClientRect().bottom + (parseFloat(getComputedStyle(kids[cut]).marginBottom) || 0) - lim;
          if (cut >= 1 && over < s.clientHeight * 0.25 && usedH < s.clientHeight * 0.6) {
            s.classList.add("pg-y");
            var nx0 = track.children[i + 1];
            if (kids.length > cut + 1) { if (!nx0) { nx0 = newScr(); track.appendChild(nx0); } var r0 = nx0.firstChild; kids.slice(cut + 1).forEach(function (m) { nx0.insertBefore(m, r0); }); }
            break;
          }
          if (usedH < s.clientHeight * 0.4 && !kids[cut].matches(".card,.place,section,header,.pg-eat")) {
            var pcs = split(kids[cut]);
            if (pcs) { var rf = kids[cut].nextSibling; pcs.forEach(function (pc) { s.insertBefore(pc, rf); }); continue; }
          }
          // a short title at the end goes with what follows it
          while (cut > 1 && kids[cut - 1].getBoundingClientRect().height < 70 && (/^H[1-4]$|^LABEL$/.test(kids[cut - 1].tagName) || (kids[cut - 1].getBoundingClientRect().height < 44 && !kids[cut - 1].querySelector("a,button,input,select,img,textarea")))) cut--;
          var nx = track.children[i + 1];
          if (!nx) { nx = newScr(); track.appendChild(nx); }
          var refNode = nx.firstChild;
          kids.slice(cut).forEach(function (m) { nx.insertBefore(m, refNode); });
        }
      }
      track.querySelectorAll(".pg-eat").forEach(function (b) { if (b._fit) b._fit(); });
      var n = track.children.length;
      if (n > 1) {
        var lang = (document.documentElement.lang || "ms").slice(0, 2);
        var dots = document.createElement("div"); dots.className = "pg-dots";
        if (n <= 7) {
          dots.innerHTML = Array.apply(null, Array(n)).map(function (_, i) { return '<button type="button" aria-label="' + (i + 1) + "/" + n + '"></button>'; }).join("");
          dots.querySelectorAll("button").forEach(function (b, i) { b.addEventListener("click", function () { track.scrollTo({ left: i * track.clientWidth, behavior: "smooth" }); }); });
        } else {
          dots.innerHTML = '<button type="button" class="pg-ar" aria-label="' + (lang === "ms" ? "Sebelum" : "Previous") + '">‹</button><span class="pg-num"></span><button type="button" class="pg-ar" aria-label="' + (lang === "ms" ? "Seterusnya" : "Next") + '">›</button>';
          var ar = dots.querySelectorAll(".pg-ar");
          ar[0].addEventListener("click", function () { track.scrollBy({ left: -track.clientWidth, behavior: "smooth" }); });
          ar[1].addEventListener("click", function () { track.scrollBy({ left: track.clientWidth, behavior: "smooth" }); });
        }
        view.appendChild(dots);
        var mark = function () {
          var i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); lastIdx = i;
          if (n <= 7) dots.querySelectorAll("button").forEach(function (b, j) { b.classList.toggle("on", i === j); });
          else dots.querySelector(".pg-num").textContent = (i + 1) + " / " + n;
        };
        track.addEventListener("scroll", mark, { passive: true });
        if (!sessionStorage.getItem("nbn-pg-hint")) {
          var hint = document.createElement("div"); hint.className = "pg-hint"; hint.textContent = lang === "ms" ? "Leret ›" : "Swipe ›";
          view.appendChild(hint); sessionStorage.setItem("nbn-pg-hint", "1");
          setTimeout(function () { hint.style.opacity = "0"; }, 2600);
        }
        if (keep) track.scrollLeft = Math.min(keep, n - 1) * track.clientWidth;
        mark();
      }
      last = hash;
    } finally { setTimeout(function () { busy = false; }, 0); }
  }
  function off() {
    busy = true; unwrap(); document.documentElement.classList.remove("nbn-pg"); setTimeout(function () { busy = false; }, 0);
  }
  function soon() { clearTimeout(timer); timer = setTimeout(build, 350); }
  new MutationObserver(function () { if (!busy) soon(); }).observe(view, { childList: true, subtree: true });
  window.addEventListener("hashchange", function () { lastIdx = 0; soon(); });
  window.addEventListener("resize", soon);
  if (MQ.addEventListener) MQ.addEventListener("change", soon);
  soon();
})();
