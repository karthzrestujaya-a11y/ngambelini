/* NBN Travel shared module: GROUP — trip groups + two-way border queues + holiday warning. Works in TH / ID / MY.
 *
 * Routes
 *   #group  Trip group (private, join by 6-letter code; #group?code=ABC123 opens/joins directly)
 *           - Plan: owner attaches an AI plan; every member sees it, ticks items done, adds notes
 *           - Chat: group chat (last 100 messages)
 *           - Konvoi: opt-in live location (1 / 8 / 24 h, auto-expires, members only), sent ~every 60 s while the page is open
 *           - Belanja: shared spend + split bill (per currency, who-pays-whom)
 *   #queue  Border queues, two directions per crossing (Ke Thailand / Ke Indonesia / Balik Malaysia).
 *           Malaysia app shows only "Balik Malaysia" (from Thailand, Indonesia and Singapore).
 *           Anonymous taps Lancar / Sederhana / Sesak / Tutup, kept 2 days, 1 report per crossing+direction per 10 min per device.
 *
 * Helpers for the lead
 *   NBN_FX.group.sharePlanButton(plan, ctx) -> HTML string; then call NBN_FX.group.bindShare(rootEl, ctx) once after inserting it.
 *   NBN_FX.group.holidayBanner(ctx) -> Promise<HTML string> ("" when not in the last week of a Malaysian school holiday).
 *
 * /api paths (backend public.travel_api_group in supabase/travel_group.sql):
 *   queue (legacy Thai view), queue/v2, queue/report,
 *   group/create, group/join, group/get, group/mine, group/leave, group/loc, group/loc/stop, group/msg,
 *   group/spend, group/spend/del, group/plan/set, group/plan/clear, group/plan/tick, group/plan/note
 *   plans (existing travel-ai action: the user's saved AI plans, owner picks one to attach)
 *
 * Data files: Thailand crossings from /travel/data/content.json (content.crossings, same file as the Thai #cross view);
 *   Malaysian school holidays from /travel/my/data/calendar.json (kind "school"). Indonesia + Singapore crossings are listed below.
 */
