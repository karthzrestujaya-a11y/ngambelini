/* NBN Travel — shared Pemburu Halal community (route #community) for TH, ID and MY.
 *
 * What it does
 *  - Community screen: my points/level/badges + share-badge card (canvas), treasure-hunt quests per town,
 *    add a place (+10, cert photo +20), recently found places with "update" (+5), monthly town leaderboard,
 *    town crowns, Hall of Fame (year), town forum (topics, threads, replies, upvote +2 to the author, report).
 *  - Same points rules as Thailand (server enforces them in travel_award): new place 10 · cert photo 20 ·
 *    update 5 · upvoted answer 2 · caps 50 pts, 5 places, 3 certificates a day. Levels Bronze 100 / Silver 500 / Gold 1500.
 *  - NBN user ratings: NBN_FX.community.ratingWidget(place, ctx) -> { html, bind(rootEl) } ("👍 Sedap / 👎 Tak sedap",
 *    1 vote per user per place, tap again to remove). NBN_FX.community.ratings(ctx, town) -> { counts, mine } (cached),
 *    NBN_FX.community.isLiked(place, r) for the "Disukai pengguna NBN" filter, likedPill(ctx, on) for the toggle.
 *  - Also exported for other modules: addPlaceForm(ctx, { sec, lat, lng }) (MAP "add a place here"), updatePlace(place, ctx).
 *
 * /api paths (all served by public.travel_api in supabase/travel_api.sql; every call sends country = ctx.country)
 *   GET  leaderboard?town&country · places/community?town&country · forum?town&topic&lang&country · places/ratings?town&country · me
 *   POST places/add · places/update · forum/thread · forum/reply · forum/upvote · forum/report · places/rate
 *
 * Data: ctx.places (country places file), ctx.towns (normalised .name). Thai towns.json quests are used for TH when present;
 * for ID/MY quests are computed here from ctx.places + community places against the same targets as build_data.py.
 */
