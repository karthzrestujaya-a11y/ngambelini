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

  window.nbnAttr = { first: first, current: cur, ai: ai };
  /* Source to show in the visitor funnel: AI-ad visitors always count as their AI source. */
  window.nbnSrc = function (fallback) { return ai ? ai.src : (cur ? cur.src : (fallback || "direct")); };

  window.nbnMark = function (client, user) {
    try {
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
})();
