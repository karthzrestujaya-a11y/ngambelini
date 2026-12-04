/* NBN Travel — shared/seasonal.js  (TH / ID / MY)
 * What it does
 *   #challenges  Monthly + holiday missions that earn hunter points (server-side progress, capped).
 *   #ramadan     Ramadan / Raya mode: imsak (Subuh − 10 min) & iftar (Maghrib) for the current town, 7-day
 *                timetable, Bazar Ramadan tips (+ bazaar events from data), sahur-friendly food (ONLY places whose
 *                hours in our data say 24h / closes after 1am), Raya travel-jam warnings. Auto on during the season;
 *                home-page toggle (store key "ramadan_mode": auto|off).
 *   #alerts      Weather & flood alerts for the selected town (official where a CORS-friendly feed exists).
 *   #jumaat      Friday-prayer finder: mosques of the town from ctx.places (+ community mosques), Zohor time,
 *                Google Maps link, arrive 30 min early, khutbah-language note; Friday check-in for the challenge.
 *   NBN_FX.seasonal.alertBanner(ctx) -> Promise<html>  short banner for the home page ("" when nothing to warn).
 * /api paths (SQL public.travel_api_seasonal in supabase/travel_seasonal.sql)
 *   GET  /api/challenges/list?country=XX   (public; adds progress/claimed when logged in)
 *   POST /api/challenges/progress {country}, POST /api/challenges/claim {id, town, country}
 *   POST /api/checkin/jumaat {place_id, name, town, country, tz}
 * External feeds (tested from shell 1 Dec 2026, all send Access-Control-Allow-Origin: *)
 *   MY  https://api.data.gov.my/weather/warning/   (MetMalaysia warnings; trailing slash avoids a 301)
 *   MY  https://api.data.gov.my/flood-warning/?filter=STATE@state  (JPS stations; feed was stale (Feb 2024) when
 *       tested, so it is only shown when updated in the last 24 h, else we link to publicinfobanjir.water.gov.my)
 *   ID  https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json  (latest quake; BMKG nowcast RSS has no CORS -> link only)
 *   TH  TMD warning feeds have no CORS for us -> link only; Open-Meteo thresholds instead.
 *   ALL https://api.open-meteo.com  3-day forecast: heavy rain >= 50 mm/day, very heavy >= 100, gusts >= 60 km/h.
 * Data files used via ctx.load: TH "events", ID "events", MY "calendar" (Ramadan bazaars / Raya peaks).
 * Prayer times: same MWL-style formula as app.js / id.js / my.js (Fajr 20°, Isha 18°, Asr Shafi'i) — approximate.
 */