(function () {
  window.NBN_FX = window.NBN_FX || {};

  // /travel/ base, from this script's own URL (shared/group.js -> ../)
  const SCRIPT = document.currentScript && document.currentScript.src;
  const BASE = SCRIPT ? new URL("../", SCRIPT).href : location.origin + "/travel/";
  const cache = {};
  const getJSON = async (rel) => {
    if (!(rel in cache)) cache[rel] = fetch(BASE + rel).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    return cache[rel];
  };
  const DEV_KEY = "nbn_fx_device";
  const device = () => {
    try { let d = localStorage.getItem(DEV_KEY); if (!d) { d = "q" + Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem(DEV_KEY, d); } return d; }
    catch (e) { return "q" + Math.random().toString(36).slice(2); }
  };
  const $ = (s, el) => el.querySelector(s);
  const $$ = (s, el) => [...el.querySelectorAll(s)];

  // ---------- crossings ----------
  // Indonesia (sources: id/data/border.json for Tebedu–Entikong; ferry routes per operators' booking listings — schedules change, "check first").
  const ID_X = [
    { id: "tebedu", icon: "🚗", my: "Tebedu (Sarawak)", far: "Entikong (Kalimantan Barat)", hours: L2("06:00–18:00 waktu Malaysia", "06:00–18:00 Malaysia time"), status: "confirmed",
      note: L2("Pos Entikong 05:00–17:00 WIB. Sampai awal — tutup tepat masa.", "Entikong post 05:00–17:00 WIB. Arrive early — it closes on time.") },
    { id: "stl_btc", icon: "⛴", my: "Stulang Laut (Johor Bahru)", far: "Batam Centre", hours: L2("Ikut jadual feri", "Per ferry schedule"), status: "check",
      note: L2("Jadual & tiket ikut operator — sahkan sebelum pergi.", "Schedules & tickets vary by operator — confirm before going.") },
    { id: "stl_hbb", icon: "⛴", my: "Stulang Laut (Johor Bahru)", far: "Harbour Bay (Batam)", hours: L2("Ikut jadual feri", "Per ferry schedule"), status: "check",
      note: L2("Jadual & tiket ikut operator — sahkan sebelum pergi.", "Schedules & tickets vary by operator — confirm before going.") },
    { id: "pth_btm", icon: "⛴", my: "Puteri Harbour (Iskandar Puteri)", far: "Batam (Batam Centre / Harbour Bay)", hours: L2("Ikut jadual feri", "Per ferry schedule"), status: "check",
      note: L2("Kurang kerap berbanding Stulang Laut — semak jadual.", "Less frequent than Stulang Laut — check the schedule.") },
    { id: "stl_tpi", icon: "⛴", my: "Stulang Laut (Johor Bahru)", far: "Tanjung Pinang (Bintan, Sri Bintan Pura)", hours: L2("Ikut jadual feri", "Per ferry schedule"), status: "check",
      note: L2("Feri ke Bintan — sahkan jadual dengan operator.", "Ferry to Bintan — confirm the schedule with the operator.") },
  ];
  // Singapore → Johor (Balik Malaysia only, Malaysia app).
  const SG_X = [
    { id: "sg_cw", icon: "🚗", my: "BSI Johor Bahru (Tambak Johor)", far: "Woodlands (Singapura)", hours: "24 jam", status: "confirmed",
      note: L2("Paling sesak petang Jumaat & malam Ahad/akhir cuti.", "Busiest Friday evening and Sunday night / end of holidays.") },
    { id: "sg_2l", icon: "🚗", my: "KSAB Tanjung Kupang (Laluan Kedua)", far: "Tuas (Singapura)", hours: "24 jam", status: "confirmed",
      note: L2("Alternatif bila Tambak Johor sesak.", "Alternative when the Causeway is jammed.") },
  ];
  function L2(ms, en) { return { ms, en }; }
  const tx = (ctx, v) => (v && typeof v === "object" && "ms" in v ? ctx.L(v.ms, v.en) : v || "");

  async function thaiCrossings() {
    const c = await getJSON("data/content.json");
    return ((c && c.crossings) || []).map((x) => ({ id: x.id, icon: x.id === "lgk" ? "⛴" : "🚗", my: x.my, far: x.th, hours: x.hours_my, status: x.status,
      note: { ms: x.note_ms, en: x.note_en }, source: x.source }));
  }

  // Sections to show for this app: [{key, title, list, dirs:[{dir, label}]}]
  async function sections(ctx) {
    const L = ctx.L;
    const back = { dir: "back", label: "🇲🇾 " + L("Balik Malaysia", "Back to Malaysia") };
    if (ctx.country === "TH") return [{ key: "TH", title: "🇹🇭 Thailand", list: await thaiCrossings(), dirs: [{ dir: "go", label: "🇹🇭 " + L("Ke Thailand", "To Thailand") }, back] }];
    if (ctx.country === "ID") return [{ key: "ID", title: "🇮🇩 Indonesia", list: ID_X, dirs: [{ dir: "go", label: "🇮🇩 " + L("Ke Indonesia", "To Indonesia") }, back] }];
    return [
      { key: "TH", title: L("Dari Thailand", "From Thailand"), list: await thaiCrossings(), dirs: [back] },
      { key: "SG", title: L("Dari Singapura", "From Singapore"), list: SG_X, dirs: [back] },
      { key: "ID", title: L("Dari Indonesia", "From Indonesia"), list: ID_X, dirs: [back] },
    ];
  }

  const ST = {
    clear: { cls: "s-clear", ms: "LANCAR", en: "CLEAR", dot: "🟢" },
    slow: { cls: "s-slow", ms: "SEDERHANA", en: "MODERATE", dot: "🟠" },
    jam: { cls: "s-jam", ms: "SESAK", en: "JAMMED", dot: "🔴" },
    closed: { cls: "s-jam", ms: "TUTUP", en: "CLOSED", dot: "⛔" },
  };
  const ago = (ctx, m) => (m < 1 ? ctx.L("baru tadi", "just now") : m < 60 ? m + ctx.L(" min lalu", " min ago") : Math.floor(m / 60) + ctx.L(" jam lalu", " h ago"));

  function errMsg(ctx, e) {
    if (ctx.handleErr && e && (e.status === 401 || e.status === 402)) return ctx.handleErr(e);
    if (e && e.status === 401) return ctx.askLogin();
    const L = ctx.L;
    const map = {
      wait_10_min: L("Tunggu 10 minit sebelum lapor lagi untuk lintasan ini.", "Wait 10 minutes before reporting this crossing again."),
      daily_limit: L("Had harian laporan dicapai. Terima kasih!", "Daily report limit reached. Thanks!"),
      busy: L("Terlalu banyak laporan sekarang. Cuba sebentar lagi.", "Too many reports right now. Try again shortly."),
      pass_required: L("Cipta kumpulan perlukan Pas Trip (RM5.92, 7 hari). Sertai kumpulan kawan: percuma.", "Creating a group needs the Trip Pass (RM5.92, 7 days). Joining a friend's group is free."),
      not_found: L("Kod kumpulan tidak dijumpai.", "Group code not found."),
      owner_only: L("Hanya ketua kumpulan boleh buat ini.", "Only the group owner can do this."),
      not_yours: L("Anda hanya boleh padam belanja anda sendiri.", "You can only delete your own spending."),
      group_full: L("Kumpulan penuh (40 orang).", "Group is full (40 people)."),
      too_many_groups: L("Had 10 kumpulan sehari.", "Limit: 10 groups a day."),
    };
    ctx.toast(map[e && e.message] || L("Ralat. Cuba lagi.", "Error. Try again."));
  }

  // ---------- holiday banner ----------
  const iso = (d) => d.toISOString().slice(0, 10);
  const addDays = (s, n) => { const d = new Date(s + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  // Last weekend of a school holiday = the Saturday on or before (end + 2 days) and the Sunday after it.
  // Works for Group A (ends Thu/Sat) and Group B (ends Sun). Holidays shorter than 5 days (one-off extra days) are skipped.
  async function rushWeekends() {
    const cal = await getJSON("my/data/calendar.json");
    const ev = ((cal && cal.events) || []).filter((e) => e.kind === "school" && e.from && e.to && /holiday|cuti/i.test(e.name_en + " " + e.name_ms) && !/begin|bermula/i.test(e.name_en + " " + e.name_ms));
    const out = {};
    ev.forEach((e) => {
      const len = (new Date(e.to) - new Date(e.from)) / 864e5 + 1; if (len < 5) return;
      const p = new Date(addDays(e.to, 2) + "T00:00:00Z"); const back = (p.getUTCDay() + 1) % 7; // days back to Saturday
      const sat = addDays(iso(p), -back); const sun = addDays(sat, 1);
      out[sat] = { sat, sun, show_from: addDays(sat, -5), name_ms: e.name_ms.replace(/\s*\(Kumpulan [AB]\)/, ""), name_en: e.name_en.replace(/\s*\(Group [AB]\)/, "") };
    });
    return Object.values(out).sort((a, b) => (a.sat < b.sat ? -1 : 1));
  }
  async function holidayBanner(ctx) {
    const L = ctx.L; const today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10); // Malaysia date
    const w = (await rushWeekends()).find((x) => today >= x.show_from && today <= x.sun); if (!w) return "";
    const fmt = (s) => new Date(s + "T00:00:00Z").toLocaleDateString((window.NBN_LOCALE ? window.NBN_LOCALE() : "en-GB"), { day: "numeric", month: "short", timeZone: "UTC" });
    const head = ctx.country === "MY"
      ? L("Hujung minggu terakhir cuti sekolah — lebuh raya & sempadan Balik Malaysia dijangka sesak. Gerak awal pagi.", "Last weekend of the school holidays — highways and borders back to Malaysia expected to be jammed. Leave early morning.")
      : L("Balik Malaysia hujung minggu ini dijangka sesak — gerak awal pagi.", "Going back to Malaysia this weekend is expected to be jammed — leave early morning.");
    return `<div class="banner warn">🚗 <b>${ctx.esc(head)}</b> <span class="small">(${fmt(w.sat)}–${fmt(w.sun)} · ${ctx.esc(L(w.name_ms, w.name_en))})</span> <a class="small" href="#queue">🚦 ${L("Barisan live", "Live queue")}</a></div>`;
  }

  // ---------- #queue ----------
  async function viewQueue(el, ctx) {
    const L = ctx.L, esc = ctx.esc;
    const secs = await sections(ctx);
    const allDirs = [...new Map(secs.flatMap((s) => s.dirs).map((d) => [d.dir, d])).values()];
    let dir = ctx.store.get("q_dir", allDirs[allDirs.length - 1].dir); if (!allDirs.find((d) => d.dir === dir)) dir = allDirs[0].dir;
    const [q, banner] = await Promise.all([ctx.api("/api/queue/v2").catch(() => ({})), holidayBanner(ctx)]);
    const card = (x) => {
      const r = (q[x.id] || {})[dir]; const s = r && ST[r.status];
      return `<div class="card"><div class="row" style="justify-content:space-between;align-items:flex-start"><h3 style="margin:0;flex:1">${x.icon} ${esc(dir === "back" ? x.far + " → " + x.my : x.my + " → " + x.far)}</h3>
        <span class="status ${s ? s.cls : "s-none"}">${s ? s.dot + " " + L(s.ms, s.en) : L("Tiada laporan", "No reports")}</span></div>
        <p class="small">🕒 ${esc(tx(ctx, x.hours))} ${x.status === "check" ? `<span class="badge b-check">${L("semak dahulu", "check first")}</span>` : ""}
          ${r ? `· ${r.reports} ${L("laporan", "reports")}, ${L("terkini", "latest")} ${ago(ctx, r.minutes_ago)}` : ""}</p>
        ${r && r.last && r.last.length ? `<p class="small muted">${r.last.map((l) => `${ST[l.status] ? ST[l.status].dot : ""} ${ago(ctx, l.minutes_ago)}`).join(" · ")}</p>` : ""}
        ${x.note ? `<p class="small muted">${esc(tx(ctx, x.note))}${x.source ? ` <a href="${esc(x.source)}" target="_blank" rel="noopener">${L("sumber", "source")}</a>` : ""}</p>` : ""}
        <div class="row" style="flex-wrap:wrap;gap:6px"><button class="btn small ghost" data-q="${esc(x.id)}" data-s="clear">🟢 ${L("Lancar", "Clear")}</button><button class="btn small gold" data-q="${esc(x.id)}" data-s="slow">🟠 ${L("Sederhana", "Moderate")}</button>
          <button class="btn small" data-q="${esc(x.id)}" data-s="jam">🔴 ${L("Sesak", "Jammed")}</button><button class="btn small ghost" data-q="${esc(x.id)}" data-s="closed">⛔ ${L("Tutup", "Closed")}</button>
          <a class="small" target="_blank" rel="noopener" href="${esc(ctx.mapsUrl((dir === "back" ? x.my : x.far) + (x.icon === "⛴" ? " ferry terminal" : " immigration checkpoint")))}">🗺 ${L("Peta", "Map")}</a></div></div>`;
    };
    el.innerHTML = `<h1>🚦 ${L("Barisan Sempadan", "Border Queues")}</h1>${banner}
      ${allDirs.length > 1 ? `<div class="seg">${allDirs.map((d) => `<button data-dir="${d.dir}" class="${d.dir === dir ? "on" : ""}">${esc(d.label)}</button>`).join("")}</div>` : `<p><b>${esc(allDirs[0].label)}</b></p>`}
      <div class="banner">⚠ ${L("Penumpang sahaja tekan — pemandu jangan guna telefon. Jangan ambil gambar di kawasan imigresen.", "Passengers only — drivers must not use the phone. No photos in immigration areas.")}</div>
      ${secs.filter((s) => s.dirs.some((d) => d.dir === dir)).map((s) => `${secs.length > 1 ? `<h2>${esc(s.title)}</h2>` : ""}${s.list.map(card).join("")}`).join("")}
      <div class="row"><button class="btn small ghost" id="qref">🔄 ${L("Muat semula", "Refresh")}</button></div>
      <p class="small muted">🔒 ${L("Laporan tanpa nama: kami tidak simpan nama atau lokasi anda, hanya kod peranti rawak (dicincang) untuk had laporan. Semua laporan dipadam selepas 2 hari. Status = undian pengguna 3 jam terakhir, bukan data rasmi.", "Anonymous reports: we don't store your name or location, only a hashed random device code for rate limits. All reports are deleted after 2 days. Status = user votes from the last 3 hours, not official data.")}</p>`;
    $$("[data-dir]", el).forEach((b) => (b.onclick = () => { ctx.store.set("q_dir", b.dataset.dir); viewQueue(el, ctx); }));
    $("#qref", el).onclick = () => viewQueue(el, ctx);
    $$("[data-q]", el).forEach((b) => (b.onclick = async () => {
      if (!confirm(L("Anda penumpang, bukan pemandu?", "Are you a passenger, not the driver?"))) return;
      b.disabled = true;
      try { await ctx.api("/api/queue/report", { crossing: b.dataset.q, status: b.dataset.s, dir, device: device() }); ctx.toast(L("Terima kasih! Laporan dihantar.", "Thanks! Report sent.")); viewQueue(el, ctx); }
      catch (e) { b.disabled = false; errMsg(ctx, e); }
    }));
  }

  // ---------- #group ----------
  const live = { watch: null, code: null, last: 0, timer: null };
  const liveKey = (code) => "live_" + code;
  function stopLive() { if (live.watch != null && navigator.geolocation) navigator.geolocation.clearWatch(live.watch); live.watch = null; live.code = null; }
  function startLive(ctx, code) {
    if (!navigator.geolocation) return;
    if (live.code === code && live.watch != null) return; stopLive(); live.code = code;
    live.watch = navigator.geolocation.watchPosition(async (p) => {
      const until = ctx.store.get(liveKey(code), 0); if (!until || until < Date.now()) { stopLive(); return; }
      if (Date.now() - live.last < 60e3) return; live.last = Date.now();
      try { await ctx.api("/api/group/loc", { code, lat: p.coords.latitude, lng: p.coords.longitude }); } catch (e) { if (e.status === 404) stopLive(); }
    }, () => {}, { enableHighAccuracy: false, maximumAge: 30e3, timeout: 30e3 });
  }
  const km = (a, b) => { const R = 6371, r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lng - a.lng) * r;
    const h = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  const LOCAL_CUR = { TH: "THB", ID: "IDR", MY: null };

  // Who pays whom, per currency (greedy settle).
  function settle(g) {
    const out = {};
    const names = Object.fromEntries((g.members || []).map((m) => [m.id, m.name]));
    const n = Math.max(1, (g.members || []).length);
    const byCur = {};
    (g.budget || []).forEach((b) => { const c = b.cur || "RM"; (byCur[c] = byCur[c] || []).push(b); });
    Object.entries(byCur).forEach(([cur, list]) => {
      const total = list.reduce((a, b) => a + Number(b.amount || 0), 0); const share = total / n;
      const bal = {}; (g.members || []).forEach((m) => (bal[m.id] = -share));
      list.forEach((b) => { const k = b.uid && b.uid in bal ? b.uid : "?" + b.by; bal[k] = (bal[k] || 0) + Number(b.amount || 0); if (!names[k]) names[k] = b.by; });
      const cred = Object.entries(bal).filter(([, v]) => v > 0.005).map(([k, v]) => ({ k, v })).sort((a, b) => b.v - a.v);
      const debt = Object.entries(bal).filter(([, v]) => v < -0.005).map(([k, v]) => ({ k, v: -v })).sort((a, b) => b.v - a.v);
      const pays = []; let i = 0, j = 0;
      while (i < debt.length && j < cred.length) { const x = Math.min(debt[i].v, cred[j].v); pays.push({ from: names[debt[i].k] || "?", to: names[cred[j].k] || "?", amt: x });
        debt[i].v -= x; cred[j].v -= x; if (debt[i].v < 0.005) i++; if (cred[j].v < 0.005) j++; }
      out[cur] = { total, share, pays };
    });
    return out;
  }
  const money = (cur, v) => (cur === "IDR" ? "Rp" + Math.round(v).toLocaleString("en") : cur === "THB" ? Math.round(v * 100) / 100 + " ฿" : "RM" + v.toFixed(2));

  function planHtml(ctx, g) {
    const L = ctx.L, esc = ctx.esc, p = g.plan, st = g.plan_state || {};
    if (!p) return `<div class="card"><p class="muted">${L("Belum ada plan trip dalam kumpulan ini.", "No trip plan in this group yet.")}</p>
      ${g.owner ? `<button class="btn" id="gpick">📋 ${L("Lampir plan saya", "Attach my plan")}</button><p class="small muted">${L("Atau buka plan anda dan tekan \"Kongsi ke kumpulan\".", "Or open your plan and tap \"Share to group\".")}</p>` : `<p class="small muted">${L("Ketua kumpulan boleh lampirkan plan AI.", "The group owner can attach an AI plan.")}</p>`}</div>`;
    const places = ctx.places || [];
    let done = 0, all = 0;
    const days = (p.days || []).map((d, di) => `<details class="card" ${di === 0 ? "open" : ""}><summary><b>${L("Hari", "Day")} ${esc(d.day || di + 1)}</b> ${esc(d.title || "")}</summary>
      ${(d.items || []).map((it, ii) => { const k = di + "-" + ii, s = st[k] || {}; all++; if (s.done) done++;
        const pl = it.place_id && places.find((x) => x.id === it.place_id);
        return `<div class="item"><span class="t">${esc(it.time || "")}</span><div style="flex:1">
          <label class="check" style="padding:0"><input type="checkbox" data-tick="${k}" ${s.done ? "checked" : ""}> <span ${s.done ? `style="text-decoration:line-through;opacity:.7"` : ""}><b>${esc(it.title)}</b></span></label>
          ${it.note ? `<div class="small muted">${esc(it.note)}</div>` : ""}
          ${pl ? `<a class="small" target="_blank" rel="noopener" href="${esc(ctx.mapsUrl(pl.name + " " + (pl.town || "")))}">🗺 ${esc(pl.name)}</a>` : ""}
          ${s.done && s.by ? `<div class="small muted">✔ ${esc(s.by)}</div>` : ""}
          ${(s.notes || []).map((n) => `<div class="small">💬 <b>${esc(n.by)}</b>: ${esc(n.text)}</div>`).join("")}
          <div class="row" style="margin-top:4px"><input data-note-in="${k}" placeholder="${L("Tambah nota…", "Add a note…")}" style="flex:1" maxlength="300"><button class="btn small ghost" data-note="${k}">+</button></div>
        </div></div>`; }).join("")}</details>`).join("");
    return `<div class="card frame"><h2 style="margin-top:0">${esc(p.title || L("Plan trip", "Trip plan"))}</h2>
      <p class="small muted">${L("Dikongsi oleh", "Shared by")} ${esc(g.plan_by || "")} · ✔ ${done}/${all}</p>
      <div class="progress"><i style="width:${all ? Math.round((done / all) * 100) : 0}%"></i></div></div>${days}
      ${(p.tips || []).length ? `<div class="card"><h3>💡 Tips</h3><ul>${p.tips.map((t) => `<li class="small">${esc(t)}</li>`).join("")}</ul></div>` : ""}
      ${g.owner ? `<div class="row"><button class="btn small ghost" id="gpick">🔁 ${L("Tukar plan", "Change plan")}</button><button class="btn small ghost" id="gclear">🗑 ${L("Buang plan", "Remove plan")}</button></div>` : ""}`;
  }

  async function pickPlan(ctx, code, after) {
    const L = ctx.L, esc = ctx.esc;
    let plans = [];
    try { plans = await ctx.api("/api/plans", { country: ctx.country }); } catch (e) { return errMsg(ctx, e); }
    plans = (plans || []).map((x) => x.plan || x).filter((p) => p && (p.country || "TH") === ctx.country);
    if (!plans.length) return ctx.toast(L("Tiada plan disimpan lagi. Buat plan dahulu.", "No saved plans yet. Make a plan first."));
    ctx.modal(`<h2>📋 ${L("Pilih plan", "Pick a plan")}</h2>${plans.map((p, i) => `<button class="pill" style="display:block;margin:6px 0" data-pp="${i}">${esc(p.title || "Plan")}</button>`).join("")}`, (m) => {
      $$("[data-pp]", m).forEach((b) => (b.onclick = async () => {
        try { await ctx.api("/api/group/plan/set", { code, plan: plans[+b.dataset.pp] }); ctx.closeModal(); ctx.toast(L("Plan dikongsi ke kumpulan.", "Plan shared to the group.")); after && after(); } catch (e) { errMsg(ctx, e); }
      }));
    });
  }

  async function viewGroup(el, ctx) {
    const L = ctx.L, esc = ctx.esc;
    const qs = new URLSearchParams((location.hash.split("?")[1] || ""));
    const want = (qs.get("code") || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!ctx.me) { el.innerHTML = `<h1>👨‍👩‍👧 ${L("Kumpulan Trip", "Trip Group")}</h1><p class="muted">${L("Log masuk untuk cipta atau sertai kumpulan.", "Log in to create or join a group.")}</p>`; if (want) ctx.store.set("group_pending", want); return ctx.askLogin(); }
    const pending = want || ctx.store.get("group_pending", ""); if (pending) ctx.store.set("group_pending", "");
    let code = ctx.store.get("group", "");
    let tab = ctx.store.get("group_tab", "plan");
    const mine = await ctx.api("/api/group/mine").catch(() => []);
    el.innerHTML = `<h1>👨‍👩‍👧 ${L("Kumpulan Trip", "Trip Group")}</h1>
      <p class="muted small">${L("Peribadi: hanya ahli dengan kod boleh lihat. Plan, chat, konvoi & belanja bersama.", "Private: only members with the code can see it. Plan, chat, convoy & shared spending.")}</p>
      ${(mine || []).length ? `<div class="pills">${mine.map((m) => `<button class="pill ${m.code === code ? "on" : ""}" data-gm="${esc(m.code)}">${esc(m.name)} · ${m.members}👤</button>`).join("")}</div>` : ""}
      <details class="card" ${(mine || []).length ? "" : "open"}><summary><b>➕ ${L("Cipta / sertai kumpulan", "Create / join a group")}</b></summary>
        <div class="row" style="margin-top:6px"><input id="gname" placeholder="${L("Nama trip, cth: Hatyai Geng Raya", "Trip name, e.g. Hatyai Raya Gang")}" maxlength="60" style="flex:1"><button class="btn small" id="gcreate">${L("Cipta", "Create")}</button></div>
        <p class="small muted">${L("Cipta perlukan Pas Trip. Sertai kumpulan kawan: percuma.", "Creating needs the Trip Pass. Joining a friend's group: free.")}</p>
        <div class="row"><input id="gcode" placeholder="${L("Kod kumpulan (6 huruf)", "Group code (6 letters)")}" value="${esc(pending)}" maxlength="10" style="flex:1;text-transform:uppercase"><button class="btn small ghost" id="gjoin">${L("Sertai", "Join")}</button></div></details>
      <div id="gview"></div>`;

    const join = async (c) => { try { const g = await ctx.api("/api/group/join", { code: c }); ctx.store.set("group", g.code); code = g.code; show(); } catch (e) { errMsg(ctx, e); } };
    $("#gcreate", el).onclick = async () => { try { const g = await ctx.api("/api/group/create", { name: $("#gname", el).value, country: ctx.country }); ctx.store.set("group", g.code); code = g.code; viewGroup(el, ctx); } catch (e) { errMsg(ctx, e); } };
    $("#gjoin", el).onclick = () => join($("#gcode", el).value.trim());
    $$("[data-gm]", el).forEach((b) => (b.onclick = () => { ctx.store.set("group", b.dataset.gm); viewGroup(el, ctx); }));

    let poll = null; let g = null;
    const box = () => $("#gview", el);
    async function show(quiet) {
      if (!el.isConnected || !box()) { clearInterval(poll); return; }
      // Don't redraw while the user is typing.
      const ae = document.activeElement; if (quiet && ae && box().contains(ae) && ae.tagName === "INPUT" && ae.value) return;
      try { g = await ctx.api("/api/group/get", { code }); }
      catch (e) { if (e.status === 404) { ctx.store.set("group", ""); box().innerHTML = ""; } else if (!quiet) errMsg(ctx, e); return; }
      const until = ctx.store.get(liveKey(g.code), 0); const liveOn = until > Date.now() && g.locs.some((l) => l.mine);
      if (liveOn) startLive(ctx, g.code); else if (live.code === g.code) stopLive();
      const myLoc = g.locs.find((l) => l.mine);
      const invite = BASE + (ctx.country === "TH" ? "" : ctx.country.toLowerCase() + "/") + "#group?code=" + g.code;
      const tabs = [["plan", "🗓 Plan"], ["chat", "💬 Chat"], ["convoy", "🚗 " + L("Konvoi", "Convoy")], ["spend", "💰 " + L("Belanja", "Spend")]];
      let body = "";
      if (tab === "plan") body = planHtml(ctx, g);
      else if (tab === "chat") body = `<div class="card"><div id="gchat" style="max-height:320px;overflow:auto">${g.msgs.length ? g.msgs.map((m) => `<div class="small" style="margin:3px 0"><b>${esc(m.by)}</b>: ${esc(m.text)} <span class="muted">${new Date(m.t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span></div>`).join("") : `<p class="muted small">${L("Belum ada mesej.", "No messages yet.")}</p>`}</div>
          <div class="row" style="margin-top:6px"><input id="gmsg" style="flex:1" maxlength="500" placeholder="${L("Tulis mesej…", "Write a message…")}"><button class="btn small" id="gsend">➜</button></div></div>`;
      else if (tab === "convoy") body = `<div class="card">
          ${liveOn ? `<div class="banner">📡 ${L("Lokasi live anda dikongsi sehingga", "Your live location is shared until")} <b>${new Date(until).toLocaleString([], { weekday: "short", hour: "2-digit", minute: "2-digit" })}</b>. ${L("Dihantar setiap ~1 minit semasa halaman ini dibuka.", "Sent about every minute while this page is open.")}</div>
            <button class="btn small ghost" id="glocstop">⏹ ${L("Henti kongsi lokasi", "Stop sharing location")}</button>`
            : `<p class="small">${L("Kongsi lokasi hanya dengan ahli kumpulan ini. Tamat sendiri, maksimum 24 jam. Anda boleh henti bila-bila masa.", "Share your location only with this group's members. Expires by itself, max 24 hours. Stop any time.")}</p>
            <div class="row"><button class="btn small" data-live="1">📍 1 ${L("jam", "h")}</button><button class="btn small" data-live="8">📍 8 ${L("jam", "h")}</button><button class="btn small" data-live="24">📍 24 ${L("jam", "h")}</button></div>`}
          <p class="small muted">⚠ ${L("Pemandu: jangan guna telefon semasa memandu — biar penumpang lihat.", "Drivers: don't use the phone while driving — let a passenger check.")}</p>
          ${g.locs.length ? g.locs.map((l) => `<div class="item small"><div style="flex:1"><b>${esc(l.name)}</b>${l.mine ? " (" + L("anda", "you") + ")" : ""} · ${ago(ctx, l.minutes_ago)}${myLoc && !l.mine ? ` · ~${km(myLoc, l).toFixed(1)} km` : ""}</div>
            <a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${l.lat},${l.lng}">🗺</a></div>`).join("") : `<p class="muted small">${L("Belum ada ahli kongsi lokasi.", "No one is sharing location yet.")}</p>`}</div>`;
      else {
        const loc = LOCAL_CUR[g.country || ctx.country]; const cur = ctx.store.get("gcur", "RM"); const S = settle(g);
        body = `<div class="card">${(g.budget || []).length ? g.budget.map((b, i) => `<div class="item small"><div style="flex:1"><b>${esc(b.by)}</b> · ${esc(b.what || "-")}</div><b>${money(b.cur || "RM", Number(b.amount))}</b>
            ${g.owner || b.uid === g.me ? `<button class="btn small ghost" data-del="${i}" title="${L("Padam", "Delete")}">✕</button>` : ""}</div>`).join("") : `<p class="muted small">${L("Belum ada belanja.", "No spending yet.")}</p>`}
          <div class="row" style="margin-top:6px"><input id="gwhat" placeholder="${L("Apa (cth: minyak)", "What (e.g. fuel)")}" maxlength="60" style="flex:2"><input id="gamt" placeholder="0.00" inputmode="decimal" style="flex:1">
            ${loc ? `<select id="gcur" style="width:auto">${["RM", loc].map((c) => `<option ${c === cur ? "selected" : ""}>${c}</option>`).join("")}</select>` : ""}<button class="btn small" id="gspend">+</button></div></div>
          ${Object.entries(S).map(([c, s]) => `<div class="card frame"><h3 style="margin-top:0">${L("Jumlah", "Total")} ${money(c, s.total)} · ${L("seorang", "each")} ${money(c, s.share)} (${g.members.length} ${L("orang", "people")})</h3>
            ${s.pays.length ? s.pays.map((p) => `<div class="small">➡ <b>${esc(p.from)}</b> ${L("bayar", "pays")} <b>${esc(p.to)}</b> ${money(c, p.amt)}</div>`).join("") : `<p class="small muted">${L("Semua sudah seimbang.", "All settled.")}</p>`}</div>`).join("")}
          <p class="small muted">${L("Bahagi sama rata antara semua ahli. Pembayaran dibuat sendiri antara ahli — app ini tidak pegang wang.", "Split equally between all members. Members pay each other directly — this app doesn't hold money.")}</p>`;
      }
      box().innerHTML = `<div class="card frame"><div class="row" style="justify-content:space-between"><h2 style="margin:0">${esc(g.name)}</h2><span class="badge b-cert">${L("kod", "code")} ${esc(g.code)}</span></div>
          <p class="small">${g.members.map((m) => esc(m.name) + (m.owner ? " 👑" : "")).join(", ")}</p>
          <div class="row"><button class="btn small gold" id="ginv">📤 ${L("Jemput kawan", "Invite friends")}</button><button class="btn small ghost" id="gleave">${L("Keluar kumpulan", "Leave group")}</button></div></div>
        <div class="seg">${tabs.map(([k, v]) => `<button data-gt="${k}" class="${k === tab ? "on" : ""}">${v}</button>`).join("")}</div>${body}`;
      const chat = $("#gchat", el); if (chat) chat.scrollTop = chat.scrollHeight;
      bind(invite);
    }
    function bind(invite) {
      const b = box();
      $$("[data-gt]", b).forEach((x) => (x.onclick = () => { tab = x.dataset.gt; ctx.store.set("group_tab", tab); show(); }));
      $("#ginv", b).onclick = async () => {
        const text = (ctx.lang === "zh" ? `来加入我在 NBN Travel 的行程团体 "${g.name}"。代码：${g.code}` : ctx.lang === "ta" ? `NBN Travel-இல் என் பயணக் குழு "${g.name}"-இல் சேருங்கள். குறியீடு: ${g.code}` : L(`Jom sertai kumpulan trip "${g.name}" di NBN Travel. Kod: ${g.code}`, `Join my trip group "${g.name}" on NBN Travel. Code: ${g.code}`));
        if (navigator.share) { try { await navigator.share({ title: "NBN Travel", text, url: invite }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
        window.open("https://wa.me/?text=" + encodeURIComponent(text + "\n" + invite), "_blank", "noopener");
      };
      $("#gleave", b).onclick = async () => { if (!confirm(L("Keluar dari kumpulan ini? Lokasi anda akan dipadam.", "Leave this group? Your location will be removed."))) return;
        try { await ctx.api("/api/group/leave", { code }); ctx.store.set(liveKey(code), 0); stopLive(); ctx.store.set("group", ""); viewGroup(el, ctx); } catch (e) { errMsg(ctx, e); } };
      const send = async () => { const i = $("#gmsg", b); if (!i.value.trim()) return; try { await ctx.api("/api/group/msg", { code, text: i.value }); i.value = ""; show(); } catch (e) { errMsg(ctx, e); } };
      if ($("#gsend", b)) { $("#gsend", b).onclick = send; $("#gmsg", b).onkeydown = (e) => { if (e.key === "Enter") send(); }; }
      $$("[data-live]", b).forEach((x) => (x.onclick = () => {
        const h = +x.dataset.live;
        if (!navigator.geolocation) return ctx.toast(L("Peranti tidak sokong lokasi.", "Device doesn't support location."));
        if (!confirm((ctx.lang === "zh" ? `只与 "${g.name}" 成员分享实时位置 ${h} 小时？` : ctx.lang === "ta" ? `"${g.name}" உறுப்பினர்களுடன் மட்டும் ${h} மணிநேரம் நேரலை இருப்பிடத்தைப் பகிரவா?` : L(`Kongsi lokasi live dengan ahli "${g.name}" sahaja selama ${h} jam?`, `Share your live location with "${g.name}" members only for ${h} h?`)))) return;
        navigator.geolocation.getCurrentPosition(async (p) => {
          try { await ctx.api("/api/group/loc", { code, lat: p.coords.latitude, lng: p.coords.longitude, hours: h, start: true });
            ctx.store.set(liveKey(code), Date.now() + h * 3600e3); live.last = Date.now(); show(); } catch (e) { errMsg(ctx, e); }
        }, () => ctx.toast(L("Izin lokasi ditolak.", "Location permission denied.")), { timeout: 20e3 });
      }));
      if ($("#glocstop", b)) $("#glocstop", b).onclick = async () => { ctx.store.set(liveKey(code), 0); stopLive(); await ctx.api("/api/group/loc/stop", { code }).catch(() => {}); show(); };
      if ($("#gspend", b)) $("#gspend", b).onclick = async () => {
        const cur = $("#gcur", b) ? $("#gcur", b).value : "RM"; ctx.store.set("gcur", cur);
        const amt = parseFloat(String($("#gamt", b).value).replace(/,/g, "")); if (!(amt > 0)) return ctx.toast(L("Masukkan jumlah.", "Enter an amount."));
        try { await ctx.api("/api/group/spend", { code, what: $("#gwhat", b).value, amount: amt, cur }); show(); } catch (e) { errMsg(ctx, e); } };
      $$("[data-del]", b).forEach((x) => (x.onclick = async () => { if (!confirm(L("Padam belanja ini?", "Delete this spending?"))) return;
        try { await ctx.api("/api/group/spend/del", { code, idx: +x.dataset.del }); show(); } catch (e) { errMsg(ctx, e); } }));
      $$("[data-tick]", b).forEach((x) => (x.onchange = async () => { try { await ctx.api("/api/group/plan/tick", { code, key: x.dataset.tick, done: x.checked }); show(); } catch (e) { errMsg(ctx, e); } }));
      $$("[data-note]", b).forEach((x) => (x.onclick = async () => { const i = $(`[data-note-in="${x.dataset.note}"]`, b); if (!i.value.trim()) return;
        try { await ctx.api("/api/group/plan/note", { code, key: x.dataset.note, text: i.value }); show(); } catch (e) { errMsg(ctx, e); } }));
      if ($("#gpick", b)) $("#gpick", b).onclick = () => pickPlan(ctx, code, show);
      if ($("#gclear", b)) $("#gclear", b).onclick = async () => { if (!confirm(L("Buang plan dari kumpulan? Tanda & nota akan hilang.", "Remove the plan from the group? Ticks & notes will be lost."))) return;
        try { await ctx.api("/api/group/plan/clear", { code }); show(); } catch (e) { errMsg(ctx, e); } };
    }

    if (pending && pending !== code) await join(pending);
    else if (code) await show();
    clearInterval(viewGroup._poll);
    poll = viewGroup._poll = setInterval(() => { if (!el.isConnected || !/^#group/.test(location.hash)) { clearInterval(poll); return; } if (code && !document.hidden) show(true); }, 20e3);
  }

  // ---------- "Share plan to group" helper ----------
  const shared = {}; let shareSeq = 0;
  function sharePlanButton(plan, ctx) {
    if (!plan || !(plan.days || []).length) return "";
    const id = "sp" + ++shareSeq; shared[id] = plan;
    return `<button class="btn small ghost" data-share-plan="${id}">👨‍👩‍👧 ${ctx.L("Kongsi plan ke kumpulan", "Share plan to group")}</button>`;
  }
  function bindShare(root, ctx) {
    const L = ctx.L, esc = ctx.esc;
    $$("[data-share-plan]", root || document).forEach((b) => (b.onclick = async () => {
      const plan = shared[b.dataset.sharePlan]; if (!plan) return;
      if (!ctx.me) return ctx.askLogin();
      const mine = ((await ctx.api("/api/group/mine").catch((e) => { errMsg(ctx, e); return null; })) || []).filter((m) => m.owner);
      const put = async (code) => { try { await ctx.api("/api/group/plan/set", { code, plan }); ctx.closeModal(); ctx.store.set("group", code); ctx.store.set("group_tab", "plan");
        ctx.toast(L("Plan dikongsi! Semua ahli boleh lihat.", "Plan shared! All members can see it.")); location.hash = "#group"; } catch (e) { errMsg(ctx, e); } };
      ctx.modal(`<h2>👨‍👩‍👧 ${L("Kongsi ke kumpulan", "Share to group")}</h2>
        ${mine.length ? mine.map((m) => `<button class="pill" style="display:block;margin:6px 0" data-sg="${esc(m.code)}">${esc(m.name)} · ${m.members}👤${m.has_plan ? " · " + L("ganti plan", "replace plan") : ""}</button>`).join("")
          : `<p class="muted">${L("Anda belum ketuai mana-mana kumpulan.", "You don't own any group yet.")}</p>`}
        <div class="row" style="margin-top:8px"><input id="sgname" placeholder="${L("Nama kumpulan baharu", "New group name")}" value="${esc(plan.title || "")}" maxlength="60" style="flex:1"><button class="btn small" id="sgnew">${L("Cipta & kongsi", "Create & share")}</button></div>
        <p class="small muted">${L("Hanya ketua kumpulan boleh kongsi plan. Cipta kumpulan perlukan Pas Trip.", "Only the group owner can share a plan. Creating a group needs the Trip Pass.")}</p>`, (m) => {
        $$("[data-sg]", m).forEach((x) => (x.onclick = () => put(x.dataset.sg)));
        $("#sgnew", m).onclick = async () => { try { const g = await ctx.api("/api/group/create", { name: $("#sgname", m).value, country: ctx.country }); await put(g.code); } catch (e) { ctx.closeModal(); errMsg(ctx, e); } };
      });
    }));
  }

  window.NBN_FX.group = {
    views: { group: viewGroup, queue: viewQueue },
    tiles: [
      { hash: "group", icon: "👨‍👩‍👧", ms: "Kumpulan", en: "Group", sub_ms: "Plan, chat & konvoi", sub_en: "Plan, chat & convoy" },
      { hash: "queue", icon: "🚦", ms: "Barisan sempadan", en: "Border queue", sub_ms: "Live dari pengguna", sub_en: "Live from users" },
    ],
    homeCards: async (ctx) => holidayBanner(ctx).catch(() => ""),
    init: () => {},
    sharePlanButton, bindShare, holidayBanner, rushWeekends,
  };
})();
