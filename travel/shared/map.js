/* NBN Travel — shared MAP module (route #map) for TH / ID / MY.
 * What it does
 *  - Real interactive map: Leaflet (vendored at vendor/leaflet/, no CDN) + OpenStreetMap tiles, OSM attribution shown.
 *  - Pins for every place in ctx.places (and hotels in data/hotels.json, and community places) that has lat/lng.
 *    Icons by category; filter chips (Halal / Non-halal / Mosque / Kids / Sights / Shopping / Hotel / Other).
 *    Tap a pin -> card: name, halal badge (✔ only for certified), note, Google Maps link (ctx.mapsUrl), Update/Report.
 *  - Simple grid clustering (own code, no plugin); never more than MAX_MARKERS markers on screen.
 *  - "Unexplored" treasure-hunt cells: ~1.2 km grid within 8 km of the picked town centre. Cells with no known place are
 *    grey dashed "❓ Belum diterokai"; tap -> "Add a place here" (POST /api/places/add with lat/lng of the tap) -> +points toast.
 *  - "Near me": one-off browser geolocation (asks permission, never stored or sent), 5 nearest halal food / mosques / toilets.
 *  - Town picker (ctx.towns) recentres; "All" shows the whole country.
 * API paths used: GET /api/places/community?town=&country=, POST /api/places/add, POST /api/places/update (all in travel_api.sql).
 * Data files: ctx.places (places.json, lat/lng added by /home/claude/geo/geocode.py from OpenStreetMap/Photon),
 *             ctx.load("hotels") (hotels.json; TH = {hotels:[...]}, ID/MY = [...]), ctx.towns (lat/lng).
 */
