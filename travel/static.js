// ngambelini.com/travel runs without its own server. /api/* calls are answered here:
// login + Trip Pass payment go to NBN's Supabase (same Google login as NBN); the rest is "coming soon" for now.
(function () {
  var CFG = {"pass": {"name_ms": "Pas Trip 7 Hari", "name_en": "7-Day Trip Pass", "launch_price": 5.92, "normal_price": 8.98, "launch_promo_active": true, "days": 7, "fee_note": "Prices include the RM1 toyyibPay fee (buyer pays). Net: RM4.92 launch / RM7.98 normal."}, "photo_pack": {"price": 3.94, "photos": 10, "fee_note": "Includes RM1 toyyibPay fee. Net RM2.94."}, "limits": {"free": {"plan_max_days": 3, "plans": 1, "scans": 3, "translations": 10, "photo_posts": 2}, "pass": {"plan_max_days": 7, "plans_fair_use_week": 20, "scans": 100, "translations_fair_use_week": 300, "photo_posts_fair_use_day": 50}}, "points": {"new_place": 10, "cert_photo": 20, "update": 5, "upvoted_answer": 2, "daily_cap": 50, "daily_new_places": 5, "daily_cert_photos": 3, "levels": [{"name": "Bronze", "min": 100}, {"name": "Silver", "min": 500}, {"name": "Gold", "min": 1500}]}, "partners": {"_status": "Tracked Involve Asia links (1 Dec 2026): traveloka (+112 town links), klook, esim, easybook, airasia, busonline, expedia, kkday, pelago, airpaz, tiketcom. Rejected on Involve: Trip.com, Booking.com, Hotels.com, MAS, Omio. Trip.com DIRECT live 1 Dec (AID 11559808). Agoda: approved on CJ 3 Dec 2026 but no CJ tracking link yet (CJ login needed), so Agoda falls back to Traveloka. 12Go: pending. 27 Dec: Traveloka main link regenerated (clogdax); all 274 Involve links checked 302 OK.", "trainpal": {"label": "TrainPal (kereta api)", "approved": false, "url": "", "note": "Hidden until the affiliate link is approved (Kaarti 28 Dec 2026). Also set PF.trainpal in shared/book.js."}, "kiwi": {"label": "Kiwi.com (penerbangan)", "approved": false, "url": "", "note": "Hidden until the affiliate link is approved (Kaarti 28 Dec 2026). Also set PF.kiwi in shared/book.js."}, "agoda": {"label": "Agoda", "approved": false, "url": "https://www.agoda.com/search?city={city}"}, "tripcom": {"label": "Trip.com", "approved": true, "network": "tripcom-direct", "url": "https://my.trip.com/hotels/list?keyword={city}&Allianceid=11559808&SID=337359618&trip_sub1=nbntravel&trip_sub3=D21736108", "note": "Direct affiliate, approved 1 Dec 2026 (AID 11559808, SID 337359618)"}, "klook": {"label": "Klook", "approved": true, "url": "https://invl.me/clob4f1", "network": "involve"}, "twelvego": {"label": "12Go (bas/kereta api)", "approved": false, "url": "https://12go.asia/en/travel/{from}/{to}"}, "esim": {"label": "Klook eSIM 5G (Malaysia + Thailand)", "approved": true, "url": "https://invl.me/clob60f", "network": "involve", "note": "Deeplink to Klook SE Asia unlimited eSIM (AIS 5G Thailand, Maxis Malaysia), created 30 Nov 2026"}, "carinsurance": {"label": "CheckDi – insurans kereta Malaysia di Thai", "approved": true, "url": "https://checkdi.com/th/car/foreign-car?lg=en&affid=AG13286", "network": "checkdi", "note": "CheckDi+ partner AG13286 (user nbntravel), up to 20%"}, "traveloka": {"label": "Traveloka", "approved": true, "url": "https://invl.me/clogdax", "network": "involve", "note": "Traveloka MY hotels page deeplink, sub1 nbntravel, created 27 Dec 2026 (replaces expired 12.12 sale link)"}, "easybook": {"label": "EasyBook (bas/feri)", "approved": true, "url": "https://invl.me/clob4f8", "network": "involve"}, "bikeinsurance": {"label": "CheckDi – insurans motosikal Malaysia di Thai", "approved": true, "url": "https://checkdi.com/th/motorbike/foreign-bike?lg=en&affid=AG13286", "network": "checkdi"}, "travelinsurance": {"label": "CheckDi – insurans perjalanan masuk Thai", "approved": true, "url": "https://checkdi.com/th/pass/thailand-pass?lg=en&affid=AG13286", "network": "checkdi"}, "airasia": {"label": "AirAsia (penerbangan & hotel)", "approved": true, "url": "https://invl.me/clobdr1", "network": "involve"}, "busonline": {"label": "Bus Online Ticket (bas)", "approved": true, "url": "https://invl.me/clobdr2", "network": "involve"}, "expedia": {"label": "Expedia (hotel & penerbangan)", "approved": true, "url": "https://invl.me/clobdr7", "network": "involve"}, "kkday": {"label": "KKday (tour & tiket)", "approved": true, "url": "https://invl.me/clobdr9", "network": "involve"}, "pelago": {"label": "Pelago (tour & aktiviti)", "approved": true, "url": "https://invl.me/clobdrc", "network": "involve"}, "airpaz": {"label": "Airpaz (tiket penerbangan)", "approved": true, "url": "https://invl.me/clobdrf", "network": "involve"}, "tiketcom": {"label": "Tiket.com (hotel, kereta api, tarikan)", "approved": true, "url": "https://invl.app/clob6ci", "network": "involve"}}, "promo_codes": [], "merchant": {"_note": "Decided 30 Nov 2026: free 3 months during pilot, then Verified 500 baht/year. Featured 500 baht/month; separate Featured spots in Halal and Non-halal.", "trial_days": 90, "verified_thb_year": 500, "featured_thb_month": 500, "featured_slots_per_section": 3, "featured_active": false, "reminder_days_before": 10, "verified_myr_year": 66, "featured_myr_month": 66}, "payment": {"method": "duitnow_manual"}, "ai_live": false, "demo": false, "static": true};
  var SB_URL = "https://okotkpoagvnrktpsftap.supabase.co";
  var SB_KEY = "sb_publishable_Ipx8aDVVWev3uP3SV1ljaw_VL5gkkxJ";
  var SOON = "Akan datang tidak lama lagi / Coming soon";
  var realFetch = window.fetch.bind(window);
  var sb = window.supabase ? window.supabase.createClient(SB_URL, SB_KEY) : null;
  window.NBN_STATIC = true;
  if (sb) window.NBN_SB = sb;
  /* Mark users who came from AI ads (see /attrib.js) */
  if (sb && window.nbnMark) { try { sb.auth.getSession().then(function (r) { var s = r && r.data && r.data.session; if (s) window.nbnMark(sb, s.user); }); sb.auth.onAuthStateChange(function (e, s) { if (s) window.nbnMark(sb, s.user); }); } catch (e) {} }
  function json(status, obj) { return Promise.resolve(new Response(JSON.stringify(obj), { status: status, headers: { "Content-Type": "application/json" } })); }
  function fn(token, payload, name) {
    return realFetch(SB_URL + "/functions/v1/" + (name || "travel-pay"), { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token, apikey: SB_KEY }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); });
  }
  function session() { return sb ? sb.auth.getSession().then(function (r) { return r.data.session; }) : Promise.resolve(null); }
  function rpc(path, body) {
    var fnName = /^(stories|follow|profile)\//.test(path) ? "travel_api_social"
      : /^(challenges|checkin)\//.test(path) ? "travel_api_seasonal"
      : /^(group\/|queue($|\/))/.test(path) ? "travel_api_group"
      : /^extras\//.test(path) ? "travel_api_extras"
      : "travel_api";
    return sb.rpc(fnName, { p_path: path, p_body: body || {} }).then(function (r) {
      if (r.error) return { status: 500, body: { error: "error" } };
      return r.data || { status: 500, body: {} };
    });
  }
  function badges(pts, lv, placesAdded) {
    var b = []; if (lv) b.push({ id: "pemburu_" + lv.toLowerCase(), ms: "Pemburu Halal " + lv, en: "Halal Hunter " + lv });
    if (placesAdded >= 1) b.push({ id: "explorer", ms: "Penjelajah", en: "Explorer" }); return b;
  }
  function me(s) {
    return Promise.all([fn(s.access_token, { action: "quota" }, "travel-ai"), rpc("me")]).then(function (a) {
      var r = a[0], x = (a[1] && a[1].body) || {}; var u = s.user || {}; var md = u.user_metadata || {};
      var q = (r.ok && r.j.quota) || { pass: false, scans_left: 0, translations_left: 0, photo_posts_left: 0, free_plan_used: false, plan_max_days: 3 };
      return { id: u.id, name: x.name || md.full_name || md.name || (u.email || "NBN").split("@")[0], email: u.email, points: x.points || 0, level: x.level || null,
        badges: badges(x.points || 0, x.level, x.places_added || 0), places_added: x.places_added || 0, invite_code: (u.id || "").slice(0, 6).toUpperCase(), quota: q };
    });
  }
  window.fetch = function (url, opts) {
    var u = typeof url === "string" ? url : (url && url.url) || "";
    var m = u.match(/^\/?api\/([^?]*)/); if (!m) return realFetch(url, opts);
    var path = m[1], method = (opts && opts.method) || "GET";
    var body = {}; try { body = opts && opts.body ? JSON.parse(opts.body) : {}; } catch (e) {}
    if (path === "config") return json(200, CFG);
    if (path === "me") return session().then(function (s) { return s ? me(s).then(function (x) { return json(200, x); }) : json(401, { error: "login" }); });
    if (path === "merchant/pilot-available") return json(200, false);
    if (path === "logout" || path === "merchant/logout") return (sb ? sb.auth.signOut() : Promise.resolve()).then(function () { return json(200, { ok: true }); });
    if (path === "checkout" || path === "paystatus") return session().then(function (s) {
      if (!s) return json(401, { error: "login_required" });
      var payload = path === "checkout" ? { action: "create", product: body.product, country: body.country } : { action: "status", billcode: body.billcode };
      return fn(s.access_token, payload).then(function (r) {
        if (r.status === 403) return json(503, { error: SOON });
        return json(r.ok ? 200 : r.status, r.ok ? r.j : { error: (r.j && r.j.error) || "error" });
      });
    });
    var AI = { plan: 1, scan: 1, translate: 1, caption: 1, plans: 1, help: 1, booking: 1, moderate: 1, save_plan: 1, suggest: 0 };
    if (AI[path]) return session().then(function (s) {
      var C = window.NBN_CONV;
      /* 6 Dec 2026: visitors without an account may make ONE free AI plan (≤3 days); travel-ai checks it again on the server. */
      if (!s && path === "plan" && C) {
        if (body.plan_id) return json(401, { error: "login_required", reason: "edit" });
        if (!C.canTryFree()) return json(401, { error: "login_required", reason: "free_used" });
        if ((+body.days || 3) > 3) return json(401, { error: "login_required", reason: "days" });
        return fn(SB_KEY, Object.assign(C.planPayload(body, false), { action: "plan" }), "travel-ai").then(function (r) {
          if (r.ok && r.j && r.j.plan) C.freeDone(r.j.plan);
          else if (r.status === 401 && r.j && r.j.reason === "free_used") C.freeDone(null);
          return json(r.status, r.j);
        });
      }
      if (!s) return json(401, { error: "login_required" });
      var payload = Object.assign({}, path === "plan" && C ? C.planPayload(body, true) : body, { action: path });
      return fn(s.access_token, payload, "travel-ai").then(function (r) { return json(r.status, r.j); });
    });
    if (sb) {
      var qs = {}; (u.split("?")[1] || "").split("&").forEach(function (kv) { if (!kv) return; var p = kv.split("="); qs[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || "").replace(/\+/g, " ")); });
      var rp = path === "queue" && method !== "GET" ? "queue/report" : path;
      return rpc(rp, method === "GET" ? qs : body).then(function (x) { return json(x.status || 200, x.body); });
    }
    return json(503, { error: SOON });
  };
})();
