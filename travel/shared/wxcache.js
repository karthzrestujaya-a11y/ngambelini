/* 30 Dec 2026: Open-Meteo weather — one call per city per hour.
   The home page (8 towns), the rain alert banner and the Indonesia page all asked Open-Meteo on every render,
   ~10 calls per page load and HTTP 429. Every forecast call now goes through here:
   - one request per city (lat, lng, time zone) asks for all the daily fields any page needs;
   - the answer is kept in localStorage for 1 hour (key "nbn-wx:..."), so reloads do not call again;
   - calls for the same city at the same time share one request;
   - after a failure (429 etc.) that city is not asked again for 5 minutes. */
(function () {
  var f = window.fetch; if (!f || f.__nbnWx) return;
  var TTL = 3600e3, FAIL_TTL = 300e3, ALL = ["precipitation_sum", "temperature_2m_max", "wind_gusts_10m_max", "weather_code"];
  var inflight = {}, failed = {};
  function keyOf(u) { var p = u.searchParams; return "nbn-wx:" + [(+p.get("latitude")).toFixed(3), (+p.get("longitude")).toFixed(3), p.get("timezone") || "", p.get("forecast_days") || ""].join("|"); }
  function respond(j) { return new Response(JSON.stringify(j), { status: 200, headers: { "Content-Type": "application/json" } }); }
  function read(k) { try { var h = JSON.parse(localStorage.getItem(k) || "null"); if (h && Date.now() - h.t < TTL && h.j && h.j.daily) return h; } catch (e) {} return null; }
  function has(j, want) { return want.every(function (d) { return j.daily && j.daily[d]; }); }
  var wx = function (input, init) {
    var s = typeof input === "string" ? input : (input && input.url) || "";
    if (s.indexOf("api.open-meteo.com/v1/forecast") < 0) return f.apply(this, arguments);
    var u; try { u = new URL(s); } catch (e) { return f.apply(this, arguments); }
    var want = (u.searchParams.get("daily") || "").split(",").filter(Boolean), k = keyOf(u);
    var hit = read(k); if (hit && has(hit.j, want)) return Promise.resolve(respond(hit.j));
    if (failed[k] && Date.now() - failed[k] < FAIL_TTL) return Promise.reject(new Error("open-meteo cooling down"));
    if (!inflight[k]) {
      var all = ALL.slice(); want.forEach(function (d) { if (all.indexOf(d) < 0) all.push(d); });
      u.searchParams.set("daily", all.join(","));
      inflight[k] = f.call(window, u.toString()).then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
        .then(function (j) { try { localStorage.setItem(k, JSON.stringify({ t: Date.now(), j: j })); } catch (e) {} delete failed[k]; return j; })
        .catch(function (e) { failed[k] = Date.now(); throw e; })
        .finally(function () { delete inflight[k]; });
    }
    return inflight[k].then(respond);
  };
  wx.__nbnWx = true; window.fetch = wx;
})();