(function () {
  window.NBN_FX = window.NBN_FX || {};
  var SRC = (document.currentScript && document.currentScript.src) || "";
  var BASE = SRC ? SRC.replace(/shared\/map\.js.*$/, "vendor/leaflet/") : "vendor/leaflet/";
  var MAX_MARKERS = 800, CELL_KM = 1.2, RADIUS_KM = 8;
  var leafletP = null, map = null, state = null;

  function loadLeaflet() {
    if (window.L && window.L.map) return Promise.resolve(window.L);
    if (leafletP) return leafletP;
    leafletP = new Promise(function (res, rej) {
      var css = document.createElement("link"); css.rel = "stylesheet"; css.href = BASE + "leaflet.css"; document.head.appendChild(css);
      var s = document.createElement("script"); s.src = BASE + "leaflet.js"; s.onload = function () { res(window.L); }; s.onerror = function (e) { leafletP = null; rej(e); };
      document.head.appendChild(s);
    });
    return leafletP;
  }
  function injectCss() {
    if (document.getElementById("nbn-map-css")) return;
    var st = document.createElement("style"); st.id = "nbn-map-css";
    st.textContent = ".nbnmap{height:62vh;min-height:340px;border-radius:14px;overflow:hidden;border:1px solid #ddd;z-index:0}" +
      ".nbn-pin{font-size:22px;line-height:30px;width:30px;height:30px;text-align:center;background:#fff;border-radius:50%;box-shadow:0 1px 4px rgba(0,0,0,.35);border:2px solid #fff}" +
      ".nbn-pin.cert{border-color:#1a7f37}.nbn-pin.comm{border-color:#c99a06}" +
      ".nbn-cl{width:38px;height:38px;line-height:34px;text-align:center;border-radius:50%;background:rgba(139,30,30,.88);color:#fff;font-weight:700;border:2px solid #fff;box-shadow:0 1px 5px rgba(0,0,0,.4);font-size:13px}" +
      ".nbn-me{width:16px;height:16px;border-radius:50%;background:#1a73e8;border:3px solid #fff;box-shadow:0 0 0 2px rgba(26,115,232,.35)}" +
      ".nbn-unx{font-size:11px;color:#555;background:rgba(255,255,255,.8);border-radius:6px;padding:1px 3px;white-space:nowrap;text-align:center}" +
      ".nbnmap .leaflet-popup-content{margin:10px 12px;min-width:200px}.nbnmap .leaflet-popup-content b{font-size:15px}" +
      ".nbn-maptools{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:6px 0}.nbn-maptools select{flex:1;min-width:140px}" +
      ".nbnmap.zlo .nbn-unx{display:none}.nbnmap .nbn-unx:before{display:none}" +
      ".nbn-near li{margin:3px 0}.nbn-near ul{padding-left:18px;margin:4px 0}";
    document.head.appendChild(st);
  }

  // ---------- categories ----------
  var GROUPS = [
    ["halal", "🍛", "Halal", "Halal"], ["nonhalal", "🍜", "Bukan halal", "Non-halal"], ["mosque", "🕌", "Masjid", "Mosque"],
    ["kids", "🎢", "Kanak-kanak", "Kids"], ["sights", "📸", "Tarikan", "Sights"], ["shopping", "🛍", "Beli-belah", "Shopping"],
    ["hotel", "🏨", "Hotel", "Hotel"], ["other", "📍", "Lain-lain", "Other"]];
  var ICON = { halal_restaurant: "🍛", restaurant: "🍜", cafe: "☕", mosque: "🕌", prayer_room: "🕌", family: "🎢", theme_park: "🎢",
    attraction: "📸", nature: "🌿", museum: "🏛", beach: "🏖", island: "🏝", shopping: "🛍", mall: "🛍", market: "🛍", night_market: "🏮",
    hotel: "🏨", transport: "🚌", money_changer: "💱", spa: "💆", toilet: "🚻" };
  function groupsOf(p) {
    var c = p.category, g = [];
    if (c === "halal_restaurant") g.push("halal");
    else if (c === "restaurant" || p.halal_status === "non-halal") g.push("nonhalal");
    else if (c === "mosque" || c === "prayer_room") g.push("mosque");
    else if (c === "family" || c === "theme_park") g.push("kids");
    else if (c === "attraction" || c === "nature" || c === "museum" || c === "beach" || c === "island") g.push("sights");
    else if (c === "shopping" || c === "mall" || c === "market" || c === "night_market") g.push("shopping");
    else if (c === "hotel") g.push("hotel");
    else g.push("other");
    if (p.kids === true || p.kids === "yes") { if (g.indexOf("kids") < 0) g.push("kids"); }
    return g;
  }
  function isToilet(p) { return p.category === "toilet" || /\b(toilet|tandas)\b/i.test(p.name || ""); }

  // ---------- geo helpers ----------
  function km(a, b, c, d) { var r = Math.PI / 180, x = (d - b) * r * Math.cos((a + c) / 2 * r), y = (c - a) * r; return 6371 * Math.sqrt(x * x + y * y); }
  function fmtKm(k) { return k < 1 ? Math.round(k * 1000) + " m" : k.toFixed(1) + " km"; }

  function readImage(file, max, q) {
    return new Promise(function (resolve, reject) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () { var s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); resolve(c.toDataURL("image/jpeg", q)); };
      img.onerror = reject; img.src = url;
    });
  }
  function errMsg(ctx, e) {
    var L = ctx.L, m = (e && e.message) || "";
    var map = { duplicate: L("Tempat ini sudah ada dalam senarai.", "This place is already listed."), daily_places: L("Had harian: 5 tempat baharu sehari.", "Daily limit: 5 new places a day."),
      name_town_photo_required: L("Nama dan foto diperlukan.", "Name and photo required."), bad_input: L("Sila isi nota.", "Please write a note.") };
    if (e && e.status === 401) { ctx.askLogin(); return; }
    ctx.toast(map[m] || L("Ralat. Cuba lagi.", "Error. Try again."));
  }

  // ---------- data ----------
  async function gather(ctx) {
    var out = [], seen = {};
    var places = ctx.places && ctx.places.length ? ctx.places : ((await ctx.load("places").catch(function () { return []; })) || []);
    places.forEach(function (p) { out.push(Object.assign({ _src: "guide" }, p)); });
    var H = await Promise.resolve(ctx.load("hotels")).catch(function () { return null; });
    var hotels = H ? (Array.isArray(H) ? H : H.hotels || []) : [];
    hotels.forEach(function (h, i) { out.push(Object.assign({}, h, { id: h.id || "H" + i, category: "hotel", _src: "hotel" })); });
    out.forEach(function (p) { if (p.id) seen[p.id] = 1; });
    state.total = out.length;
    state.withGeo = out.filter(function (p) { return typeof p.lat === "number" && typeof p.lng === "number"; }).length;
    return out.filter(function (p) { return typeof p.lat === "number" && typeof p.lng === "number"; });
  }
  async function community(ctx, town) {
    if (!town) return [];
    try {
      var r = await ctx.api("/api/places/community?town=" + encodeURIComponent(town) + "&country=" + ctx.country);
      return (r || []).filter(function (p) { return typeof p.lat === "number" && typeof p.lng === "number"; }).map(function (p) { return Object.assign({}, p, { _src: "community" }); });
    } catch (e) { return []; }
  }

  // ---------- rendering ----------
  function pinIcon(p) {
    var cls = "nbn-pin" + (p.halal_status === "certified" ? " cert" : "") + (p._src === "community" ? " comm" : "");
    return window.L.divIcon({ className: "", html: '<div class="' + cls + '">' + (ICON[p.category] || "📍") + "</div>", iconSize: [30, 30], iconAnchor: [15, 15], popupAnchor: [0, -14] });
  }
  function halalBadge(ctx, p) {
    var L = ctx.L;
    if (p.halal_status === "certified") return '<span class="badge b-cert">✔ ' + L("Halal bersijil", "Halal certified") + "</span>";
    if (p.halal_status === "muslim-owned") return '<span class="badge b-check">' + L("Pemilik Muslim (tiada sijil dilihat)", "Muslim-owned (no certificate seen)") + "</span>";
    if (p.halal_status === "listed") return '<span class="badge b-check">' + L("Tersenarai halal (panduan) — semak logo", "Listed halal (guide) — check logo") + "</span>";
    if (p.halal_status === "non-halal" || p.category === "restaurant") return '<span class="badge">' + L("Bukan halal", "Non-halal") + "</span>";
    if (p.category === "halal_restaurant" || p.category === "cafe") return '<span class="badge b-check">' + L("Status halal: semak dahulu", "Halal status: check first") + "</span>";
    return "";
  }
  function popupHtml(ctx, p) {
    var L = ctx.L, esc = ctx.esc;
    var note = L(p.description_ms || p.note_ms || p.why_ms || p.note || "", p.description_en || p.note_en || p.why_en || p.note || "");
    var q = p.google_maps_search_query || p.agoda_search_query || (p.name + " " + (p.town || ""));
    return "<b>" + esc(p.name) + "</b><div class='small muted'>" + (ICON[p.category] || "📍") + " " + esc(p.town || "") + (p.area_address || p.area ? " · " + esc(p.area_address || p.area) : "") + "</div>" +
      "<div style='margin:4px 0'>" + halalBadge(ctx, p) + (p._src === "community" ? ' <span class="badge">' + L("Komuniti", "Community") + "</span>" : "") + "</div>" +
      (note ? "<p class='small' style='margin:4px 0'>" + esc(String(note).slice(0, 220)) + "</p>" : "") +
      "<p class='small muted' style='margin:2px 0'>" + L("Pin anggaran (OpenStreetMap). Sahkan di Google Maps.", "Approximate pin (OpenStreetMap). Confirm on Google Maps.") + "</p>" +
      "<div class='row'><a class='btn small' target='_blank' rel='noopener' href='" + esc(ctx.mapsUrl(q)) + "'>🗺 Google Maps</a>" +
      "<button class='btn small ghost' data-upd='" + esc(p.id || "") + "' data-town='" + esc(p.town || "") + "'>✏️ " + L("Kemas kini/Lapor", "Update/Report") + "</button></div>";
  }

  function visible() {
    return state.all.filter(function (p) { return p._g.some(function (g) { return state.on[g]; }); });
  }
  function redraw(ctx) {
    if (!map) return;
    var L = window.L, layer = state.layer; layer.clearLayers();
    var z = map.getZoom(), b = map.getBounds().pad(0.3), pts = visible().filter(function (p) { return b.contains([p.lat, p.lng]); });
    var cellPx = z >= 17 ? 0 : z >= 15 ? 34 : 56, buckets = {}, list = [];
    pts.forEach(function (p) {
      if (!cellPx) { list.push([p]); return; }
      var pt = map.project([p.lat, p.lng], z), k = Math.floor(pt.x / cellPx) + ":" + Math.floor(pt.y / cellPx);
      (buckets[k] = buckets[k] || []).push(p);
    });
    Object.keys(buckets).forEach(function (k) { list.push(buckets[k]); });
    list.slice(0, MAX_MARKERS).forEach(function (grp) {
      if (grp.length === 1) {
        var p = grp[0];
        L.marker([p.lat, p.lng], { icon: pinIcon(p), title: p.name }).bindPopup(function () { return popupHtml(ctx, p); }).addTo(layer);
      } else {
        var la = 0, ln = 0; grp.forEach(function (p) { la += p.lat; ln += p.lng; }); la /= grp.length; ln /= grp.length;
        var m = L.marker([la, ln], { icon: L.divIcon({ className: "", html: '<div class="nbn-cl">' + (grp.length > 999 ? "999+" : grp.length) + "</div>", iconSize: [38, 38], iconAnchor: [19, 19] }) });
        m.on("click", function () {
          var bb = L.latLngBounds(grp.map(function (p) { return [p.lat, p.lng]; }));
          if (bb.getNorthEast().equals(bb.getSouthWest()) || z >= 16) map.setView(bb.getCenter(), Math.min(18, z + 2)); else map.fitBounds(bb.pad(0.2));
        });
        m.addTo(layer);
      }
    });
    var info = document.getElementById("nbn-map-count");
    if (info) info.textContent = ctx.L(pts.length + " tempat di skrin", pts.length + " places on screen");
  }

  // ---------- unexplored grid ----------
  function drawUnexplored(ctx, town) {
    var L = window.L; state.grid.clearLayers();
    if (!town || typeof town.lat !== "number" || !state.showUnx) return;
    var dLat = CELL_KM / 111.32, dLng = CELL_KM / (111.32 * Math.cos(town.lat * Math.PI / 180)), n = Math.ceil(RADIUS_KM / CELL_KM);
    var known = state.all;
    var near = known.filter(function (p) { return km(p.lat, p.lng, town.lat, town.lng) <= RADIUS_KM + 3; });
    var shown = 0;
    for (var i = -n; i < n; i++) for (var j = -n; j < n; j++) {
      var s = town.lat + i * dLat, w = town.lng + j * dLng, cLat = s + dLat / 2, cLng = w + dLng / 2;
      if (km(cLat, cLng, town.lat, town.lng) > RADIUS_KM) continue;
      var inCell = 0, nearest = 99;
      near.forEach(function (p) {
        if (p.lat >= s && p.lat < s + dLat && p.lng >= w && p.lng < w + dLng) inCell++;
        var d = km(cLat, cLng, p.lat, p.lng); if (d < nearest) nearest = d;
      });
      if (inCell > 1) continue;
      // keep the hunt on land-ish ground: near the centre or near some known place (avoids open sea cells)
      if (km(cLat, cLng, town.lat, town.lng) > 3 && nearest > 3) continue;
      var few = inCell === 1;
      var r = L.rectangle([[s, w], [s + dLat, w + dLng]], { color: "#777", weight: 1, dashArray: "4 4", fillColor: "#999", fillOpacity: few ? 0.06 : 0.16, interactive: true });
      r.bindTooltip(few ? ctx.L("🔍 Sikit diterokai", "🔍 Barely explored") : "❓ " + ctx.L("Belum diterokai", "Unexplored"), { direction: "center", className: "nbn-unx", permanent: !few, opacity: 0.9 });
      r.on("click", function (e) { addHere(ctx, town, e.latlng); });
      r.addTo(state.grid); shown++;
    }
    var info = document.getElementById("nbn-unx-count");
    if (info) info.textContent = shown ? ctx.L("❓ " + shown + " petak belum diterokai — tekan satu untuk tambah tempat (+10 mata)", "❓ " + shown + " unexplored cells — tap one to add a place (+10 points)") : "";
  }

  function addHere(ctx, town, ll) {
    var L = ctx.L;
    if (!ctx.me) { ctx.toast(L("Log masuk untuk tambah tempat.", "Log in to add a place.")); return ctx.askLogin(); }
    var cats = [["halal_restaurant", L("Kedai makan — HALAL", "Food — HALAL")], ["restaurant", L("Kedai makan — BUKAN halal", "Food — NON-halal")], ["cafe", "Kafe / Cafe"],
      ["mosque", L("Masjid", "Mosque")], ["prayer_room", L("Surau / bilik solat", "Prayer room")], ["toilet", L("Tandas awam", "Public toilet")], ["family", L("Tempat kanak-kanak", "Kids / family")],
      ["attraction", L("Tarikan", "Attraction")], ["shopping", L("Beli-belah", "Shopping")], ["night_market", L("Pasar malam", "Night market")], ["money_changer", L("Pengurup wang", "Money changer")]];
    ctx.modal("<h2>❓ " + L("Tambah tempat di sini", "Add a place here") + "</h2><p class='small muted'>" + ctx.esc(town.name) + " · " + ll.lat.toFixed(5) + ", " + ll.lng.toFixed(5) + "</p>" +
      "<label>" + L("Nama kedai/tempat", "Shop/place name") + "</label><input id='mxn' maxlength='80'>" +
      "<label>" + L("Jenis", "Type") + "</label><select id='mxc'>" + cats.map(function (c) { return "<option value='" + c[0] + "'>" + c[1] + "</option>"; }).join("") + "</select>" +
      "<label>" + L("Foto tempat (wajib)", "Photo of the place (required)") + "</label><input type='file' accept='image/*' capture='environment' id='mxp'>" +
      "<label>" + L("Foto sijil halal (pilihan, +20)", "Halal certificate photo (optional, +20)") + "</label><input type='file' accept='image/*' capture='environment' id='mxcert'>" +
      "<label>" + L("Nota / alamat ringkas", "Note / short address") + "</label><input id='mxnote' maxlength='300'>" +
      "<label class='check'><input type='checkbox' id='mxgps'> " + L("Saya berada di tempat ini — guna lokasi saya (lebih tepat)", "I'm at this place — use my location (more exact)") + "</label>" +
      "<button class='btn' id='mxgo'>" + L("Hantar (+10 mata)", "Submit (+10 points)") + "</button>" +
      "<p class='small muted'>" + L("Halal ✔ hanya selepas sijil disemak. Hanya tempat sebenar — tiada mata untuk pendua.", "Halal ✔ only after the certificate is checked. Real places only — no points for duplicates.") + "</p>", function (m) {
      var go = m.querySelector("#mxgo");
      go.onclick = async function () {
        var name = m.querySelector("#mxn").value.trim(), f = m.querySelector("#mxp").files[0];
        if (!name || !f) return ctx.toast(L("Nama dan foto diperlukan.", "Name and photo required."));
        go.disabled = true;
        var send = async function (lat, lng) {
          try {
            var photo = await readImage(f, 1024, 0.7), cf = m.querySelector("#mxcert").files[0], cert = cf ? await readImage(cf, 1400, 0.8) : null, k = m.querySelector("#mxc").value;
            var r = await ctx.api("/api/places/add", { country: ctx.country, town: town.name, name: name, category: k, area_address: m.querySelector("#mxnote").value, note: m.querySelector("#mxnote").value,
              halal: k === "halal_restaurant" ? true : k === "restaurant" ? false : null, photo: photo, cert_photo: cert, lat: lat, lng: lng });
            ctx.closeModal(); ctx.toast("🎉 +" + ((r && r.points) || 0) + " " + L("mata! Kawasan baharu diterokai.", "points! New ground explored."));
            if (r && r.place && typeof r.place.lat === "number") { state.comm = (state.comm || []).concat([{ id: r.place.id, name: name, town: town.name, category: k, lat: r.place.lat, lng: r.place.lng, _src: "community", _g: groupsOf({ category: k }) }]); state.all = state.base.concat(state.comm); redraw(ctx); drawUnexplored(ctx, town); }
          } catch (e) { go.disabled = false; errMsg(ctx, e); }
        };
        if (m.querySelector("#mxgps").checked && navigator.geolocation) navigator.geolocation.getCurrentPosition(function (p) { send(p.coords.latitude, p.coords.longitude); }, function () { send(ll.lat, ll.lng); }, { timeout: 8000, maximumAge: 60000 });
        else send(ll.lat, ll.lng);
      };
    });
  }

  function updateForm(ctx, id, town) {
    var L = ctx.L;
    if (!ctx.me) return ctx.askLogin();
    ctx.modal("<h2>✏️ " + L("Kemas kini / Lapor", "Update / Report") + "</h2><p class='small muted'>" + L("Tutup? Pindah? Pin salah tempat? Status halal berubah? Beritahu kami.", "Closed? Moved? Pin in the wrong spot? Halal status changed? Tell us.") + "</p>" +
      "<textarea id='mun' maxlength='300' placeholder='" + L("cth: kedai dah pindah ke seberang jalan", "e.g. shop moved across the road") + "'></textarea><button class='btn' id='mugo'>" + L("Hantar (+5 mata)", "Send (+5 points)") + "</button>", function (m) {
      m.querySelector("#mugo").onclick = async function () {
        var note = m.querySelector("#mun").value.trim(); if (!note) return ctx.toast(L("Sila isi nota.", "Please write a note."));
        try { var r = await ctx.api("/api/places/update", { country: ctx.country, place_id: id, town: town, note: note }); ctx.closeModal(); ctx.toast("+" + ((r && r.points) || 0) + " " + L("mata. Terima kasih!", "points. Thanks!")); }
        catch (e) { errMsg(ctx, e); }
      };
    });
  }

  // ---------- near me ----------
  function nearMe(ctx, box) {
    var L = ctx.L;
    if (!navigator.geolocation) return ctx.toast(L("Peranti ini tiada GPS.", "This device has no location."));
    box.innerHTML = "<p class='small muted'>" + L("Mencari lokasi anda… (lokasi tidak disimpan)", "Finding you… (location is not stored)") + "</p>";
    navigator.geolocation.getCurrentPosition(function (pos) {
      var la = pos.coords.latitude, ln = pos.coords.longitude;
      if (window.NBN_NEAR) NBN_NEAR.find(la, ln).then(function (t) { if (t && t.c !== ctx.country) NBN_NEAR.go(t, "map", true); }); // the phone is in another country: open that map
      if (state.meMarker) state.meMarker.remove();
      state.meMarker = window.L.marker([la, ln], { icon: window.L.divIcon({ className: "", html: '<div class="nbn-me"></div>', iconSize: [16, 16], iconAnchor: [8, 8] }), zIndexOffset: 1000 }).addTo(map);
      map.setView([la, ln], 15);
      var pool = state.all.map(function (p) { return { p: p, d: km(la, ln, p.lat, p.lng) }; }).filter(function (x) { return x.d <= 25; }).sort(function (a, b) { return a.d - b.d; });
      function top(fn) { return pool.filter(function (x) { return fn(x.p); }).slice(0, 5); }
      var sets = [["🍛 " + L("Makanan halal", "Halal food"), top(function (p) { return p.category === "halal_restaurant"; })],
        ["🕌 " + L("Masjid / surau", "Mosques / prayer rooms"), top(function (p) { return p.category === "mosque" || p.category === "prayer_room"; })],
        ["🚻 " + L("Tandas (jika diketahui)", "Toilets (if known)"), top(isToilet)]];
      state.nearList = [];
      box.innerHTML = "<div class='card nbn-near'>" + sets.map(function (s) {
        return "<b>" + s[0] + "</b>" + (s[1].length ? "<ul>" + s[1].map(function (x) { state.nearList.push(x.p); return "<li><a href='#map' data-near='" + (state.nearList.length - 1) + "'>" + ctx.esc(x.p.name) + "</a> <span class='small muted'>" + fmtKm(x.d) + "</span></li>"; }).join("") + "</ul>"
          : "<p class='small muted'>" + L("Tiada data dalam 25 km lagi. Tambah satu bila jumpa!", "No data within 25 km yet. Add one when you find it!") + "</p>");
      }).join("") + "<p class='small muted'>" + L("Jarak garis lurus. Lokasi anda tidak disimpan atau dihantar.", "Straight-line distance. Your location is not stored or sent.") + "</p></div>";
      box.querySelectorAll("[data-near]").forEach(function (a) { a.onclick = function (e) { e.preventDefault(); var p = state.nearList[+a.dataset.near]; map.setView([p.lat, p.lng], 17); window.L.popup().setLatLng([p.lat, p.lng]).setContent(popupHtml(ctx, p)).openOn(map); }; });
    }, function () { box.innerHTML = "<p class='small muted'>" + L("Lokasi tidak dibenarkan. Pilih bandar di atas.", "Location not allowed. Pick a town above.") + "</p>"; }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
  }

  // ---------- view ----------
  async function view(el, ctx) {
    var L = ctx.L, esc = ctx.esc;
    injectCss();
    if (map) { try { map.remove(); } catch (e) {} map = null; }
    var saved = ctx.store && ctx.store.get ? ctx.store.get("map_on", null) : null;
    state = { on: {}, showUnx: true, comm: [] };
    GROUPS.forEach(function (g) { state.on[g[0]] = saved ? saved.indexOf(g[0]) >= 0 : g[0] !== "other" && g[0] !== "hotel"; });
    var towns = (ctx.towns || []).filter(function (t) { return typeof t.lat === "number"; });
    var cur = ctx.town && towns.find(function (t) { return t.name === ctx.town; }) ? ctx.town : "";
    el.innerHTML = "<h2>🗺 " + L("Peta", "Map") + "</h2>" +
      "<div class='nbn-maptools'><select id='mtown'><option value=''>🌏 " + L("Semua bandar", "All towns") + "</option>" + towns.map(function (t) { return "<option " + (t.name === cur ? "selected" : "") + ">" + esc(t.name) + "</option>"; }).join("") + "</select>" +
      "<button class='btn small' id='mnear'>📍 " + L("Dekat saya", "Near me") + "</button><button class='btn small' id='munx'>❓ " + L("Zon diterokai", "Explore zones") + "</button></div>" +
      "<div class='pills'>" + GROUPS.map(function (g) { return "<button class='pill " + (state.on[g[0]] ? "on" : "") + "' data-g='" + g[0] + "'>" + g[1] + " " + L(g[2], g[3]) + "</button>"; }).join("") + "</div>" +
      "<div id='nbnmap' class='nbnmap'><p class='muted' style='padding:16px'>" + L("Memuatkan peta…", "Loading map…") + "</p></div>" +
      "<p class='small muted' style='margin:4px 0'><span id='nbn-map-count'></span> · <span id='nbn-cov'></span></p><p class='small' id='nbn-unx-count'></p><div id='mnearbox'></div>";
    try { await loadLeaflet(); } catch (e) { el.querySelector("#nbnmap").innerHTML = "<p class='muted' style='padding:16px'>" + L("Peta gagal dimuat. Semak internet.", "Map failed to load. Check your connection.") + "</p>"; return; }
    var Lf = window.L, box = el.querySelector("#nbnmap"); box.innerHTML = "";
    map = Lf.map(box, { zoomControl: true, preferCanvas: true });
    Lf.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors' }).addTo(map);
    state.layer = Lf.layerGroup().addTo(map); state.grid = Lf.layerGroup().addTo(map);
    state.base = (await gather(ctx)).map(function (p) { p._g = groupsOf(p); return p; });
    state.all = state.base;
    var cov = el.querySelector("#nbn-cov");
    if (cov) cov.textContent = L(state.withGeo + "/" + state.total + " tempat ada pin; selebihnya guna pautan Google Maps dalam senarai", state.withGeo + "/" + state.total + " places pinned; for the rest use the Google Maps links in lists");
    function overview() {
      var pts = towns.map(function (t) { return [t.lat, t.lng]; });
      if (pts.length) map.fitBounds(Lf.latLngBounds(pts).pad(0.1)); else map.setView([4, 105], 5);
    }
    async function goTown(name) {
      var t = towns.find(function (x) { return x.name === name; });
      if (!t) { state.grid.clearLayers(); var u = el.querySelector("#nbn-unx-count"); if (u) u.textContent = L("Pilih bandar untuk lihat zon belum diterokai.", "Pick a town to see unexplored zones."); overview(); return; }
      map.setView([t.lat, t.lng], 13);
      state.comm = await community(ctx, t.name);
      var ids = {}; state.base.forEach(function (p) { if (p.id) ids[p.id] = 1; });
      state.comm = state.comm.filter(function (p) { return !ids[p.id]; }).map(function (p) { p._g = groupsOf(p); return p; });
      state.all = state.base.concat(state.comm); redraw(ctx); drawUnexplored(ctx, t);
    }
    function zcls() { box.classList.toggle("zlo", map.getZoom() < 14); }
    map.on("zoomend", zcls);
    map.on("moveend", function () { redraw(ctx); });
    map.on("popupopen", function (e) {
      var b = e.popup.getElement() && e.popup.getElement().querySelector("[data-upd]");
      if (b) b.onclick = function () { updateForm(ctx, b.dataset.upd, b.dataset.town); };
    });
    el.querySelector("#mtown").onchange = function (e) { var v = e.target.value; if (v && ctx.setTown) ctx.setTown(v); goTown(v); };
    el.querySelector("#mnear").onclick = function () { nearMe(ctx, el.querySelector("#mnearbox")); };
    try { if (sessionStorage.getItem("nbn_near")) { sessionStorage.removeItem("nbn_near"); setTimeout(function () { var b = el.querySelector("#mnear"); if (b) b.click(); }, 300); } } catch (e) {}
    el.querySelector("#munx").onclick = function (e) {
      state.showUnx = !state.showUnx; e.currentTarget.classList.toggle("ghost", !state.showUnx);
      var t = towns.find(function (x) { return x.name === el.querySelector("#mtown").value; });
      drawUnexplored(ctx, t); if (!state.showUnx) { var u = el.querySelector("#nbn-unx-count"); if (u) u.textContent = ""; }
    };
    el.querySelectorAll("[data-g]").forEach(function (b) {
      b.onclick = function () {
        var g = b.dataset.g; state.on[g] = !state.on[g]; b.classList.toggle("on", state.on[g]);
        if (ctx.store && ctx.store.set) ctx.store.set("map_on", Object.keys(state.on).filter(function (k) { return state.on[k]; }));
        redraw(ctx);
      };
    });
    if (cur) await goTown(cur); else { overview(); goTown(""); }
    zcls();
    setTimeout(function () { if (map) map.invalidateSize(); }, 200);
  }

  NBN_FX.map = {
    views: { map: view },
    _debug: function () { return { map: map, state: state }; },
    tiles: [{ hash: "map", icon: "🗺", ms: "Peta", en: "Map", sub_ms: "Halal, masjid & zon belum diterokai", sub_en: "Halal, mosques & unexplored zones" }]
  };
})();
