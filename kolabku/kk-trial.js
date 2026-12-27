/* KolabKu app (27 Dec 2026, owner approved):
   1) "Try 1 free dub, no card": the landing page links to /kolabku/app/?trial=dub. After log in, open the video flow
      ready for one short dub (15 s, AI voice on) with a small guide card. One trial per account.
      Today the trial dub uses one of the free dubs every new account already gets (no card, no new credit).
      If the server later sends me.trial_dub ("available" / "used"), the card follows that instead (see report for server logic).
   2) After the seller saves a finished video, ask once: "Happy with it? Leave us a review".
   UI only: no payments, no credits are changed here. Text is plain English; i18n.js translates it on screen. */
(function () {
  var PLAY = "https://play.google.com/store/apps/details?id=com.restujaaya.kolabku";
  var AUTH_KEY = "sb-okotkpoagvnrktpsftap-auth-token";
  function $(i) { return document.getElementById(i); }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  function uid() { try { var j = JSON.parse(localStorage.getItem(AUTH_KEY) || "null"); return (j && (j.user || (j.currentSession || {}).user) || {}).id || ""; } catch (e) { return ""; } }
  function isPlay() { return document.documentElement.classList.contains("kk-play"); }
  function el(h) { var d = document.createElement("div"); d.innerHTML = h; return d.firstChild; }

  /* ---------- 1) free trial dub ---------- */
  try {
    var q = new URLSearchParams(location.search);
    if (q.get("trial") === "dub") {
      ls("kk-trial", String(Date.now()));
      q.delete("trial"); var r = q.toString();
      history.replaceState(null, "", location.pathname + (r ? "?" + r : "") + location.hash);
    }
  } catch (e) {}
  function pending() { var t = +ls("kk-trial") || 0; return t && Date.now() - t < 2 * 864e5; }
  var TRIAL_ON = false;

  function appShown() { var a = $("app"), t = $("tabs"); return a && !a.classList.contains("hide") && t && !t.classList.contains("hide"); }

  function card(state) {
    var old = $("kkTrial"); if (old) old.remove();
    var body, btn = "";
    if (state === "ok") body = '<p class="small" style="margin:4px 0 0">Upload a short product video (15 seconds is enough), pick the country, then make your video. No card needed.</p><p class="small mute" style="margin:4px 0 0">This uses 1 of your free dubs.</p>';
    else if (state === "used") body = '<p class="small" style="margin:4px 0 0">You already used your free trial dub. It is 1 per account.</p>';
    else { body = '<p class="small" style="margin:4px 0 0">Your free dubs are used up. The free trial dub is 1 per account.</p>'; if (!isPlay() && window.kkOpenPlans) btn = '<button type="button" class="btn alt" id="kkTrialPlans" style="min-height:44px;margin-top:8px">See plans</button>'; }
    var c = el('<div class="card" id="kkTrial" style="border:1.5px solid #E0335F;background:#FDEBEF;position:relative">'
      + '<button type="button" id="kkTrialX" aria-label="Close" style="position:absolute;right:6px;top:6px;width:44px;height:44px;border:0;background:none;font-size:20px;color:#6E6875;cursor:pointer">×</button>'
      + '<b style="display:block;padding-right:40px">Your free trial dub</b>' + body + btn + '</div>');
    var sec = document.querySelector('section[data-tab="video"]'), s1 = $("step1");
    if (sec && s1) sec.insertBefore(c, s1); else return;
    $("kkTrialX").onclick = function () { c.remove(); };
    var p = $("kkTrialPlans"); if (p) p.onclick = function () { try { window.kkOpenPlans(); } catch (e) {} };
  }

  function startTrial() {
    if (!pending() || !appShown()) return false;
    var u = uid(); if (!u) return false;
    ls("kk-trial", null);
    var me = window.kkApi ? window.kkApi("me") : Promise.reject();
    me.then(function (j) { return j; }, function () { return null; }).then(function (j) {
      var c = j && j.credits, admin = j && j.admin, st;
      var srv = j && j.trial_dub; // future server field: "available" | "used"
      if (srv === "used" || (!srv && ls("kk-trial-used:" + u))) st = "used";
      else if (srv === "available" || admin || !c || c.dub_credits == null || c.dub_credits > 0) st = "ok";
      else st = "none";
      var b = document.querySelector('.hb[data-kk="video"]') || document.querySelector('[data-kk="video"]');
      if (b) b.click();
      setTimeout(function () {
        card(st);
        if (st !== "ok") return;
        TRIAL_ON = true;
        var sp = document.querySelector('#cutLen .pill[data-n="15"]'); if (sp && !sp.classList.contains("on")) sp.click();
        var d = $("oDub"); if (d && !d.checked) { d.checked = true; try { d.dispatchEvent(new Event("change")); } catch (e) {} }
      }, 120);
    });
    return true;
  }
  if (pending()) {
    var tries = 0, iv = setInterval(function () { if (startTrial() || ++tries > 240 || !pending()) clearInterval(iv); }, 500);
  }

  /* ---------- 2) review prompt after a finished video is saved ---------- */
  function review() {
    if (ls("kk-review-asked") || $("kkReview")) return;
    ls("kk-review-asked", String(Date.now()));
    var c = el('<div id="kkReview" role="dialog" aria-label="Leave a review" style="position:fixed;left:50%;bottom:86px;transform:translateX(-50%);width:min(92vw,400px);background:#fff;color:#1F1B24;border:1px solid #ECE6E1;border-radius:16px;box-shadow:0 12px 36px rgba(31,27,36,.18);padding:14px 14px 12px;z-index:30">'
      + '<b style="display:block;font-size:16px">Happy with it? Leave us a review</b>'
      + '<p class="small mute" style="margin:4px 0 0">It helps other sellers find KolabKu.</p>'
      + '<div style="display:flex;gap:8px;margin-top:10px"><a class="btn" id="kkRevGo" href="' + PLAY + '" target="_blank" rel="noopener" style="margin:0;min-height:44px;flex:1">Leave a review</a>'
      + '<button type="button" class="btn alt" id="kkRevNo" style="margin:0;min-height:44px;flex:1">Not now</button></div></div>');
    document.body.appendChild(c);
    function close() { c.remove(); }
    $("kkRevGo").addEventListener("click", function () { setTimeout(close, 300); });
    $("kkRevNo").onclick = close;
    document.addEventListener("keydown", function k(e) { if (e.key === "Escape") { close(); document.removeEventListener("keydown", k); } });
  }
  function saved() {
    if (TRIAL_ON) { TRIAL_ON = false; var u = uid(); if (u) ls("kk-trial-used:" + u, "1"); var t = $("kkTrial"); if (t) t.remove(); }
    setTimeout(review, 1500);
  }
  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest && e.target.closest("#dlV,#shareV,#dlLink,#pDl");
    if (t) saved();
  }, true);
  window.kkReviewAsk = review;
})();
