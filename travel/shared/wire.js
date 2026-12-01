/* NBN Travel — shared wiring between each app (app.js / id.js / my.js) and the NBN_FX modules.
   Loaded after the modules and before the app script. Uses the app's global functions lazily (at call time). */
(function () {
  var path = location.pathname;
  window.NBN_COUNTRY = /\/id(\/|$)/.test(path) ? "ID" : /\/my(\/|$)/.test(path) ? "MY" : "TH";
  function g(n) { try { return (0, eval)(n); } catch (e) { return undefined; } }
  window.FX = function () {
    var st = g("state"), country = window.NBN_COUNTRY, dt = st.data || {};
    var pl = dt.places; if (pl && !Array.isArray(pl)) pl = pl.places || [];
    return {
      country: country, lang: st.lang, L: g("L"), esc: g("esc"), api: g("api"), toast: g("toast"), modal: g("modal"), closeModal: g("closeModal"),
      askLogin: g("askLogin"), me: st.me, town: st.town,
      setTown: function (t) { st.town = t; g("store").set("town", t); },
      towns: (dt.towns || []).map(function (t) { return Object.assign({}, t, { name: t.name || t.town }); }),
      places: pl || [], load: g("load"), store: g("store"), mapsUrl: g("mapsUrl"), partnerUrl: g("partnerUrl"), data: dt,
      route: g("route"), showPassOffer: g("showPassOffer"), handleErr: g("handleErr"), cfg: st.cfg
    };
  };
  window.fxView = function (name) {
    var F = window.NBN_FX || {};
    for (var k in F) { var v = F[k] && F[k].views && F[k].views[name]; if (v) return function (el) { return v(el, window.FX()); }; }
    return null;
  };
  var ORDER = ["map", "group", "queue", "talk", "community", "stories", "challenges", "jumaat", "alerts", "ramadan", "share", "invite", "docs", "shop", "customs"];
  window.fxTiles = function () {
    var F = window.NBN_FX || {}, out = [], seen = {};
    for (var k in F) (F[k].tiles || []).forEach(function (t) { if (t && t.hash && !seen[t.hash]) { seen[t.hash] = 1; out.push(t); } });
    out.sort(function (a, b) { var x = ORDER.indexOf(a.hash), y = ORDER.indexOf(b.hash); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); });
    return out;
  };
  window.fxHome = async function (el) {
    var ctx = window.FX(), F = window.NBN_FX || {}, L = ctx.L, esc = ctx.esc, cards = [];
    for (var k in F) if (typeof F[k].homeCards === "function") { try { var h = await F[k].homeCards(ctx); if (h) cards.push(h); } catch (e) { console.warn(k, e); } }
    if (cards.length) el.insertAdjacentHTML("afterbegin", '<div class="fxcards">' + cards.join("") + "</div>");
    var tiles = window.fxTiles(), grid = el.querySelector(".grid6");
    var have = {}; if (grid) Array.prototype.forEach.call(grid.querySelectorAll("a[href^='#']"), function (a) { have[a.getAttribute("href").slice(1)] = 1; });
    tiles = tiles.filter(function (t) { return !have[t.hash]; });
    var html = tiles.map(function (t) { return '<a class="tile" href="#' + esc(t.hash) + '"><span>' + t.icon + "</span>" + esc(L(t.ms, t.en)) + (t.sub_ms ? "<small>" + esc(L(t.sub_ms, t.sub_en || t.sub_ms)) + "</small>" : "") + "</a>"; }).join("");
    if (!tiles.length) return;
    if (grid) grid.insertAdjacentHTML("beforeend", html);
    else el.insertAdjacentHTML("beforeend", '<div class="grid6" style="margin-top:14px">' + html + "</div>");
  };
  window.fxInit = function () {
    var F = window.NBN_FX || {}, ctx = window.FX();
    for (var k in F) if (typeof F[k].init === "function") { try { F[k].init(ctx); } catch (e) { console.warn(k, e); } }
  };
  var lastMe = null;
  window.fxAfterMe = function () {
    var st = g("state"), F = window.NBN_FX || {}, id = st.me && st.me.id;
    if (F.myhotel) try { F.myhotel.init(window.FX()); } catch (e) {}
    if (id && id !== lastMe) for (var k in F) if (typeof F[k].afterLogin === "function") { try { F[k].afterLogin(window.FX()); } catch (e) { console.warn(k, e); } }
    lastMe = id || null;
  };
  window.fxAfterPlan = function (box, p) {
    var F = window.NBN_FX || {}, ctx = window.FX();
    try {
      var st = (0, eval)("state"), tn = (p && (p.town || (p.towns && p.towns[0]))) || st.town;
      var tt = (st.data.towns || []).find(function (x) { return (x.name || x.town) === tn; }) || (st.data.towns || []).find(function (x) { return (x.name || x.town) === st.town; });
      if (tt && tt.tour_url && box && !box.querySelector("[data-nbntour]")) box.insertAdjacentHTML("beforeend", '<a data-nbntour class="btn gold" style="margin-top:8px" target="_blank" rel="noopener sponsored" href="' + ctx.esc(tt.tour_url) + '">🎟 ' + ctx.L("Tour, pulau & tiket di ", "Tours, islands & tickets in ") + ctx.esc(tt.name || tt.town) + " (Klook)</a>");
    } catch (e) {}
    if (F.group && p && box && !box.querySelector("[data-nbnshare]")) try { box.insertAdjacentHTML("beforeend", '<div data-nbnshare>' + F.group.sharePlanButton(p, ctx) + "</div>"); F.group.bindShare(box, ctx); } catch (e) { console.warn(e); }
  };
  window.fxRate = function (p) { var F = window.NBN_FX || {}; try { return F.community && p ? F.community.ratingWidget(p, window.FX()).html : ""; } catch (e) { return ""; } };
  window.fxSpeak = function (text) { var F = window.NBN_FX || {}; try { return F.talk ? F.talk.speakButton(text, g("state").lang === "en" ? "en" : "ms") : ""; } catch (e) { return ""; } };
})();
