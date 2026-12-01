/* NBN Travel — shared plan helpers for TH (app.js), ID (id.js) and MY (my.js).
 *  - Manual itinerary editing after a plan is shown: per-day "+ Tambah aktiviti", per-item ✕ / ↑ / ↓, "+ Tambah hari".
 *    Pure client side: the app passes a save(plan) callback that stores the plan and re-renders. No server call.
 *  - gmaps(): Google Maps search by place name + town first (so reviews & photos show), lat/lng only as fallback.
 *  - transportLine(): small "🚕 Grab ±10 min" line before an item when it.transport is set.
 *  - peopleSelect(): "Berapa orang" dropdown; the value stays free text for /api/plan "people".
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
    return it && typeof it.transport === "string" && it.transport.trim() ? '<div class="pe-tr">🚕 ' + esc(it.transport.trim()) + "</div>" : "";
  }
  function itemTools(L, di, ii, n) {
    return '<span class="pe-tools">' +
      (ii > 0 ? '<button type="button" data-pe="up" data-d="' + di + '" data-i="' + ii + '" title="' + L("Naik", "Move up") + '" aria-label="' + L("Naik", "Move up") + '">↑</button>' : "") +
      (ii < n - 1 ? '<button type="button" data-pe="down" data-d="' + di + '" data-i="' + ii + '" title="' + L("Turun", "Move down") + '" aria-label="' + L("Turun", "Move down") + '">↓</button>' : "") +
      '<button type="button" data-pe="del" data-d="' + di + '" data-i="' + ii + '" title="' + L("Buang", "Remove") + '" aria-label="' + L("Buang", "Remove") + '">✕</button></span>';
  }
  function dayAdd(L, di) { return '<button type="button" class="btn small ghost" data-pe="add" data-d="' + di + '" style="margin-top:4px">＋ ' + L("Tambah aktiviti", "Add activity") + "</button>"; }
  function addDay(L) { return '<button type="button" class="btn small ghost" data-pe="addday">＋ ' + L("Tambah hari", "Add day") + "</button>"; }

  function people(L) {
    return [L("1 orang", "1 person"), L("2 dewasa", "2 adults"), L("2 dewasa + 1 anak", "2 adults + 1 child"), L("2 dewasa + 2 anak", "2 adults + 2 children"),
      L("2 dewasa + 3 anak", "2 adults + 3 children"), L("Keluarga besar (6+)", "Big family (6+)"), L("Kumpulan kawan (3–5)", "Group of friends (3–5)")];
  }
  function peopleSelect(L, id, selected) {
    var opts = people(L), sel = opts.indexOf(selected) >= 0 ? selected : opts[1];
    return '<select id="' + id + '">' + opts.map(function (o) { return "<option" + (o === sel ? " selected" : "") + ">" + esc(o) + "</option>"; }).join("") + "</select>";
  }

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

  window.NBN_PLANEDIT = { gmaps: gmaps, gmapsLink: gmapsLink, transportLine: transportLine, itemTools: itemTools, dayAdd: dayAdd, addDay: addDay, people: people, peopleSelect: peopleSelect, bind: bind };
})();
