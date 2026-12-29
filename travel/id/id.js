// NBN Travel Indonesia (lite) — simple, AI-first. Shares login, Trip Pass and AI with NBN Travel Thailand.
"use strict";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = { get: (k, d) => { try { const v = localStorage.getItem("nbni_" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem("nbni_" + k, JSON.stringify(v)); } catch (e) {} } };
// One Halal switch shared with the NBN app (localStorage "nbn-halal", default on; 30 Dec 2026).
const nbnHal = () => { try { let v = localStorage.getItem("nbn-halal"); if (v === null) v = localStorage.getItem("nbn-world-halal"); return v !== "0"; } catch (e) { return true; } };
const nbnHalSet = (on) => { try { localStorage.setItem("nbn-halal", on ? "1" : "0"); localStorage.setItem("nbn-world-halal", on ? "1" : "0"); } catch (e) {} };
const state = { lang: (() => { try { return (localStorage.getItem("nbn_lang") || "").replace(/"/g, "") || store.get("lang", "ms"); } catch (e) { return store.get("lang", "ms"); } })(), town: store.get("town", "Batam"), me: null, cfg: null, data: {}, plan: store.get("plan", null) };
const L = (ms, en) => { if (state.lang === "en") return en; if (state.lang === "ms") return ms; const t = state.i18n && state.i18n[ms + "|" + en]; return (t && t[state.lang]) || en; };
const LANG_CYCLE = ["ms", "en", "zh", "ta"]; const LANG_LABEL = { ms: "BM", en: "EN", zh: "中文", ta: "தமிழ்" };
const LOCALE = { ms: "ms-MY", en: "en-GB", zh: "zh-CN", ta: "ta-IN" }; window.NBN_LOCALE = () => LOCALE[state.lang] || "en-GB";
const T = (o, k) => (o ? L(o[k + "_ms"] ?? o.ms ?? o[k + "_en"] ?? o.en, o[k + "_en"] ?? o.en ?? o[k + "_ms"] ?? o.ms) : "");
const mapsUrl = (q) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);

async function api(path, data) {
  const r = await fetch(path, { method: data ? "POST" : "GET", headers: { "Content-Type": "application/json" }, body: data ? JSON.stringify(data) : undefined });
  let j = null; try { j = await r.json(); } catch (e) {}
  if (!r.ok) { const err = new Error((j && j.error) || "error"); err.status = r.status; err.data = j; throw err; }
  return j;
}
async function load(n) { if (!state.data[n]) { const r = await fetch("data/" + n + ".json"); state.data[n] = r.ok ? await r.json() : null; } return state.data[n]; }
function toast(m) { const t = $("#toast"); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 3200); }
function modal(html, onOpen) { const m = $("#modal"); $(".mbody", m).innerHTML = html; m.hidden = false; onOpen && onOpen($(".mbody", m)); }
function closeModal() { $("#modal").hidden = true; }
$("#modal").addEventListener("click", (e) => { if (e.target.id === "modal" || e.target.classList.contains("x")) closeModal(); });

function handleErr(e) {
  if (e.status === 401) return askLogin(null, e.data && e.data.reason);
  if (e.status === 402) return showPassOffer(e.data && e.data.reason);
  if (e.status === 503 && /datang|soon/i.test(e.message)) return toast(L("Bayaran akan dibuka tidak lama lagi.", "Payment opens soon."));
  if (e.status === 429) return toast(L("Had hari ini dicapai. Emel hello@ngambelini.com.", "Today's limit reached. Email hello@ngambelini.com."));
  toast(e.message === "ai_busy" ? L("AI sibuk. Cuba lagi sebentar.", "AI is busy. Try again shortly.") : L("Ralat. Cuba lagi.", "Error. Try again."));
}
async function refreshMe() { try { state.me = await api("/api/me"); } catch (e) { state.me = null; } $("#meBtn").textContent = state.me ? state.me.name.split(" ")[0] : L("Log masuk", "Log in"); fxAfterMe(); }
function askLogin(after, why) {
  if (window.NBN_SB && window.NBN_CONV && NBN_CONV.login({ modal, closeModal, toast, after, why, route, done: refreshMe })) return; // shared sign-up sheet (shared/convert.js)
  if (window.NBN_SB) return modal(`<h2 class="login-h">${L("Log masuk", "Log in")}</h2>
    <button class="btn login-go" id="gLogin"><span class="login-g" aria-hidden="true">G</span>${L("Log masuk dengan Google", "Log in with Google")}</button>
    <p class="small muted" id="orMail" style="text-align:center;margin:8px 0">${L("atau guna emel (kod 8 digit)", "or use your email (8-digit code)")}</p>
    <div id="mailStep1"><input id="lmail" type="email" inputmode="email" autocomplete="email" placeholder="${L("emel anda", "your email")}"><button class="btn ghost" id="lmailGo" type="button" style="margin-top:6px">${L("Hantar kod", "Send code")}</button></div>
    <div id="mailStep2" hidden><p class="small muted">${L("Kod dihantar ke emel anda (semak Spam juga). Taip kod di sini.", "Code sent to your email (check Spam too). Type it here.")}</p><input id="lcode" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="${L("Kod 8 digit", "8-digit code")}"><button class="btn" id="lcodeGo" type="button" style="margin-top:6px">${L("Log masuk", "Log in")}</button></div>
    <p class="small muted">${L("Dengan log masuk, anda setuju dengan", "By logging in you agree to the")} <a href="#legal" onclick="closeModal()">${L("Notis Privasi & Terma", "Privacy Notice & Terms")}</a>.</p><button class="btn login-later" type="button" onclick="closeModal()">${L("Nanti dulu", "Not now")}</button>`, (m) => {
    $("#gLogin", m).onclick = async () => { try { localStorage.setItem("nbn_return", "/travel/id/" + (location.hash || "#home")); } catch (e) {}
      const { error } = await window.NBN_SB.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + "/" } }); if (error) toast(error.message); };
    /* In-app browsers (Facebook, Instagram, TikTok) block Google sign-in: show the email code first there. */
    if (/FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|Bytedance|; wv\)/i.test(navigator.userAgent || "")) { $("#gLogin", m).hidden = true; $("#gLogin", m).style.display = "none"; $("#orMail", m).hidden = true; }
    let mail = "";
    $("#lmailGo", m).onclick = async () => { mail = ($("#lmail", m).value || "").trim().toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return toast(L("Masukkan emel yang betul.", "Enter a valid email."));
      $("#lmailGo", m).disabled = true; const { error } = await window.NBN_SB.auth.signInWithOtp({ email: mail, options: { emailRedirectTo: location.origin + "/travel/id/" } }); $("#lmailGo", m).disabled = false;
      if (error) return toast(error.message); $("#mailStep1", m).hidden = true; $("#mailStep2", m).hidden = false; $("#lcode", m).focus(); };
    $("#lcodeGo", m).onclick = async () => { const token = ($("#lcode", m).value || "").replace(/\D/g, ""); if (token.length < 6) return toast(L("Taip kod dari emel.", "Type the code from the email."));
      $("#lcodeGo", m).disabled = true; const { error } = await window.NBN_SB.auth.verifyOtp({ email: mail, token, type: "email" }); $("#lcodeGo", m).disabled = false;
      if (error) return toast(L("Kod salah atau tamat. Cuba lagi.", "Wrong or expired code. Try again."));
      closeModal(); await refreshMe(); toast(L("Selamat datang!", "Welcome!")); after ? after() : route(); };
  });
}
function showPassOffer(reason) {
  const c = state.cfg.pass; const price = c.launch_promo_active ? c.launch_price : c.normal_price;
  const why = { days: L("Plan lebih 3 hari perlukan Pas Trip.", "Plans longer than 3 days need the Trip Pass."), plans: L("Plan percuma anda sudah digunakan.", "Your free plan is used.") }[reason] || "";
  modal(`<h2>${esc(L(c.name_ms, c.name_en))}</h2><p>${esc(why)}</p>
    <div class="card frame"><p style="font-size:28px;margin:0"><b>RM${price.toFixed(2)}</b></p><p class="muted">${L("Sah 7 hari · Malaysia, Thailand & Indonesia", "Valid 7 days · Malaysia, Thailand & Indonesia")}</p>
    <ul><li>${L("Plan AI sehingga 7 hari", "AI plans up to 7 days")}</li><li>${L("Lebih banyak soalan & imbasan AI", "More AI questions & scans")}</li></ul>
    <button class="btn" id="buyPass">${L("Beli Pas", "Buy Pass")}</button></div>
    <p class="small muted">${L("Pautan tempahan hotel, tiket & eSIM sentiasa percuma.", "Hotel, ticket & eSIM booking links are always free.")}</p>`, (m) => { $("#buyPass", m).onclick = checkout;
    if (window.NBN_PLAY && window.NBN_PLAYBILL) window.NBN_PLAYBILL.prices().then((pr) => { const v = pr[window.NBN_PLAYBILL.sku.pass], b = m.querySelector(".card.frame p b"); if (v && b) b.textContent = v; }).catch(() => {}); });
}
async function checkout() {
  if (!state.me) return askLogin();
  if (window.NBN_PLAY) return window.NBN_PLAYBILL ? window.NBN_PLAYBILL.buy("pass") : null; /* Play app: Google Play Billing, same price */
  try { const r = await api("/api/checkout", { product: "pass", country: "ID" }); if (r.url) { location.href = r.url; return; } toast(L("Ralat bayaran.", "Payment error.")); } catch (e) { handleErr(e); }
}

