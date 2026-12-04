/* NBN Travel — shared plan helpers for TH (app.js), ID (id.js) and MY (my.js).
 *  - Manual itinerary editing after a plan is shown: per-day "+ Tambah aktiviti", per-item ✕ / ↑ / ↓, "+ Tambah hari".
 *    Pure client side: the app passes a save(plan) callback that stores the plan and re-renders. No server call.
 *  - gmaps(): Google Maps search by place name + town first (so reviews & photos show), lat/lng only as fallback.
 *  - transportLine(): small "🚕 Grab ±10 min" line before an item when it.transport is set.
 *  - peopleSelect(): "Berapa orang" (adults, children); the value stays free text for /api/plan "people".
 * Exposed as window.NBN_PLANEDIT (not inside NBN_FX, so wire.js loops don't touch it).
 */
(function () {
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  function gmaps(name, town, lat, lng) {
    var q = [name, town].filter(Boolean).join(" ").trim();
    if (q) return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);
    if (lat != null && lng != null && lat !== "" && lng !== "") return "https://www.google.com/maps/search/?api=1&query=" + lat + "," + lng;
    return "https://www.google.com/maps";
  }
  function gmapsLink(L, name, town, lat, lng, cls) {
    return '<a class="' + (cls || "small") + '" target="_blank" rel="noopener" href="' + esc(gmaps(name, town, lat, lng)) + '">🗺 ' + L("Google: peta, review & gambar", "Google: map, reviews & photos") + "</a>";
  }
  function transportLine(it) {
    return it && typeof it.transport === "string" && it.transport.trim() ? '<div class="pe-tr"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-2px"><path d="M4 16v-4l2-5h12l2 5v4zM4 12h16M6 16v2M18 16v2"/></svg> ' + esc(it.transport.trim()) + "</div>" : "";
  }
  function itemTools(L, di, ii, n) {
    return '<span class="pe-tools">' +
      (ii > 0 ? '<button type="button" data-pe="up" data-d="' + di + '" data-i="' + ii + '" title="' + L("Naik", "Move up") + '" aria-label="' + L("Naik", "Move up") + '">↑</button>' : "") +
      (ii < n - 1 ? '<button type="button" data-pe="down" data-d="' + di + '" data-i="' + ii + '" title="' + L("Turun", "Move down") + '" aria-label="' + L("Turun", "Move down") + '">↓</button>' : "") +
      '<button type="button" data-pe="del" data-d="' + di + '" data-i="' + ii + '" title="' + L("Buang", "Remove") + '" aria-label="' + L("Buang", "Remove") + '">✕</button></span>';
  }
  function dayAdd(L, di) { return '<button type="button" class="btn small ghost" data-pe="add" data-d="' + di + '" style="margin-top:4px">＋ ' + L("Tambah aktiviti", "Add activity") + "</button>"; }
  function addDay(L) { return '<button type="button" class="btn small ghost" data-pe="addday">＋ ' + L("Tambah hari", "Add day") + "</button>"; }

  // "Berapa orang": adults and children in two small number boxes; a hidden field keeps the text ("2 dewasa + 1 anak") that /api/plan reads
  function peopleText(L, a, c) { return a + " " + L("dewasa", a > 1 ? "adults" : "adult") + (c ? " + " + c + " " + L("anak", c > 1 ? "children" : "child") : ""); }
  function peopleSelect(L, id, selected) {
    var m = /^(\d+) \D+?(?:\+ (\d+) .*)?$/.exec(selected || ""), a = m ? +m[1] : 2, c = m && m[2] ? +m[2] : 0;
    var box = function (k, v, name) {
      var b = function (d, n, p) { return '<button type="button" data-pq="' + d + '" aria-label="' + n + " " + name + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + p + '"/></svg></button>'; };
      return "<span>" + name + '</span><span class="num"><input type="text" inputmode="numeric" maxlength="2" data-pk="' + k + '" value="' + v + '" aria-label="' + name + '"><span>' + b(1, L("Tambah", "More"), "m6 15 6-6 6 6") + b(-1, L("Kurang", "Fewer"), "m6 9 6 6 6-6") + "</span></span>";
    };
    peopleL = L;
    return '<div class="ppl"><input type="hidden" id="' + id + '" value="' + peopleText(L, a, c) + '">' + box("a", a, L("Dewasa", "Adults")) + box("c", c, L("Kanak-kanak", "Children")) + "</div>";
  }
  var peopleL;
  function pplSet(inp, v) {
    var w = inp.closest(".ppl"), kid = inp.dataset.pk === "c"; v = parseInt(v, 10);
    inp.value = Math.min(50, Math.max(kid ? 0 : 1, isNaN(v) ? (kid ? 0 : 1) : v));
    w.querySelector("[type=hidden]").value = peopleText(peopleL, +w.querySelector('[data-pk="a"]').value, +w.querySelector('[data-pk="c"]').value);
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-pq]"); if (!b) return;
    var inp = b.closest(".num").querySelector("input"); pplSet(inp, +inp.value + +b.dataset.pq);
  });
  document.addEventListener("change", function (e) { if (e.target.dataset && e.target.dataset.pk) pplSet(e.target, e.target.value); });

  // box: element whose content renderPlan writes. getPlan(): current plan. save(plan): store + re-render.
  function bind(box, ctx, getPlan, save) {
    box.__pe = { ctx: ctx, getPlan: getPlan, save: save };
    if (box.__peBound) return; box.__peBound = true;
    box.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-pe]"); if (!b || !box.contains(b) || !box.__pe) return;
      var o = box.__pe, L = o.ctx.L, p = o.getPlan(); if (!p) return;
      p.days = p.days || [];
      var di = +b.dataset.d, ii = +b.dataset.i, act = b.dataset.pe, day = p.days[di];
      if (act === "addday") {
        var n = p.days.reduce(function (m, d) { return Math.max(m, +d.day || 0); }, 0) + 1;
        p.days.push({ day: n, title: "", items: [] }); p.edited = true; return o.save(p);
      }
      if (!day) return; day.items = day.items || [];
      if (act === "del") { day.items.splice(ii, 1); p.edited = true; return o.save(p); }
      if (act === "up" && ii > 0) { var t = day.items[ii - 1]; day.items[ii - 1] = day.items[ii]; day.items[ii] = t; p.edited = true; return o.save(p); }
      if (act === "down" && ii < day.items.length - 1) { var t2 = day.items[ii + 1]; day.items[ii + 1] = day.items[ii]; day.items[ii] = t2; p.edited = true; return o.save(p); }
      if (act === "add") {
        o.ctx.modal("<h2>＋ " + L("Tambah aktiviti", "Add activity") + " · " + L("Hari ", "Day ") + esc(day.day || di + 1) + "</h2>" +
          '<div class="row"><div style="flex:1"><label>' + L("Masa", "Time") + '</label><input id="peT" maxlength="20" placeholder="' + L("cth: 10:00 / Petang", "e.g. 10:00 / Afternoon") + '"></div>' +
          '<div style="flex:2"><label>' + L("Aktiviti / tempat", "Activity / place") + '</label><input id="peN" maxlength="120" placeholder="' + L("cth: Makan tengah hari di Pasar Kim Yong", "e.g. Lunch at Kim Yong Market") + '"></div></div>' +
          "<label>" + L("Nota (pilihan)", "Note (optional)") + '</label><input id="peX" maxlength="200">' +
          "<label>" + L("Cara ke sana (pilihan)", "Getting there (optional)") + '</label><input id="peR" maxlength="60" list="peRl" placeholder="' + L("cth: Grab ±10 min", "e.g. Grab ±10 min") + '">' +
          '<datalist id="peRl">' + ["Grab ±10 min", "tuk-tuk", L("jalan kaki 5 min", "walk 5 min"), L("kereta api", "train"), L("kereta", "car"), "bas"].map(function (x) { return '<option value="' + esc(x) + '">'; }).join("") + "</datalist>" +
          '<button class="btn" id="peGo" style="margin-top:10px">' + L("Simpan", "Save") + "</button>", function (m) {
          m.querySelector("#peN").focus();
          m.querySelector("#peGo").onclick = function () {
            var title = m.querySelector("#peN").value.trim(); if (!title) { o.ctx.toast(L("Tulis aktiviti dulu.", "Write the activity first.")); return; }
            var it = { time: m.querySelector("#peT").value.trim(), title: title, note: m.querySelector("#peX").value.trim(), manual: true };
            var tr = m.querySelector("#peR").value.trim(); if (tr) it.transport = tr;
            var cur = o.getPlan(); var d2 = cur && cur.days && cur.days[di]; if (!d2) return;
            (d2.items = d2.items || []).push(it); cur.edited = true; o.ctx.closeModal(); o.save(cur);
          };
        });
      }
    });
  }

  window.NBN_PLANEDIT = { gmaps: gmaps, gmapsLink: gmapsLink, transportLine: transportLine, itemTools: itemTools, dayAdd: dayAdd, addDay: addDay, peopleSelect: peopleSelect, bind: bind };
})();

