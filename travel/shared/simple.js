/* NBN: Travel & Jimat — simple app (25 Dec 2026, Kaarti: "fix must always be the main thing").
   Loaded after the country script (app.js / my.js / id.js) and before pager.js.
   1. Malaysia opens on a start screen with two big buttons: Beli Murah and Jalan-Jalan.
      Jalan-Jalan opens the travel home (#home?trip). Thailand and Indonesia open travel-first as before.
   2. The travel home is short: the duplicate "Plan trip / Ganjaran" pair is gone (Duit Balik has its own tab).
   3. Makan: every city gets the search box, small cards, pages and the tap-for-details sheet (pager.js),
      because the cards are gathered into one #plist like the Thailand page.
   4. Duit Balik: one screen. Paste a Shopee link, tap Check, the cash back page shows the cash back and Buy.
   5. Small, tidy pages so every tab fits on one phone screen. */
(function () {
  var MY = /\/my(\/|$)/.test(location.pathname);
  var V; try { V = (0, eval)("views"); } catch (e) { V = null; }
  if (!V) return;
  function Lx(ms, en) { try { return (0, eval)("L")(ms, en); } catch (e) { return ms; } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function log(ev, d) {
    try {
      fetch("https://okotkpoagvnrktpsftap.supabase.co/rest/v1/events", { method: "POST", keepalive: true,
        headers: { apikey: "sb_publishable_Ipx8aDVVWev3uP3SV1ljaw_VL5gkkxJ", Authorization: "Bearer sb_publishable_Ipx8aDVVWev3uP3SV1ljaw_VL5gkkxJ", "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ sid: localStorage.getItem("nbn-sid") || null, ev: ev, src: window.nbnSrc ? window.nbnSrc("direct") : "direct", detail: d || null }) }).catch(function () {});
    } catch (e) {}
  }
  function tripHash() { return /[?&]trip\b/.test(location.hash); }

  // ---------- 0. First-open intro (25 Dec 2026, Kaarti: one app, many features; people must get it in 5 seconds) ----------
  var CC = MY ? "MY" : (/\/id(\/|$)/.test(location.pathname) ? "ID" : "TH");
  var IMG = (MY ? "../" : (CC === "ID" ? "../" : "")) + "img/hub/";
  function hasView(k) {
    if (V[k]) return true;
    var F = window.NBN_FX || {};
    for (var m in F) { try { if (F[m] && F[m].views && F[m].views[k]) return true; } catch (e) {} }
    return false;
  }
  var ICONS = [["eat", "🍛", "Halal makan", "Halal food"], ["queue", "🚦", "Border jam", "Border queue"], ["plan", "🤖", "AI trip plan", "AI trip plan"], ["cashback", "💰", "Ganjaran", "Rewards"]];
  function iconRow() {
    var h = ICONS.filter(function (i) { return hasView(i[0]); }).map(function (i) {
      return '<a class="nbn-ic" href="#' + i[0] + '" data-ic="' + i[0] + '"><span aria-hidden="true">' + i[1] + '</span><b>' + esc(Lx(i[2], i[3])) + '</b></a>';
    }).join("");
    return h ? '<nav class="nbn-icons" aria-label="' + esc(Lx("Ciri", "Features")) + '">' + h + "</nav>" : "";
  }
  function bindIcons(el) { [].slice.call(el.querySelectorAll(".nbn-ic")).forEach(function (a) { a.addEventListener("click", function () { log("visit", "icon_" + a.dataset.ic); }); }); }
  /* 25 Dec 2026: rewards on the Malaysia home in plain words. Last amounts are saved by the shop app (/rewards.js, key nbn-rw).
     Logged in with a saved amount: "Ganjaran anda: RM2.40 menunggu · RM5.00 sedia" -> opens My Rewards. Otherwise: how it works. */
  function rwLine() {
    var d = null, auth = false;
    try { d = JSON.parse(localStorage.getItem("nbn-rw") || "null"); } catch (e) {}
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^sb-.*-auth-token$/.test(k)) { auth = true; break; } } } catch (e) {}
    var rm = function (n) { return "RM" + (Number(n) || 0).toFixed(2); };
    var J = '<img class="st-rwj" src="/img/rw/rw-jar.webp" alt="" width="48" height="40">';
    if (auth && d && (d.t > 0 || d.w > 0 || d.r > 0)) {
      var pc = Math.max(0, Math.min(100, (Number(d.r) || 0) / 5 * 100));
      return '<a class="st-rw" href="/?shop=1&tab=wallet">' + J + '<span class="st-rwb"><small>' + esc(Lx("Ganjaran saya", "My Rewards")) + '</small><b>' + rm(d.t) +
        '</b><span class="st-rwc"><em class="w">' + esc(rm(d.w) + " " + Lx("menunggu", "waiting")) + '</em><em class="r">' + esc(rm(d.r) + " " + (CC === "ID" ? "siap" : Lx("sedia", "ready"))) +
        '</em></span><span class="st-rwp"><u style="width:' + pc + '%"></u></span></span><i aria-hidden="true">›</i></a>';
    }
    return '<a class="st-rw g" href="#cashback">' + J + '<span class="st-rwb"><small>' + esc(Lx("Ganjaran saya", "My Rewards")) + '</small><b class="s">' +
      esc(Lx("Beli melalui NBN → Shopee sahkan → keluarkan ke DuitNow", "Buy through NBN → Shopee confirms → withdraw to DuitNow")) + '</b></span><i aria-hidden="true">›</i></a>';
  }
  var INTRO_KEY = "nbn-intro1";
  /* 25 Dec 2026: the Indonesia app uses "Hadiah" (natural Indonesian) wherever the shared Malay text says "Ganjaran". */
  if (CC === "ID") {
    var hd = function (root) {
      try {
        var w = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT), n;
        while ((n = w.nextNode())) { if (/ganjaran/i.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/Ganjaran/g, "Hadiah").replace(/ganjaran/g, "hadiah").replace(/GANJARAN/g, "HADIAH"); }
        [].slice.call((root || document.body).querySelectorAll("[aria-label]")).forEach(function (e) { var a = e.getAttribute("aria-label"); if (/ganjaran/i.test(a)) e.setAttribute("aria-label", a.replace(/Ganjaran/g, "Hadiah").replace(/ganjaran/g, "hadiah")); });
      } catch (e) {}
    };
    var hdGo = function () { if (document.body) { hd(document.body); new MutationObserver(function () { hd(document.body); }).observe(document.body, { childList: true, subtree: true }); } };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", hdGo); else hdGo();
  }

  function introSeen() { try { return localStorage.getItem(INTRO_KEY) === "1"; } catch (e) { return true; } }
  function showIntro() {
    if (introSeen() || document.getElementById("nbnIntro")) return;
    var where = CC === "MY" ? "" : CC === "ID" ? " Indonesia" : " Thailand";
    var S = [
      ["community.jpg", "🛒💰", Lx("Beli seperti biasa, dapat ganjaran", "Shop as usual, earn rewards"), Lx("Tampal link Shopee dalam NBN, beli macam biasa, ganjaran masuk akaun anda.", "Paste a Shopee link in NBN, buy as usual, and the reward goes to your account.")],
      [CC === "MY" ? "eat.jpg" : "plan.jpg", "✈️🍛", Lx("Jalan-jalan" + where + " tanpa stress", "Travel" + where + " without stress"), Lx("Makanan halal, barisan sempadan dan plan trip AI percuma.", "Halal food, border queues and a free AI trip plan.")],
      ["road.jpg", "🎉", Lx("Semua percuma. Jom mula!", "Everything is free. Let's start!"), Lx("Susila.ai sedia membantu di WhatsApp bila-bila masa.", "Susila.ai is ready to help on WhatsApp any time.")]
    ];
    var ov = document.createElement("div"); ov.id = "nbnIntro"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "NBN");
    ov.innerHTML = '<button type="button" class="ni-skip">' + esc(Lx("Langkau", "Skip")) + '</button><div class="ni-track">' +
      S.map(function (x, i) {
        return '<section class="ni-s"><div class="ni-img" style="background-image:url(' + IMG + x[0] + ')"><span class="ni-badge" aria-hidden="true">' + x[1] + '</span></div>' +
          '<h2>' + esc(x[2]) + '</h2><p>' + esc(x[3]) + '</p>' +
          (i === 2 ? '<button type="button" class="ni-go">' + esc(Lx("Mula", "Start")) + ' ›</button>' : '<button type="button" class="ni-next">' + esc(Lx("Seterusnya", "Next")) + ' ›</button>') + '</section>';
      }).join("") + '</div><div class="ni-dots">' + S.map(function (x, i) { return '<button type="button" aria-label="' + (i + 1) + '"' + (i ? "" : ' class="on"') + '></button>'; }).join("") + "</div>";
    document.body.appendChild(ov); document.documentElement.classList.add("nbn-intro-on");
    var tr = ov.querySelector(".ni-track"), dots = [].slice.call(ov.querySelectorAll(".ni-dots button"));
    function at() { return Math.round(tr.scrollLeft / Math.max(1, tr.clientWidth)); }
    function go(i) { tr.scrollTo({ left: i * tr.clientWidth, behavior: "smooth" }); }
    tr.addEventListener("scroll", function () { var i = at(); dots.forEach(function (d, j) { d.classList.toggle("on", j === i); }); }, { passive: true });
    dots.forEach(function (d, j) { d.onclick = function () { go(j); }; });
    [].slice.call(ov.querySelectorAll(".ni-next")).forEach(function (b) { b.onclick = function () { go(at() + 1); }; });
    function done(how) {
      try { localStorage.setItem(INTRO_KEY, "1"); } catch (e) {}
      ov.remove(); document.documentElement.classList.remove("nbn-intro-on"); log("visit", "intro_" + how);
      if (location.hash && location.hash !== "#home") location.hash = "#home";
    }
    ov.querySelector(".ni-skip").onclick = function () { done("skip"); };
    ov.querySelector(".ni-go").onclick = function () { done("start"); };
    ov.querySelector(".ni-next").focus();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", showIntro); else showIntro();

  // ---------- 1. Malaysia start screen ----------
  var homeOrig = V.home;
  V.home = async function (el) {
    if (MY && !tripHash()) {
      el.__nbnStart = true;
      el.innerHTML = '<section class="nbn-start">' +
        '<h1>' + esc(Lx("Nak buat apa hari ini?", "What would you like to do?")) + '</h1>' +
        '<a class="st-b st-buy" href="/?shop=1"><span aria-hidden="true">🛒</span><b>' + esc(Lx("Beli & Dapat Ganjaran", "Shop & Earn Rewards")) + '</b><small>' + esc(Lx("Banding harga & dapat ganjaran Shopee", "Compare prices & earn Shopee rewards")) + '</small></a>' +
        '<a class="st-b st-go" href="#home?trip"><span aria-hidden="true">✈️</span><b>Jalan-Jalan</b><small>' + esc(Lx("Plan trip percuma dengan AI, makan halal & tempat menarik", "Free AI trip plan, halal food & places to see")) + '</small></a>' +
        rwLine() + iconRow() + '<p class="st-note">' + esc(Lx("Percuma. Tak perlu daftar untuk mula.", "Free. No sign-up needed to start.")) + '</p></section>';
      el.querySelector(".st-buy").addEventListener("click", function () { log("visit", "start_buy"); });
      el.querySelector(".st-go").addEventListener("click", function () { log("visit", "start_trip"); });
      bindIcons(el);
      return;
    }
    el.__nbnStart = false;
    return homeOrig(el);
  };
  var fxPrev = window.fxHome;
  window.fxHome = async function (el) {
    if (el && el.__nbnStart) return;
    if (fxPrev) await fxPrev(el);
    try {
      var duo = el.querySelector("#nbnDuo"); if (duo) duo.remove();   // Duit Balik has its own tab now
    } catch (e) {}
    try {
      if (!MY && !el.querySelector(".nbn-icons")) { var w = document.createElement("div"); w.innerHTML = iconRow(); var nav = w.firstChild; if (nav) { var hero = el.querySelector(".exf-hero"); if (hero && hero.parentNode) hero.parentNode.insertBefore(nav, hero.nextSibling); else el.insertBefore(nav, el.firstChild); bindIcons(el); } }
    } catch (e) {}
    try {   /* v2 25 Dec 2026: Indonesia home shows the same rewards card ("Hadiah" via the ID text swap) */
      if (CC === "ID" && !el.querySelector(".st-rw")) { var w2 = document.createElement("div"); w2.innerHTML = rwLine(); var card = w2.firstChild; if (card) { card.style.margin = "12px 0"; var ic = el.querySelector(".nbn-icons"); if (ic && ic.parentNode) ic.parentNode.insertBefore(card, ic.nextSibling); else el.insertBefore(card, el.firstChild); } }
    } catch (e) {}
  };

  // ---------- 3. Makan: gather the cards into #plist (pager.js adds search, pages and the sheet) ----------
  var eatOrig = V.eat;
  if (eatOrig) V.eat = async function (el) {
    await eatOrig(el);
    try {
      if (el.querySelector("#plist")) throw 0;
      var cards = [].slice.call(el.querySelectorAll(":scope > .place, :scope > .card.place"));
      if (!cards.length) return;
      var pl = document.createElement("div"); pl.id = "plist";
      cards[0].parentNode.insertBefore(pl, cards[0]);
      // one heading only: the last one before the food cards says what the list is
      var heads = [].slice.call(el.querySelectorAll(":scope > h3"));
      var keep = heads.length ? heads[heads.length - 1] : null;
      heads.forEach(function (h) { if (h !== keep) h.remove(); });
      if (keep) pl.parentNode.insertBefore(keep, pl);
      cards.forEach(function (c) { pl.appendChild(c); });
    } catch (e) { if (e !== 0) console.warn("simple eat", e); }
    try { // badge legend: one small button that opens it, so the list fits on the first screen
      [].slice.call(el.querySelectorAll(":scope > .card.small")).forEach(function (c) {
        if (!/Lencana|Badges|徽章|பதக்க/.test(c.textContent) || c.closest(".eat-hold")) return;
        var b = document.createElement("button"); b.type = "button"; b.className = "eat-act eat-info";
        b.textContent = "ⓘ " + Lx("Maksud lencana", "What the badges mean");
        var hold = document.createElement("div"); hold.hidden = true; hold.className = "eat-hold";
        c.parentNode.insertBefore(b, c); hold.appendChild(c); b.parentNode.insertBefore(hold, b.nextSibling);
        b.onclick = function () { openSheet(hold); };
      });
    } catch (e) {}
    try { // shop-owner link and "add a place": small, at the top, so they do not sit alone on a last screen
      var h1 = el.querySelector(":scope > h1");
      if (h1 && !el.querySelector(".eat-top")) {
        var top = document.createElement("div"); top.className = "eat-top"; h1.parentNode.insertBefore(top, h1); top.appendChild(h1);
        var acts = document.createElement("div"); acts.className = "eat-acts"; top.appendChild(acts);
        var add = el.querySelector(":scope > .row #addHere");
        var own = el.querySelector(':scope > .row a[href*="merchant"]');
        [add, own].forEach(function (b) {
          if (!b) return; var r = b.closest(".row");
          b.className = "eat-act"; b.textContent = b === add ? "➕ " + Lx("Tambah", "Add") : "🏪 " + Lx("Daftar kedai", "List a shop");
          acts.appendChild(b); if (r && !r.children.length) r.remove();
        });
      }
    } catch (e) {}
    try { // "What to order": one button that opens the list, instead of three more screens
      var heads2 = [].slice.call(el.querySelectorAll(":scope > h2"));
      heads2.forEach(function (h) {
        // the section = every card after the heading up to the next heading
        var sec = [], nx = h.nextElementSibling;
        while (nx && nx.classList.contains("card")) { sec.push(nx); nx = nx.nextElementSibling; }
        if (!sec.length) return;
        var n = sec.length === 1 ? sec[0].querySelectorAll(".item").length : sec.filter(function (c) { return !/^\s*Pastikan|^\s*Make sure/i.test(c.textContent); }).length;
        if (n < 3) return;
        var b = document.createElement("button"); b.type = "button"; b.className = "eat-more";
        b.innerHTML = "<span>" + esc(h.textContent.trim()) + " (" + n + ")</span><b>›</b>";
        var hold = document.createElement("div"); hold.hidden = true; hold.className = "eat-hold";
        h.parentNode.insertBefore(b, h); hold.appendChild(h); sec.forEach(function (c) { hold.appendChild(c); }); b.parentNode.insertBefore(hold, b.nextSibling);
        // put the button near the top (after the title and filters' first row) so it never sits alone on a last screen
        var topBox = el.querySelector(":scope > .seg") || el.querySelector(":scope > .eat-top");
        if (topBox && topBox.nextElementSibling) { el.insertBefore(b, topBox.nextElementSibling); el.insertBefore(hold, b.nextSibling); b.classList.add("eat-more-top"); }
        b.onclick = function () { openSheet(hold); };
      });
    } catch (e) {}
  };
  function openSheet(hold) {
    var sh = document.createElement("div"); sh.className = "pg-sheet nbn-sheet";
    sh.innerHTML = '<div role="dialog" aria-modal="true"><button type="button" class="pg-x">' + esc(Lx("Tutup ✕", "Close ✕")) + "</button></div>";
    var box = sh.firstChild; while (hold.firstChild) box.appendChild(hold.firstChild);
    document.body.appendChild(sh);
    function close() { var x = box.querySelector(".pg-x"); [].slice.call(box.children).forEach(function (c) { if (c !== x) hold.appendChild(c); }); sh.remove(); document.removeEventListener("keydown", esc2); }
    function esc2(e) { if (e.key === "Escape") close(); }
    sh.querySelector(".pg-x").onclick = close;
    sh.addEventListener("click", function (e) { if (e.target === sh) close(); });
    document.addEventListener("keydown", esc2); window.addEventListener("hashchange", close, { once: true });
    sh.querySelector(".pg-x").focus();
  }

  // ---------- Saya: town picker beside the title, so the page fits one screen ----------
  function huFix(el) {
    try {
      var h1 = el.querySelector(":scope > h1"), sel = el.querySelector(":scope > .row select"), row = sel && sel.closest(".row");
      if (h1 && row && !el.querySelector(".hu-top")) { var t = document.createElement("div"); t.className = "hu-top"; h1.parentNode.insertBefore(t, h1); t.appendChild(h1); t.appendChild(row); }
    } catch (e) {}
  }
  if (V.hunter) { var huntOrig = V.hunter; V.hunter = async function (el) { await huntOrig(el); huFix(el); }; }
  var CM = window.NBN_FX && window.NBN_FX.community && window.NBN_FX.community.views;
  if (CM && CM.hunter) { var huFx = CM.hunter; CM.hunter = async function (el, ctx) { await huFx(el, ctx); huFix(el); }; }

  // ---------- 4. Duit Balik on one screen ----------
  var FXS = window.NBN_FX && window.NBN_FX.cashback && window.NBN_FX.cashback.views;
  if (FXS && FXS.cashback) {
    var cbOrig = FXS.cashback;
    FXS.cashback = function (el, ctx) {
      cbOrig(el, ctx);
      try {
        var L = ctx.L, sec = el.querySelector(".cbx"); if (!sec) return;
        sec.classList.add("cbx1");
        var h2 = sec.querySelector(".cbx-h2"); if (h2) h2.remove();
        var ol = sec.querySelector(".cbx-steps");
        if (ol) {
          ol.className = "cbx-flow";
          ol.innerHTML = [["📋", L("Tampal link", "Paste link")], ["🔎", L("Semak", "Check")], ["💰", L("Lihat ganjaran", "See rewards")], ["🛒", L("Beli di Shopee", "Buy on Shopee")]]
            .map(function (s, i) { return '<li><span>' + s[0] + '</span><b>' + (i + 1) + '. ' + esc(s[1]) + '</b></li>'; }).join("");
          var note = document.createElement("p"); note.className = "cbx-note";
          note.textContent = L("Ganjaran masuk ke Ganjaran saya bila Shopee sahkan order, kemudian dikeluarkan ke DuitNow.", "Rewards go into My Rewards when Shopee confirms the order, then you withdraw to DuitNow.");
          ol.parentNode.insertBefore(note, ol.nextSibling);
        }
        var p = sec.querySelector(".cb-p"); if (p) p.textContent = L("Tampal link produk Shopee, tekan Semak. Kami tunjuk ganjaran dan butang Beli.", "Paste a Shopee product link and tap Check. We show the rewards and the Buy button.");
        var kick = sec.querySelector(".cb-kick"); if (kick) kick.remove();
        // a Paste button: one tap puts the copied link in the box
        var row = sec.querySelector(".cb-row"), inp = sec.querySelector(".cb-in");
        if (row && inp && navigator.clipboard && navigator.clipboard.readText && !sec.querySelector(".cb-paste")) {
          var pb = document.createElement("button"); pb.type = "button"; pb.className = "cb-paste"; pb.textContent = L("Tampal", "Paste");
          pb.onclick = function () { navigator.clipboard.readText().then(function (t) { if (t) { inp.value = t.trim(); inp.focus(); } }, function () { inp.focus(); }); };
          row.insertBefore(pb, inp.nextSibling);
        }
      } catch (e) { console.warn("simple cb", e); }
    };
  }

  function mark() { document.documentElement.setAttribute("data-nbnr", ((location.hash || "#home").slice(1).split("?")[0] || "home") + (tripHash() ? "-trip" : "")); }
  window.addEventListener("hashchange", mark); mark();

  // ---------- 5. styles ----------
  var css = document.createElement("style");
  css.textContent =
    // start screen
    ".nbn-start{display:flex;flex-direction:column;gap:14px;padding:18px 16px 24px;min-height:calc(100vh - 170px);box-sizing:border-box}" +
    ".nbn-start h1{margin:4px 0 2px;font-size:22px;color:#0A2A66;text-align:center}" +
    ".st-b{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:20px 16px;border-radius:24px;text-decoration:none;text-align:center;box-shadow:0 8px 22px rgba(20,40,75,.16);min-height:150px}" +
    ".st-b span{font-size:40px;width:76px;height:76px;border-radius:50%;background:rgba(255,255,255,.95);display:flex;align-items:center;justify-content:center}" +
    ".st-b b{font-size:28px;line-height:1.1}.st-b small{font-size:14.5px;line-height:1.35;opacity:.95;max-width:280px}" +
    ".st-buy{background:#EE4D2D;color:#fff}.st-go{background:#0A2A66;color:#fff}" +
    ".st-note{margin:0;text-align:center;font-size:13px;color:#55607a}" +
    ".st-rw{display:flex;align-items:center;gap:12px;min-height:64px;box-sizing:border-box;padding:12px 14px;border-radius:20px;background:radial-gradient(110% 90% at 100% 0%,#2F6FD6 0%,rgba(47,111,214,0) 55%),linear-gradient(155deg,#16408A,#0A2A66 60%,#071C47);color:#fff;text-decoration:none;box-shadow:0 10px 24px rgba(10,42,102,.25)}.st-rwj{width:48px;height:40px;object-fit:contain;flex:none;filter:drop-shadow(0 4px 8px rgba(0,0,0,.35))}.st-rwb{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}.st-rwb small{font-size:11.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#FFE38A}.st-rwb b{font-size:24px;font-weight:900;line-height:1.05}.st-rwb b.s{font-size:13.5px;font-weight:700;line-height:1.35;color:#E3ECFF}.st-rwc{display:flex;flex-wrap:wrap;gap:6px}.st-rwc em{font-style:normal;font-size:12px;font-weight:800;border-radius:999px;padding:3px 9px;white-space:nowrap}.st-rwc .w{background:#FFF1D2;color:#8A5300}.st-rwc .r{background:#DDF6E6;color:#0F6B37}.st-rwp{height:6px;border-radius:999px;background:rgba(255,255,255,.18);overflow:hidden}.st-rwp u{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#FFD54A,#3DDC84);min-width:6px}.st-rw i{font-style:normal;font-size:24px;font-weight:800;color:#FFE38A}" +
    "@media (min-width:601px){.st-rw{grid-column:1/-1}}" +
    "@media (min-width:601px){.nbn-start{max-width:720px;margin:0 auto;display:grid;grid-template-columns:1fr 1fr;min-height:0;padding-top:28px}.nbn-start h1,.nbn-start .st-note{grid-column:1/-1}.st-b{min-height:300px}}" +
    // Duit Balik on one screen
    ".cbx.cbx1{padding:12px 16px 24px}.cbx1 h1{font-size:21px}.cbx1 .cbx-sub{margin:0 0 10px}" +
    ".cbx1 .cb-card{padding:14px}.cbx1 .cb-h{margin:0 0 4px;font-size:17px}" +
    ".cbx1 .cb-row{flex-wrap:wrap}.cbx1 .cb-in{flex:1 1 100%;order:1}.cbx1 .cb-paste{order:2;flex:1;padding:11px 0;border:1.5px solid #0A2A66;border-radius:12px;background:#fff;color:#0A2A66;font-weight:800;font-size:15px}.cbx1 .cb-go{order:3;flex:2;padding:11px 0}" +
    ".cbx1 .cb-row:not(:has(.cb-paste)) .cb-go{flex:1}" +
    ".cbx-flow{list-style:none;margin:12px 0 6px;padding:0;display:grid;grid-template-columns:repeat(4,1fr);gap:6px}" +
    ".cbx-flow li{display:flex;flex-direction:column;align-items:center;gap:4px;background:#fff;border-radius:14px;padding:10px 4px;box-shadow:0 2px 8px rgba(20,40,75,.08);text-align:center}" +
    ".cbx-flow span{font-size:22px}.cbx-flow b{font-size:12px;line-height:1.25;color:#0A2A66}" +
    ".cbx-note{margin:6px 0 0;font-size:12.5px;color:#55607a;line-height:1.4}" +
    // phones: small, tidy pages so each tab fits on one screen
    "@media (max-width:600px){" +
    /* 31 Dec 2026: short phones (iPhone 13 Safari = 664px tall): cards never shrink below their icon + title + subtitle
       (min-height:0 let them collapse and overlap); if the start screen is taller than the phone screen, it scrolls a little
       inside itself. Side margins let the card shadows show as before. */
    ".pg-scr>.nbn-start{height:calc(100% + 56px);min-height:0;padding:6px 14px 60px;margin:0 -12px -56px;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}.pg-scr>.nbn-start .st-b{min-height:auto;flex-shrink:0}" +
    "#view .bks{grid-template-columns:1fr 1fr!important;gap:8px}" +
    "#view a.bk{min-height:0;min-width:0;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:8px 6px;border-radius:14px;text-align:center}" +
    "#view a.bk>svg:last-child{display:none}#view .bk-l{width:100%;height:28px}#view .bk-l img{max-width:88px;max-height:24px}" +
    "#view a.bk .rw-t{width:100%}#view a.bk .rw-t b{font-size:13px}#view a.bk .rw-t small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:11.5px}" +
    "#view h2{margin:10px 0 6px}" +
    "#view .bk-h{margin-bottom:6px}#view .bk-h h1{margin:0}" +
    ".home2 .exf-hero{min-height:0;padding:12px 18px 14px;border-radius:0 0 22px 22px}" +
    ".home2 .exf-hero h1,.home2 .exf-hero h2{font-size:21px;margin:2px 0 0}" +
    ".home2 #tsCard{padding:12px 14px!important}.home2 #tsCard .small{display:none}" +
    ".home2 .h2-more{display:none}.home2 .ex-card{flex-basis:112px;padding:5px}.home2 .ex-card img{height:68px;margin-bottom:4px}.home2 .ex-h{margin-top:10px}" +
    "html[data-nbnr=home] .nbn-wa-home{display:none}" +
    "html[data-nbnr=eat] #view .gps-row{display:flex;align-items:center;gap:8px;margin:6px 0}html[data-nbnr=eat] #view .gps-btn{flex:none}html[data-nbnr=eat] #view .gps-msg{flex:1;font-size:11px;line-height:1.3;margin:0}html[data-nbnr=eat] #view>label.small{display:none}html[data-nbnr=eat] #view .seg{margin:6px 0}" +

    ".home2 .nbn-wa-home{margin-top:6px}.home2 .nbn-wa-home p{display:none}" +
    ".hu-top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 4px}.hu-top h1{margin:0;flex:none}.hu-top .row{margin:0!important;flex:1;min-width:0;justify-content:flex-end}.hu-top .row label{display:none}.hu-top select{max-width:170px}" +
    "html[data-nbnr=hunter] #view .card .small{font-size:11.5px;line-height:1.35}" +
    "html[data-nbnr=hunter] #view h2{margin:12px 0 6px;font-size:16px}html[data-nbnr=hunter] #view .card{padding:12px;margin:6px 0}" +
    "html[data-nbnr=hunter] #view .card p{margin:0 0 6px}html[data-nbnr=hunter] #view .item{padding:6px 0}" +
    "html[data-nbnr=eat] #view h1{margin:0}html[data-nbnr=eat] #view .banner{padding:6px 10px;margin:6px 0;font-size:12px;line-height:1.35}" +
    "html[data-nbnr=eat] #view h3{margin:8px 0 6px;font-size:15px}" +
    "html[data-nbnr=eat] #view>.card.small{padding:8px 10px;margin:6px 0;font-size:12px;line-height:1.4}html[data-nbnr=eat] #view>.row{margin:6px 0}" +
    "}" +
    "@media (max-width:600px) and (max-height:780px){html[data-nbnr=eat] #view .gps-msg{display:none}html[data-nbnr=eat] #view .banner{display:none}" +
    "html[data-nbnr=hunter] #view .card p.small{display:none}}" +
    ".eat-more{display:flex;justify-content:space-between;align-items:center;width:100%;margin:8px 0;padding:12px 14px;border:0;border-radius:14px;background:#fff;box-shadow:0 2px 10px rgba(20,40,75,.10);color:#0A2A66;font-weight:800;font-size:15px;text-align:left;cursor:pointer}.eat-more b{font-size:20px}" +
    ".eat-acts{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}.eat-act{flex:none;font-size:12.5px;font-weight:700;color:#0A2A66;text-decoration:none;padding:7px 10px;border:0;border-radius:12px;background:#fff;box-shadow:0 1px 6px rgba(20,40,75,.10);cursor:pointer}" +
    ".nbn-sheet{position:fixed;inset:0;z-index:49;background:#0007;display:flex;align-items:flex-end;justify-content:center}.nbn-sheet>div{background:#fff;width:100%;max-width:560px;max-height:86vh;overflow:auto;border-radius:18px 18px 0 0;padding:14px 14px 24px;box-sizing:border-box}" +
    ".nbn-sheet .pg-x{display:block;margin:0 0 6px auto;height:36px;min-width:44px;border:0;border-radius:18px;background:#FFE378;color:#14254B;font-weight:800;cursor:pointer}.nbn-sheet>div>h2{margin:0 0 8px}" +
    ".eat-more-top{margin:4px 0 6px;padding:9px 12px;font-size:14px}" +
    ".eat-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 6px}" +
    ".nbn-icons{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:2px 0}" +
    ".nbn-ic{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:64px;padding:8px 2px;border-radius:16px;background:#fff;box-shadow:0 2px 10px rgba(20,40,75,.10);text-decoration:none;color:#0A2A66;text-align:center}" +
    ".nbn-ic span{font-size:24px;line-height:1}.nbn-ic b{font-size:11.5px;line-height:1.2}" +
    ".home2 .nbn-icons{margin:10px 0 4px}" +
    "html.nbn-intro-on,html.nbn-intro-on body{overflow:hidden}" +
    "#nbnIntro{position:fixed;inset:0;z-index:2147483000;background:linear-gradient(#FFF7E8,#fff);display:flex;flex-direction:column}" +
    "#nbnIntro .ni-skip{position:absolute;top:max(12px,env(safe-area-inset-top));right:12px;z-index:2;min-width:64px;height:44px;border:0;border-radius:22px;background:#14254B1a;color:#14254B;font:800 15px system-ui;cursor:pointer}" +
    "#nbnIntro .ni-track{flex:1;display:flex;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch}#nbnIntro .ni-track::-webkit-scrollbar{display:none}" +
    "#nbnIntro .ni-s{flex:0 0 100%;scroll-snap-align:start;scroll-snap-stop:always;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:64px 22px 70px;box-sizing:border-box;text-align:center}" +
    "#nbnIntro .ni-img{position:relative;width:100%;max-width:360px;aspect-ratio:4/3;border-radius:26px;background:#ddd center/cover;box-shadow:0 10px 28px rgba(20,40,75,.18)}" +
    "#nbnIntro .ni-badge{position:absolute;left:50%;bottom:-22px;transform:translateX(-50%);padding:6px 14px;border-radius:24px;background:#fff;font-size:26px;box-shadow:0 4px 14px rgba(20,40,75,.18)}" +
    "#nbnIntro h2{margin:22px 0 0;font-size:25px;line-height:1.2;color:#0A2A66}#nbnIntro p{margin:0;font-size:15px;color:#55607a;max-width:320px}" +
    "#nbnIntro .ni-next,#nbnIntro .ni-go{margin-top:8px;min-width:200px;height:52px;border:0;border-radius:26px;background:#0A2A66;color:#fff;font:800 17px system-ui;cursor:pointer}" +
    "#nbnIntro .ni-go{background:#EE4D2D}" +
    "#nbnIntro .ni-dots{position:absolute;left:0;right:0;bottom:max(24px,env(safe-area-inset-bottom));display:flex;justify-content:center;gap:4px}" +
    "#nbnIntro .ni-dots button{position:relative;width:44px;height:24px;border:0;background:none;padding:0;cursor:pointer}#nbnIntro .ni-dots button::after{content:'';position:absolute;left:50%;top:50%;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:4px;background:#14254b33;transition:width .2s}" +
    "#nbnIntro .ni-dots button.on::after{width:22px;margin-left:-11px;background:#14254B}" +
    "@media (max-height:700px){#nbnIntro .ni-img{max-width:280px}#nbnIntro h2{font-size:22px}}" +
    "x-unused{}";
  document.head.appendChild(css);
})();