// ---------- shared bits ----------
const DEALS = () => {
  const p = (state.cfg && state.cfg.partners) || {};
  const list = [["traveloka", "🏨", "Traveloka", L("Hotel, tiket kapal terbang, aktiviti", "Hotels, flights, activities")], ["tiketcom", "🚆", "Tiket.com", L("Hotel, kereta api (Whoosh), tarikan", "Hotels, trains (Whoosh), attractions")],
    ["klook", "🎟", "Klook", L("Tiket tarikan & tour", "Attraction tickets & tours")], ["kkday", "🎫", "KKday", L("Tour & tiket tarikan", "Tours & attraction tickets")], ["pelago", "🧭", "Pelago", L("Tour & aktiviti", "Tours & activities")],
    ["tripcom", "🌐", "Trip.com", L("Hotel & penerbangan", "Hotels & flights")], ["airasia", "✈️", "AirAsia", L("Tiket penerbangan & hotel", "Flights & hotels")], ["airpaz", "🛫", "Airpaz", L("Banding tiket penerbangan", "Compare flights")], ["expedia", "🏩", "Expedia", L("Hotel & penerbangan", "Hotels & flights")]];
  if (state.town === "Batam") list.push(["easybook", "⛴", "EasyBook", L("Feri JB ↔ Batam", "Ferry JB ↔ Batam")]);
  const extra = {};
  return list.map(([k, ic, name, sub]) => { const tt = (state.data.towns || []).find((x) => x.town === state.town) || {};
    const url = (k === "klook" && tt.tour_url ? tt.tour_url : extra[k] || (p[k] && p[k].url) || "").replace("{city}", encodeURIComponent(state.town || "")); return NBN_UI.deal(url, k, name, sub, "ticket"); }).join("");
};
function townPicker() { return `<label class="small muted">📍 ${L("Bandar", "Town")}</label><select id="townSel">${(state.data.towns || []).map((t) => `<option ${t.town === state.town ? "selected" : ""}>${esc(t.town)}</option>`).join("")}</select>`; }
function bindTown(el, re) { const s = $("#townSel", el); if (s) s.onchange = () => { state.town = s.value; store.set("town", state.town); re(el); }; }
const halalBadge = (h) => h === "muslim-owned" ? `<span class="badge b-cert">✔ ${L("Milik Muslim", "Muslim-run")}</span>` : h === "local" ? `<span class="badge b-cert">${L("Makanan tempatan, kawasan Muslim — cari logo halal", "Local food, Muslim area — look for halal logo")}</span>` : h === "unknown" ? `<span class="badge b-check">⚠ ${L("Tanya status halal", "Ask about halal")}</span>` : h === "non-halal" ? `<span class="badge b-check">${L("Bukan halal", "Non-halal")}</span>` : "";
function placeCard(p) {
  return `<div class="card place"><h3>${esc(p.name)}</h3>${p.food ? `<div>${halalBadge(p.halal_status)}</div>` : ""}<div class="meta">${esc(p.area_address)}</div><p class="small">${esc(L(p.note_ms, p.note_en))}</p>
    ${p.food ? fxRate(p) : ""}<a class="small" target="_blank" rel="noopener" href="${p.lat ? `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}` : mapsUrl(p.name + " " + p.town)}">🗺 ${L("Peta & rating Google", "Map & Google rating")}</a></div>`;
}