/* Prayer times card: the sun (or moon) sits on an arc at the town's current time, next prayer highlighted. Times come from each app's prayerTimes(). 3 Dec 2026 */
(function () {
  "use strict";
  function e(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function min(t) { var a = t.split(":"); return +a[0] * 60 + +a[1]; }
  var MOON = '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>';
  var HALF = '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M4.5 11.5l1.4 1.2M19.5 11.5l-1.4 1.2"/>';
  var IC = {
    Subuh: MOON + '<path d="M18 4v4M16 6h4"/>',
    Syuruk: HALF + '<path d="M12 9V3M9.5 5.500 12 3l2.500 2.500"/>',
    Zohor: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400"/>',
    Asar: '<circle cx="12" cy="14" r="4"/><path d="M12 6v1.500M4 14h1.500M18.500 14H20M6.300 8.300l1.100 1.100M17.700 8.300l-1.100 1.100M4 21h16"/>',
    Maghrib: HALF + '<path d="M12 3v6M9.500 6.500 12 9l2.500-2.500"/>',
    Isyak: MOON
  };
  function html(L, title, place, p, tz) {
    var d = new Date(), now = (d.getUTCHours() * 60 + d.getUTCMinutes() + tz * 60) % 1440;
    var ks = Object.keys(p), next = ks.filter(function (k) { return k !== "Syuruk" && min(p[k]) > now; })[0] || "Subuh";
    var up = min(p.Syuruk), dn = min(p.Maghrib), day = now >= up && now < dn;
    var f = day ? (now - up) / (dn - up) : ((now - dn + 1440) % 1440) / (1440 - dn + up);
    var x = (60 - 48 * Math.cos(Math.PI * f)).toFixed(1), y = (52 - 38 * Math.sin(Math.PI * f)).toFixed(1);
    var left = (min(p[next]) - now + 1440) % 1440, h = Math.floor(left / 60), m = left % 60;
    var rays = ""; for (var i = 0; i < 8; i++) rays += '<path d="M0-10.500V-13" transform="rotate(' + i * 45 + ')"/>';
    var orb = day ? '<circle r="7.500" fill="#FFD45A"/><g stroke="#FFD45A" stroke-width="2" stroke-linecap="round">' + rays + "</g>"
      : '<circle r="11" fill="#142549"/><path d="M5 2.200A5.800 5.800 0 0 1-2.200-5 5.800 5.800 0 1 0 5 2.200z" fill="#FFD45A"/>';
    return '<div class="pt-top"><div><small>' + e(title) + " · " + e(place) + "</small><b>" + e(next) + " " + e(p[next]) + "</b><span>" +
      L((h ? h + " jam " : "") + m + " minit lagi", "in " + (h ? h + " h " : "") + m + " min") + "</span></div>" +
      '<svg class="pt-arc" viewBox="0 0 120 66" aria-hidden="true"><path d="M12 52A48 38 0 0 1 108 52" fill="none" stroke="#C3C9D6" stroke-width="1.500" stroke-dasharray="3 4"/><path d="M2 52h116" stroke="#E3E6EE" stroke-width="1.500"/><g transform="translate(' + x + " " + y + ')">' + orb + "</g></svg></div>" +
      '<div class="pt-g">' + ks.map(function (k) {
        return '<div' + (k === next ? ' class="on" aria-current="true"' : "") + '><small>' + e(k) + '</small><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[k] || "") + "</svg><b>" + e(p[k]) + "</b></div>";
      }).join("") + "</div>";
  }
  window.NBN_PRAY = { html: html };
})();
