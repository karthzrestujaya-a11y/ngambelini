/* KolabKu test page (app-test) only: Google Play policy items, 17 Dec 2026. UI only.
   - Account: Privacy Policy, Terms, Delete my account (dialog -> email request, no server endpoint)
   - "Report this AI output" + "AI-generated" label under each AI result
   - "I own this video / photo or have the right to use it" tick before upload (upload stays off until ticked)
   English text here; i18n-test.js / i18n-ta-test.js translate it on screen.
   Does not touch payments, credits, login, Supabase or member data. */
(function () {
  var MAIL = "kaarti@rjd7.com";
  var $ = function (i) { return document.getElementById(i); };
  // read-only: the logged-in user from the saved Supabase session (the app keeps S private)
  function me() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i); if (!/^sb-.*-auth-token$/.test(k)) continue;
        var v = JSON.parse(localStorage.getItem(k) || "null"); v = v && (v.currentSession || v);
        if (v && v.user) return v.user;
      }
    } catch (e) {}
    return {};
  }
  function uid() { return me().id || ""; }
  function login() { var u = me(), e = u.email || u.phone || "", p = (e.match(/^wa(\d+)@/) || [])[1]; return p ? "WhatsApp +" + p : e; }
  function say(m) { var f = window.kkToast || window.toast; if (typeof f === "function") f(m); }
  function mailto(subject, body) { return "mailto:" + MAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body); }
  var ICON = {
    doc: '<svg viewBox="0 0 24 24"><path d="M6 3h8l4 4v14H6z M14 3v4h4 M9 12h6 M9 16h6"/></svg>',
    bin: '<svg viewBox="0 0 24 24"><path d="M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 11v6 M14 11v6"/></svg>',
    flag: '<svg viewBox="0 0 24 24"><path d="M5 21V4 M5 4h11l-2 4 2 4H5"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>'
  };

  var st = document.createElement("style");
  st.textContent =
    ".kkPol{margin-top:10px}.kkPol a.kkRow{text-decoration:none}.kkPol .kkRow svg{width:20px;height:20px;fill:none;stroke:var(--ink,#1F1B24);stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}" +
    ".kkPol .kkRow.kkDel span{color:#B4234A}.kkPol .kkRow.kkDel svg{stroke:#B4234A}" +
    "#whoMenu .kkWhoL{display:block;color:inherit;font-size:13.5px;padding:8px 2px;text-decoration:none;border:0;background:none;width:100%;text-align:left;cursor:pointer;font-family:inherit}#whoMenu .kkWhoL.kkDel{color:#B4234A}" +
    "#kkDelDlg{position:fixed;inset:0;z-index:70}#kkDelDlg .kbg{position:absolute;inset:0;background:rgba(31,27,36,.4)}" +
    "#kkDelDlg .kcard{position:absolute;left:0;right:0;bottom:0;max-width:560px;margin:0 auto;background:var(--bg,#FAF7F4);border-radius:22px 22px 0 0;padding:16px 20px calc(20px + env(safe-area-inset-bottom));max-height:88vh;overflow-y:auto;color:var(--ink,#1F1B24);font:15px/1.45 'Plus Jakarta Sans',system-ui,sans-serif}" +
    "#kkDelDlg .khd{display:flex;justify-content:space-between;align-items:center;gap:10px}#kkDelDlg .khd b{font-size:19px}" +
    "#kkDelDlg .kx{width:40px;height:40px;border-radius:12px;background:var(--card,#fff);border:1px solid var(--line,#ECE6E1);display:grid;place-items:center;cursor:pointer;padding:0;flex:none}#kkDelDlg .kx svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}" +
    "#kkDelDlg ul{margin:6px 0 10px;padding-left:20px}#kkDelDlg li{margin:4px 0;font-size:14px}#kkDelDlg h4{margin:14px 0 2px;font-size:15px}#kkDelDlg .kid{font-family:var(--mono,monospace);font-size:12.5px;word-break:break-all;background:var(--card,#fff);border:1px solid var(--line,#ECE6E1);border-radius:12px;padding:8px 10px;margin-top:8px;color:var(--mute,#6E6875)}" +
    "#kkDelDlg .btn.kkDelGo{background:#B4234A;color:#fff}" +
    "@media(min-width:700px){#kkDelDlg .kcard{bottom:auto;top:50%;transform:translateY(-50%);border-radius:22px}}" +
    ".kkRep{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:12px}.kkAiB{display:inline-flex;align-items:center;padding:4px 10px;border-radius:999px;background:var(--accSoft,#FDEBEF);color:#B4234A;font-size:12.5px;font-weight:700}" +
    ".kkRepB{display:inline-flex;align-items:center;gap:6px;background:none;border:1px solid var(--line,#ECE6E1);border-radius:999px;padding:5px 12px;font:600 12.5px 'Plus Jakarta Sans',system-ui,sans-serif;color:var(--mute,#6E6875);cursor:pointer;text-decoration:none;min-height:32px}" +
    ".kkRepB svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}" +
    ".kkOwn{display:flex;align-items:flex-start;gap:10px;font-size:14px;line-height:1.4;color:var(--ink,#1F1B24);padding:10px 12px;border:1px solid var(--line,#ECE6E1);border-radius:12px;background:var(--card,#fff);margin:0 0 10px;cursor:pointer}" +
    ".kkOwn input{width:22px;height:22px;margin:0;flex:none;accent-color:var(--pink,#E0335F)}.kkOwn.kkNeedTick{outline:2px solid var(--pink,#E0335F)}" +
    ".kkLocked{opacity:.45;cursor:not-allowed!important}";
  document.head.appendChild(st);

  /* ---------- 1+2. Account: Privacy, Terms, Delete my account ---------- */
  function rowsHtml() {
    return '<a class="kkRow" href="/kolabku/privacy.html" target="_blank" rel="noopener">' + ICON.doc + '<span>Privacy Policy</span></a>' +
      '<a class="kkRow" href="/kolabku/terms.html" target="_blank" rel="noopener">' + ICON.doc + '<span>Terms of Use</span></a>' +
      '<button type="button" class="kkRow kkDel" data-kkdel="1">' + ICON.bin + '<span>Delete my account</span></button>';
  }
  function mountAccount() {
    var end = $("kkAccEnd"), out = $("bOut"); if (!end || !out || $("kkPol")) return;
    var d = document.createElement("div"); d.id = "kkPol"; d.className = "kkPol"; d.innerHTML = rowsHtml();
    end.insertBefore(d, out);
  }
  // the name chip menu (#whoMenu) is built on each tap: add the same 3 links
  new MutationObserver(function () {
    var m = $("whoMenu"); if (!m || m.querySelector(".kkWhoL")) return;
    var out = $("whoOut"), box = document.createElement("div");
    box.setAttribute("style", "border-top:1px solid var(--line,#ECE6E1);margin:4px 0 8px;padding-top:4px");
    box.innerHTML = '<a class="kkWhoL" href="/kolabku/privacy.html" target="_blank" rel="noopener">Privacy Policy</a>' +
      '<a class="kkWhoL" href="/kolabku/terms.html" target="_blank" rel="noopener">Terms of Use</a>' +
      '<button type="button" class="kkWhoL kkDel" data-kkdel="1">Delete my account</button>';
    if (out) m.insertBefore(box, out); else m.appendChild(box);
  }).observe(document.body, { childList: true });

  function openDelete() {
    var w = $("whoMenu"); if (w) w.remove();
    var box = $("kkDelDlg");
    if (!box) {
      box = document.createElement("div"); box.id = "kkDelDlg"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-labelledby", "kkDelT");
      box.innerHTML = '<div class="kbg" data-kx="1"></div><div class="kcard">' +
        '<div class="khd"><b id="kkDelT">Delete my account</b><button type="button" class="kx" data-kx="1" aria-label="Close">' + ICON.x + '</button></div>' +
        '<h4>What we delete</h4><ul>' +
        '<li>Your KolabKu login and profile</li>' +
        '<li>Your credits and saved settings</li>' +
        '<li>The script text we kept from your videos</li></ul>' +
        '<h4>What we keep</h4><ul>' +
        '<li>Payment records, because the law asks us to keep them (up to 7 years)</li></ul>' +
        '<p class="small mute">Your videos and photos are already deleted after download, or within 5 hours.</p>' +
        '<p class="small mute">Tap the button to send us your request by email. We delete your account within 30 days and tell you when it is done.</p>' +
        '<div class="kid" id="kkDelId"></div>' +
        '<a class="btn kkDelGo" id="kkDelGo" href="#">Send delete request</a>' +
        '<button type="button" class="btn alt" data-kx="1">Cancel</button>' +
        '<p class="small mute" style="text-align:center;margin-top:10px"><a href="/kolabku/delete-account.html" target="_blank" rel="noopener">How account deletion works</a></p>' +
        '</div>';
      document.body.appendChild(box);
      box.addEventListener("click", function (e) {
        if (e.target.closest("[data-kx]")) { box.classList.add("hide"); return; }
        if (e.target.closest("#kkDelGo")) { setTimeout(function () { say("Thank you. We will email you when your account is deleted."); }, 300); }
      });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") box.classList.add("hide"); });
    }
    var id = uid(), lg = login();
    $("kkDelId").textContent = "ID: " + (id || "-") + (lg ? " · " + lg : "");
    $("kkDelGo").href = mailto("Delete my KolabKu account",
      "Please delete my KolabKu account and its data.\n\nUser ID: " + (id || "(not logged in)") + "\nLogin: " + (lg || "-") +
      "\nApp language: " + (document.documentElement.lang || "en") + "\nDate: " + new Date().toISOString() + "\n");
    box.classList.remove("hide");
    var x = box.querySelector(".kx"); if (x) x.focus();
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-kkdel]"); if (!t) return;
    e.preventDefault(); e.stopPropagation(); openDelete();
  }, true);

  /* ---------- 3+4. AI-generated label + Report this AI output ---------- */
  var TOOLS = { rOut: "Slang video", eOut: "Photo edit", pOut: "Photo to video", sOut: "Link to script", tOut: "Trends", rOut2: "Comment replies", plOut: "Post planner", cOut: "Cover maker", kkS1: "AI check" };
  function hasResult(c) {
    if (!c || c.querySelector(".spin")) return false;
    if (c.id === "kkS1") return !c.classList.contains("hide") && (+(($("sNum") || {}).textContent) > 0);
    return !!c.querySelector("video,img,a[download],.copy,ul,ol,table,textarea");
  }
  function addReport(c) {
    if (!hasResult(c) || c.querySelector(".kkRep")) return;
    var rid = c.id + "-" + Date.now().toString(36), at = new Date().toISOString();
    var bar = document.createElement("div"); bar.className = "kkRep"; bar.setAttribute("data-rid", rid);
    bar.innerHTML = '<span class="kkAiB">AI-generated</span><a class="kkRepB" target="_blank" rel="noopener">' + ICON.flag + '<span>Report this AI output</span></a>';
    var a = bar.querySelector("a");
    a.href = mailto("KolabKu: report AI output " + rid,
      "I want to report this AI output (wrong, offensive, harmful or breaks someone's rights).\n\nResult ID: " + rid + "\nTool: " + TOOLS[c.id] +
      "\nMade at: " + at + "\nUser ID: " + (uid() || "-") + "\nApp language: " + (document.documentElement.lang || "en") + "\n\nWhat is wrong:\n");
    a.addEventListener("click", function () { setTimeout(function () { say("Thank you. We will check this result."); }, 300); });
    c.appendChild(bar);
  }
  function watchResults() {
    Object.keys(TOOLS).forEach(function (id) {
      var c = $(id); if (!c) return;
      var busy = false;
      new MutationObserver(function () { if (busy) return; busy = true; try { addReport(c); } finally { busy = false; } })
        .observe(c, id === "kkS1" ? { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] } : { childList: true, subtree: true });
      addReport(c);
    });
    var sn = $("sNum"), s1 = $("kkS1");
    if (sn && s1) new MutationObserver(function () { addReport(s1); }).observe(sn, { childList: true, characterData: true, subtree: true });
  }

  /* ---------- 5. "I own this ... / have the right to use it" before upload ---------- */
  function guard(inputId, labelSel, kind) {
    var inp = $(inputId), drop = document.querySelector(labelSel); if (!inp || !drop || $("kkOwn_" + inputId)) return;
    var l = document.createElement("label"); l.className = "kkOwn"; l.id = "kkOwn_" + inputId;
    l.innerHTML = '<input type="checkbox" id="kkOwnC_' + inputId + '"><span>' +
      (kind === "photo" ? "I own this photo or have the right to use it." : "I own this video or have the right to use it.") + "</span>";
    drop.parentNode.insertBefore(l, drop);
    var cb = l.querySelector("input");
    function sync() { inp.disabled = !cb.checked; drop.classList.toggle("kkLocked", !cb.checked); drop.setAttribute("aria-disabled", cb.checked ? "false" : "true"); if (cb.checked) l.classList.remove("kkNeedTick"); }
    cb.addEventListener("change", sync); sync();
    function block(e) {
      if (cb.checked) return;
      e.preventDefault(); e.stopImmediatePropagation();
      l.classList.add("kkNeedTick"); l.scrollIntoView({ behavior: "smooth", block: "center" });
      say("Tick the box first: you own it or have the right to use it.");
    }
    drop.addEventListener("click", block, true);
    drop.addEventListener("drop", block, true);
  }
  function guards() {
    guard("vFile", 'label.drop[for="vFile"]', "video");
    guard("pFile", "#pDrop", "photo");
    guard("eFile", "#eDrop", "photo");
  }

  function init() { mountAccount(); watchResults(); guards(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