function shopCard(p) {
  const ph = String(p.phone || "").replace(/[^\d+]/g, ""); const wa = ph.replace(/^\+/, "").replace(/^0/, "62");
  return `<div class="card place ${p.featured ? "frame" : ""}"><h3>${esc(p.name)} ${p.featured ? `<span class="badge b-cert">★ ${L("Pilihan", "Featured")}</span>` : ""}</h3>
    <div class="meta">🏪 ${L("Didaftar oleh kedai", "Listed by the shop")}${p.cert_status === "pending" ? " · " + L("sijil sedang disemak", "certificate under review") : ""}${p.area_address ? " · " + esc(p.area_address) : ""}</div>
    ${p.hunter_deal ? `<p class="small">🎁 ${esc(p.hunter_deal)}</p>` : ""}
    <div class="row small">${/\d{6}/.test(ph) ? `<a href="tel:${esc(ph)}">📞 ${L("Telefon", "Call")}</a><a target="_blank" rel="noopener" href="https://wa.me/${esc(wa)}">💬 WhatsApp</a>` : ""}<a target="_blank" rel="noopener" href="${p.lat ? `https://www.google.com/maps?q=${p.lat},${p.lng}` : mapsUrl(p.name + " " + p.town)}">🗺 ${L("Peta", "Map")}</a></div></div>`;
}
function hospRow(h) {
  const ic = h.type === "clinic" ? "🩺" : h.type === "24h_pharmacy" ? "💊" : "🏥"; const ph = String(h.phone || "").replace(/[^\d+]/g, "");
  return `<div class="item"><span style="font-size:20px">${ic}</span><div style="flex:1"><b>${esc(h.name)}</b>${h.has_er ? ` <span class="badge b-cert">ER</span>` : ""}<div class="small muted">${esc(h.area || "")}</div><div class="small">${esc(L(h.note_ms, h.note_en))}</div>
    <div class="row small">${ph.length > 6 ? `<a href="tel:${esc(ph)}">📞 ${esc(h.phone)}</a>` : ""}<a target="_blank" rel="noopener" href="${mapsUrl(h.name + " " + state.town)}">🗺 ${L("Peta", "Map")}</a></div></div></div>`;
}
function prayerTimes(date, lat, lng, tz) {
  const d2r = Math.PI / 180, r2d = 180 / Math.PI;
  const jd = (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000) + 2440587.5 - lng / 360;
  const D = jd - 2451545.0; const g = (357.529 + 0.98560028 * D) % 360; const q = (280.459 + 0.98564736 * D) % 360;
  const Lm = (q + 1.915 * Math.sin(g * d2r) + 0.020 * Math.sin(2 * g * d2r)) % 360; const e = 23.439 - 0.00000036 * D;
  const RA = Math.atan2(Math.cos(e * d2r) * Math.sin(Lm * d2r), Math.cos(Lm * d2r)) * r2d / 15; const decl = Math.asin(Math.sin(e * d2r) * Math.sin(Lm * d2r)) * r2d;
  const EqT = q / 15 - ((RA + 24) % 24); const noon = 12 + tz - lng / 15 - EqT; const fix = (h) => ((h % 24) + 24) % 24;
  const T = (angle) => Math.acos((-Math.sin(angle * d2r) - Math.sin(lat * d2r) * Math.sin(decl * d2r)) / (Math.cos(lat * d2r) * Math.cos(decl * d2r))) * r2d / 15;
  const asrA = -Math.atan(1 / (1 + Math.tan(Math.abs(lat - decl) * d2r))) * r2d;
  const fmt = (h) => { h = fix(h); const m = Math.round(h * 60); return String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
  // small margins so no prayer starts before the official timetable (checked 4 Dec 2026)
  const high = [[-6.9, 107.6], [-0.3, 100.4]].some((h) => Math.abs(h[0] - lat) < 0.4 && Math.abs(h[1] - lng) < 0.4) ? 4 : 0; // highland towns see the sunset later
  return { Subuh: fmt(noon - T(20) + 3 / 60), Syuruk: fmt(noon - T(0.833)), Zohor: fmt(noon + 4 / 60), Asar: fmt(noon + T(asrA) + 3 / 60), Maghrib: fmt(noon + T(0.833) + (4 + high) / 60), Isyak: fmt(noon + T(18) + 3 / 60) };
}

const TZ = (t) => (["Bali", "Lombok", "Makassar", "Labuan Bajo (Komodo)"].includes(t) ? 8 : 7);
const inTown = (x) => { const t = x.town || "All"; return t === "All" || t.includes(state.town) || state.town.includes(t.split("/")[0].trim()); };
const ex = () => state.data.extras || {};

// ---------- AI scan (menu halal check / price check) ----------
function readImage(file, max = 1280, q = 0.75) {
  return new Promise((resolve, reject) => { const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => { const sc = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement("canvas"); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); resolve(c.toDataURL("image/jpeg", q)); };
    img.onerror = reject; img.src = url; });
}
function scanCard(kind) {
  const t = kind === "price" ? L("📷 Semak harga (AI)", "📷 Price check (AI)") : L("📷 Imbas menu — semak halal (AI)", "📷 Scan menu — halal check (AI)");
  const d = kind === "price" ? L("Snap tanda harga / sebut harga — AI beritahu harga patut atau harga pelancong.", "Snap a price tag or quote — AI tells you if it's fair or a tourist price.") : L("Snap menu — AI tanda babi, arak, darah dll.", "Snap a menu — AI flags pork, alcohol, blood etc.");
  return `<div class="card frame"><h3>${t}</h3><p class="small muted">${d}</p><input type="file" accept="image/*" capture="environment" id="scan-${kind}"><div id="sout-${kind}"></div><p class="small muted">${L("Percuma 3 imbasan. AI boleh silap.", "3 free scans. AI can be wrong.")}</p></div>`;
}
function bindScan(el, kind) {
  const inp = $("#scan-" + kind, el); if (!inp) return;
  inp.onchange = async () => { const f = inp.files[0]; if (!f) return; if (!state.me) return askLogin(); const box = $("#sout-" + kind, el);
    box.innerHTML = `<p class="muted nbn-wait"><span class="nbn-spin" aria-hidden="true"></span>${L("AI sedang baca…", "AI is reading…")}</p>`;
    try { const r = await api("/api/scan", { image: await readImage(f), kind, lang: state.lang, country: "ID" }); const o = r.result || {};
      const vmap = { avoid: "⛔", caution: "⚠", looks_ok: "✅", fair: "✅", a_bit_high: "⚠", tourist_price: "⛔", unreadable: "❓" };
      box.innerHTML = `<div class="card"><p><b>${vmap[o.verdict] || ""} ${esc(o.summary || "")}</b></p>${(o.items || []).filter((i) => i.flag !== "ok").map((i) => `<p class="small">• <b>${esc(i.thai)}</b> — ${esc(i.meaning)} <span class="muted">(${esc(i.why || i.flag)})</span></p>`).join("")}${o.typical_idr ? `<p class="small muted">${L("Biasa", "Typical")}: ${esc(o.typical_idr)}</p>` : ""}</div>`;
    } catch (e) { box.innerHTML = ""; handleErr(e); } };
}

