/* Plan & AI page (Figma 178:394, calendar 98:441). 3 Dec 2026.
 * Adds Plan / Tanya AI / Cakap tabs, "Tarikh mula" + "Tarikh tamat" with a calendar popup, and a two-column form.
 * The dates only set the existing "how many days" select, so what is sent to the AI is unchanged. */
(function () {
  "use strict";
  var EMO = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F1E6}-\u{1F1FF}️‍]/gu;
  var SV = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var CAL = SV + '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/></svg>';
  var MIC = SV + '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  function lang() { try { return (0, eval)("state").lang || "ms"; } catch (e) { return "ms"; } }
  function L(ms, en) { return lang() === "ms" ? ms : en; }
  var MON = { ms: ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"], en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] };
  var WD = { ms: ["Isn", "Sel", "Rab", "Kha", "Jum", "Sab", "Ahd"], en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] };
  function mon(i) { return (lang() === "ms" ? MON.ms : MON.en)[i]; }
  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function parse(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function today() { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function nice(d) { return d.getDate() + " " + mon(d.getMonth()).slice(0, 3) + " " + d.getFullYear(); }
  var KEY = "nbn_plan_dates";
  function getDates() { try { var o = JSON.parse(localStorage.getItem(KEY) || "{}"); var a = parse(o.a), b = parse(o.b); if (a && a < today()) return {}; return { a: a, b: b }; } catch (e) { return {}; } }
  function setDates(a, b) { try { localStorage.setItem(KEY, JSON.stringify({ a: a ? iso(a) : "", b: b ? iso(b) : "" })); } catch (e) {} }

  // calendar popup
  function openCal(title, min, sel, onPick) {
    var view = new Date((sel || min).getFullYear(), (sel || min).getMonth(), 1);
    var ov = document.createElement("div"); ov.className = "pcal-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
    document.body.appendChild(ov);
    function close() { ov.remove(); document.removeEventListener("keydown", esc); }
    function esc(e) { if (e.key === "Escape") close(); }
    document.addEventListener("keydown", esc);
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    function draw() {
      var y = view.getFullYear(), m = view.getMonth(), first = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate();
      var canPrev = new Date(y, m, 1) > new Date(min.getFullYear(), min.getMonth(), 1);
      var cells = "";
      for (var i = 0; i < first; i++) cells += '<span class="pcal-e"></span>';
      for (var d = 1; d <= n; d++) {
        var dt = new Date(y, m, d), off = dt < min, on = sel && dt.getTime() === sel.getTime();
        cells += '<button type="button" class="pcal-d' + (on ? " on" : "") + '"' + (off ? " disabled" : "") + ' data-d="' + d + '">' + d + "</button>";
      }
      var wd = lang() === "ms" ? WD.ms : WD.en;
      ov.innerHTML = '<div class="pcal"><div class="pcal-top"><b>' + title + '</b><button type="button" class="pcal-x" aria-label="' + L("Tutup", "Close") + '">' + SV + '<path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' +
        '<div class="pcal-nav"><button type="button" class="pcal-p" aria-label="' + L("Bulan lepas", "Previous month") + '"' + (canPrev ? "" : " disabled") + ">" + SV + '<path d="m15 6-6 6 6 6"/></svg></button><b>' + mon(m) + " " + y + '</b><button type="button" class="pcal-n" aria-label="' + L("Bulan depan", "Next month") + '">' + SV + '<path d="m9 6 6 6-6 6"/></svg></button></div>' +
        '<div class="pcal-g">' + wd.map(function (w) { return "<i>" + w + "</i>"; }).join("") + cells + "</div></div>";
      ov.querySelector(".pcal-x").onclick = close;
      ov.querySelector(".pcal-p").onclick = function () { view = new Date(y, m - 1, 1); draw(); };
      ov.querySelector(".pcal-n").onclick = function () { view = new Date(y, m + 1, 1); draw(); };
      [].forEach.call(ov.querySelectorAll(".pcal-d:not([disabled])"), function (b) { b.onclick = function () { close(); onPick(new Date(y, m, +b.dataset.d)); }; });
      var f = ov.querySelector(".pcal-d.on") || ov.querySelector(".pcal-d:not([disabled])"); if (f) f.focus();
    }
    draw();
  }

  // "Di sana guna": how to get around inside the country. Added to the wishes text the AI already reads.
  var CC = /\/travel\/my\//.test(location.pathname) ? "MY" : /\/travel\/id\//.test(location.pathname) ? "ID" : "TH";
  var LT = {
    TH: [["Grab"], ["Bolt"], ["Tuk-tuk"], ["Songthaew"], ["BTS / MRT"], ["Sewa motor", "Rented motorbike"], ["Sewa kereta", "Rental car"]],
    ID: [["Gojek"], ["Grab"], ["Maxim"], ["KRL / MRT"], ["Kereta + pemandu", "Car with driver"]],
    MY: [["Grab"], ["MRT / LRT"], ["Bas", "Bus"], ["Sewa kereta", "Rental car"]]
  }[CC];
  var LTKEY = "nbn_plan_local_" + CC;
  function en(x) { return x[1] || x[0]; }
  function getLocal() { try { var a = JSON.parse(localStorage.getItem(LTKEY) || "[]"); return LT.map(en).filter(function (k) { return a.indexOf(k) >= 0; }); } catch (e) { return []; } }
  window.NBN_LOCALTR = { text: function () {
    var a = getLocal(); return a.length ? " (Getting around at the destination, use only where available: " + a.join(", ") + ")" : "";
  } };
  function localPick(view) {
    var w = view.querySelector("#pprefs, #pw"); if (!w || view.querySelector(".lt")) return;
    var c = w.id === "pprefs" ? w.closest(".row") : w, lab = c.previousElementSibling;
    var d = document.createElement("div"); d.className = "lt";
    var on = getLocal();
    d.innerHTML = '<b class="lt-t">' + L("Di sana guna", "Getting around there") + '</b><details><summary><span class="lt-c"></span>' + SV + '<path d="m6 9 6 6 6-6"/></svg></summary><div class="lt-p">' +
      LT.map(function (x) { return '<label><input type="checkbox" value="' + en(x) + '"' + (on.indexOf(en(x)) >= 0 ? " checked" : "") + "><span>" + L(x[0], en(x)) + "</span></label>"; }).join("") + "</div></details>";
    c.parentNode.insertBefore(d, lab && lab.tagName === "LABEL" ? lab : c);
    function sum() {
      var t = [].map.call(d.querySelectorAll("input:checked"), function (x) { return x.nextElementSibling.textContent; });
      d.querySelector(".lt-c").innerHTML = t.length ? t.map(function (x) { return "<i>" + x + "</i>"; }).join("") : "<em>" + L("Pilih kenderaan", "Choose transport") + "</em>";
      d.querySelector("summary").setAttribute("aria-label", L("Di sana guna", "Getting around there") + ": " + (t.join(", ") || L("Pilih kenderaan", "Choose transport")));
    }
    d.addEventListener("change", function (e) {
      e.stopPropagation(); sum();
      try { localStorage.setItem(LTKEY, JSON.stringify([].map.call(d.querySelectorAll("input:checked"), function (x) { return x.value; }))); } catch (er) {}
    });
    sum();
  }

  // tap outside or Escape closes the list
  function shut(e) {
    var o = document.querySelector(".lt details[open]"); if (!o || (e.type === "click" ? o.contains(e.target) : e.key !== "Escape")) return;
    o.open = false; if (e.type !== "click") o.querySelector("summary").focus();
  }
  document.addEventListener("click", shut); document.addEventListener("keydown", shut);

  function enhance(view) {
    var go = view.querySelector("#pgo"); if (!go || go.dataset.pd) return;
    var days = view.querySelector("#pd, #pdays"); if (!days) return;
    go.dataset.pd = "1";
    document.body.classList.add("is-plan");
    localPick(view);
    // tabs (only routes this app has)
    var v = {}; try { v = (0, eval)("views"); } catch (e) {}
    if (!view.querySelector(".plan-tabs")) {
      var h1 = view.querySelector("h1"); var anchor = h1 ? (h1.closest(".nbn-title") || h1) : null;
      var tabs = [["plan", L("Plan", "Plan")], ["help", L("Tanya AI", "Ask AI")], ["talk", L("Cakap", "Talk")]].filter(function (t) { return v[t[0]] || (window.fxView && window.fxView(t[0])); });
      if (anchor && tabs.length > 1) anchor.insertAdjacentHTML("afterend", '<nav class="plan-tabs" style="grid-template-columns:repeat(' + tabs.length + ',1fr)">' + tabs.map(function (t) { return '<a href="#' + t[0] + '"' + (t[0] === "plan" ? ' class="on" aria-current="page"' : "") + ">" + t[1] + "</a>"; }).join("") + "</nav>");
    }
    // no emoji on this page; the mic button gets an icon instead
    var w = document.createTreeWalker(view, NodeFilter.SHOW_TEXT, null), t, list = [];
    while ((t = w.nextNode())) list.push(t);
    list.forEach(function (n) { if (n.nodeValue.trim() === "✕") return; /* delete button */ if (EMO.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(EMO, "").replace(/^\s+/, function (s) { return s.indexOf("\n") >= 0 ? s : ""; }); EMO.lastIndex = 0; });
    [].forEach.call(view.querySelectorAll("option"), function (o) { o.textContent = o.textContent.replace(EMO, "").trim(); });
    var mic = view.querySelector("#pmic"); if (mic && !mic.textContent.trim()) { mic.innerHTML = MIC; mic.setAttribute("aria-label", L("Cakap", "Speak")); }
    // date fields replace the visible "how many days" picker (the select stays, hidden, and is what the app reads)
    var max = Math.max.apply(null, [].map.call(days.options, function (o) { return +o.value || +o.textContent || 0; }));
    var holder = days.closest("div[style*='flex:1']") || days;
    var lab = holder === days ? days.previousElementSibling : null;
    var wrap = document.createElement("div"); wrap.className = "pd-dates";
    wrap.innerHTML = '<div class="pd-f"><label>' + L("Tarikh mula", "Start date") + '</label><button type="button" class="pd-btn" data-k="a">' + CAL + "<span></span></button></div>" +
      '<div class="pd-f"><label>' + L("Tarikh tamat", "End date") + '</label><button type="button" class="pd-btn" data-k="b">' + CAL + "<span></span></button></div>" +
      '<p class="pd-sum small muted" aria-live="polite"></p>';
    var row = holder !== days ? holder.parentNode : null; // TH: days sit in a .row with people
    if (row) row.parentNode.insertBefore(wrap, row); else days.parentNode.insertBefore(wrap, lab || days);
    if (row) holder.hidden = true; else { if (lab && lab.tagName === "LABEL") lab.hidden = true; days.hidden = true; }
    var st = getDates();
    function paint() {
      var a = st.a, b = st.b;
      wrap.querySelector('[data-k="a"] span').textContent = a ? nice(a) : L("Pilih tarikh", "Pick a date");
      wrap.querySelector('[data-k="b"] span').textContent = b ? nice(b) : L("Pilih tarikh", "Pick a date");
      wrap.querySelectorAll(".pd-btn").forEach(function (x) { x.classList.toggle("set", !!st[x.dataset.k]); });
      var sum = wrap.querySelector(".pd-sum");
      if (a && b) {
        var n = Math.round((b - a) / 864e5) + 1, use = Math.min(n, max);
        if (days.querySelector('option[value="' + use + '"]') || [].some.call(days.options, function (o) { return o.textContent.trim() === String(use); })) {
          days.value = String(use); days.dispatchEvent(new Event("change", { bubbles: true }));
        }
        sum.textContent = n > max ? L(n + " hari. Plan AI disusun untuk " + max + " hari pertama.", n + " days. The AI plans the first " + max + " days.") : L(n + " hari", n + " days");
      } else sum.textContent = L("Pilih tarikh mula dan tamat. Kalau belum pasti, plan dibuat untuk " + days.value + " hari.", "Pick start and end dates. Not sure yet? We plan " + days.value + " days.");
    }
    wrap.querySelector('[data-k="a"]').onclick = function () {
      openCal(L("Tarikh mula", "Start date"), today(), st.a, function (d) { st.a = d; if (!st.b || st.b < d) st.b = null; setDates(st.a, st.b); paint(); if (!st.b) wrap.querySelector('[data-k="b"]').click(); });
    };
    wrap.querySelector('[data-k="b"]').onclick = function () {
      var min = st.a || today();
      openCal(L("Tarikh tamat", "End date"), min, st.b, function (d) { st.b = d; if (!st.a) st.a = d; setDates(st.a, st.b); paint(); });
    };
    paint();
    // two columns like the design: people + budget side by side (MY / ID forms are a flat label/control list)
    var box = days.parentNode;
    if (!row && box) {
      [].slice.call(box.children).forEach(function (n) {
        if (n.tagName !== "LABEL" || n.hidden) return;
        var c = n.nextElementSibling; if (!c) return;
        var f = document.createElement("div"); f.className = "pf"; box.insertBefore(f, n); f.appendChild(n); f.appendChild(c);
        if (c.querySelector && (c.id === "pp" || c.querySelector("#pp") || c.id === "pb")) f.classList.add("half");
      });
      box.classList.add("plan-grid");
    }
  }
  function scan() { var v = document.getElementById("view"); if (v) enhance(v); }
  var mo = new MutationObserver(scan);
  function start() { var v = document.getElementById("view"); if (!v) return setTimeout(start, 200); mo.observe(v, { childList: true, subtree: true }); scan(); }
  window.addEventListener("hashchange", function () { if (!/^#plan/.test(location.hash)) document.body.classList.remove("is-plan"); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