(function () {
  window.NBN_FX = window.NBN_FX || {};

  // ---------- constants ----------
  // Approximate (moon sighting). Ramadan 1448H ≈ 8 Feb – 9 Mar 2027, Aidilfitri ≈ 10 Mar 2027.
  const RAMADAN = { start: "2027-02-08", end: "2027-03-09", raya: "2027-03-10", hijri: "1448H", approx: true };
  const WITA = ["Bali", "Lombok", "Makassar", "Labuan Bajo (Komodo)"]; // UTC+8 in Indonesia; rest of our ID towns are WIB (UTC+7)
  const tzOf = (country, town) => country === "TH" ? { off: 7, iana: "Asia/Bangkok" }
    : country === "ID" ? (WITA.includes(town) ? { off: 8, iana: "Asia/Makassar" } : { off: 7, iana: "Asia/Jakarta" })
    : { off: 8, iana: "Asia/Kuala_Lumpur" };
  const CACHE = new Map(); // url -> {t, v}
  const TTL = 20 * 60 * 1000;

  // ---------- small helpers ----------
  const lnow = (off) => new Date(Date.now() + off * 3600e3);          // read with getUTC*
  const ymd = (d) => d.toISOString().slice(0, 10);
  const addDays = (iso, n) => { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return ymd(d); };
  const dayDiff = (a, b) => Math.round((new Date(a + "T00:00:00Z") - new Date(b + "T00:00:00Z")) / 864e5);
  const addMin = (hhmm, m) => { const [h, mi] = hhmm.split(":").map(Number); const t = (((h * 60 + mi + m) % 1440) + 1440) % 1440; return String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0"); };
  const fmtDate = (ctx, iso) => { const d = new Date(iso + "T00:00:00Z"); return d.toLocaleDateString((window.NBN_LOCALE ? window.NBN_LOCALE() : "en-GB"), { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }); };
  const townObj = (ctx) => (ctx.towns || []).find((t) => t.name === ctx.town || t.town === ctx.town) || null;
  const inTown = (ctx, p) => (p.town || "") === ctx.town;
  const mapsLink = (ctx, p) => ctx.mapsUrl ? ctx.mapsUrl(p.google_maps_search_query || (p.name + " " + (p.town || ctx.town))) : "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(p.name + " " + (p.town || ctx.town));
  async function getJSON(url, ttl) {
    const c = CACHE.get(url); if (c && Date.now() - c.t < (ttl || TTL)) return c.v;
    const ctl = typeof AbortController !== "undefined" ? new AbortController() : null; const to = ctl && setTimeout(() => ctl.abort(), 9000);
    const once = async () => { const r = await fetch(url, ctl ? { signal: ctl.signal } : {}); if (!r.ok) throw new Error("http " + r.status); return r.json(); };
    try { let v; try { v = await once(); } catch (e) { if (ctl && ctl.signal.aborted) throw e; v = await once(); } CACHE.set(url, { t: Date.now(), v }); return v; } // one retry
    finally { to && clearTimeout(to); }
  }
  async function call(ctx, path, data) {
    if (ctx.api) return ctx.api("/api/" + path, data);
    const r = await fetch("/api/" + path, { method: data ? "POST" : "GET", headers: { "Content-Type": "application/json" }, body: data ? JSON.stringify(data) : undefined });
    let j = null; try { j = await r.json(); } catch (e) {}
    if (!r.ok) { const e = new Error((j && j.error) || "error"); e.status = r.status; e.data = j; throw e; }
    return j;
  }

  // ---------- prayer times (copied logic of prayerTimes() in app.js / id.js / my.js; takes the town's local Y/M/D) ----------
  function prayerTimes(y, m0, d, lat, lng, tz, c) { // c: country. Margins follow the official timetables (JAKIM, Chularatchamontri, Kemenag; checked 4 Dec 2026)
    const d2r = Math.PI / 180, r2d = 180 / Math.PI;
    const jd = (Date.UTC(y, m0, d) / 86400000) + 2440587.5 - lng / 360;
    const D = jd - 2451545.0; const g = (357.529 + 0.98560028 * D) % 360; const q = (280.459 + 0.98564736 * D) % 360;
    const Lm = (q + 1.915 * Math.sin(g * d2r) + 0.020 * Math.sin(2 * g * d2r)) % 360; const e = 23.439 - 0.00000036 * D;
    const RA = Math.atan2(Math.cos(e * d2r) * Math.sin(Lm * d2r), Math.cos(Lm * d2r)) * r2d / 15; const decl = Math.asin(Math.sin(e * d2r) * Math.sin(Lm * d2r)) * r2d;
    const EqT = q / 15 - ((RA + 24) % 24); const noon = 12 + tz - lng / 15 - EqT; const fix = (h) => ((h % 24) + 24) % 24;
    const T = (angle) => Math.acos((-Math.sin(angle * d2r) - Math.sin(lat * d2r) * Math.sin(decl * d2r)) / (Math.cos(lat * d2r) * Math.cos(decl * d2r))) * r2d / 15;
    const asrA = -Math.atan(1 / (1 + Math.tan(Math.abs(lat - decl) * d2r))) * r2d;
    const fmt = (h) => { h = fix(h); const m = Math.round(h * 60); return String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
    const a = { MY: [3, 3, 2, 3, 2], ID: [3, 4, 3, 4, 3] }[c] || [2, 2, 2, 2, 2], high = c === "ID" && ([[-6.9, 107.6], [-0.3, 100.4]].some((h) => Math.abs(h[0] - lat) < 0.4 && Math.abs(h[1] - lng) < 0.4) ? 4 : 0); // highland towns see the sunset later
    return { Subuh: fmt(noon - T(c === "MY" ? 18 : 20) + a[0] / 60), Syuruk: fmt(noon - T(0.833)), Zohor: fmt(noon + a[1] / 60), Asar: fmt(noon + T(asrA) + a[2] / 60), Maghrib: fmt(noon + T(0.833) + (a[3] + (high || 0)) / 60), Isyak: fmt(noon + T(18) + a[4] / 60) };
  }
  const timesFor = (ctx, iso) => { const t = townObj(ctx); if (!t || t.lat == null) return null; const [y, m, d] = iso.split("-").map(Number); return prayerTimes(y, m - 1, d, +t.lat, +t.lng, tzOf(ctx.country, ctx.town).off, ctx.country); };
  const officialTimes = (ctx) => ctx.L(
    ctx.country === "MY" ? "Waktu anggaran — rujuk e-Solat JAKIM / jabatan agama negeri." : ctx.country === "ID" ? "Waktu anggaran — rujuk jadual Kemenag / masjid tempatan." : "Waktu anggaran — rujuk masjid tempatan / Pejabat Chularatchamontri.",
    ctx.country === "MY" ? "Approximate — check JAKIM e-Solat / state religious office." : ctx.country === "ID" ? "Approximate — check Kemenag schedule / local mosque." : "Approximate — check the local mosque / Chularatchamontri Office.");

  // ---------- season ----------
  function season(ctx) {
    const today = ymd(lnow(tzOf(ctx.country, ctx.town).off));
    let phase = "off";
    if (today >= addDays(RAMADAN.start, -14) && today < RAMADAN.start) phase = "pre";
    else if (today >= RAMADAN.start && today <= RAMADAN.end) phase = "ramadan";
    else if (today >= RAMADAN.raya && today <= addDays(RAMADAN.raya, 6)) phase = "raya";
    const mode = (ctx.store && ctx.store.get("ramadan_mode", "auto")) || "auto";
    return { today, phase, mode, on: phase !== "off" && mode !== "off", day: phase === "ramadan" ? dayDiff(today, RAMADAN.start) + 1 : 0 };
  }

  // ---------- weather & flood ----------
  const ISLANDS_MY = /Langkawi|Redang|Perhentian|Tioman|Pangkor|Semporna|Labuan|Mersing|Kudat/i;
  const TH_SEA = [[/Samui|Phangan|Koh Tao|Surat Thani|Khanom|Chumphon/i, "Samui"], [/Phuket|Krabi|Phang Nga|Khao Lak|Koh Lipe|Satun|Trang|Ranong/i, "Phuket"]];
  function stateKeys(state) {
    const out = [];
    String(state || "").split("/").map((s) => s.trim()).filter(Boolean).forEach((s) => {
      if (/sembilan/i.test(s)) out.push("Negeri Sembilan", "N. Sembilan");
      else if (/pinang|penang/i.test(s)) out.push("Pulau Pinang", "Penang", "P. Pinang");
      else if (/kuala lumpur/i.test(s)) out.push("Kuala Lumpur");
      else if (/putrajaya/i.test(s)) out.push("Putrajaya");
      else if (/labuan/i.test(s)) out.push("Labuan");
      else out.push(s);
    });
    return out;
  }
  async function metMY() {
    const list = await getJSON("https://api.data.gov.my/weather/warning/");
    const nowMY = ymd(lnow(8)) + "T" + lnow(8).toISOString().slice(11, 19);
    return (Array.isArray(list) ? list : []).filter((w) => w && w.valid_to && w.valid_to >= nowMY && !/no advisory/i.test((w.warning_issue || {}).title_en || ""));
  }
  async function floodMY(state) {
    const st = String(state || "").split("/")[0].trim().toUpperCase().replace(/^W\.P\. /, "WILAYAH PERSEKUTUAN ");
    if (!st) return null;
    const rows = await getJSON("https://api.data.gov.my/flood-warning/?filter=" + encodeURIComponent(st) + "@state");
    const fresh = (rows || []).filter((r) => r.water_level_update_datetime && (Date.now() - new Date(r.water_level_update_datetime.replace(" ", "T") + "+08:00")) < 24 * 3600e3);
    if (!fresh.length) return { stale: true, items: [] };
    return { stale: false, items: fresh.filter((r) => /WARNING|DANGER|ALERT/.test(r.water_level_indicator || "")) };
  }
  async function quakeID(t) {
    const j = await getJSON("https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json", 10 * 60 * 1000);
    const g = j && j.Infogempa && j.Infogempa.gempa; if (!g || !t || t.lat == null) return null;
    const [la, lo] = String(g.Coordinates || "").split(",").map(Number); if (isNaN(la) || isNaN(lo)) return null;
    const R = 6371, d2r = Math.PI / 180; const dist = 2 * R * Math.asin(Math.sqrt(Math.sin((la - t.lat) * d2r / 2) ** 2 + Math.cos(la * d2r) * Math.cos(t.lat * d2r) * Math.sin((lo - t.lng) * d2r / 2) ** 2));
    const hrs = (Date.now() - new Date(g.DateTime)) / 3600e3; const mag = parseFloat(g.Magnitude);
    if (hrs > 24 || dist > 300 || mag < 5) return null;
    return { mag, dist: Math.round(dist), where: g.Wilayah, when: g.Tanggal + " " + g.Jam, tsunami: /berpotensi tsunami/i.test(g.Potensi || "") && !/tidak berpotensi/i.test(g.Potensi || "") };
  }
  async function forecast(ctx, t) {
    if (!t || t.lat == null) return null;
    const tz = tzOf(ctx.country, ctx.town).iana;
    const j = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${t.lat}&longitude=${t.lng}&daily=precipitation_sum,wind_gusts_10m_max,weather_code&timezone=${encodeURIComponent(tz)}&forecast_days=3`);
    const d = j && j.daily; if (!d || !d.time) return null;
    return d.time.map((day, i) => ({ day, rain: d.precipitation_sum[i] || 0, gust: d.wind_gusts_10m_max[i] || 0, code: d.weather_code[i] || 0 }));
  }
  // Collects everything for the town; never throws (each source fails quietly).
  async function collect(ctx) {
    const t = townObj(ctx); const out = { official: [], marine: [], flood: null, quake: null, days: null, errors: [] };
    const jobs = [forecast(ctx, t).then((v) => (out.days = v)).catch(() => out.errors.push("open-meteo"))];
    if (ctx.country === "MY" || ctx.country === "TH") jobs.push(metMY().then((ws) => {
      const keys = ctx.country === "MY" ? stateKeys(t && t.state) : [];
      const sea = ctx.country === "TH" ? (TH_SEA.find(([re]) => re.test(ctx.town)) || [])[1] : null;
      ws.forEach((w) => {
        const txt = (w.text_en || "") + " " + (w.text_bm || ""); const isSea = /sea|laut/i.test((w.warning_issue || {}).title_en || "");
        const hit = ctx.country === "MY" ? keys.some((k) => txt.toLowerCase().includes(k.toLowerCase())) : sea && txt.includes(sea);
        if (!hit) return;
        (isSea ? out.marine : out.official).push(w);
      });
    }).catch(() => out.errors.push("met")));
    if (ctx.country === "MY") jobs.push(floodMY(t && t.state).then((v) => (out.flood = v)).catch(() => out.errors.push("flood")));
    if (ctx.country === "ID") jobs.push(quakeID(t).then((v) => (out.quake = v)).catch(() => out.errors.push("bmkg")));
    await Promise.all(jobs);
    return out;
  }
  const rainLevel = (mm) => mm >= 100 ? 2 : mm >= 50 ? 1 : 0;
  const LINKS = {
    MY: [["MetMalaysia", "https://www.met.gov.my/"], ["Public InfoBanjir", "https://publicinfobanjir.water.gov.my/"]],
    TH: [["TMD (Thai Met Dept)", "https://www.tmd.go.th/en/"], ["MetMalaysia (laut / sea)", "https://www.met.gov.my/"]],
    ID: [["BMKG peringatan dini", "https://www.bmkg.go.id/cuaca/peringatan-dini-cuaca"], ["BMKG gempa", "https://www.bmkg.go.id/gempabumi/gempabumi-terkini.bmkg"]],
  };
  const SOS = { MY: "999", TH: "191 · 1155 (Tourist Police) · 1669 (ambulans)", ID: "112" };

  async function alertBanner(ctx) {
    const L = ctx.L, esc = ctx.esc;
    let a; try { a = await collect(ctx); } catch (e) { return ""; }
    const msgs = [];
    a.official.slice(0, 2).forEach((w) => msgs.push(esc(L((w.warning_issue || {}).title_bm || "Amaran cuaca", (w.warning_issue || {}).title_en || "Weather warning")) + " (MetMalaysia)"));
    if (ISLANDS_MY.test(ctx.town) || ctx.country === "TH") a.marine.slice(0, 1).forEach(() => msgs.push(L("Amaran laut bergelora — semak sebelum naik bot", "Rough-sea warning — check before boat trips") + " (MetMalaysia)"));
    if (a.flood && !a.flood.stale && a.flood.items.some((r) => /WARNING|DANGER/.test(r.water_level_indicator))) msgs.push(L("Paras air sungai tinggi di negeri ini (JPS)", "High river levels in this state (JPS)"));
    if (a.quake) msgs.push((ctx.lang === "zh" ? `M${a.quake.mag} 地震，约 ${a.quake.dist} 公里外 (BMKG)` : ctx.lang === "ta" ? `M${a.quake.mag} நிலநடுக்கம் ~${a.quake.dist} கிமீ தொலைவில் (BMKG)` : L(`Gempa M${a.quake.mag} ~${a.quake.dist} km (BMKG)`, `M${a.quake.mag} quake ~${a.quake.dist} km away (BMKG)`)) + (a.quake.tsunami ? " — " + L("berpotensi tsunami!", "tsunami potential!") : ""));
    const bad = (a.days || []).filter((d) => rainLevel(d.rain) || d.gust >= 60);
    if (bad.length) { const d = bad[0]; msgs.push((rainLevel(d.rain) ? (ctx.lang === "zh" ? `预计 ${fmtDate(ctx, d.day)} 有大雨 (~${Math.round(d.rain)} mm)` : ctx.lang === "ta" ? `${fmtDate(ctx, d.day)} கனமழை எதிர்பார்க்கப்படுகிறது (~${Math.round(d.rain)} mm)` : L(`Hujan lebat dijangka ${fmtDate(ctx, d.day)} (~${Math.round(d.rain)} mm)`, `Heavy rain expected ${fmtDate(ctx, d.day)} (~${Math.round(d.rain)} mm)`)) : (ctx.lang === "zh" ? `${fmtDate(ctx, d.day)} 强风 (~${Math.round(d.gust)} km/h)` : ctx.lang === "ta" ? `${fmtDate(ctx, d.day)} பலத்த காற்று (~${Math.round(d.gust)} km/h)` : L(`Angin kencang ${fmtDate(ctx, d.day)} (~${Math.round(d.gust)} km/j)`, `Strong wind ${fmtDate(ctx, d.day)} (~${Math.round(d.gust)} km/h)`))) + " · " + L("ramalan", "forecast")); }
    if (!msgs.length) return "";
    return `<div class="banner warn">⛈ <b>${esc(ctx.town)}</b>: ${msgs.slice(0, 2).join(" · ")} <a href="#alerts">${L("Butiran", "Details")} →</a></div>`;
  }

  // "#alerts?me" and "#jumaat?me": weather, prayer times and mosques for where the phone is now, in any of the three countries. The chosen trip town does not change;
  // the position stays on the phone (only the nearest town's coordinates go to the forecast service).
  async function hereCtx(ctx) {
    if (!navigator.geolocation || !window.NBN_NEAR) return null;
    const pos = await new Promise((ok) => navigator.geolocation.getCurrentPosition(ok, () => ok(null), { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 }));
    const t = pos && await window.NBN_NEAR.find(pos.coords.latitude, pos.coords.longitude).catch(() => null);
    return t ? Object.assign({}, ctx, { pos: pos.coords, country: t.c, town: t.name, towns: [{ name: t.name, state: t.state, lat: t.la, lng: t.lo }] }) : pos ? { far: 1 } : null;
  }
  // {ctx, tabs, note} for page#?me or the chosen town; null when the user has left the page
  async function here(el, ctx, page, title) {
    const L = ctx.L, esc = ctx.esc, home = ctx.town, hash = location.hash, me = hash === "#" + page + "?me"; let note = "";
    if (me) {
      el.innerHTML = `<h1>${title}</h1><p class="muted">${L("Mencari lokasi…", "Finding your location…")}</p>`;
      const h = await hereCtx(ctx); if (location.hash !== hash) return null;
      if (h && h.town) ctx = h;
      else note = `<div class="card small">${h ? L("Tiada bandar kami berhampiran anda.", "None of our towns is near you.") : L("Lokasi tidak dapat dikesan. Benarkan lokasi pada telefon, kemudian cuba lagi.", "Could not find your location. Allow location on your phone, then try again.")} ${L("Ini maklumat untuk", "This is for")} <b>${esc(home)}</b>.</div>`;
    }
    const on = ' class="on" aria-current="true"';
    return { ctx, note, tabs: `<div class="tb2"><a href="#${page}?me"${me ? on : ""}>${L("Lokasi saya", "My location")}</a><a href="#${page}"${me ? "" : on}>${esc(home)}</a></div>` };
  }
  async function viewAlerts(el, ctx) {
    const L = ctx.L, esc = ctx.esc, hash = location.hash;
    const w = await here(el, ctx, "alerts", L("Amaran cuaca & banjir", "Weather & flood alerts")); if (!w) return; ctx = w.ctx;
    el.innerHTML = `<h1>⛈ ${L("Amaran cuaca & banjir", "Weather & flood alerts")}</h1><p class="muted">${esc(ctx.town)} · ${L("memuatkan…", "loading…")}</p>`;
    const a = await collect(ctx); if (location.hash !== hash) return;
    const warnCard = (w, sea) => `<div class="card"><b>${sea ? "🌊" : "⚠"} ${esc(L((w.warning_issue || {}).title_bm, (w.warning_issue || {}).title_en))}</b>
      <div class="small muted">${L("Sah hingga", "Valid to")} ${esc(String(w.valid_to || "").replace("T", " ").slice(0, 16))} · MetMalaysia</div>
      <details><summary class="small">${L("Baca teks penuh", "Read full text")}</summary><p class="small">${esc(L(w.text_bm, w.text_en))}</p></details></div>`;
    const off = a.official.map((w) => warnCard(w, false)).join("") + a.marine.map((w) => warnCard(w, true)).join("");
    const days = a.days ? `<h2 class="hi">${NBN_UI.icon("rain", 20)}${L("Ramalan 3 hari", "3-day forecast")}</h2><div class="card"> <span class="small muted">(Open-Meteo)</span>
      ${a.days.map((d) => { const lv = rainLevel(d.rain); return NBN_UI.row({ t: fmtDate(ctx, d.day),
        s: [lv === 2 ? L("Hujan sangat lebat", "Very heavy rain") : lv === 1 ? L("Hujan lebat", "Heavy rain") : "", d.gust >= 60 ? L("Angin kencang", "Strong wind") : "", d.code >= 95 ? L("ribut petir", "thunderstorm") : ""].filter(Boolean).join(" · "),
        r: `${NBN_UI.icon("drop", 15)} ${Math.round(d.rain)} mm &nbsp;${NBN_UI.icon("wind", 15)} ${Math.round(d.gust)} km/${L("j", "h")}` }); }).join("")}
      <p class="small muted">${L("Had: hujan ≥ 50 mm/hari = lebat, ≥ 100 mm = sangat lebat; tiupan ≥ 60 km/j. Ini ramalan model, bukan amaran rasmi.", "Thresholds: rain ≥ 50 mm/day = heavy, ≥ 100 mm = very heavy; gusts ≥ 60 km/h. Model forecast, not an official warning.")}</p></div>`
      : `<p class="muted">${L("Ramalan tidak dapat dimuatkan sekarang.", "Forecast unavailable right now.")}</p>`;
    const flood = ctx.country !== "MY" ? "" : !a.flood ? "" : a.flood.stale
      ? `<div class="card small">🌊 <b>${L("Banjir", "Floods")}</b>: ${L("data paras sungai terbuka tidak dikemas kini — semak terus di Public InfoBanjir.", "open river-level data is not up to date — check Public InfoBanjir directly.")} <a target="_blank" rel="noopener" href="https://publicinfobanjir.water.gov.my/">publicinfobanjir.water.gov.my</a></div>`
      : a.flood.items.length ? `<h2 class="hi">${NBN_UI.icon("alert", 20)}${L("Stesen paras air tinggi (JPS)", "High river-level stations (JPS)")}</h2><div class="card">${a.flood.items.slice(0, 8).map((r) => `<div class="item"><div style="flex:1"><b>${esc(r.station_name)}</b> <span class="badge b-check">${esc(r.water_level_indicator)}</span><div class="small muted">${esc(r.district || "")} · ${esc(r.water_level_trend || "")} · ${esc(r.water_level_update_datetime)}</div></div></div>`).join("")}</div>`
      : `<div class="card small">🌊 ${L("Tiada stesen sungai pada paras amaran di negeri ini.", "No river stations at alert level in this state.")}</div>`;
    const quake = a.quake ? `<div class="banner warn">🌋 ${L("Gempa", "Earthquake")} M${a.quake.mag} · ~${a.quake.dist} km · ${esc(a.quake.when)}<br><span class="small">${esc(a.quake.where)}</span>${a.quake.tsunami ? `<br><b>${L("BMKG: berpotensi tsunami — jauhi pantai.", "BMKG: tsunami potential — keep away from the beach.")}</b>` : ""}</div>` : "";
    el.innerHTML = `<h1>⛈ ${L("Amaran cuaca & banjir", "Weather & flood alerts")}</h1>${w.tabs}${w.note || `<p class="muted">${esc(ctx.town)}</p>`}
      ${quake}${off || (ctx.country === "MY" || (ctx.country === "TH" && TH_SEA.some(([re]) => re.test(ctx.town))) ? `<div class="card small">✅ ${L("Tiada amaran MetMalaysia untuk kawasan ini sekarang.", "No MetMalaysia warning for this area right now.")}</div>` : "")}
      ${ctx.country === "TH" ? `<div class="card small">ℹ ${L("Amaran rasmi Thailand dikeluarkan oleh TMD — pautan di bawah.", "Official Thai warnings come from TMD — link below.")}</div>` : ctx.country === "ID" ? `<div class="card small">ℹ ${L("Peringatan dini rasmi Indonesia: BMKG — pautan di bawah.", "Official Indonesian early warnings: BMKG — link below.")}</div>` : ""}
      ${days}${flood}
      <div class="card small"><b>${L("Sumber rasmi", "Official sources")}</b><div class="row" style="flex-wrap:wrap;gap:10px;margin-top:4px">${LINKS[ctx.country].map(([n, u]) => `<a target="_blank" rel="noopener" href="${u}">${esc(n)}</a>`).join("")}</div>
      <p>🚨 ${L("Kecemasan", "Emergency")}: <b>${SOS[ctx.country]}</b></p>
      <p class="muted">${L("Banjir kilat boleh berlaku cepat. Jangan redah air deras; ikut arahan pihak berkuasa tempatan.", "Flash floods happen fast. Never cross fast-moving water; follow local authorities.")}</p></div>`;
  }

  // ---------- Ramadan / Raya ----------
  const H24 = /24\s*(h\b|hours|hrs|jam)|24\/7|open 24|buka 24/i;
  const LATE = /[-–]\s*0?[1-5][:.]\d\d\b|until 0?[1-5][:.]?\d*\s*am|sahur/i;
  const hoursOf = (p) => p.opening_hours || p.hours || "";
  function halalTag(ctx, s) {
    const L = ctx.L;
    if (s === "certified") return `<span class="badge b-cert">✔ ${L("Sijil halal", "Halal certified")}</span>`;
    if (s === "muslim-owned") return `<span class="badge b-cert">☪ ${L("Milik Muslim", "Muslim-run")}</span>`;
    if (s === "listed") return `<span class="badge b-check">📋 ${L("Tersenarai halal (panduan) — semak logo", "Listed halal (guide) — check logo")}</span>`;
    if (s === "local") return `<span class="badge b-cert">🟢 ${L("Kedai Muslim tempatan — semak logo", "Local Muslim eatery — check logo")}</span>`;
    return `<span class="badge b-check">⚠ ${L("Semak status halal", "Check halal status")}</span>`;
  }
  async function rayaEvents(ctx) {
    let d = null; try { d = await ctx.load(ctx.country === "MY" ? "calendar" : "events"); } catch (e) {}
    const evs = (d && (d.events || d)) || []; if (!Array.isArray(evs)) return { jams: [], bazaars: [] };
    const from = addDays(RAMADAN.raya, -7), to = addDays(RAMADAN.raya, 7);
    const norm = evs.map((e) => ({ ...e, s: e.start || e.from, e: e.end || e.to || e.start || e.from }));
    const jams = norm.filter((e) => e.s && e.s <= to && e.e >= from && /raya|lebaran|eid|aidilfitri|mudik|balik kampung/i.test(JSON.stringify([e.name_en, e.name_ms, e.impact_en, e.description_en])) && /peak|school|festival|holiday|public|religious|ramadan/.test(e.kind || e.type || "peak"))
      .filter((e) => !e.towns || e.towns.includes(ctx.town) || (e.town || "All") === "All");
    const bazaars = norm.filter((e) => (e.type === "ramadan_bazaar" || /bazar|bazaar/i.test(e.name_en || "")) && (!e.towns || e.towns.includes(ctx.town)));
    return { jams: jams.sort((a, b) => (a.s < b.s ? -1 : 1)).slice(0, 5), bazaars };
  }
  async function viewRamadan(el, ctx) {
    const L = ctx.L, esc = ctx.esc, s = season(ctx);
    const startShow = s.phase === "ramadan" ? s.today : s.today < RAMADAN.start ? RAMADAN.start : s.today;
    const rows = []; for (let i = 0; i < 7; i++) { const iso = addDays(startShow, i); const p = timesFor(ctx, iso); if (p) rows.push({ iso, p }); }
    const today = timesFor(ctx, s.today);
    const places = (ctx.places || []).filter((p) => inTown(ctx, p) && (p.category === "halal_restaurant" || (p.food && p.halal_status && p.halal_status !== "non-halal" && p.category !== "restaurant")));
    const txt = (p) => hoursOf(p) + " " + (p.note_en || "");
    const all24 = places.filter((p) => H24.test(txt(p)));
    const late = places.filter((p) => !all24.includes(p) && LATE.test(hoursOf(p)));
    const bazNotes = (ctx.places || []).filter((p) => inTown(ctx, p) && /bazar ramadan|ramadan bazaar|ramadhan/i.test((p.note_en || "") + (p.description_en || "") + (p.name || "")));
    const ev = await rayaEvents(ctx);
    const head = s.phase === "ramadan" ? (ctx.lang === "zh" ? `🌙 斋月 ${RAMADAN.hijri} 第 ${s.day} 天（约）` : ctx.lang === "ta" ? `🌙 ரமலான் ${RAMADAN.hijri} நாள் ${s.day} (தோராயம்)` : L(`🌙 Hari ke-${s.day} Ramadan ${RAMADAN.hijri} (anggaran)`, `🌙 Ramadan ${RAMADAN.hijri} day ${s.day} (approx.)`))
      : s.phase === "raya" ? L("🎉 Selamat Hari Raya Aidilfitri! Maaf zahir & batin", "🎉 Selamat Hari Raya Aidilfitri!")
      : (ctx.lang === "zh" ? `斋月 ${RAMADAN.hijri} 预计 ${fmtDate(ctx, RAMADAN.start)} – ${fmtDate(ctx, RAMADAN.end)} 2027；开斋节约 ${fmtDate(ctx, RAMADAN.raya)}（估计，以见月为准）` : ctx.lang === "ta" ? `ரமலான் ${RAMADAN.hijri}: ${fmtDate(ctx, RAMADAN.start)} – ${fmtDate(ctx, RAMADAN.end)} 2027 (எதிர்பார்ப்பு); பெருநாள் ~${fmtDate(ctx, RAMADAN.raya)} (தோராயம், பிறை பார்த்து உறுதி)` : L(`Ramadan ${RAMADAN.hijri} dijangka ${fmtDate(ctx, RAMADAN.start)} – ${fmtDate(ctx, RAMADAN.end)} 2027; Raya ~${fmtDate(ctx, RAMADAN.raya)} (anggaran, ikut rukyah)`, `Ramadan ${RAMADAN.hijri} expected ${fmtDate(ctx, RAMADAN.start)} – ${fmtDate(ctx, RAMADAN.end)} 2027; Raya ~${fmtDate(ctx, RAMADAN.raya)} (approx., moon sighting)`));
    const placeRow = (p) => `<div class="item"><div style="flex:1"><b>${esc(p.name)}</b> ${halalTag(ctx, p.halal_status)}<div class="small muted">${esc(p.area_address || "")}${hoursOf(p) ? " · 🕒 " + esc(hoursOf(p)) : ""}</div><a class="small" target="_blank" rel="noopener" href="${mapsLink(ctx, p)}">🗺 Google Maps</a></div></div>`;
    const TIPS = {
      MY: [L("Datang 45–60 min sebelum berbuka; juadah popular cepat habis.", "Arrive 45–60 min before iftar; popular items sell out."), L("Bawa wang tunai kecil & beg sendiri; ada gerai terima QR (DuitNow).", "Bring small cash & your own bag; some stalls take QR (DuitNow)."), L("Parkir sesak — jalan kaki atau datang awal.", "Parking is tight — walk or come early.")],
      TH: [L("Bazar dibuka sekitar 3–4 petang; datang sejam sebelum berbuka.", "Bazaars open ~3–4pm; come an hour before iftar."), L("Kebanyakan peniaga bazar Ramadan ialah Muslim, tapi tetap semak tanda ฮาลาล (halal) atau tanya.", "Most Ramadan-bazaar sellers are Muslim, but still look for the ฮาลาล (halal) sign or ask."), L("Bawa baht tunai kecil; ada gerai hanya QR (PromptPay).", "Bring small baht cash; some stalls are QR-only (PromptPay).")],
      ID: [L("Juadah berbuka di sini dipanggil 'takjil' — banyak dijual dekat masjid besar.", "Iftar snacks are called 'takjil' — sold near big mosques."), L("Di Aceh & Sumatera Barat, kedai makan biasanya tutup/bertirai siang hari.", "In Aceh & West Sumatra, eateries usually close or screen off by day."), L("Di Bali & kawasan bukan majoriti Muslim, semak status halal gerai.", "In Bali & non-Muslim-majority areas, check each stall's halal status.")],
    }[ctx.country];
    const JAM = {
      MY: L("Lebuh raya utara–selatan & pantai timur paling sesak 2–3 hari sebelum Raya dan hujung minggu selepasnya (arus balik). Keluar awal pagi, isi minyak penuh, guna Waze/PLUS. Raya 2027 bertembung Cuti Penggal 1.", "North–south & East Coast highways jam 2–3 days before Raya and the weekend after (return rush). Leave early morning, full tank, use Waze/PLUS. Raya 2027 overlaps Term 1 school break."),
      TH: L("Sempadan Bukit Kayu Hitam–Sadao, Rantau Panjang–Sungai Golok dan Padang Besar sangat sesak sebelum & selepas Raya. Lintas waktu pagi sebaik dibuka dan semak laporan barisan.", "Bukit Kayu Hitam–Sadao, Rantau Panjang–Sungai Golok and Padang Besar borders jam before & after Raya. Cross early at opening time and check queue reports."),
      ID: L("Musim mudik Lebaran: tol, feri, kereta api & penerbangan penuh dan harga naik; banyak kedai tutup sekitar hari Raya. Tempah awal.", "Lebaran mudik season: tolls, ferries, trains & flights full and pricier; many shops close around Eid. Book early."),
    }[ctx.country];
    const mode = s.mode;
    el.innerHTML = `<h1>🌙 ${L("Ramadan & Raya", "Ramadan & Raya")}</h1>
      <div class="banner">${head}</div>
      ${today ? `<div class="card">
        ${s.phase !== "off" ? NBN_UI.row({ i: "moon", t: L("Mod Ramadan", "Ramadan mode"), s: L("Tunjuk di laman utama", "Show on home page"), r: `<input type="checkbox" id="rmode" aria-label="${L("Mod Ramadan", "Ramadan mode")}" ${mode !== "off" ? "checked" : ""}>` }) : ""}
        ${NBN_UI.row({ i: "clock", t: "Imsak", s: L("Subuh − 10 min", "Subuh − 10 min"), r: addMin(today.Subuh, -10) })}
        ${NBN_UI.row({ i: "sun", t: "Subuh", s: esc(ctx.town) + " · " + fmtDate(ctx, s.today), r: today.Subuh })}
        ${NBN_UI.row({ i: "clock", t: L("Berbuka", "Iftar"), s: "Maghrib", r: today.Maghrib })}
        ${NBN_UI.row({ i: "mosque", t: L("Tarawih", "Tarawih"), s: L("Selepas Isyak", "After Isyak"), r: today.Isyak })}
        <p class="small muted">${officialTimes(ctx)}</p></div>` : `<p class="muted">${L("Koordinat bandar tiada — waktu tidak dapat dikira.", "Town coordinates missing — cannot compute times.")}</p>`}
      ${rows.length ? `<div class="card">${NBN_UI.row({ i: "cal", t: L("Jadual 7 hari", "7-day timetable"), s: s.phase === "pre" || s.phase === "off" ? L("dari 1 Ramadan, anggaran", "from 1 Ramadan, approx.") : "", body: rows.map((r) => `<div class="item"><span class="t">${fmtDate(ctx, r.iso)}</span><div style="flex:1">Imsak ${addMin(r.p.Subuh, -10)} · ${L("Berbuka", "Iftar")} <b>${r.p.Maghrib}</b></div></div>`).join("") })}</div>` : ""}
      <h2 class="hi">${NBN_UI.icon("bag", 20)}${L("Bazar Ramadan", "Ramadan bazaars")}</h2><div class="card">
        ${ev.bazaars.map((b) => `<p class="small"><b>${esc(L(b.name_ms, b.name_en))}</b><br>${esc(L(b.description_ms, b.description_en))}${b.uncertain ? ` <span class="muted">(${L("anggaran", "approx.")})</span>` : ""}</p>`).join("")}
        ${bazNotes.slice(0, 5).map((p) => `<p class="small">📍 <b>${esc(p.name)}</b> — ${esc(L(p.note_ms || p.description_ms || "", p.note_en || p.description_en || ""))} <a target="_blank" rel="noopener" href="${mapsLink(ctx, p)}">🗺</a></p>`).join("")}
        <ul class="small">${TIPS.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
        <a class="small" target="_blank" rel="noopener" href="${ctx.mapsUrl ? ctx.mapsUrl("bazar ramadan " + ctx.town) : "#"}">🗺 ${L("Cari bazar berhampiran di Google Maps", "Find nearby bazaars on Google Maps")}</a></div>
      <h2 class="hi">${NBN_UI.icon("eat", 20)}${L("Makan sahur", "Sahur food")}</h2><div class="card"> <span class="small muted">${L("(dari data kami sahaja)", "(from our data only)")}</span>
        ${all24.length ? `<p class="small"><b>${L("Buka 24 jam", "Open 24 hours")}</b></p>${all24.slice(0, 10).map(placeRow).join("")}` : ""}
        ${late.length ? `<p class="small"><b>${L("Tutup lewat (selepas 1 pagi)", "Closes late (after 1am)")}</b></p>${late.slice(0, 10).map(placeRow).join("")}` : ""}
        ${!all24.length && !late.length ? `<p class="small muted">${L("Tiada kedai halal dengan waktu buka lewat dalam data kami untuk bandar ini. Tanya hotel anda atau semak Google Maps.", "No halal places with late hours in our data for this town. Ask your hotel or check Google Maps.")}</p>` : ""}
        <p class="small muted">${L("Waktu boleh berubah masa Ramadan — sahkan dahulu.", "Hours may change in Ramadan — confirm first.")}</p></div>
      <h2 class="hi">${NBN_UI.icon("car", 20)}${L("Amaran sesak musim Raya", "Raya travel-jam warning")}</h2><div class="card"><p class="small">${esc(JAM)}</p>
        ${ev.jams.map((e) => `<div class="item"><span class="t">${esc((e.s || "").slice(5))}</span><div style="flex:1"><b>${esc(L(e.name_ms, e.name_en))}</b><div class="small">${esc(L(e.impact_ms || e.description_ms || "", e.impact_en || e.description_en || ""))}</div></div></div>`).join("")}
        ${ctx.country === "TH" ? `<a class="btn small ghost" href="#cross">🛂 ${L("Laporan barisan sempadan", "Border queue reports")}</a>` : ""}</div>
      <p class="small muted">${L("Tarikh Ramadan & Raya adalah anggaran dan tertakluk kepada pengumuman rasmi (rukyah).", "Ramadan & Raya dates are approximate and subject to official announcement (moon sighting).")}</p>`;
    const cb = el.querySelector("#rmode"); if (cb) cb.onchange = () => { ctx.store && ctx.store.set("ramadan_mode", cb.checked ? "auto" : "off"); ctx.toast && ctx.toast(cb.checked ? L("Mod Ramadan dihidupkan", "Ramadan mode on") : L("Mod Ramadan dimatikan", "Ramadan mode off")); };
  }

  // ---------- Jumaat ----------
  function nextFriday(ctx) {
    const d = lnow(tzOf(ctx.country, ctx.town).off); const add = (5 - d.getUTCDay() + 7) % 7;
    return { iso: addDays(ymd(d), add), isToday: add === 0 };
  }
  const KHUTBAH = {
    MY: ["Khutbah dalam Bahasa Melayu.", "Khutbah is in Malay."],
    ID: ["Khutbah biasanya dalam Bahasa Indonesia — mudah difahami orang Malaysia (bacaan rukun dalam bahasa Arab).", "Khutbah is usually in Indonesian — easy for Malaysians to follow (core parts in Arabic)."],
    TH: ["Khutbah biasanya dalam bahasa Thai; di selatan (Pattani, Yala, Narathiwat, Satun, Songkhla) ramai masjid guna bahasa Melayu tempatan. Bacaan rukun dalam bahasa Arab.", "Khutbah is usually in Thai; in the south (Pattani, Yala, Narathiwat, Satun, Songkhla) many mosques use local Malay. Core parts are in Arabic."],
  };
  async function viewJumaat(el, ctx) {
    const L = ctx.L, esc = ctx.esc, hash = location.hash, title = L("Waktu solat & masjid", "Prayer times & mosques"), site = ctx.country;
    const w = await here(el, ctx, "jumaat", title); if (!w) return; ctx = w.ctx;
    const f = nextFriday(ctx), p = timesFor(ctx, f.iso), now = timesFor(ctx, ymd(lnow(tzOf(ctx.country, ctx.town).off)));
    let pl = ctx.places || [];
    if (ctx.country !== site) try { pl = await getJSON(window.NBN_NEAR.site[ctx.country] + "data/places.json"); pl = Array.isArray(pl) ? pl : pl.places || []; } catch (e) { pl = []; }
    const far = (x) => ctx.pos && x.lat && x.lng ? window.NBN_NEAR.km(ctx.pos.latitude, ctx.pos.longitude, +x.lat, +x.lng) : 999;
    const data = pl.filter((x) => x.category === "mosque" && (inTown(ctx, x) || far(x) <= 25));
    let comm = []; try { const r = await call(ctx, "places/community?town=" + encodeURIComponent(ctx.town) + "&country=" + ctx.country); comm = (Array.isArray(r) ? r : []).filter((x) => x.category === "mosque"); } catch (e) {}
    const seen = new Set(data.map((x) => x.name.toLowerCase()));
    const list = data.concat(comm.filter((x) => !seen.has(String(x.name).toLowerCase()))).map((x) => [far(x), x]).sort((a, b) => (a[0] < 999 ? a[0] : 8) - (b[0] < 999 ? b[0] : 8)).map((x) => Object.assign({}, x[1], { km: x[0] }));
    if (location.hash !== hash) return;
    const k = KHUTBAH[ctx.country];
    el.innerHTML = `<h1>${title}</h1>${w.tabs}${w.note || `<p class="muted">${esc(ctx.town)}</p>`}
      ${now ? `<div class="card ptm">${["Subuh", "Zohor", "Asar", "Maghrib", "Isyak"].map((n) => `<span><small>${n}</small><b>${now[n]}</b></span>`).join("")}</div>` : ""}
      <div class="card">${NBN_UI.row({ i: "clock", t: L("Zohor Jumaat", "Friday Zohor") + " · " + esc(ctx.town), s: (f.isToday ? L("Hari ini Jumaat", "Today is Friday") : L("Jumaat seterusnya", "Next Friday")) + " · " + fmtDate(ctx, f.iso), r: p ? p.Zohor : "" })}
        ${p ? `<p class="small">${L("Sampai sebelum", "Arrive by")} <b>${addMin(p.Zohor, -30)}</b>. ${L("Masjid popular cepat penuh.", "Popular mosques fill up early.")}</p>` : ""}
        <p class="small">${esc(L(k[0], k[1]))}</p><p class="small muted">${officialTimes(ctx)}</p></div>
      <h2 class="hi">${NBN_UI.icon("mosque", 20)}${L("Masjid berhampiran", "Mosques nearby")}</h2>${ctx.pos ? `<a class="btn small ghost" style="margin:0 0 10px" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=mosque+near+me">${L("Cari masjid terdekat di Google Maps", "Find the nearest mosque on Google Maps")}</a>` : ""}
      ${list.length ? `<div class="card">${list.map((m) => NBN_UI.row({ i: "pin", t: esc(m.name), s: (m.km < 999 ? (m.km < 10 ? m.km.toFixed(1) : Math.round(m.km)) + " km · " : "") + esc(m.area_address || m.note || "") + (m.source === "community" ? " · " + L("komuniti", "community") : ""), open: f.isToday && list.length < 3,
          body: `<p>${esc(L(m.note_ms || m.description_ms || "", m.note_en || m.description_en || ""))}</p><div class="row"><a class="btn small ghost" target="_blank" rel="noopener" href="${mapsLink(ctx, m)}">${L("Peta & rating Google", "Map & Google rating")}</a>
          ${f.isToday ? `<button class="btn small" data-ci="${esc(m.id || m.name)}" data-nm="${esc(m.name)}">${L("Saya solat di sini", "I prayed here")}</button>` : ""}</div>` })).join("")}</div>`
        : `<p class="muted">${L("Tiada masjid dalam data kami untuk bandar ini.", "No mosques in our data for this town.")} <a target="_blank" rel="noopener" href="${ctx.mapsUrl ? ctx.mapsUrl("masjid " + ctx.town) : "#"}">${L("Cari 'masjid' di Google Maps", "Search 'masjid' on Google Maps")}</a></p>`}
      <p class="small muted">${L("Daftar masuk Jumaat adalah peribadi (tidak dipaparkan kepada orang lain) dan dikira untuk cabaran.", "Friday check-ins are private (not shown to anyone) and count for challenges.")} <a href="#challenges">🏆 ${L("Cabaran", "Challenges")}</a></p>`;
    el.querySelectorAll("[data-ci]").forEach((b) => b.onclick = async () => {
      if (!ctx.me) return ctx.askLogin && ctx.askLogin();
      try { await call(ctx, "checkin/jumaat", { place_id: b.dataset.ci, name: b.dataset.nm, town: ctx.town, country: ctx.country, tz: tzOf(ctx.country, ctx.town).iana }); b.disabled = true; b.textContent = "✅ " + L("Didaftarkan", "Checked in"); ctx.toast && ctx.toast(L("Alhamdulillah! Semak cabaran untuk tuntut mata.", "Alhamdulillah! Check challenges to claim points."));
      } catch (e) { if (e.status === 401) return ctx.askLogin && ctx.askLogin(); ctx.toast && ctx.toast(e.message === "already_today" ? L("Sudah daftar masuk hari ini.", "Already checked in today.") : e.message === "not_friday" ? L("Hanya pada hari Jumaat.", "Fridays only.") : L("Gagal, cuba lagi.", "Failed, try again.")); }
    });
  }

  // ---------- Challenges ----------
  const GO = { places_added: "#eat", place_updates: "#eat", jumaat_checkins: "#jumaat" };
  const GO_TH = { photo_posts: "#post", queue_reports: "#cross", forum_replies: "#forum" };
  async function viewChallenges(el, ctx) {
    const L = ctx.L, esc = ctx.esc;
    el.innerHTML = `<h1>🏆 ${L("Cabaran", "Challenges")}</h1><p class="muted">${L("memuatkan…", "loading…")}</p>`;
    let d; try { d = await call(ctx, "challenges/list?country=" + ctx.country); } catch (e) { el.innerHTML = `<h1>🏆 ${L("Cabaran", "Challenges")}</h1><p class="muted">${L("Tidak dapat dimuatkan. Cuba lagi nanti.", "Could not load. Try again later.")}</p>`; return; }
    const cs = (d && d.challenges) || [];
    const card = (c) => {
      const pct = c.progress == null ? 0 : Math.round(100 * c.progress / c.target); const done = c.progress != null && c.progress >= c.target;
      const go = GO[c.metric] || (ctx.country === "TH" && GO_TH[c.metric]);
      return `<div class="card"><b>${esc(c.icon)} ${esc(L(c.title_ms, c.title_en))}</b> <span class="badge b-cert">+${c.pts} ${L("mata", "pts")}</span>
        ${c.state === "soon" ? ` <span class="badge b-check">${L("Akan datang", "Coming soon")}</span>` : ""}
        <div class="small">${esc(L(c.desc_ms || "", c.desc_en || ""))}</div>
        <div class="small muted">${c.monthly ? L("Setiap bulan", "Every month") + " · " : ""}${fmtDate(ctx, c.starts)} – ${fmtDate(ctx, c.ends)}</div>
        ${c.progress != null ? `<div class="row" style="align-items:center;gap:8px;margin:6px 0"><div class="progress" style="flex:1"><i style="width:${pct}%"></i></div><span class="small">${c.progress}/${c.target}</span></div>` : ""}
        <div class="row">${c.claimed ? `<span class="badge b-cert">✔ ${L("Dituntut", "Claimed")}</span>`
          : !ctx.me ? `<button class="btn small" data-login>${L("Log masuk untuk ikut", "Log in to join")}</button>`
          : done && c.state !== "soon" ? `<button class="btn small" data-claim="${esc(c.id)}">🎁 ${L("Tuntut mata", "Claim points")}</button>`
          : go && c.state === "on" ? `<a class="btn small ghost" href="${go}">${L("Mula", "Start")} →</a>` : ""}</div></div>`;
    };
    el.innerHTML = `<h1>🏆 ${L("Cabaran", "Challenges")}</h1>
      <p class="small">${L("Siapkan misi, tuntut mata pemburu. Mata dikira dari apa yang anda buat dalam app.", "Finish missions, claim hunter points. Progress counts what you do in the app.")}</p>
      ${ctx.me && d.month_used != null ? `<p class="small muted">${L("Mata cabaran bulan ini", "Challenge points this month")}: ${d.month_used}/${d.month_cap}</p>` : ""}
      ${cs.length ? cs.map(card).join("") : `<p class="muted">${L("Tiada cabaran aktif sekarang.", "No active challenges right now.")}</p>`}
      <p class="small muted">${L("Had: 50 mata setiap cabaran, 150 mata cabaran sebulan. Tempat palsu akan dipadam dan mata ditarik balik.", "Caps: 50 pts per challenge, 150 challenge pts a month. Fake places are removed and points withdrawn.")}</p>`;
    el.querySelectorAll("[data-login]").forEach((b) => b.onclick = () => ctx.askLogin && ctx.askLogin());
    el.querySelectorAll("[data-claim]").forEach((b) => b.onclick = async () => {
      b.disabled = true;
      try { const r = await call(ctx, "challenges/claim", { id: b.dataset.claim, town: ctx.town, country: ctx.country }); ctx.toast && ctx.toast(`+${r.points} ${L("mata", "points")} 🎉`); viewChallenges(el, ctx); }
      catch (e) { b.disabled = false; if (e.status === 401) return ctx.askLogin && ctx.askLogin(); ctx.toast && ctx.toast({ monthly_cap: L("Had mata cabaran bulan ini sudah penuh.", "Monthly challenge cap reached."), already_claimed: L("Sudah dituntut.", "Already claimed."), not_done: L("Belum siap lagi.", "Not finished yet."), not_open: L("Cabaran sudah tamat.", "Challenge has ended.") }[e.message] || L("Gagal, cuba lagi.", "Failed, try again.")); }
    });
  }

  // ---------- home cards ----------
  async function homeCards(ctx) {
    const L = ctx.L, s = season(ctx); const out = [];
    try { out.push(await alertBanner(ctx)); } catch (e) {}
    if (s.phase !== "off") {
      if (s.on) {
        const p = timesFor(ctx, s.today);
        out.push(`<div class="card frame"><b>🌙 ${s.phase === "raya" ? L("Selamat Hari Raya!", "Selamat Hari Raya!") : s.phase === "ramadan" ? (ctx.lang === "zh" ? `斋月第 ${s.day} 天` : ctx.lang === "ta" ? `ரமலான் நாள் ${s.day}` : L(`Ramadan hari ke-${s.day}`, `Ramadan day ${s.day}`)) : L("Ramadan hampir tiba (anggaran 8 Feb)", "Ramadan is near (approx. 8 Feb)")}</b>
          ${p && s.phase === "ramadan" ? `<div class="small">Imsak ${addMin(p.Subuh, -10)} · ${L("Berbuka", "Iftar")} <b>${p.Maghrib}</b> · ${ctx.esc(ctx.town)}</div>` : ""}
          <div class="row"><a class="btn small" href="#ramadan">${L("Mod Ramadan", "Ramadan mode")} →</a><button class="btn small ghost" onclick="NBN_FX.seasonal._mode(false)">${L("Sembunyi", "Hide")}</button></div></div>`);
      } else out.push(`<p class="small"><a href="#" onclick="NBN_FX.seasonal._mode(true);return false">🌙 ${L("Hidupkan mod Ramadan", "Turn on Ramadan mode")}</a></p>`);
    }
    const f = nextFriday(ctx); const dow = lnow(tzOf(ctx.country, ctx.town).off).getUTCDay();
    if (f.isToday || dow === 4) { const p = timesFor(ctx, f.iso); out.push(`<div class="banner">🕌 ${f.isToday ? L("Hari ini Jumaat", "It's Friday") : L("Esok Jumaat", "Tomorrow is Friday")}${p ? ` · Zohor ~${p.Zohor}` : ""} — <a href="#jumaat">${L("cari masjid", "find a mosque")} →</a></div>`); }
    return out.filter(Boolean).join("");
  }
  let lastCtx = null;

  NBN_FX.seasonal = {
    views: {
      challenges: (el, ctx) => { lastCtx = ctx; return viewChallenges(el, ctx); },
      ramadan: (el, ctx) => { lastCtx = ctx; return viewRamadan(el, ctx); },
      alerts: (el, ctx) => { lastCtx = ctx; return viewAlerts(el, ctx); },
      jumaat: (el, ctx) => { lastCtx = ctx; return viewJumaat(el, ctx); },
    },
    tiles: [
      { hash: "challenges", icon: "🏆", ms: "Cabaran", en: "Challenges", sub_ms: "Misi & mata", sub_en: "Missions & points" },
      { hash: "jumaat", icon: "🕌", ms: "Solat Jumaat", en: "Friday prayer", sub_ms: "Masjid & Zohor", sub_en: "Mosques & Zohor" },
      { hash: "alerts", icon: "⛈", ms: "Amaran cuaca", en: "Weather alerts", sub_ms: "Hujan & banjir", sub_en: "Rain & floods" },
      { hash: "ramadan", icon: "🌙", ms: "Ramadan", en: "Ramadan", sub_ms: "Imsak & berbuka", sub_en: "Imsak & iftar" },
    ],
    homeCards: (ctx) => { lastCtx = ctx; return homeCards(ctx); },
    alertBanner,
    season,
    imsakIftar: (ctx, iso) => { const p = timesFor(ctx, iso || season(ctx).today); return p ? { imsak: addMin(p.Subuh, -10), subuh: p.Subuh, iftar: p.Maghrib, isyak: p.Isyak, zohor: p.Zohor } : null; },
    _mode: (on) => { if (!lastCtx || !lastCtx.store) return; lastCtx.store.set("ramadan_mode", on ? "auto" : "off"); lastCtx.route ? lastCtx.route() : location.reload(); },
    RAMADAN,
    _test: { prayerTimes, tzOf, stateKeys, H24, LATE, addMin, nextFriday },
  };
})();