(function () {
  window.NBN_FX = window.NBN_FX || {};
  const LEVELS = [{ name: "Bronze", min: 100 }, { name: "Silver", min: 500 }, { name: "Gold", min: 1500 }];
  // Same targets as app/scripts/build_data.py (Thai quests). Malaysia skips money changers (no need at home).
  const QUEST_TARGETS = {
    TH: [["halal_restaurant", 10], ["mosque", 3], ["prayer_room", 2], ["money_changer", 3], ["cafe", 5]],
    ID: [["halal_restaurant", 10], ["mosque", 3], ["prayer_room", 2], ["money_changer", 3], ["cafe", 5]],
    MY: [["halal_restaurant", 10], ["mosque", 3], ["prayer_room", 2], ["cafe", 5]],
  };
  const COUNTRY = { TH: { ms: "Thailand", flag: "🇹🇭", title: "NBN Travel Thailand" }, ID: { ms: "Indonesia", flag: "🇮🇩", title: "NBN Travel Indonesia" }, MY: { ms: "Malaysia", flag: "🇲🇾", title: "NBN Travel Malaysia" } };

  const cc = (ctx) => (["TH", "ID", "MY"].includes(ctx.country) ? ctx.country : "TH");
  const q = (o) => Object.entries(o).filter(([, v]) => v != null && v !== "").map(([k, v]) => k + "=" + encodeURIComponent(v)).join("&");
  const $ = (s, el) => el.querySelector(s);
  const $$ = (s, el) => [...el.querySelectorAll(s)];
  const townOf = (ctx) => ctx.town || (ctx.towns && ctx.towns[0] && ctx.towns[0].name) || "";

  function catName(c, L) {
    return ({ halal_restaurant: L("Makanan halal", "Halal food"), restaurant: L("Kedai makan", "Restaurant"), mosque: L("Masjid", "Mosque"), prayer_room: L("Surau", "Prayer room"),
      cafe: L("Kafe", "Cafe"), night_market: L("Pasar malam", "Night market"), market: L("Pasar", "Market"), mall: L("Pusat beli-belah", "Mall"), attraction: L("Tarikan", "Attraction"),
      money_changer: L("Tukar wang", "Money changer"), transport: L("Pengangkutan", "Transport"), petrol: L("Minyak", "Petrol") })[c] || c;
  }
  function handleErr(e, ctx) {
    const L = ctx.L;
    if (e && e.status === 401) return ctx.askLogin();
    const map = { duplicate: L("Tempat ini sudah ada dalam senarai.", "This place is already listed."), daily_places: L("Had harian: 5 tempat baharu sehari.", "Daily limit: 5 new places a day."),
      daily_certs: L("Had harian: 3 foto sijil sehari.", "Daily limit: 3 certificate photos a day."), moderation: L("Mesej ini disekat oleh moderasi.", "This message was blocked by moderation."),
      name_town_photo_required: L("Nama dan foto diperlukan.", "Name and photo required."), title_required: L("Tulis tajuk dulu.", "Write a title first."),
      daily_ratings: L("Had harian undian dicapai. Cuba esok.", "Daily vote limit reached. Try tomorrow.") };
    if (/Coming soon|datang/i.test((e && e.message) || "")) return ctx.toast(e.message);
    ctx.toast(map[e && e.message] || L("Ralat. Cuba lagi.", "Error. Try again."));
  }
  function readImage(file, max, qual) {
    return new Promise((resolve, reject) => {
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => { const s = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); resolve(c.toDataURL("image/jpeg", qual)); };
      img.onerror = reject; img.src = url;
    });
  }
  async function refreshMe(ctx) { try { const me = await ctx.api("/api/me"); ctx.me = me; return me; } catch (e) { return ctx.me || null; } }

  // ---------- quests ----------
  function quests(ctx, town, community) {
    const t = (ctx.towns || []).find((x) => x.name === town);
    if (cc(ctx) === "TH" && t && Array.isArray(t.quests)) return t.quests;
    const all = (ctx.places || []).filter((p) => p.town === town).concat(community || []);
    const n = (cat) => all.filter((p) => p.category === cat).length;
    return (QUEST_TARGETS[cc(ctx)] || QUEST_TARGETS.TH).map(([category, target]) => ({ category, have: n(category), target })).filter((x) => x.have < x.target);
  }

  // ---------- add / update place ----------
  function addPlaceForm(ctx, opts) {
    opts = opts || {}; const L = ctx.L, esc = ctx.esc, town = opts.town || townOf(ctx), C = cc(ctx);
    if (!ctx.me) return ctx.askLogin(() => addPlaceForm(ctx, opts));
    const hasSpot = opts.lat != null && opts.lng != null;
    const types = [["halal_restaurant", L("Kedai makan — HALAL", "Food — HALAL")], ["restaurant", L("Kedai makan — BUKAN halal", "Food — NON-halal")], ["cafe", catName("cafe", L)],
      ["mosque", catName("mosque", L)], ["prayer_room", catName("prayer_room", L)], [C === "TH" ? "night_market" : "market", catName(C === "TH" ? "night_market" : "market", L)],
      ...(C === "MY" ? [] : [["money_changer", catName("money_changer", L)]]), ["attraction", catName("attraction", L)]];
    const cuis = { TH: [["malay", L("Melayu", "Malay")], ["siam", L("Siam / Thai", "Thai")], ["chinese", L("Cina", "Chinese")], ["indian", L("India", "Indian")], ["western", L("Barat / Arab", "Western / Arab")]],
      ID: [["indonesian", L("Indonesia", "Indonesian")], ["padang", "Padang / Minang"], ["malay", L("Melayu", "Malay")], ["chinese", L("Cina", "Chinese")], ["indian", L("India", "Indian")], ["western", L("Barat / Arab", "Western / Arab")]],
      MY: [["malay", L("Melayu", "Malay")], ["chinese", L("Cina", "Chinese")], ["indian", L("India / Mamak", "Indian / Mamak")], ["local", L("Masakan tempatan", "Local")], ["western", L("Barat / Arab", "Western / Arab")]] }[C];
    const pre = opts.sec === "nonhalal" ? "restaurant" : opts.sec === "pray" ? "mosque" : opts.category || "halal_restaurant";
    ctx.modal(`<h2>➕ ${L("Tambah tempat", "Add a place")} · ${esc(town)}</h2><label>${L("Nama kedai/tempat", "Shop/place name")}</label><input id="cxn" maxlength="80">
      <label>${L("Jenis", "Type")}</label><select id="cxc">${types.map(([c, n]) => `<option value="${c}" ${c === pre ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>
      <label>${L("Jenis masakan", "Cuisine")}</label><select id="cxcu">${cuis.map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("")}</select>
      <label>${L("Foto depan kedai (wajib)", "Shopfront photo (required)")}</label><input type="file" accept="image/*" capture="environment" id="cxp">
      <label>${L("Foto sijil halal (pilihan, +20)", "Halal certificate photo (optional, +20)")}</label><input type="file" accept="image/*" capture="environment" id="cxcert">
      <label>${L("Nota", "Note")}</label><input id="cxnote" maxlength="300" placeholder="${L("cth: dekat masjid besar, nasi campur sedap", "e.g. near the big mosque")}">
      ${hasSpot ? `<p class="small">📍 ${L("Lokasi dari peta", "Location from map")}: ${Number(opts.lat).toFixed(5)}, ${Number(opts.lng).toFixed(5)}</p>` : `<label class="check"><input type="checkbox" id="cxgps" checked> ${L("Guna lokasi saya sekarang", "Use my current location")}</label>`}
      <button class="btn" id="cxgo">${L("Hantar", "Submit")}</button><p class="small muted">${L("Tanda halal ✔ hanya selepas sijil disemak. Tiada mata untuk pendua atau gambar kabur.", "Halal ✔ only after the certificate is checked. No points for duplicates or blurry photos.")}</p>`, (m) => {
      $("#cxgo", m).onclick = async () => {
        const f = $("#cxp", m).files[0]; const name = $("#cxn", m).value.trim();
        if (!f || !name) return ctx.toast(L("Nama dan foto diperlukan.", "Name and photo required."));
        $("#cxgo", m).disabled = true; const cat = $("#cxc", m).value;
        const send = async (lat, lng) => { try {
          const photo = await readImage(f, 1024, 0.7); const cf = $("#cxcert", m).files[0]; const cert = cf ? await readImage(cf, 1400, 0.8) : null;
          const r = await ctx.api("/api/places/add", { country: C, name, town, category: cat, cuisine: $("#cxcu", m).value, halal: cat === "halal_restaurant" ? true : cat === "restaurant" ? false : null,
            note: $("#cxnote", m).value, photo, cert_photo: cert, lat, lng });
          ctx.closeModal(); ctx.toast(`🎉 +${r.points} ${L("mata! Terima kasih Pemburu.", "points! Thanks, Hunter.")}`); await refreshMe(ctx);
          if (opts.onDone) opts.onDone(r); else ctx.route();
        } catch (e) { $("#cxgo", m).disabled = false; handleErr(e, ctx); } };
        if (hasSpot) return send(Number(opts.lat), Number(opts.lng));
        if ($("#cxgps", m).checked && navigator.geolocation) navigator.geolocation.getCurrentPosition((p) => send(p.coords.latitude, p.coords.longitude), () => send(null, null), { timeout: 8000 });
        else send(null, null);
      };
    });
  }
  function updatePlace(place, ctx) {
    const L = ctx.L;
    if (!ctx.me) return ctx.askLogin(() => updatePlace(place, ctx));
    ctx.modal(`<h2>${L("Kemas kini tempat", "Update place")}</h2><p><b>${ctx.esc(place.name)}</b></p><p class="muted">${L("Waktu buka berubah? Kedai tutup? Menu baharu? (+5 mata)", "Hours changed? Shop closed? New menu? (+5 points)")}</p>
      <textarea id="cxu" maxlength="300"></textarea><button class="btn" id="cxugo">${L("Hantar", "Send")}</button>`, (m) => {
      $("#cxugo", m).onclick = async () => {
        if (!$("#cxu", m).value.trim()) return ctx.toast(L("Tulis nota dulu.", "Write a note first."));
        try { const r = await ctx.api("/api/places/update", { country: cc(ctx), place_id: place.id, town: place.town || townOf(ctx), note: $("#cxu", m).value });
          ctx.closeModal(); ctx.toast(`+${r.points} ${L("mata", "points")}`); refreshMe(ctx); } catch (e) { handleErr(e, ctx); }
      };
    });
  }

  // ---------- NBN user ratings ----------
  const rCache = {};
  function ratings(ctx, town, fresh) {
    const key = cc(ctx) + "|" + (town || townOf(ctx));
    if (!rCache[key] || fresh) rCache[key] = ctx.api("/api/places/ratings?" + q({ town: town || townOf(ctx), country: cc(ctx) })).catch(() => ({ counts: {}, mine: {} }));
    return rCache[key];
  }
  const isLiked = (p, r) => { const c = r && r.counts && r.counts[p.id]; return !!c && c.up > 0 && c.up > c.down; };
  const likeScore = (p, r) => { const c = (r && r.counts && r.counts[p.id]) || { up: 0, down: 0 }; return c.up - c.down; };
  function likedPill(ctx, on) { return `<button class="pill ${on ? "on" : ""}" data-nbnliked="1">❤ ${ctx.L("Disukai pengguna NBN", "Liked by NBN users")}</button>`; }
  function ratingWidget(place, ctx) {
    const L = ctx.L, esc = ctx.esc, town = place.town || townOf(ctx);
    const html = `<span class="nbn-rate row small" style="gap:6px" data-rid="${esc(place.id)}" data-rtown="${esc(town)}">
      <button class="btn small ghost" data-rv="1" title="${L("Sedap", "Tasty")}">👍 ${L("Sedap", "Tasty")} <b data-rc="up">·</b></button>
      <button class="btn small ghost" data-rv="-1" title="${L("Tak sedap", "Not tasty")}">👎 ${L("Tak sedap", "Not tasty")} <b data-rc="down">·</b></button></span>`;
    return { html, bind: (root) => bindRatings(root || document, ctx) };
  }
  function paint(w, c, mine) {
    $('[data-rc="up"]', w).textContent = c.up || 0; $('[data-rc="down"]', w).textContent = c.down || 0;
    $$("[data-rv]", w).forEach((b) => { const on = String(mine || 0) === b.dataset.rv; b.classList.toggle("ghost", !on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
  }
  // Fills counts + wires taps for every .nbn-rate inside root (safe to call again after re-render).
  async function bindRatings(root, ctx) {
    const ws = $$(".nbn-rate", root).filter((w) => !w.dataset.bound); if (!ws.length) return;
    const towns = [...new Set(ws.map((w) => w.dataset.rtown))];
    const data = {}; await Promise.all(towns.map(async (t) => { data[t] = await ratings(ctx, t); }));
    ws.forEach((w) => {
      w.dataset.bound = "1"; const id = w.dataset.rid, r = data[w.dataset.rtown] || { counts: {}, mine: {} };
      paint(w, r.counts[id] || { up: 0, down: 0 }, r.mine[id]);
      $$("[data-rv]", w).forEach((b) => b.onclick = async (e) => {
        e.preventDefault(); e.stopPropagation();
        if (!ctx.me) return ctx.askLogin();
        const cur = String(r.mine[id] || 0); const vote = cur === b.dataset.rv ? 0 : Number(b.dataset.rv);
        try {
          const x = await ctx.api("/api/places/rate", { country: cc(ctx), place_id: id, town: w.dataset.rtown, vote });
          r.counts[id] = { up: x.up, down: x.down }; if (x.mine) r.mine[id] = x.mine; else delete r.mine[id];
          $$(`.nbn-rate[data-rid="${CSS.escape(id)}"]`, document).forEach((o) => paint(o, r.counts[id], x.mine));
        } catch (er) { handleErr(er, ctx); }
      });
    });
  }

  // ---------- share badge card ----------
  function drawFrame(x, W, H, ctx) {
    x.strokeStyle = "#C9A227"; x.lineWidth = 18; x.strokeRect(9, 9, W - 18, H - 18); x.strokeStyle = "#E7C65A"; x.lineWidth = 3; x.setLineDash([12, 8]); x.strokeRect(30, 30, W - 60, H - 60); x.setLineDash([]);
    x.fillStyle = "#8B1E1E"; x.fillRect(0, H - 120, W, 120); x.fillStyle = "#E7C65A"; x.font = "bold 44px system-ui"; x.fillText(COUNTRY[cc(ctx)].title, 50, H - 52); x.fillStyle = "#fff"; x.font = "28px system-ui"; x.fillText("ngambelini.com", W - 300, H - 52);
  }
  async function shareCanvas(canvas, text, ctx) {
    const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.9)); const file = new File([blob], "nbn-travel.jpg", { type: "image/jpeg" });
    try { await navigator.clipboard.writeText(text); } catch (e) {}
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text }); return; } catch (e) {} }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "nbn-travel.jpg"; a.click(); ctx.toast(ctx.L("Gambar dimuat turun & kapsyen disalin.", "Image downloaded & caption copied."));
  }
  function shareBadgeCard(ctx) {
    const me = ctx.me; if (!me) return ctx.askLogin(); const K = COUNTRY[cc(ctx)];
    const c = document.createElement("canvas"); c.width = 1080; c.height = 1350; const x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 0, 1350); g.addColorStop(0, "#8B1E1E"); g.addColorStop(1, "#4A0C0C"); x.fillStyle = g; x.fillRect(0, 0, 1080, 1350);
    x.fillStyle = "#E7C65A"; x.font = "bold 70px system-ui"; x.fillText(me.level ? "Pemburu Halal " + me.level : "Penjelajah NBN", 80, 300);
    x.fillStyle = "#fff"; x.font = "48px system-ui"; x.fillText(String(me.name || ""), 80, 390); x.fillText(`${me.points || 0} mata · ${me.places_added || 0} tempat`, 80, 470);
    x.font = "40px system-ui"; x.fillText(`Saya bantu Muslim makan dengan tenang di ${K.ms} ${K.flag}`, 80, 600); if (me.invite_code) x.fillText(`Kod jemputan: ${me.invite_code}`, 80, 680);
    drawFrame(x, 1080, 1350, ctx);
    shareCanvas(c, `Jom jadi Pemburu Halal dengan NBN Travel! ${me.invite_code ? "Kod saya: " + me.invite_code + " " : ""}${location.origin}${location.pathname} #NgamBeliNi #PemburuHalal`, ctx);
  }

  // ---------- forum ----------
  async function renderForum(box, ctx) {
    const L = ctx.L, esc = ctx.esc, C = cc(ctx), town = townOf(ctx), st = ctx.store || { get: (k, d) => d, set: () => {} };
    const topics = { food: L("Makanan", "Food"), hotel: "Hotel", ...(C === "MY" ? { transport: L("Pengangkutan", "Transport") } : { border: C === "ID" ? L("Sempadan & feri", "Border & ferry") : L("Sempadan", "Border") }),
      shopping: "Shopping", safety: L("Keselamatan", "Safety") };
    let topic = st.get("cx_ftopic", "food"); if (!topics[topic]) topic = "food";
    const flang = st.get("cx_flang", ctx.lang === "en" ? "en" : "ms");
    const threads = await ctx.api("/api/forum?" + q({ town, topic, lang: flang, country: C })).catch(() => []);
    box.innerHTML = `<div class="row" style="margin:6px 0"><label for="cxflSel" style="margin:0">🌐 ${L("Bahasa forum", "Forum language")}</label><select id="cxflSel" class="compact">${[["ms", "Bahasa Melayu"], ["en", "English"]].map(([k, v]) => `<option value="${k}" ${k === flang ? "selected" : ""}>${v}</option>`).join("")}</select></div>
      <div class="pills">${Object.entries(topics).map(([k, v]) => `<button class="pill ${k === topic ? "on" : ""}" data-ft="${k}">${esc(v)}</button>`).join("")}</div>
      <div class="card"><input id="cxft" maxlength="120" placeholder="${L("Tanya atau kongsi tip…", "Ask or share a tip…")}"><textarea id="cxfx" maxlength="1500" placeholder="${L("Butiran (pilihan)", "Details (optional)")}"></textarea><button class="btn small" id="cxfp">${L("Hantar", "Post")}</button></div>
      ${(threads || []).map((t) => `<div class="card"><b>${esc(t.title)}</b><div class="small muted">${esc(t.by_name)} · ${new Date(t.t).toLocaleString()}</div>${t.text ? `<p class="small">${esc(t.text)}</p>` : ""}
        ${(t.replies || []).map((r) => `<div class="item small"><div style="flex:1"><b>${esc(r.by_name)}</b>: ${esc(r.text)}</div><button class="btn small ghost" data-up="${esc(r.id)}">👍 ${(r.up || []).length}</button><button class="btn small ghost" data-rep="${esc(t.id)}|${esc(r.id)}" title="${L("Lapor", "Report")}">⚑</button></div>`).join("")}
        <div class="row"><input data-rin="${esc(t.id)}" style="flex:1" maxlength="1500" placeholder="${L("Balas…", "Reply…")}"><button class="btn small" data-rgo="${esc(t.id)}">↩</button><button class="btn small ghost" data-rep="${esc(t.id)}|" title="${L("Lapor", "Report")}">⚑</button></div></div>`).join("") || `<p class="muted">${L("Belum ada perbincangan. Jadi yang pertama!", "No discussions yet. Be the first!")}</p>`}`;
    $$("[data-ft]", box).forEach((b) => b.onclick = () => { st.set("cx_ftopic", b.dataset.ft); renderForum(box, ctx); });
    $("#cxflSel", box).onchange = (e) => { st.set("cx_flang", e.target.value); renderForum(box, ctx); };
    $("#cxfp", box).onclick = async () => { if (!ctx.me) return ctx.askLogin(); try { await ctx.api("/api/forum/thread", { country: C, town, topic, lang: flang, title: $("#cxft", box).value, text: $("#cxfx", box).value }); renderForum(box, ctx); } catch (e) { handleErr(e, ctx); } };
    $$("[data-rgo]", box).forEach((b) => b.onclick = async () => { if (!ctx.me) return ctx.askLogin(); const inp = $(`[data-rin="${CSS.escape(b.dataset.rgo)}"]`, box);
      if (!inp.value.trim()) return; try { await ctx.api("/api/forum/reply", { country: C, thread_id: b.dataset.rgo, text: inp.value }); renderForum(box, ctx); } catch (e) { handleErr(e, ctx); } });
    $$("[data-up]", box).forEach((b) => b.onclick = async () => { if (!ctx.me) return ctx.askLogin(); try { await ctx.api("/api/forum/upvote", { country: C, reply_id: b.dataset.up }); renderForum(box, ctx); } catch (e) { ctx.toast(L("Tak boleh undi jawapan sendiri / dua kali.", "Can't upvote your own / twice.")); } });
    $$("[data-rep]", box).forEach((b) => b.onclick = async () => { if (!ctx.me) return ctx.askLogin(); const [t, r] = b.dataset.rep.split("|");
      await ctx.api("/api/forum/report", { country: C, thread_id: t, reply_id: r || undefined }).catch(() => {}); ctx.toast(L("Dilaporkan. Terima kasih.", "Reported. Thanks.")); });
  }

  // ---------- community screen ----------
  async function view(el, ctx) {
    const L = ctx.L, esc = ctx.esc, C = cc(ctx), town = townOf(ctx);
    el.innerHTML = `<p class="muted">${L("Memuatkan…", "Loading…")}</p>`;
    const [me, lb, comm] = await Promise.all([ctx.me ? refreshMe(ctx) : null,
      ctx.api("/api/leaderboard?" + q({ town, country: C })).catch(() => ({ top: [], crowns: [], hall_of_fame: [] })),
      ctx.api("/api/places/community?" + q({ town, country: C })).catch(() => [])]);
    const pts = me ? me.points || 0 : 0; const next = LEVELS.find((x) => x.min > pts); const prev = [...LEVELS].reverse().find((x) => x.min <= pts);
    const pct = next ? Math.round(((pts - (prev ? prev.min : 0)) / (next.min - (prev ? prev.min : 0))) * 100) : 100;
    const qs = quests(ctx, town, comm); const recent = (comm || []).slice(0, 8);
    el.innerHTML = `<h1>${L("Pemburu Halal", "Halal Hunters")}</h1>
      ${me ? `<div class="card frame"><div><b style="font-size:18px">${esc(me.name)}</b><div class="small">${me.level ? "🏅 " + esc(me.level) : L("Belum ada tahap", "No level yet")} · ${pts} ${L("mata", "points")} · ${me.places_added || 0} ${L("tempat", "places")}</div></div>
        <div class="progress" style="margin:8px 0"><i style="width:${pct}%"></i></div><div class="small muted">${next ? `${next.min - pts} ${L("mata lagi ke", "points to")} ${next.name}` : L("Tahap tertinggi!", "Top level!")}</div>
        <div class="row" style="margin-top:6px">${(me.badges || []).map((b) => `<span class="badge b-cert">${esc(L(b.ms, b.en))}</span>`).join("")}</div>
        ${me.invite_code ? `<p class="small">${L("Kod jemputan", "Invite code")}: <b>${esc(me.invite_code)}</b></p>` : ""}
        <div class="row"><button class="btn small" id="cxshare">📤 ${L("Kongsi lencana", "Share badge")}</button></div>
        <p class="small muted">${L("Mata & tahap dikongsi untuk Thailand, Indonesia & Malaysia.", "Points & levels are shared across Thailand, Indonesia & Malaysia.")}</p></div>`
      : `<div class="card"><p>${L("Log masuk untuk kumpul mata, lencana & mahkota bandar.", "Log in to earn points, badges & town crowns.")}</p><button class="btn" id="cxlogin">${L("Log masuk", "Log in")}</button></div>`}
      <div class="row" style="margin:6px 0"><label style="margin:0">📍</label><select id="cxtown" style="flex:1">${(ctx.towns || []).map((t) => `<option value="${esc(t.name)}" ${t.name === town ? "selected" : ""}>${esc(t.name)}</option>`).join("")}</select></div>
      <h2>🗺 ${L("Misi harta karun", "Treasure hunt quests")} · ${esc(town)}</h2>
      <div class="card">${qs.length ? qs.map((x) => `<div class="item"><div style="flex:1"><b>${esc(catName(x.category, L))}</b> — ${x.have}/${x.target} ${L("dijumpai", "found")}<div class="progress"><i style="width:${Math.round((x.have / x.target) * 100)}%"></i></div></div><button class="btn small ghost" data-addcat="${esc(x.category)}">+</button></div>`).join("") : `<p class="muted">${L("Bandar ini lengkap — terus kemas kini!", "This town is well covered — keep updating!")}</p>`}
        <button class="btn" id="cxadd" style="margin-top:8px">➕ ${L("Tambah tempat (+10)", "Add a place (+10)")}</button>
        <p class="small muted">${L("Mata: tempat baharu 10 · foto sijil halal 20 · kemas kini 5 · jawapan diundi 2. Had: 50 mata, 5 tempat, 3 sijil sehari. Tanda halal ✔ hanya dengan foto sijil.", "Points: new place 10 · halal certificate photo 20 · update 5 · upvoted answer 2. Caps: 50 pts, 5 places, 3 certificates a day. Halal ✔ only with a certificate photo.")}</p></div>
      ${recent.length ? `<h2>🔎 ${L("Baru ditemui Pemburu", "Recently found by Hunters")}</h2>${recent.map((p) => `<div class="card place has-gear"><button class="gear" data-cxupd="${esc(p.id)}" title="Kemas kini / Update" aria-label="Kemas kini / Update">⚙</button><h3>${esc(p.name)}</h3>
        <div class="meta">${esc(catName(p.category, L))} · ${L("Ditemui oleh", "Found by")} ${esc(p.added_by_name || "")}${p.cert_status === "pending" ? " · " + L("sijil sedang disemak", "certificate under review") : ""}</div>
        ${p.category === "halal_restaurant" ? `<div><span class="badge b-check">${L("Muslim-friendly · semak sijil", "Muslim-friendly · check cert")}</span></div>` : ""}
        ${p.note ? `<p class="small">${esc(p.note)}</p>` : ""}
        ${["halal_restaurant", "restaurant", "cafe"].includes(p.category) ? ratingWidget(p, ctx).html : ""}
        <div class="row small"><a target="_blank" rel="noopener" href="${p.lat ? `https://www.google.com/maps?q=${p.lat},${p.lng}` : (ctx.mapsUrl ? ctx.mapsUrl(p.name + " " + p.town) : "#")}">🗺 ${L("Peta", "Map")}</a></div></div>`).join("")}` : ""}
      <h2>👑 ${L("Papan pendahulu bulan ini", "This month's leaderboard")} · ${esc(town)}</h2>
      <div class="card">${(lb.top || []).length ? `<table>${lb.top.map((x, i) => `<tr><td>${i === 0 ? "👑" : i + 1}</td><td>${esc(x.name)}</td><td>${esc(x.level || "")}</td><td><b>${x.pts}</b></td></tr>`).join("")}</table>` : `<p class="muted">${L("Belum ada — jadi Raja/Ratu bandar ini!", "Empty — become this town's King/Queen!")}</p>`}
        <p class="small muted">${L("Papan reset setiap 1hb. Tahap kekal selamanya.", "Board resets on the 1st. Levels stay forever.")}</p></div>
      ${(lb.crowns || []).length ? `<div class="card"><b>👑 ${L("Mahkota bandar", "Town crowns")}</b><p class="small">${lb.crowns.map((c) => `${esc(c.title)}: ${esc(c.name)}`).join(" · ")}</p></div>` : ""}
      ${(lb.hall_of_fame || []).length ? `<div class="card"><b>🏛 Hall of Fame ${new Date().getFullYear()}</b><p class="small">${lb.hall_of_fame.map((h, i) => `${i + 1}. ${esc(h.name)} (${h.pts})`).join(" · ")}</p></div>` : ""}`;
    const rerender = () => view(el, ctx);
    $("#cxtown", el).onchange = (e) => { ctx.setTown(e.target.value); ctx.town = e.target.value; rerender(); };
    if ($("#cxlogin", el)) $("#cxlogin", el).onclick = () => ctx.askLogin(rerender);
    if ($("#cxshare", el)) $("#cxshare", el).onclick = () => shareBadgeCard(ctx);
    const done = { onDone: rerender };
    $("#cxadd", el).onclick = () => addPlaceForm(ctx, { sec: "halal", ...done });
    $$("[data-addcat]", el).forEach((b) => b.onclick = () => addPlaceForm(ctx, { category: b.dataset.addcat, ...done }));
    $$("[data-cxupd]", el).forEach((b) => b.onclick = () => { const p = recent.find((x) => x.id === b.dataset.cxupd); if (p) updatePlace(p, ctx); });
    bindRatings(el, ctx);
  }
  async function forumView(el, ctx) {
    const L = ctx.L, town = townOf(ctx);
    el.innerHTML = `<h1>${L("Forum", "Forum")}</h1>${NBN_UI.tabs("forum", L)}<select id="cxtown" aria-label="${L("Bandar", "Town")}">${(ctx.towns || []).map((t) => `<option value="${ctx.esc(t.name)}" ${t.name === town ? "selected" : ""}>${ctx.esc(t.name)}</option>`).join("")}</select><div id="cxforum"></div>${NBN_UI.commMore(L)}`;
    $("#cxtown", el).onchange = (e) => { ctx.setTown(e.target.value); ctx.town = e.target.value; forumView(el, ctx); };
    await renderForum($("#cxforum", el), ctx);
  }

  async function homeCards(ctx) {
    const town = townOf(ctx); if (!town) return "";
    const n = quests(ctx, town, []).length; const L = ctx.L;
    return `<a class="card" href="#hunter" style="display:block;text-decoration:none;color:inherit">🏆 <b>${L("Pemburu Halal", "Halal Hunters")}</b> · ${ctx.esc(town)}
      <div class="small muted">${n ? `🗺 ${n} ${L("misi pemburu — tambah tempat, dapat mata", "hunter quests — add places, earn points")}` : L("Forum, papan pendahulu & mahkota bandar", "Forum, leaderboard & town crowns")}</div></a>`;
  }

  NBN_FX.community = {
    views: { hunter: view, forum: forumView },
    tiles: [{ hash: "community", icon: "🏆", ms: "Komuniti", en: "Community", sub_ms: "Pemburu Halal", sub_en: "Halal Hunters" }],
    homeCards,
    // helpers for other modules / the lead
    addPlaceForm, updatePlace, ratingWidget, bindRatings, ratings, isLiked, likeScore, likedPill, quests, shareBadgeCard,
  };
})();
