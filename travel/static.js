// Static mode for ngambelini.com/travel (no server yet). Answers /api/* calls locally.
(function () {
  var CFG = {"pass": {"name_ms": "Pas Trip 7 Hari", "name_en": "7-Day Trip Pass", "launch_price": 5.92, "normal_price": 8.98, "launch_promo_active": true, "days": 7, "fee_note": "Prices include the RM1 toyyibPay fee (buyer pays). Net: RM4.92 launch / RM7.98 normal."}, "photo_pack": {"price": 3.94, "photos": 10, "fee_note": "Includes RM1 toyyibPay fee. Net RM2.94."}, "limits": {"free": {"plan_max_days": 3, "plans": 1, "scans": 3, "translations": 10, "photo_posts": 2}, "pass": {"plan_max_days": 7, "plans_fair_use_week": 20, "scans": 100, "translations_fair_use_week": 300, "photo_posts_fair_use_day": 50}}, "points": {"new_place": 10, "cert_photo": 20, "update": 5, "upvoted_answer": 2, "daily_cap": 50, "daily_new_places": 5, "daily_cert_photos": 3, "levels": [{"name": "Bronze", "min": 100}, {"name": "Silver", "min": 500}, {"name": "Gold", "min": 1500}]}, "partners": {"_status": "Tracked Involve Asia links: klook, traveloka, easybook (30 Nov 2026). Pending: AirAsia MOVE, Bus Online Ticket, Expedia MY. Agoda/12Go/Trip.com: apply direct.", "agoda": {"label": "Agoda", "approved": false, "url": "https://www.agoda.com/search?city={city}"}, "tripcom": {"label": "Trip.com", "approved": false, "url": "https://my.trip.com/hotels/list?keyword={city}"}, "klook": {"label": "Klook", "approved": true, "url": "https://invl.me/clob4f1", "network": "involve"}, "twelvego": {"label": "12Go (bas/kereta api)", "approved": false, "url": "https://12go.asia/en/travel/{from}/{to}"}, "esim": {"label": "Klook Thai eSIM", "approved": true, "url": "https://invl.me/clob4f1", "network": "involve"}, "carinsurance": {"label": "Drive2Thai (insurans kereta Thai)", "approved": false, "url": "https://drive2thai.my"}, "traveloka": {"label": "Traveloka", "approved": true, "url": "https://invl.me/clob4fc", "network": "involve", "note": "12.12 sale landing; regenerate after 13 Dec"}, "easybook": {"label": "EasyBook (bas/feri)", "approved": true, "url": "https://invl.me/clob4f8", "network": "involve"}}, "promo_codes": [], "merchant": {"_note": "Decided 30 Nov 2026: free 3 months during pilot, then Verified 500 baht/year. Featured 500 baht/month; separate Featured spots in Halal and Non-halal.", "trial_days": 90, "verified_thb_year": 500, "featured_thb_month": 500, "featured_slots_per_section": 3, "featured_active": false, "reminder_days_before": 10}, "payment": {"method": "duitnow_manual"}, "ai_live": false, "demo": false, "static": true};
  var SOON = "Akan datang tidak lama lagi / Coming soon";
  var realFetch = window.fetch.bind(window);
  function json(status, obj) { return Promise.resolve(new Response(JSON.stringify(obj), { status: status, headers: { "Content-Type": "application/json" } })); }
  window.NBN_STATIC = true;
  window.fetch = function (url, opts) {
    var u = typeof url === "string" ? url : (url && url.url) || "";
    var m = u.match(/^\/?api\/([^?]*)/); if (!m) return realFetch(url, opts);
    var path = m[1], method = (opts && opts.method) || "GET";
    if (path === "config") return json(200, CFG);
    if (method === "GET") {
      if (path === "me") return json(401, { error: "login" });
      if (path === "queue") return json(200, {});
      if (path === "leaderboard") return json(200, { top: [], crowns: [], hall_of_fame: [] });
      
      return json(200, []);
    }
    return json(503, { error: SOON });
  };
})();
