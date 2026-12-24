/* NBN: Travel & Jimat — simple app (25 Dec 2026, Kaarti: "fix must always be the main thing").
   Loaded after the country script (app.js / my.js / id.js) and before pager.js.
   1. Malaysia opens on a start screen with two big buttons: Beli Murah and Jalan-Jalan.
      Jalan-Jalan opens the travel home (#home?trip). Thailand and Indonesia open travel-first as before.
   2. The travel home is short: the duplicate "Plan trip / Duit balik" pair is gone (Duit Balik has its own tab).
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

  // ---------- 1. Malaysia start screen ----------
  var homeOrig = V.home;
  V.home = async function (el) {
    if (MY && !tripHash()) {
      el.__nbnStart = true;
      el.innerHTML = '<section class="nbn-start">' +
        '<h1>' + esc(Lx("Nak buat apa hari ini?", "What would you like to do?")) + '</h1>' +
        '<a class="st-b st-buy" href="/?shop=1"><span aria-hidden="true">🛒</span><b>Beli Murah</b><small>' + esc(Lx("Cari harga paling murah dan dapat duit balik Shopee", "Find the lowest price and get Shopee cash back")) + '</small></a>' +
        '<a class="st-b st-go" href="#home?trip"><span aria-hidden="true">✈️</span><b>Jalan-Jalan</b><small>' + esc(Lx("Plan trip percuma dengan AI, makan halal & tempat menarik", "Free AI trip plan, halal food & places to see")) + '</small></a>' +
        '<p class="st-note">' + esc(Lx("Percuma. Tak perlu daftar untuk mula.", "Free. No sign-up needed to start.")) + '</p></section>';
      el.querySelector(".st-buy").addEventListener("click", function () { log("visit", "start_buy"); });
      el.querySelector(".st-go").addEventListener("click", function () { log("visit", "start_trip"); });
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
          ol.innerHTML = [["📋", L("Tampal link", "Paste link")], ["🔎", L("Semak", "Check")], ["💰", L("Lihat duit balik", "See cash back")], ["🛒", L("Beli di Shopee", "Buy on Shopee")]]
            .map(function (s, i) { return '<li><span>' + s[0] + '</span><b>' + (i + 1) + '. ' + esc(s[1]) + '</b></li>'; }).join("");
          var note = document.createElement("p"); note.className = "cbx-note";
          note.textContent = L("Duit balik masuk Tabung anda bila Shopee sahkan order, dibayar melalui DuitNow.", "Cash back goes into your Tabung when Shopee confirms the order, paid by DuitNow.");
          ol.parentNode.insertBefore(note, ol.nextSibling);
        }
        var p = sec.querySelector(".cb-p"); if (p) p.textContent = L("Tampal link produk Shopee, tekan Semak. Kami tunjuk duit balik dan butang Beli.", "Paste a Shopee product link and tap Check. We show the cash back and the Buy button.");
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
    ".pg-scr>.nbn-start{height:100%;min-height:0;padding:6px 2px 0}.pg-scr>.nbn-start .st-b{min-height:0}" +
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
    "x-unused{}";
  document.head.appendChild(css);
})();
