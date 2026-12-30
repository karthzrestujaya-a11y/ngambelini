/* NBN ad attribution: marks every visitor/user who came from our AI ads.
   AI ad links use utm_source starting with "ai_" (ai_meta, ai_tiktok, ai_google) and utm_campaign (e.g. travel_dec26).
   - First touch (any source) is kept once per browser in localStorage "nbn-attr".
   - Any AI-ad touch is kept in "nbn-ai" (never overwritten by a later organic visit).
   - On login, nbnMark() writes it into the user's account (user_metadata), so the person stays marked
     even if they log in days later from a direct visit. No personal data is added. */
(function () {
  function rd(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function wr(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var p = null; try { p = new URLSearchParams(location.search); } catch (e) {}
  var src = p ? (p.get("utm_source") || (p.get("fbclid") ? "facebook" : "") || (p.get("ttclid") ? "tiktok" : "") || (p.get("gclid") ? "google" : "")) : "";
  var cur = null;
  if (src) {
    cur = {
      src: String(src).toLowerCase().slice(0, 30),
      camp: String((p && p.get("utm_campaign")) || "").toLowerCase().slice(0, 60),
      at: new Date().toISOString(),
      page: location.pathname.slice(0, 60)
    };
  }
  var first = rd("nbn-attr");
  if (cur && !first) { first = cur; wr("nbn-attr", first); }
  var ai = rd("nbn-ai");
  if (cur && /^ai_/.test(cur.src) && !ai) { ai = cur; wr("nbn-ai", ai); }


  /* 30 Dec 2026 (Kaarti): no Meta Pixel / Google tag inside the Google Play apps (NBN com.ngambelini.app, KolabKu com.restujaaya.kolabku).
     Play app = opened by the app (referrer android-app://), launch URL ?source=android, Digital Goods API present, or the
     per-tab flag set earlier in this app session (sessionStorage only: localStorage is shared with the normal Chrome browser). */
  var inPlay = false;
  try {
    inPlay = /^android-app:\/\//.test(document.referrer || "") || /[?&]source=android\b/.test(location.search) ||
      ("getDigitalGoodsService" in window) || sessionStorage.getItem("nbn-play") === "1" || sessionStorage.getItem("kk-play") === "1" ||
      sessionStorage.getItem("nbn-noads") === "1" || document.documentElement.classList.contains("kk-play") || document.documentElement.classList.contains("nbn-play") || window.NBN_PLAY === true;
    if (inPlay) sessionStorage.setItem("nbn-noads", "1");
  } catch (e) {}
  window.nbnNoAds = inPlay;

  /* Meta Pixel (RJD Digital portfolio): page views + sign-ups from our ads. No name/email sent. */
  var PIXEL_ID = "1807059207264851";
  if (!inPlay) try {
    if (!window.fbq) {
      var n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!window._fbq) window._fbq = n;
      n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
      var t = document.createElement("script"); t.async = true; t.src = "https://connect.facebook.net/en_US/fbevents.js";
      var f = document.getElementsByTagName("script")[0]; if (f && f.parentNode) f.parentNode.insertBefore(t, f); else document.head.appendChild(t);
    }
    window.fbq("init", PIXEL_ID);
    window.fbq("track", "PageView");
  } catch (e) {}

  /* Google tag (Google Ads 814-514-4803, kaarti@rjd7.com): page views for Performance Max. */
  if (!inPlay) try {
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    if (!document.querySelector('script[src*="GTM-N3DL9LH4"]')) {
      var g = document.createElement("script"); g.async = true; g.src = "https://www.googletagmanager.com/gtm.js?id=GTM-N3DL9LH4";
      document.head.appendChild(g);
    }
    window.gtag("js", new Date());
  } catch (e) {}

  window.nbnAttr ={ first: first, current: cur, ai: ai };
  /* Source to show in the visitor funnel: AI-ad visitors always count as their AI source. */
  window.nbnSrc = function (fallback) { return ai ? ai.src : (cur ? cur.src : (fallback || "direct")); };

  window.nbnMark = function (client, user) {
    try {
      if (user && user.id) {
        var rk = "nbn-fbreg-" + user.id;
        try { if (!localStorage.getItem(rk)) { localStorage.setItem(rk, "1"); if (window.fbq) window.fbq("track", "CompleteRegistration", { content_name: location.pathname.indexOf("/travel") === 0 ? "travel" : "shop" }); } } catch (e) {}
      }
      if (!client || !user || (!first && !ai)) return;
      var m = user.user_metadata || {};
      var needFirst = first && !m.first_src;
      var needAi = ai && !m.ai_marketing;
      if (!needFirst && !needAi) return;
      var key = "nbn-marked-" + user.id + (ai ? "-ai" : "");
      try { if (localStorage.getItem(key)) return; } catch (e) {}
      var data = {};
      if (needFirst) { data.first_src = first.src; data.first_campaign = first.camp; data.first_at = first.at; data.first_page = first.page; }
      if (needAi) { data.ai_marketing = true; data.ai_src = ai.src; data.ai_campaign = ai.camp; data.ai_at = ai.at; }
      client.auth.updateUser({ data: data }).then(function (r) {
        if (r && !r.error) { try { localStorage.setItem(key, "1"); } catch (e) {} }
      });
    } catch (e) {}
  };

  /* 4 Dec 2026: travel pages log one "visit" per page load so the admin funnel and AI ads overview count travel visitors too. */
  try {
    if (location.pathname.indexOf("/travel") === 0) {
      var sid = null;
      try { sid = localStorage.getItem("nbn-sid"); if (!sid) { sid = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem("nbn-sid", sid); } } catch (e) { sid = "x" + Math.random().toString(36).slice(2, 14); }
      fetch("https://okotkpoagvnrktpsftap.supabase.co/rest/v1/events", {
        method: "POST", keepalive: true,
        headers: { "apikey": "sb_publishable_Ipx8aDVVWev3uP3SV1ljaw_VL5gkkxJ", "Content-Type": "application/json", "Prefer": "return=minimal" },
        body: JSON.stringify({ sid: sid, ev: "visit", src: window.nbnSrc("direct"), detail: ("travel" + location.pathname).slice(0, 120) })
      }).catch(function () {});
    }
  } catch (e) {}
})();
