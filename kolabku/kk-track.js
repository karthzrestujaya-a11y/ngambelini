/* KolabKu visit counter (17 Dec 2026) for the owner's ads monitor (/kolabku/admin/ads/).
   Sends ONE anonymous row per page view, and one per tap on "Ask Susila.ai" / an official link on the grant finder,
   to the same public.events table the rest of the site already uses.
   Sent: a random browser id (same "kk-sid" the app uses), page name, country code, where the visit came from
   (utm_source / Facebook / Instagram / TikTok / direct) and the ad campaign name. Nothing else:
   no name, no email, no phone, and nothing the user ticks on the grant finder.
   Opt out on a device: open any KolabKu page with ?kktrack=0 (owner/testers). */
(function () {
  "use strict";
  var EP = "https://okotkpoagvnrktpsftap.supabase.co/rest/v1/events";
  var KEY = "sb_publishable_Ipx8aDVVWev3uP3SV1ljaw_VL5gkkxJ";
  var CCS = /^(MY|ID|PH|TH|VN|BR|IN|TR)$/; /* 31 Dec 2026: + Türkiye */
  var ls = { g: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
             s: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  var q; try { q = new URLSearchParams(location.search); } catch (e) { q = { get: function () { return null; } }; }
  if (q.get("kktrack") === "0") ls.s("kk-notrack", "1");
  if (q.get("kktrack") === "1") { try { localStorage.removeItem("kk-notrack"); } catch (e) {} }
  if (ls.g("kk-notrack") === "1" || /^(localhost|127\.|192\.168\.)/.test(location.hostname)) { window.kkTrackClick = function () {}; return; }

  var path = location.pathname;
  var page = /\/kolabku\/grants/.test(path) ? "grants" : /\/kolabku\/app/.test(path) ? "app" : "landing";

  function sid() {
    var v = ls.g("kk-sid");
    if (!v || v.length < 8) { v = "kk" + Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-4); ls.s("kk-sid", v); }
    return v.slice(0, 40);
  }
  function clean(s, n) { return String(s || "").toLowerCase().replace(/[^a-z0-9_\-.]/g, "").slice(0, n); }

  function tzCC() {
    var z = ""; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
    if (/Kuala_Lumpur|Kuching/.test(z)) return "MY";
    if (/Jakarta|Makassar|Jayapura|Pontianak/.test(z)) return "ID";
    if (/Manila/.test(z)) return "PH";
    if (/Bangkok/.test(z)) return "TH";
    if (/Ho_Chi_Minh|Saigon/.test(z)) return "VN";
    if (/^America\/(Sao_Paulo|Fortaleza|Recife|Bahia|Belem|Manaus|Cuiaba|Campo_Grande|Porto_Velho|Boa_Vista|Rio_Branco|Maceio|Araguaina|Santarem|Noronha|Eirunepe)/.test(z)) return "BR";
    if (/Kolkata|Calcutta/.test(z)) return "IN";
    if (/^(Europe\/Istanbul|Asia\/Istanbul|Turkey)$/.test(z)) return "TR";
    return "";
  }

  /* where this visit came from */
  var ref = ""; try { ref = document.referrer ? new URL(document.referrer).hostname : ""; } catch (e) {}
  var ua = navigator.userAgent || "";
  var src = clean(q.get("utm_source"), 30);
  if (!src) src = q.get("fbclid") ? "facebook" : q.get("ttclid") ? "tiktok" : q.get("gclid") ? "google" : "";
  if (!src && ref && ref.indexOf(location.hostname) < 0) {
    src = /facebook\.com|fb\.com|fb\.me/.test(ref) ? "facebook" : /instagram\.com/.test(ref) ? "instagram" :
          /tiktok\.com/.test(ref) ? "tiktok" : /google\./.test(ref) ? "google" : /whatsapp|wa\.me/.test(ref) ? "whatsapp" : clean(ref.replace(/^www\./, ""), 30);
  }
  if (!src) src = /Instagram/.test(ua) ? "instagram" : /FBAN|FBAV/.test(ua) ? "facebook" : /TikTok|musical_ly|Bytedance/.test(ua) ? "tiktok" : "";
  var med = clean(q.get("utm_medium"), 16);
  var camp = clean(q.get("utm_campaign"), 50);

  /* first ad touch is remembered for 30 days so clicks later in the visit still count for the campaign */
  var touch = null; try { touch = JSON.parse(ls.g("kk-touch") || "null"); } catch (e) {}
  if (touch && Date.now() - (touch.t || 0) > 30 * 864e5) touch = null;
  if (camp && (!touch || touch.c !== camp)) { touch = { c: camp, s: src, m: med, t: Date.now() }; ls.s("kk-touch", JSON.stringify(touch)); }

  /* country: campaign name kolabku_<cc> > ?c= > the country picked in the app > the phone's time zone */
  function cc() {
    var m = /kolabku_([a-z]{2})\b/.exec(camp || (touch && touch.c) || "");
    var v = m ? m[1].toUpperCase() : "";
    if (!CCS.test(v)) v = String(q.get("c") || "").toUpperCase();
    if (!CCS.test(v)) { var a = ls.g("kk-country") || ""; v = /^ta-IN$/.test(a) ? "IN" : a.toUpperCase(); }
    if (!CCS.test(v)) v = tzCC();
    return CCS.test(v) ? v : "XX";
  }

  function send(detail, s) {
    var body = JSON.stringify({ sid: sid(), ev: "visit", src: (s || "direct").slice(0, 40), detail: detail.slice(0, 120) });
    try {
      fetch(EP, { method: "POST", keepalive: true, headers: { "apikey": KEY, "Content-Type": "application/json", "Prefer": "return=minimal" }, body: body }).catch(function () {});
    } catch (e) {}
  }

  var C0 = cc();
  send(["kk1", page, C0, med || (touch && touch.m) || "", camp || (touch && touch.c) || ""].join("|"), src || (touch && touch.s) || "direct");

  var n = 0;
  window.kkTrackClick = function (kind) {
    if (n++ > 40) return;
    send(["kk1c", page, cc(), kind, (touch && touch.c) || camp || ""].join("|"), src || (touch && touch.s) || "direct");
  };
  /* landing pages (20 Dec 2026, owner asked): did the visitor watch, stay, scroll, tap? Each step is sent once per page view. */
  if (page === "landing") {
    var sent = {};
    var once = function (k) { if (!sent[k]) { sent[k] = 1; window.kkTrackClick(k); } };
    var hv = document.getElementById("hv");
    if (hv) {
      hv.addEventListener("playing", function () { once("v_play"); });
      hv.addEventListener("timeupdate", function () { if (hv.currentTime >= 8) once("v_8s"); });
    }
    document.addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target : null; if (!t) return;
      if (t.closest("#hs")) once("v_sound");
      var a = t.closest("a[href]");
      if (a && /\/kolabku\/app/.test(a.getAttribute("href") || "")) once("cta");
    }, true);
    var vis = 0, last = Date.now();
    setInterval(function () {
      var nw = Date.now(); if (document.visibilityState === "visible") vis += nw - last; last = nw;
      if (vis >= 5e3) once("t5"); if (vis >= 15e3) once("t15"); if (vis >= 30e3) once("t30"); if (vis >= 60e3) once("t60");
    }, 1000);
    window.addEventListener("scroll", function () {
      var h = document.documentElement.scrollHeight - window.innerHeight; if (h <= 0) return;
      var r = window.scrollY / h; if (r >= 0.5) once("s50"); if (r >= 0.9) once("s90");
    }, { passive: true });
  }
  /* app funnel (27 Dec 2026, owner asked): app page open, sign-up done, first dub, payment.
     Same anonymous kk1c rows; kinds: app_open, signup, dub, first_dub, pay_ok. No ids, emails or amounts are sent. */
  if (page === "app") {
    window.kkTrackClick("app_open");
    var fl = function (k) { return ls.g("kk-ev-" + k) === "1"; };
    var fs = function (k) { ls.s("kk-ev-" + k, "1"); };
    var hadPaid = !!q.get("paid"), wasFree = null, payDone = false;
    /* every finished dub: the app's track("kk_render") calls window.kkOnTrack */
    window.kkOnTrack = function (ev) {
      if (ev !== "kk_render") return;
      window.kkTrackClick("dub");
      if (!fl("firstdub")) { fs("firstdub"); window.kkTrackClick("first_dub"); }
    };
    /* sign-up done: the logged-in account (Supabase session in localStorage) was created in the last 15 minutes; once per account on this device */
    var suCheck = function () {
      try {
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (!/^sb-.*-auth-token$/.test(k)) continue;
          var o = JSON.parse(localStorage.getItem(k) || "null"), u = o && (o.user || (o.currentSession && o.currentSession.user));
          if (!u || !u.id || !u.created_at) continue;
          var key = "su-" + String(u.id).slice(0, 8);
          if (fl(key)) return;
          fs(key);
          var age = Date.now() - new Date(u.created_at).getTime();
          if (age >= 0 && age < 15 * 60e3) window.kkTrackClick("signup");
          return;
        }
      } catch (e) {}
    };
    var tries = 0;
    var tick = setInterval(function () {
      tries++;
      suCheck();
      /* payment: plan turns from free to paid while the app is open, or a Stripe return (?paid=) lands on a paid account */
      var me = window.kkME;
      if (!payDone && me && typeof me.paid === "boolean") {
        if (me.paid && (hadPaid || wasFree === true)) { payDone = true; window.kkTrackClick("pay_ok"); }
        if (!me.paid) wasFree = true;
      }
      if (tries > 1800) clearInterval(tick); /* stop after about an hour */
    }, 2000);
  }
  /* grant finder: count taps on "Ask Susila.ai" (WhatsApp) and on official program links. Only the kind of link is sent. */
  if (page === "grants") {
    document.addEventListener("click", function (e) {
      var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
      if (!a) return;
      var h = a.getAttribute("href") || "";
      if (/wa\.me\//.test(h)) window.kkTrackClick("susila");
      else if (/^https?:/.test(h) && a.hostname && a.hostname.indexOf("ngambelini.com") < 0) window.kkTrackClick("official");
    }, true);
  }
})();