// ---------- views ----------
const views = {};
const GROUPS = [["Kepulauan Riau", ["Batam", "Bintan"]], ["Sumatera", ["Medan", "Banda Aceh", "Padang", "Bukittinggi", "Pekanbaru", "Palembang", "Belitung (Tanjung Pandan)"]], ["Jawa", ["Jakarta", "Bandung", "Yogyakarta", "Solo (Surakarta)", "Semarang", "Surabaya", "Malang, Batu & Bromo"]], ["Bali & Lombok", ["Bali", "Lombok"]], ["Kalimantan, Sulawesi & Flores", ["Pontianak", "Makassar", "Labuan Bajo (Komodo)"]]];
views.home = async (el) => {
  const c = await load("country"); const towns = state.data.towns || []; const places = state.data.places || [];
  const banners = [{ ms: "Rakyat Malaysia: bebas visa 30 hari.", en: "Malaysians: visa-free for 30 days." }, { ms: "Kad ketibaan 'All Indonesia' wajib — percuma di laman rasmi sahaja.", en: "'All Indonesia' arrival card required — free on the official site only." }, { ms: "Ke Bali? Levi pelancong Rp150,000 — bayar di Love Bali rasmi sahaja.", en: "Going to Bali? Tourist levy Rp150,000 — pay on official Love Bali only." }];
  el.innerHTML = `<section class="hero"><div style="position:absolute;right:14px;top:10px;font-size:64px" aria-hidden="true">🌋</div><div class="th">Selamat datang – Hai!</div><h1>${L("Jom jelajah Indonesia", "Explore Indonesia")}</h1>
    <p style="max-width:70%">${L("Plan trip dengan AI, cari makanan halal & masjid, masuk Indonesia tanpa stres.", "Plan with AI, find halal food & mosques, enter Indonesia stress-free.")}</p></section>
    ${banners.map((b) => `<div class="banner">📢 ${esc(T(b))}</div>`).join("")}
    <div class="grid6">
      <a class="tile" href="#plan"><span>🛺</span>${L("Plan", "Plan")}<small>${L("Trip AI", "AI trip")}</small></a>
      <a class="tile" href="#eat"><span>🍛</span>${L("Makan", "Eat")}<small>${L("Halal & masjid", "Halal & mosques")}</small></a>
      <a class="tile" href="#entry"><span>🛂</span>${L("Masuk", "Entry")}<small>${L("Kad ketibaan", "Arrival card")}</small></a>
      <a class="tile" href="#safe"><span>🛡️</span>${L("Selamat", "Safe")}<small>${L("Harga patut & scam", "Fair prices & scams")}</small></a>
      <a class="tile" href="#deals"><span>🎟️</span>${L("Deal", "Deals")}<small>${L("Hotel & tour", "Hotels & tours")}</small></a>
      <a class="tile" href="#community"><span>🏆</span>${L("Komuniti", "Community")}<small>${L("Forum NBN", "NBN forum")}</small></a>
    </div><a class="btn gold" style="width:100%;justify-content:center" href="#guide">📚 ${L("Panduan penuh: hotel, tempat menarik, beli-belah, plan sedia…", "Full guide: hotels, sights, shopping, ready plans…")}</a>
    ${upNext(await load("events"))}
    <div class="quota">${L("Percuma", "Free")}: 🛺 ${L("1 plan AI (≤3 hari)", "1 AI plan (≤3 days)")} · 🤖 ${L("20 soalan AI sehari", "20 AI questions a day")}</div>
    <h2>📍 ${L("Bandar seluruh Indonesia", "Towns across Indonesia")} (${towns.length})</h2>
    ${GROUPS.map(([g, list], gi) => { const ts = list.map((n) => towns.find((t) => t.town === n)).filter(Boolean); return `<details class="card" ${gi === 0 ? "open" : ""}><summary><b>${esc(g)}</b> · ${ts.length} ${L("bandar", "towns")}</summary>
      ${ts.map((t) => `<div class="card place"><div class="row" style="justify-content:space-between"><h3>${esc(t.town)}</h3><span class="muted small">${places.filter((p) => p.town === t.town).length} ${L("tempat", "places")}</span></div>
        <div class="muted small">${esc(t.region || "")}</div>
        <div class="row" style="margin-top:6px"><button class="btn small" data-go="eat" data-town="${esc(t.town)}">🍛 ${L("Makan", "Eat")}</button><button class="btn small ghost" data-go="plan" data-town="${esc(t.town)}">🛺 Plan</button><button class="btn small ghost" data-go="guide" data-town="${esc(t.town)}">📚</button><span id="wx-${esc(t.town).replace(/\W/g, "")}" class="small muted"></span></div></div>`).join("")}</details>`; }).join("")}
    <p class="foot">${L("Maklumat disemak", "Info checked")}: ${esc(c.last_checked)} · <a href="#help">❓ ${L("Bantuan", "Help")}</a> · <a href="/travel/">🇹🇭 ${L("Ke Thailand?", "Going to Thailand?")}</a> · <a href="/travel/#legal">${L("Privasi & Terma", "Privacy & Terms")}</a></p>`;
  $$("[data-go]", el).forEach((b) => b.onclick = () => { state.town = b.dataset.town; store.set("town", state.town); location.hash = b.dataset.go; });
  towns.slice(0, 6).forEach(async (t) => { if (!t.lat) return; try {
    const j = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${t.lat}&longitude=${t.lng}&daily=precipitation_sum,temperature_2m_max&timezone=Asia%2FJakarta&forecast_days=3`)).json();
    const rain = Math.max(...j.daily.precipitation_sum); const span = $("#wx-" + t.town.replace(/\W/g, ""));
    if (span) span.textContent = `🌡 ${Math.round(j.daily.temperature_2m_max[0])}°C ${rain >= 50 ? "· 🌧 " + L("AMARAN hujan lebat", "HEAVY rain warning") : rain >= 20 ? "· 🌦 " + L("hujan", "rain") : ""}`;
  } catch (e) {} });
};
views.plan = async (el) => {
  const c = await load("country"); const t = state.data.towns.find((x) => x.town === state.town) || state.data.towns[0];
  el.innerHTML = `<h1>🛺 ${L("Plan trip AI", "AI trip planner")}</h1>${townPicker()}
    ${t.lat ? (() => { const p = prayerTimes(new Date(), t.lat, t.lng, TZ(t.town)); return `<div class="card pt">${NBN_PRAY.html(L, L("Waktu solat hari ini", "Prayer times today"), t.town, p, TZ(t.town))}</div>`; })() : ""}
    <div class="card frame"><button class="btn" id="planBtn">✨ ${L("Rancang trip saya dengan AI", "Plan my trip with AI")}</button><p class="small muted">${L("Percuma: 1 plan sehingga 3 hari.", "Free: 1 plan up to 3 days.")}</p><div id="planBox"></div></div>
    <div class="card"><h3>🤖 ${L("Tanya AI apa saja", "Ask the AI anything")}</h3><textarea id="q" placeholder="${L("Cth: Saya nak ke Batam hujung minggu ni dengan keluarga, apa perlu buat?", "E.g. Going to Batam this weekend with family, what do I need?")}"></textarea><button class="btn" id="ask">${L("Tanya AI", "Ask AI")}</button><div id="ans"></div></div>
    <p class="small"><b>${L("Cara ke", "Getting to")} ${esc(t.town)}:</b> ${esc(T(t.how_to_get))}</p>`;
  bindTown(el, views.plan);
  $("#ask", el).onclick = () => askAI($("#q", el).value.trim(), $("#ans", el));
  $("#planBtn", el).onclick = () => planForm($("#planBox", el));
  if (state.plan && state.plan.town === state.town) renderPlan($("#planBox", el));
};
views.deals = async (el) => {
  el.innerHTML = NBN_UI.dealHead(L("Tempah", "Book"), L("Pilih destinasi", "Choose destination"), townPicker()) + `<div class="bks">${DEALS()}</div><p class="small muted">${L("Harga dan bayaran di laman rakan kongsi.", "Prices and payment are on the partner's site.")}</p>`;
  bindTown(el, views.deals);
};
async function askAI(text, box) {
  if (!text) return; if (!state.me) return askLogin();
  box.innerHTML = `<p class="muted nbn-wait"><span class="nbn-spin" aria-hidden="true"></span>${L("AI sedang fikir…", "AI is thinking…")}</p>`;
  try { const r = await api("/api/help", { text, lang: state.lang, country: "ID" }); const o = r.result || {};
    box.innerHTML = `<div class="card"><p>${esc(o.answer || "")}</p>${fxSpeak(o.answer || "")}${o.email_needed ? `<a class="btn small" href="mailto:hello@ngambelini.com?subject=NBN%20Travel%20Indonesia&body=${encodeURIComponent(text)}">✉️ ${L("Emel kami", "Email us")}</a>` : ""}<p class="small muted">${L("AI boleh silap — semak perkara penting.", "AI can be wrong — check important details.")}</p></div>`;
  } catch (e) { box.innerHTML = ""; handleErr(e); }
}
function planForm(box) {
  box.innerHTML = `<label>${L("Berapa hari?", "How many days?")}</label><select id="pd">${[1, 2, 3, 4, 5, 6, 7].map((d) => `<option ${d === 3 ? "selected" : ""}>${d}</option>`).join("")}</select>
    <label>${L("Berapa orang", "People")}</label>${NBN_PLANEDIT.peopleSelect(L, "pp", store.get("people", ""))}
    <label>${L("Bajet (RM)", "Budget (RM)")}</label><input id="pb" inputmode="numeric" placeholder="1500">
    <label>${L("Nak buat apa?", "What do you want?")}</label><input id="pw" placeholder="${L("Cth: makanan laut, beli-belah, santai", "E.g. seafood, shopping, relax")}">
    ${window.NBN_FX && NBN_FX.myhotel ? NBN_FX.myhotel.formHtml(FX()) : ""}
    <button class="btn" id="pgo">✨ ${L("Buat plan", "Make plan")}</button>${!state.me && window.NBN_CONV ? NBN_CONV.freeHint() : ""}`;
  if (window.NBN_FX && NBN_FX.myhotel) { NBN_FX.myhotel.bind(box, FX()); box.addEventListener("myhotel:change", (ev) => { const n = ev.detail && ev.detail.nights; const s = $("#pd", box); if (n && s && n + 1 <= 7) s.value = String(n + 1); }); }
  $("#pgo", box).onclick = async () => {
    // Visitors: 1 free AI plan (≤3 days) without an account; after that, sign up (shared/convert.js + travel-ai).
    if (!state.me && !(window.NBN_CONV && NBN_CONV.canTryFree())) return askLogin(() => planForm(box), "free_used");
    if (!state.me && +$("#pd", box).value > 3) return askLogin(() => planForm(box), "days");
    store.set("people", $("#pp", box).value);
    const body = { town: state.town, days: +$("#pd", box).value, people: $("#pp", box).value, budget: $("#pb", box).value, prefs: $("#pw", box).value + (window.NBN_LOCALTR ? NBN_LOCALTR.text() : ""), mode: "", lang: state.lang, country: "ID", hotel: window.NBN_FX && NBN_FX.myhotel ? NBN_FX.myhotel.get() : null };
    box.innerHTML = `<p class="muted nbn-wait"><span class="nbn-spin" aria-hidden="true"></span>${L("AI sedang susun trip anda…", "AI is planning your trip…")}</p>`;
    try { const r = await api("/api/plan", body); state.plan = r.plan; store.set("plan", r.plan); renderPlan(box); if (r.anon && window.NBN_CONV) NBN_CONV.afterFreePlan(box, askLogin); } catch (e) { box.innerHTML = ""; handleErr(e); }
  };
}
function renderPlan(box) {
  const p = state.plan; const places = state.data.places || []; const PE = window.NBN_PLANEDIT;
  box.innerHTML = `<div class="card frame"><h3>${esc(p.title || "")}</h3>${p.budget_note ? `<p class="small">💵 ${esc(p.budget_note)}</p>` : ""}
    ${(p.days || []).map((d, di) => `<h4>${L("Hari", "Day")} ${d.day}: ${esc(d.title || "")}</h4><ul class="small">${(d.items || []).map((i, ii, arr) => { const pl = i.place_id ? places.find((x) => x.id === i.place_id) : null;
      return `<li>${PE.transportLine(i)}<div class="row" style="flex-wrap:nowrap;align-items:flex-start"><div style="flex:1"><b>${esc(i.time || "")}</b> ${esc(i.title || "")}${i.note ? ` — <span class="muted">${esc(i.note)}</span>` : ""}<br>${pl ? PE.gmapsLink(L, pl.name, pl.town, pl.lat, pl.lng) : PE.gmapsLink(L, i.title, p.town || state.town)}</div>${PE.itemTools(L, di, ii, arr.length)}</div></li>`; }).join("")}</ul>${PE.dayAdd(L, di)}`).join("")}
    <div class="row" style="margin-top:8px">${PE.addDay(L)}${p.edited ? `<span class="small muted">✎ ${L("Diubah sendiri — disimpan dalam telefon ini", "Edited by you — saved on this phone")}</span>` : ""}</div>
    ${(p.tips || []).length ? `<p class="small"><b>💡</b> ${p.tips.map(esc).join(" · ")}</p>` : ""}<p class="small muted">${L("AI boleh silap — semak waktu buka & harga.", "AI can be wrong — check opening hours & prices.")}</p></div>`;
  PE.bind(box, FX(), () => state.plan, (np) => { state.plan = np; store.set("plan", np); renderPlan(box); });
  if (p && p.id) fxAfterPlan(box.firstElementChild || box, p);
}
const KIND = { holiday: "🎌", peak: "🚦", festival: "🎉", closure: "⛔", ramadan: "🌙" };
const evList = (e) => ((e && e.events) || []).filter((x) => x.to >= new Date().toISOString().slice(0, 10)).sort((a, b) => a.from.localeCompare(b.from));
const fmtD = (d) => new Date(d + "T00:00:00").toLocaleDateString(LOCALE[state.lang] || "en-GB", { day: "numeric", month: "short" });
const evRow = (x) => `<div class="item"><span style="font-size:20px">${KIND[x.kind] || "📅"}</span><div style="flex:1"><b>${esc(L(x.name_ms, x.name_en))}</b><div class="small muted">${fmtD(x.from)}${x.to !== x.from ? " – " + fmtD(x.to) : ""}${x.town && x.town !== "All" ? " · " + esc(x.town) : ""}</div><div class="small">${esc(L(x.impact_ms, x.impact_en))}</div></div></div>`;
function upNext(e) { const l = evList(e).slice(0, 3); return l.length ? `<div class="card"><b>📅 ${L("Akan datang — rancang awal", "Coming up — plan ahead")}</b>${l.map(evRow).join("")}<a class="btn small ghost" href="#events">${L("Kalendar penuh", "Full calendar")} →</a></div>` : ""; }
views.events = async (el) => {
  const l = evList(await load("events")); const f = store.get("evk", "all");
  el.innerHTML = `<h1>📅 ${L("Kalendar Indonesia", "Indonesia calendar")}</h1><p class="small muted">${L("Cuti umum, musim sesak, festival & penutupan. 'approx' = tarikh belum disahkan.", "Public holidays, busy seasons, festivals & closures. 'approx' = date not confirmed yet.")}</p>
    <div class="pills">${[["all", L("Semua", "All")], ["peak", "🚦 " + L("Sesak", "Busy")], ["holiday", "🎌 " + L("Cuti", "Holidays")], ["festival", "🎉 Festival"], ["closure", "⛔ " + L("Tutup", "Closed")]].map(([k, v]) => `<button class="pill ${k === f ? "on" : ""}" data-k="${k}">${v}</button>`).join("")}</div>
    <div class="card">${l.filter((x) => f === "all" || x.kind === f || (f === "holiday" && x.kind === "ramadan")).map(evRow).join("") || "—"}</div>`;
  $$("[data-k]", el).forEach((b) => b.onclick = () => { store.set("evk", b.dataset.k); views.events(el); });
};
views.eat = async (el) => {
  const HAL1 = nbnHal(); let sec = store.get("eatsec", "halal"); if (HAL1 && sec === "nonhalal") sec = "halal";
  const ps = state.data.places.filter((p) => p.town === state.town);
  const isHalal = (p) => ["muslim-owned", "local"].includes(p.halal_status);
  const food = ps.filter((p) => p.food && (sec === "halal" ? isHalal(p) : !isHalal(p))).sort((a, b) => (a.halal_status === "non-halal" ? 0 : 1) - (b.halal_status === "non-halal" ? 0 : 1));
  const pray = ps.filter((p) => p.category === "mosque");
  const c = await load("country");
  let shops = []; try { shops = await api("/api/merchant/listings?town=" + encodeURIComponent(state.town)) || []; } catch (e) {}
  let ct = {}; try { if (window.NBN_SB && shops.length) { const r = await window.NBN_SB.rpc("travel_shop_contacts", { p_town: state.town }); (r.data || []).forEach((x) => ct[x.id] = x); } } catch (e) {}
  shops = shops.map((m) => ({ ...m, ...(ct[m.id] || {}) })).filter((m) => sec === "pray" ? false : sec === "halal" ? m.halal !== false : m.halal === false).sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
  el.innerHTML = `<h1>🍛 ${L("Makan & Solat", "Eat & Pray")}</h1>${townPicker()}
    <div class="seg">${[["halal", "☪ Halal"], ["nonhalal", L("Bukan halal", "Non-halal")], ["pray", "🕌 " + L("Masjid", "Mosques")]].filter(([k]) => !(HAL1 && k === "nonhalal")).map(([k, v]) => `<button class="${k === sec ? "on" : ""}" data-sec="${k}">${v}</button>`).join("")}</div>
    <div class="row" style="margin:4px 0"><button type="button" class="btn small ghost nbn-halsw" aria-pressed="${HAL1 ? "true" : "false"}" style="min-height:44px">☪ ${L("Halal sahaja", "Halal only")}: <b>${HAL1 ? L("HIDUP", "ON") : L("MATI", "OFF")}</b></button></div>
    ${sec === "pray" ? `${pray.map(placeCard).join("") || `<p class="muted">${L("Cari 'masjid' di Google Maps berhampiran anda.", "Search 'masjid' on Google Maps near you.")}</p>`}` : `
    ${sec === "halal" ? `<div class="banner small">${esc(T(c.money[3]))}</div>${scanCard("menu")}` : `<div class="banner small">${L("Untuk pelancong bukan Muslim. Termasuk kedai yang status halalnya belum pasti (⚠).", "For non-Muslim travellers. Includes places whose halal status isn't confirmed (⚠).")}</div>`}
    ${shops.length ? `<h3>🏪 ${L("Kedai berdaftar", "Listed shops")}</h3>${shops.map(shopCard).join("")}` : ""}
    <h3>🍽 ${sec === "halal" ? L("Makan halal", "Halal food") : L("Makan bukan halal", "Non-halal food")} (${food.length})</h3>${food.map(placeCard).join("") || `<p class="muted">—</p>`}`}
    <div class="row"><a class="btn ghost" href="../merchant.html">🏪 ${L("Pemilik kedai? Daftar percuma", "Shop owner? List free")}</a></div>`;
  bindTown(el, views.eat); if (sec === "halal") bindScan(el, "menu");
  $$("[data-sec]", el).forEach((b) => b.onclick = () => { store.set("eatsec", b.dataset.sec); views.eat(el); });
  { const hs = el.querySelector(".nbn-halsw"); if (hs) hs.onclick = () => { nbnHalSet(!nbnHal()); views.eat(el); }; }
};
views.entry = async (el) => {
  const c = await load("country"); const b = await load("border");
  const U = NBN_UI, ul = (a, f, tag = "ul") => `<${tag}>${a.map((x) => `<li>${f(x)}</li>`).join("")}</${tag}>`, t = (e) => esc(T(e));
  const bl = (k, tag) => ul(b[k], (x) => esc(L(x.ms, x.en)) + (x.price ? ` <span class="muted">· ${esc(x.price)}</span>` : ""), tag), steps = ex().arrival_card_steps || [];
  el.innerHTML = `<h1>${L("Masuk Indonesia", "Entering Indonesia")}</h1><div class="card">
    ${U.row({ i: "info", t: L("Syarat masuk", "Entry rules"), s: L("Visa, pasport & bebas cukai", "Visa, passport & duty-free"), body: ul(c.entry, t, "ol"), open: true })}
    ${steps.length ? U.row({ i: "doc", t: L("Cara isi kad 'All Indonesia'", "How to fill the 'All Indonesia' card"), s: L("Langkah demi langkah", "Step by step"), body: ul(steps, t, "ol") }) : ""}
    ${U.row({ i: "ship", t: L("Feri ke Batam", "Ferry to Batam"), s: L("Waktu, terminal, dokumen", "Times, terminals, documents"), body: ul(c.ferry, t) })}
    ${b && (b.own_car || []).length ? U.row({ i: "car", t: L("Bawa kereta sendiri", "Driving your own car"), s: L("Dokumen kenderaan", "Vehicle documents"), body: bl("own_car") }) : ""}
    ${b && (b.buses || []).length ? U.row({ i: "bus", t: L("Bas Kuching ↔ Pontianak", "Kuching ↔ Pontianak buses"), s: L("Untuk rakyat Sarawak", "For Sarawakians"), body: bl("buses") }) : ""}
    ${b ? U.row({ i: "pin", t: esc(L(b.name_ms, b.name_en)), s: L("Waktu buka & langkah", "Opening hours & steps"), body: `<p>${esc(L(b.opening_hours_ms, b.opening_hours_en))}</p>` + [["steps", L("Langkah", "Steps"), "ol"], ["documents", L("Dokumen", "Documents"), "ul"], ["tips", L("Tip", "Tips"), "ul"]].map(([k, h, tag]) => (b[k] || []).length ? `<b>${h}</b>${bl(k, tag)}` : "").join("") }) : ""}</div>
    ${(ex().alerts || []).length ? `<h2>${L("App & laman rasmi berguna", "Useful official apps & sites")}</h2><div class="card">${ex().alerts.map((a) => U.row({ i: "link", t: esc(a.name), s: esc(L(a.what_ms, a.what_en)), href: a.url ? esc(a.url) : "", ext: 1 })).join("")}</div>` : ""}
    <h2 class="hi">${U.icon("phone", 20)}${L("Kecemasan", "Emergency")}</h2><div class="card">${U.row({ i: "shield", t: L("Hospital & farmasi", "Hospitals & pharmacy"), s: L("Telefon dulu untuk sahkan unit kecemasan. Bawa pasport & insurans.", "Call first to confirm the ER. Bring passport & insurance."), href: "#safe" })}</div>
    <p class="small muted">${L("Disemak", "Checked")}: ${esc(c.last_checked)} · ${L("Peraturan boleh berubah — semak laman rasmi.", "Rules can change — check official sites.")}</p>`;
};
views.safe = async (el) => {
  const c = await load("country"); const rate = c.fx_rm_idr; const ht = ((await load("health")) || {})[state.town] || {};
  el.innerHTML = `<h1>🛡️ ${L("Selamat", "Safety")}</h1>${townPicker()}
    <div class="card frame"><h3>🆘 ${L("Kecemasan", "Emergency")}</h3><div class="list">${c.emergency.map((e) => `<a class="item" href="tel:${e.tel}"><b style="font-size:20px;min-width:52px">${e.tel}</b><span>${esc(T(e, "name"))}</span></a>`).join("")}</div><p class="small muted">${esc(T(c.emergency_note))}</p></div>
    ${(ht.hospitals || []).length ? `<div class="card"><h3>🏥 ${L("Hospital & farmasi", "Hospitals & pharmacy")} · ${esc(state.town)}</h3>${ht.hospitals.map(hospRow).join("")}<p class="small muted">${L("Telefon dulu untuk sahkan unit kecemasan. Bawa pasport & insurans.", "Call first to confirm the ER. Bring passport & insurance.")}</p></div>` : ""}
    <div class="card"><h3>🇲🇾 ${L("Kedutaan & Konsulat Malaysia", "Malaysian Embassy & Consulates")}</h3>${c.embassy.map((e) => `<p class="small"><b>${esc(T(e, "name"))}</b><br>${esc(e.address)}<br><a href="tel:${e.tel.replace(/\s/g, "")}">📞 ${esc(e.tel)}</a>${e.tel_emergency ? ` · <a href="tel:${e.tel_emergency.replace(/\s/g, "")}">🚨 ${L("Kecemasan luar waktu", "After-hours emergency")}: ${esc(e.tel_emergency)}</a>` : ""}</p>`).join("")}</div>
    <div class="card"><h3>💱 RM ↔ Rupiah</h3><div class="row"><input id="rm" inputmode="decimal" placeholder="RM"><input id="idr" inputmode="numeric" placeholder="Rp"></div><ul class="small">${c.money.slice(0, 3).map((e) => `<li>${esc(T(e))}</li>`).join("")}</ul></div>
    ${(() => { const fp = (ex().fair_prices || []).filter(inTown); return fp.length ? `<div class="card"><h3>💵 ${L("Harga patut", "Fair prices")} · ${esc(state.town)}</h3><div class="list">${fp.map((x) => `<div class="item small"><div style="flex:1"><b>${esc(L(x.item_ms, x.item_en))}</b>${x.note_en ? `<div class="muted">${esc(L(x.note_ms, x.note_en))}</div>` : ""}</div><b>${esc(x.price)}</b></div>`).join("")}</div><p class="small muted">${L("Harga anggaran — boleh berubah.", "Approximate — prices change.")}</p></div>` : ""; })()}
    ${scanCard("price")}
    <div class="card"><h3>🚨 ${L("Elak scam", "Avoid scams")}</h3><ul class="small">${c.scams.map((e) => `<li>${esc(T(e))}</li>`).join("")}</ul></div>`;
  bindTown(el, views.safe); bindScan(el, "price");
  $("#rm", el).oninput = (e) => ($("#idr", el).value = e.target.value ? Math.round(parseFloat(e.target.value) * rate).toLocaleString("id-ID") : "");
  $("#idr", el).oninput = (e) => { const v = parseFloat(String(e.target.value).replace(/\D/g, "")); $("#rm", el).value = v ? (v / rate).toFixed(2) : ""; };
};
function guideTabs(el, secs) { // Figma guide: one section at a time
  const key = store.get("gtab", secs[0][0]), on = secs.some((s) => s[0] === key) ? key : secs[0][0];
  const show = (k) => { $$("[data-gt]", el).forEach((b) => { b.classList.toggle("on", b.dataset.gt === k); b.setAttribute("aria-selected", b.dataset.gt === k); }); $$("[data-gs]", el).forEach((b) => (b.hidden = b.dataset.gs !== k)); };
  el.insertAdjacentHTML("beforeend", `<div class="gt" role="tablist">${secs.map(([k, n]) => `<button role="tab" data-gt="${k}">${n}</button>`).join("")}</div>${secs.map(([k, , h]) => `<div data-gs="${k}" hidden>${h}</div>`).join("")}`);
  $$("[data-gt]", el).forEach((b) => b.onclick = () => { store.set("gtab", b.dataset.gt); show(b.dataset.gt); }); show(on);
}
views.guide = async (el) => {
  await load("health");
  const ps = state.data.places.filter((p) => p.town === state.town && !p.food && p.category !== "mosque");
  const hs = ((await load("hotels")) || []).filter((h) => h.town === state.town);
  el.innerHTML = `<h1>${L("Panduan Indonesia", "Indonesia Guide")}</h1>${townPicker()}`;
  guideTabs(el, [["go", L("Tempat menarik", "Things to do"), `${ps.map(placeCard).join("") || `<p class="muted">—</p>`}`],
    ["move", L("Cara bergerak", "Getting around"), `${(() => { const tr = (((state.data.health) || {})[state.town] || {}).transport || []; return tr.length ? `<details class="card" open><summary><b>🚕 ${L("Cara bergerak", "Getting around")}</b></summary>${tr.map((x) => `<div class="item"><div style="flex:1"><b>${esc(L(x.title_ms, x.title_en))}</b><div class="small">${esc(L(x.ms, x.en))}</div>${x.price ? `<div class="small muted">💵 ${esc(x.price)}</div>` : ""}</div></div>`).join("")}<p class="small muted">${L("Harga anggaran — semak sebelum naik.", "Rough prices — check before you ride.")}</p></details>` : ""; })()}` || `<p class="muted">—</p>`],
    ["plan", L("Plan siap", "Ready plan"), `${(() => { const rp = (ex().ready_plans || []).find(inTown); return rp ? `<div class="card frame"><h3>🗓 ${esc(L(rp.title_ms, rp.title_en))}</h3>${(rp.days_plan || []).map((d) => `<b>${L("Hari", "Day")} ${d.day}</b><ul class="small">${(L(d.items_ms, d.items_en) || []).map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`).join("")}<p class="small muted">${L("Plan sedia (percuma). Nak plan ikut bajet & keluarga anda? Guna AI di Utama.", "Ready plan (free). Want one for your budget & family? Use the AI on Home.")}</p></div>` : ""; })()}` || `<p class="muted">—</p>`],
    ["shop", L("Beli-belah", "Shopping"), `${(ex().shopping_guides || []).filter(inTown).map((g) => `<div class="card"><h3>🛍 ${esc(g.place)}</h3><p class="small">${esc(T(g))}</p><ul class="small">${(L(g.tips_ms, g.tips_en) || []).map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("")}` || `<p class="muted">—</p>`],
    ["hotel", "Hotel", `${(() => { const t = state.data.towns.find((x) => x.town === state.town) || {}; const u = t.hotel_urls || {}; return (u.traveloka || u.tiket) ? `<div class="row" style="gap:8px;margin-bottom:8px">${u.traveloka ? `<a class="btn small" target="_blank" rel="noopener" href="${esc(u.traveloka)}">🔎 ${L("Semua hotel", "All hotels")} · Traveloka</a>` : ""}${u.tiket ? `<a class="btn small ghost" target="_blank" rel="noopener" href="${esc(u.tiket)}">🔎 Tiket.com</a>` : ""}</div>` : ""; })()}${hs.map((h) => `<div class="card small"><b>${esc(h.name)}</b>${h.type === "syariah" ? ` <span class="badge b-cert">🕌 Syariah</span>` : ""} · ${esc(h.area)}<br>${esc(L(h.note_ms, h.note_en))}<br><a target="_blank" rel="noopener" href="${mapsUrl(h.name + " " + h.town)}">🗺 ${L("Peta & rating Google", "Map & Google rating")}</a></div>`).join("") || `<p class="small muted">${L("Cari hotel di Traveloka / Tiket.com di bawah.", "Find hotels on Traveloka / Tiket.com below.")}</p>`}`], ["book", L("Tempah", "Book"), `<div class="bks">${DEALS()}</div>`]]);
  bindTown(el, views.guide);
};
views.help = async (el) => {
  el.innerHTML = `<h1>❓ ${L("Bantuan", "Help")}</h1>
    <div class="card"><h3>🤖 ${L("Tanya AI kami", "Ask our AI")}</h3><textarea id="hq"></textarea><button class="btn" id="hgo">${L("Tanya", "Ask")}</button><div id="hout"></div></div>
    <div class="card"><h3>✉️ ${L("Emel kami", "Email us")}</h3><a class="btn ghost" href="mailto:hello@ngambelini.com?subject=NBN%20Travel%20Indonesia">hello@ngambelini.com</a><p class="small muted">${L("Balasan dalam 2 hari bekerja. Tiada talian telefon.", "Reply within 2 working days. No phone line.")}</p></div>
    <div class="card small"><b>${L("Masalah tempahan hotel/tiket?", "Booking problem?")}</b><p>${L("Tempahan dibuat di laman rakan kongsi (Traveloka, Tiket.com, Klook). Hubungi khidmat pelanggan mereka — hanya mereka boleh ubah atau pulangkan wang.", "Bookings are made on the partner's site (Traveloka, Tiket.com, Klook). Contact their customer service — only they can change or refund it.")}</p></div>
    ${(ex().word_traps || []).length ? `<div class="card"><h3>😅 ${L("Perkataan sama, maksud lain", "Same word, different meaning")}</h3>${ex().word_traps.map((w) => `<p class="small"><b>${esc(w.word)}</b> — Malaysia: ${esc(L(w.malaysia_means_ms, w.malaysia_means_en))} · Indonesia: ${esc(L(w.indonesia_means_ms, w.indonesia_means_en))}</p>`).join("")}</div>` : ""}
    ${(ex().useful_phrases || []).length ? `<div class="card"><h3>🗣 ${L("Frasa berguna", "Useful phrases")}</h3>${ex().useful_phrases.map((x) => `<p class="small"><b>${esc(x.id)}</b><br><span class="muted">${esc(L(x.ms, x.en))}</span></p>`).join("")}</div>` : ""}
    <p class="small"><a href="/travel/#legal">${L("Privasi & Terma", "Privacy & Terms")}</a></p>`;
  $("#hgo", el).onclick = () => askAI($("#hq", el).value.trim(), $("#hout", el));
};

views.paid = async (el) => {
  const q = new URLSearchParams((location.hash.split("?")[1] || "") + "&" + location.search.slice(1));
  const bill = q.get("billcode") || "";
  el.innerHTML = `<h1>🎫 ${L("Status bayaran", "Payment status")}</h1><div class="card"><p id="pst">⏳ ${L("Menyemak bayaran…", "Checking payment…")}</p></div>`;
  if (!bill) { $("#pst", el).textContent = L("Tiada bayaran untuk disemak.", "No payment to check."); return; }
  for (let i = 0; i < 6; i++) {
    let r = null; try { r = await api("/api/paystatus", { billcode: bill }); } catch (e) {}
    if (r && r.status === "paid") { await refreshMe(); $("#pst", el).innerHTML = `✅ <b>${L("Bayaran berjaya!", "Payment successful!")}</b> ${r.product === "photo_pack" ? L("10 foto ditambah.", "10 photos added.") : L("Pas Trip 7 hari anda sudah aktif (Malaysia, Thailand & Indonesia).", "Your 7-day Trip Pass is active (Malaysia, Thailand & Indonesia).")}<br><a class="btn" href="#plan" style="margin-top:8px">${L("Mula plan trip", "Start planning")}</a>`; return; }
    if (q.get("status_id") === "3") break;
    await new Promise((x) => setTimeout(x, 2500));
  }
  $("#pst", el).innerHTML = q.get("status_id") === "3" ? `❌ ${L("Bayaran tidak berjaya. Tiada caj dibuat.", "Payment not successful. You were not charged.")}` : `⏳ ${L("Bayaran sedang diproses. Pas akan aktif sebaik disahkan — semak semula dalam beberapa minit.", "Payment is processing. Your pass activates once confirmed — check again in a few minutes.")}`;
};
async function route() {
  const name = (location.hash || "#home").slice(1).split("?")[0]; const v = views[name] || fxView(name) || views.home; const el = $("#view");
  $$(".tabs a").forEach((a) => a.classList.toggle("on", a.dataset.tab === name));
  $$("[data-ms]").forEach((n) => (n.textContent = L(n.dataset.ms, n.dataset.en)));
  { const order = state.i18n ? LANG_CYCLE : ["ms", "en"]; $("#langBtn").textContent = LANG_LABEL[order[(order.indexOf(state.lang) + 1) % order.length]]; } document.documentElement.lang = state.lang;
  el.innerHTML = `<div class="nbn-load nbn-load-full" role="status"><img src="/icons/icon-192.png" alt="NBN" width="72" height="72"><b>Loading</b><i></i></div>`;
  try { await v(el); if (v === views.home) await fxHome(el); if (window.NBN_FX && NBN_FX.community && NBN_FX.community.bindRatings) NBN_FX.community.bindRatings(el, FX()); } catch (e) { console.error(e); el.innerHTML = `<p>${L("Ralat memuatkan. Muat semula.", "Load error. Refresh.")}</p>`; }
  window.scrollTo(0, 0);
}
$("#langBtn").onclick = () => { const order = state.i18n ? LANG_CYCLE : ["ms", "en"]; state.lang = order[(order.indexOf(state.lang) + 1) % order.length]; store.set("lang", state.lang); try { localStorage.setItem("nbn_lang", state.lang); } catch (e) {} refreshMe(); route(); };
$("#meBtn").onclick = () => (state.me ? toast(L("Anda sudah log masuk.", "You're logged in.")) : askLogin());
window.addEventListener("hashchange", route);
(async function init() {
  const [cfg, towns, places] = await Promise.all([api("/api/config").catch(() => ({})), load("towns"), load("places"), load("extras")]);
  state.cfg = cfg; if (!towns.find((t) => t.town === state.town)) state.town = towns[0].town;
  try { const r = await fetch("../data/i18n.json"); if (r.ok) state.i18n = await r.json(); } catch (e) {}
  if (!state.i18n && !["ms", "en"].includes(state.lang)) state.lang = "en";
  fxInit(); await refreshMe(); route();
})();
