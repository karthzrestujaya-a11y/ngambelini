/* NBN – Ngam Beli Ni · Travel Thailand tab (pilot). Plain JS, no build step. */
"use strict";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = { get: (k, d) => { try { const v = localStorage.getItem("nbnt_" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set: (k, v) => { try { localStorage.setItem("nbnt_" + k, JSON.stringify(v)); } catch (e) {} } };
// One Halal switch shared with the NBN app (localStorage "nbn-halal", default on; 30 Dec 2026).
const nbnHal = () => { try { let v = localStorage.getItem("nbn-halal"); if (v === null) v = localStorage.getItem("nbn-world-halal"); return v !== "0"; } catch (e) { return true; } };
const nbnHalSet = (on) => { try { localStorage.setItem("nbn-halal", on ? "1" : "0"); localStorage.setItem("nbn-world-halal", on ? "1" : "0"); } catch (e) {} };

const state = { lang: (() => { try { return (localStorage.getItem("nbn_lang") || "").replace(/"/g, "") || store.get("lang", "ms"); } catch (e) { return store.get("lang", "ms"); } })(), town: store.get("town", "Hat Yai"), me: null, cfg: null, data: {}, plan: null, queue: {} };
const L = (ms, en) => { if (state.lang === "en") return en; if (state.lang === "ms") return ms; const t = state.i18n && state.i18n[ms + "|" + en]; return (t && t[state.lang]) || en; };
const LANG_CYCLE = ["ms", "en", "zh", "ta"]; const LANG_LABEL = { ms: "BM", en: "EN", zh: "中文", ta: "தமிழ்" };
const apiLang = () => state.lang;
const LOCALE = { ms: "ms-MY", en: "en-GB", zh: "zh-CN", ta: "ta-IN" }; window.NBN_LOCALE = () => LOCALE[state.lang] || "en-GB";
let DEVICE = store.get("device", null); if (!DEVICE) { DEVICE = "d" + Math.random().toString(36).slice(2) + Date.now().toString(36); store.set("device", DEVICE); }

// ---------- API ----------
async function api(path, data, method) {
  const r = await fetch(path, { method: method || (data ? "POST" : "GET"), headers: { "Content-Type": "application/json", "x-device": DEVICE }, body: data ? JSON.stringify(data) : undefined, credentials: "same-origin" });
  let j = null; try { j = await r.json(); } catch (e) {}
  if (!r.ok) { const err = new Error((j && j.error) || "error"); err.status = r.status; err.data = j; throw err; }
  return j;
}
async function load(name) { if (!state.data[name]) { const r = await fetch("data/" + name + ".json"); state.data[name] = r.ok ? await r.json() : null; } return state.data[name]; }

function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 3200); }
function modal(html, onOpen) { const m = $("#modal"); $(".mbody", m).innerHTML = html; m.hidden = false; onOpen && onOpen($(".mbody", m)); }
function closeModal() { $("#modal").hidden = true; }
$("#modal").addEventListener("click", (e) => { if (e.target.id === "modal" || e.target.classList.contains("x")) closeModal(); });

function handleErr(e) {
  if (e.status === 401) return askLogin(null, e.data && e.data.reason);
  if (e.status === 402) return showPassOffer(e.data && e.data.reason);
  const map = { duplicate: L("Tempat ini sudah ada dalam senarai.", "This place is already listed."), daily_places: L("Had harian: 5 tempat baharu sehari.", "Daily limit: 5 new places a day."),
    daily_certs: L("Had harian: 3 foto sijil sehari.", "Daily limit: 3 certificate photos a day."), wait_10_min: L("Tunggu 10 minit sebelum lapor lagi.", "Wait 10 minutes before reporting again."),
    moderation: L("Mesej ini disekat oleh moderasi.", "This message was blocked by moderation."), fair_use: L("Had penggunaan adil minggu ini dicapai.", "Fair-use limit reached this week."), ai_busy: L("AI sibuk sekarang. Cuba lagi sebentar.", "AI is busy right now. Try again shortly.") };
  if (/Coming soon/.test(e.message || "")) return toast(e.message);
  toast(map[e.message] || L("Ralat. Cuba lagi.", "Error. Try again."));
}

// ---------- shared bits ----------
const ELEPHANT = `<svg viewBox="0 0 120 90" aria-hidden="true"><g fill="#E7C65A" stroke="#5E1010" stroke-width="2"><ellipse cx="62" cy="50" rx="36" ry="24"/><circle cx="34" cy="38" r="18"/><path d="M20 44 q-10 18 2 30 q4 2 6-2 q-8-10 0-24z"/><rect x="40" y="66" width="10" height="16" rx="3"/><rect x="74" y="66" width="10" height="16" rx="3"/><path d="M40 26 q14-10 22 6 q-8 12-22 6z" fill="#F3DA8A"/></g><circle cx="30" cy="34" r="2.5" fill="#5E1010"/><path d="M36 22 l6-8 l6 8z" fill="#8B1E1E"/></svg>`;
function halalBadge(s) {
  if (s === "certified") return `<span class="badge b-cert">✔ ${L("Sijil halal", "Halal certified")}</span>`;
  if (s === "muslim-owned") return `<span class="badge b-muslim">☪ ${L("Milik Muslim", "Muslim-owned")}</span>`;
  if (s === "listed") return `<span class="badge b-check">📋 ${L("Tersenarai halal (panduan) · semak logo", "Listed halal (guide) · check logo")}</span>`;
  if (s === "unknown") return `<span class="badge b-check">${L("Muslim-friendly · semak sijil", "Muslim-friendly · check cert")}</span>`;
  return "";
}
const mapsUrl = (q) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);
const catName = (c) => ({ halal_restaurant: L("Makanan halal", "Halal food"), mosque: L("Masjid", "Mosque"), prayer_room: L("Surau", "Prayer room"), cafe: L("Kafe", "Cafe"), night_market: L("Pasar malam", "Night market"),
  mall: L("Pusat beli-belah", "Mall"), attraction: L("Tarikan", "Attraction"), money_changer: L("Tukar wang", "Money changer"), transport: L("Pengangkutan", "Transport"), petrol: L("Minyak", "Petrol"), spa: L("Spa muslimah", "Muslimah spa") }[c] || c);
function partnerUrl(key, town) { if (key === "agoda" && !((state.cfg.partners || {}).agoda || {}).approved) key = "traveloka"; const tt = (state.data.towns || []).find((x) => x.name === (town || state.town)); if (key === "traveloka" && tt && tt.hotel_urls && tt.hotel_urls.traveloka) return tt.hotel_urls.traveloka; if (key === "klook" && tt && tt.tour_url) return tt.tour_url; const p = state.cfg.partners[key]; return p ? p.url.replace("{city}", encodeURIComponent(town || state.town)).replace("{from}", "kuala-lumpur").replace("{to}", encodeURIComponent((town || state.town).toLowerCase().replace(/\s/g, "-"))) : "#"; }
function quotaLine() {
  const q = state.me && state.me.quota; if (!q) return "";
  return `<div class="quota"><span>${q.pass ? "🎫 " + L("Pas aktif", "Pass active") : L("Percuma", "Free")}</span><span>📷 ${q.scans_left} ${L("imbas", "scans")}</span><span>🗣 ${q.translations_left} ${L("terjemah", "translations")}</span><span>🖼 ${q.photo_posts_left} ${L("foto", "photos")}</span></div>`;
}
// Plan page: one small muted line, tap to expand the rules + quota chips.
function quotaMini() {
  const q = state.me && state.me.quota;
  const head = q ? `${q.pass ? "🎫 " + L("Pas aktif", "Pass active") : L("Percuma", "Free")} · 📷 ${q.scans_left} · 🗣 ${q.translations_left} · 🖼 ${q.photo_posts_left}` : L("Percuma: 1 plan (≤3 hari)", "Free: 1 plan (≤3 days)");
  return `<details class="mini"><summary>ℹ️ ${head}</summary><p class="small muted" style="margin:4px 0">${L("Trip sehingga 3 hari: 1 plan PERCUMA (ubah suai pun percuma). Trip sehingga 7 hari: Pas Trip.", "Trips up to 3 days: 1 FREE plan (edits are free too). Trips up to 7 days: Trip Pass.")}</p>${quotaLine()}</details>`;
}
const GROUP_ORDER = ["Selatan / South", "Bangkok & Tengah / Central", "Timur / East", "Utara / North", "Timur Laut / Isaan", "Lain / Other"];
function groupLabel(g) { const [ms, en] = g.split(" / "); return L(ms, en || ms); }
function townPicker() {
  const towns = state.data.towns || [];
  return `<div class="row" style="margin:6px 0"><label style="margin:0">📍</label><select id="townSel" style="flex:1">${GROUP_ORDER.map((g) => { const ts = towns.filter((t) => t.group === g); return ts.length ? `<optgroup label="${esc(groupLabel(g))}">${ts.map((t) => `<option value="${esc(t.name)}" ${t.name === state.town ? "selected" : ""}>${esc(t.name)}${t.advisory ? L(" · amaran", " · advisory") : ""} (${t.count})</option>`).join("")}</optgroup>` : ""; }).join("")}</select></div>`;
}
function bindTownPicker(root, rerender) { const s = $("#townSel", root); if (s) s.onchange = () => { state.town = s.value; store.set("town", state.town); rerender(); }; }
function advisoryNote(town) { const t = (state.data.towns || []).find((x) => x.name === town); return t && t.advisory ? `<div class="banner warn">⚠ ${esc(L(state.data.content.advisory.ms, state.data.content.advisory.en))} <a href="${state.data.content.advisory.source}" target="_blank" rel="noopener">${L("Sumber", "Source")}</a></div>` : ""; }

async function refreshMe() { try { state.me = await api("/api/me"); } catch (e) { state.me = null; } $("#meBtn").textContent = state.me ? state.me.name.split(" ")[0] : L("Log masuk", "Log in"); fxAfterMe(); }
function askLogin(after, why) {
  if (window.NBN_SB && window.NBN_CONV && NBN_CONV.login({ modal, closeModal, toast, after, why, route, done: refreshMe })) return; // shared sign-up sheet (shared/convert.js)
  if (window.NBN_SB) return modal(`<h2 class="login-h">${L("Log masuk", "Log in")}</h2>
    <button class="btn login-go" id="gLogin"><span class="login-g" aria-hidden="true">G</span>${L("Log masuk dengan Google", "Log in with Google")}</button>
    <p class="small muted" id="orMail" style="text-align:center;margin:8px 0">${L("atau guna emel (kod 8 digit)", "or use your email (8-digit code)")}</p>
    <div id="mailStep1"><input id="lmail" type="email" inputmode="email" autocomplete="email" placeholder="${L("emel anda", "your email")}"><button class="btn ghost" id="lmailGo" type="button" style="margin-top:6px">${L("Hantar kod", "Send code")}</button></div>
    <div id="mailStep2" hidden><p class="small muted">${L("Kod dihantar ke emel anda (semak Spam juga). Taip kod di sini.", "Code sent to your email (check Spam too). Type it here.")}</p><input id="lcode" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="${L("Kod 8 digit", "8-digit code")}"><button class="btn" id="lcodeGo" type="button" style="margin-top:6px">${L("Log masuk", "Log in")}</button></div>
    <p class="small muted">${L("Dengan log masuk, anda setuju dengan", "By logging in you agree to the")} <a href="#legal" onclick="closeModal()">${L("Notis Privasi & Terma", "Privacy Notice & Terms")}</a>.</p><button class="btn login-later" type="button" onclick="closeModal()">${L("Nanti dulu", "Not now")}</button>`, (m) => {
    $("#gLogin", m).onclick = async () => { try { localStorage.setItem("nbn_return", "/travel/" + (location.hash || "#home")); } catch (e) {}
      const { error } = await window.NBN_SB.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + "/" } }); if (error) toast(error.message); };
    /* In-app browsers (Facebook, Instagram, TikTok) block Google sign-in: show the email code first there. */
    if (/FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|Bytedance|; wv\)/i.test(navigator.userAgent || "")) { $("#gLogin", m).hidden = true; $("#gLogin", m).style.display = "none"; $("#orMail", m).hidden = true; }
    let mail = "";
    $("#lmailGo", m).onclick = async () => { mail = ($("#lmail", m).value || "").trim().toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return toast(L("Masukkan emel yang betul.", "Enter a valid email."));
      $("#lmailGo", m).disabled = true; const { error } = await window.NBN_SB.auth.signInWithOtp({ email: mail, options: { emailRedirectTo: location.origin + "/travel/" } }); $("#lmailGo", m).disabled = false;
      if (error) return toast(error.message); $("#mailStep1", m).hidden = true; $("#mailStep2", m).hidden = false; $("#lcode", m).focus(); };
    $("#lcodeGo", m).onclick = async () => { const token = ($("#lcode", m).value || "").replace(/\D/g, ""); if (token.length < 6) return toast(L("Taip kod dari emel.", "Type the code from the email."));
      $("#lcodeGo", m).disabled = true; const { error } = await window.NBN_SB.auth.verifyOtp({ email: mail, token, type: "email" }); $("#lcodeGo", m).disabled = false;
      if (error) return toast(L("Kod salah atau tamat. Cuba lagi.", "Wrong or expired code. Try again."));
      closeModal(); await refreshMe(); toast(L("Selamat datang!", "Welcome!")); after ? after() : route(); };
  });
  if (window.NBN_STATIC) return modal(`<h2>🛠 ${L("Akan datang", "Coming soon")}</h2><p>${L("Log masuk, AI (plan trip, imbas menu, penterjemah), Trip Pass dan komuniti akan dibuka tidak lama lagi. Semua panduan, makanan halal, sempadan dan keselamatan sudah boleh guna sekarang.", "Login, AI (trip planner, menu scan, translator), Trip Pass and community open soon. All guides, halal food, border and safety info work now.")}</p>`);
  modal(`<h2>${L("Log masuk", "Log in")}</h2><p class="muted">${L("Untuk ciri AI, kami perlu kira penggunaan anda. Dalam app sebenar ini guna Google sekali tekan (sama seperti NBN).", "AI features need a login so we can count usage. In the live app this is NBN's one-tap Google login.")}</p>
    <label>${L("Nama", "Name")}</label><input id="lname" maxlength="40" autocomplete="name"><label>${L("Kod jemputan (jika ada)", "Invite code (optional)")}</label><input id="linv" maxlength="10">
    <p class="small muted">${L("Dengan log masuk, anda setuju dengan", "By logging in you agree to the")} <a href="#legal" onclick="closeModal()">${L("Notis Privasi & Terma", "Privacy Notice & Terms")}</a>.</p>
    <button class="btn" id="lgo">${L("Teruskan", "Continue")}</button>`, (m) => {
    $("#lgo", m).onclick = async () => { try { state.me = await api("/api/login", { name: $("#lname", m).value, invite: $("#linv", m).value }); closeModal(); await refreshMe(); toast(L("Selamat datang!", "Welcome!")); after ? after() : route(); } catch (e) { toast(L("Masukkan nama.", "Enter a name.")); } };
  });
}
function showPassOffer(reason) {
  const c = state.cfg.pass; const price = c.launch_promo_active ? c.launch_price : c.normal_price;
  const why = { days: L("Plan lebih 3 hari perlukan Pas Trip.", "Plans longer than 3 days need the Trip Pass."), plans: L("Plan percuma anda sudah digunakan. Trip baharu perlukan Pas Trip.", "Your free plan is used. A new trip needs the Trip Pass."),
    scans: L("3 imbasan percuma sudah habis.", "Your 3 free scans are used."), translations: L("Terjemahan percuma sudah habis.", "Free translations are used."), photo_posts: L("2 foto percuma sudah habis.", "Your 2 free photos are used."), convoy: L("Mod konvoi & chat kumpulan dalam Pas Trip.", "Convoy mode & group chat are in the Trip Pass.") }[reason] || "";
  modal(`<h2>${esc(L(c.name_ms, c.name_en))}</h2><p>${esc(why)}</p>
    <div class="card frame"><p style="font-size:28px;margin:0"><b>RM${price.toFixed(2)}</b> ${c.launch_promo_active ? `<s class="muted" style="font-size:16px">RM${c.normal_price.toFixed(2)}</s> <span class="badge b-cert">${L("Promo pelancaran", "Launch promo")}</span>` : ""}</p>
    <p class="muted">${L("Sah 7 hari", "Valid 7 days")}</p>
    <ul><li>${L("Plan AI untuk trip sehingga 7 hari", "AI plans for trips up to 7 days")}</li><li>${L("100 imbasan menu / harga", "100 menu / price scans")}</li><li>${L("Penterjemah suara tanpa had", "Unlimited voice translator")}</li><li>${L("Foto post tanpa had", "Unlimited photo posts")}</li><li>${L("Chat kumpulan & mod konvoi", "Group chat & convoy mode")}</li></ul>
    <button class="btn" id="buyPass">${L("Beli Pas", "Buy Pass")}</button></div>
    <div class="card"><b>${L("Pek foto", "Photo pack")}: ${state.cfg.photo_pack.photos} ${L("foto", "photos")} RM${state.cfg.photo_pack.price.toFixed(2)}</b><br><button class="btn small ghost" id="buyPhotos" style="margin-top:6px">${L("Beli pek foto", "Buy photo pack")}</button></div>
    <p class="small muted">${L("Tempahan hotel, tour & eSIM sentiasa percuma untuk semua.", "Hotel, tour & eSIM booking links are always free for everyone.")}</p>`, (m) => {
    $("#buyPass", m).onclick = () => checkout("pass"); $("#buyPhotos", m).onclick = () => checkout("photo_pack");
    if (window.NBN_PLAY && window.NBN_PLAYBILL) { /* Play app: prices + payment come from Google Play (same MYR price) */
      window.NBN_PLAYBILL.prices().then((pr) => { try {
        const pp = pr[window.NBN_PLAYBILL.sku.pass], ph = pr[window.NBN_PLAYBILL.sku.photo_pack];
        const big = m.querySelector(".card.frame p b"); if (pp && big) big.textContent = pp;
        const pk = $("#buyPhotos", m) && $("#buyPhotos", m).parentNode.querySelector("b"); if (ph && pk) pk.textContent = pk.textContent.replace(/RM[0-9.]+/, ph);
      } catch (e) {} });
    }
  });
}
async function checkout(product) {
  if (!state.me) return askLogin(() => checkout(product));
  if (window.NBN_PLAY) return window.NBN_PLAYBILL ? window.NBN_PLAYBILL.buy(product) : null;
  try {
    const r = await api("/api/checkout", { product, demo: state.cfg.demo ? 1 : 0 });
    if (r.url) { toast(L("Membuka halaman bayaran…", "Opening payment page…")); location.href = r.url; return; }
    if (r.me) { state.me = r.me; closeModal(); toast(L("Berjaya! (mod ujian)", "Done! (test mode)")); return route(); }
    modal(`<h2>${L("Bayar dengan DuitNow", "Pay with DuitNow")}</h2><div class="card frame"><p>${L("Jumlah", "Amount")}: <b>RM${r.pay.amount.toFixed(2)}</b></p><p>${L("Nama penerima", "Recipient")}: <b>${esc(r.pay.name)}</b></p><p>${L("Rujukan (wajib tulis)", "Reference (must write)")}: <b style="font-size:20px">${esc(r.pay.reference)}</b></p></div>
      <p class="muted small">${L("Pas aktif selepas bayaran disahkan.", "Your pass activates once payment is confirmed.")}</p>`);
  } catch (e) { handleErr(e); }
}

// ---------- image helpers ----------
function readImage(file, max = 1280, q = 0.8) {
  return new Promise((resolve, reject) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => { const s = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); resolve({ dataUrl: c.toDataURL("image/jpeg", q), img, canvas: c }); };
    img.onerror = reject; img.src = url;
  });
}

// ---------- prayer times (MWL-style: Fajr 20°, Isha 18°, Asr Shafi'i). Approximate — check local mosque. ----------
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
  return { Subuh: fmt(noon - T(20) + 2 / 60), Syuruk: fmt(noon - T(0.833)), Zohor: fmt(noon + 2 / 60), Asar: fmt(noon + T(asrA) + 2 / 60), Maghrib: fmt(noon + T(0.833) + 2 / 60), Isyak: fmt(noon + T(18) + 2 / 60) };
}

// ---------- views ----------
const views = {};

views.home = async (el) => {
  const c = state.data.content; const towns = state.data.towns || [];
  const peak = (c.peaks || []).find((p) => { const t = new Date().toISOString().slice(0, 10); return t >= p.from && t <= p.to; });
  el.innerHTML = `<section class="hero">${ELEPHANT}<div class="th" lang="th">สวัสดี – Hai!</div><h1>${L("Jom jelajah Thailand", "Explore Thailand")}</h1>
    <p style="max-width:70%">${L("Plan trip, cari makanan halal & surau, lepas sempadan tanpa saman.", "Plan trips, find halal food & surau, cross the border without fines.")}</p></section>
    ${c.banners.map((b) => `<div class="banner">📢 ${esc(L(b.ms, b.en))}</div>`).join("")}
    ${peak ? `<div class="banner warn">🚗 ${L("Musim sesak", "Peak season")}: <b>${esc(peak.label_ms)}</b> — ${L("tempah hotel awal & keluar ikut waktu buka sempadan.", "book hotels early & leave at border opening time.")}</div>` : ""}
    <div class="grid6">
      <a class="tile" href="#plan"><span>🛺</span>${L("Plan", "Plan")}<small>${L("Trip AI", "AI trip")}</small></a>
      <a class="tile" href="#eat"><span>🍜</span>${L("Makan", "Eat")}<small>${L("Halal & surau", "Halal & surau")}</small></a>
      <a class="tile" href="#cross"><span>🛂</span>${L("Sempadan", "Border")}<small>${L("Barisan live", "Live queue")}</small></a>
      <a class="tile" href="#safe"><span>🛡️</span>${L("Selamat", "Safe")}<small>${L("Perisai saman", "Saman shield")}</small></a>
      <a class="tile" href="#deals"><span>🎟️</span>${L("Deal", "Deals")}<small>${L("Hotel & tour", "Hotels & tours")}</small></a>
      <a class="tile" href="#community"><span>🏆</span>${L("Komuniti", "Community")}<small>${L("Pemburu Halal", "Halal Hunters")}</small></a>
    </div><a class="btn gold" style="width:100%;justify-content:center" href="#guide">📚 ${L("Panduan penuh: beli-belah, hotel, pengangkutan, hospital, acara…", "Full guide: shopping, hotels, transport, hospitals, events…")}</a>
    ${quotaLine()}
    <h2>📍 ${L("Bandar seluruh Thailand", "Towns across Thailand")} (${towns.length})</h2>
    ${GROUP_ORDER.filter((g) => towns.some((t) => t.group === g)).map((g, gi) => `<details class="card" ${gi === 0 ? "open" : ""}><summary><b>${esc(groupLabel(g))}</b> · ${towns.filter((t) => t.group === g).length} ${L("bandar", "towns")}</summary>
    ${towns.filter((t) => t.group === g).map((t) => `<div class="card place"><div class="row" style="justify-content:space-between"><h3>${esc(t.name)} ${t.advisory ? "⚠" : ""}</h3><span class="muted small">${t.count} ${L("tempat", "places")}</span></div>
      <div class="muted small">${esc(t.region)}${t.quests.length ? " · 🗺 " + t.quests.length + " " + L("misi pemburu", "hunter quests") : ""}</div>
      <div class="row" style="margin-top:6px"><button class="btn small" data-go="eat" data-town="${esc(t.name)}">🍜 ${L("Makan", "Eat")}</button><button class="btn small ghost" data-go="plan" data-town="${esc(t.name)}">🛺 Plan</button><span id="wx-${esc(t.name).replace(/\W/g, "")}" class="small muted"></span></div></div>`).join("")}</details>`).join("")}
    <p class="foot">${L("Maklumat disemak", "Info checked")}: ${esc(c.last_checked)} · <a href="#help">❓ ${L("Bantuan", "Help")}</a> · <a href="id/">🇮🇩 ${L("Ke Indonesia?", "Going to Indonesia?")}</a> · <a href="world/">🌏 ${L("10 negara", "10 countries")}</a> · <a href="#legal">${L("Privasi & Terma", "Privacy & Terms")}</a> · <a href="merchant.html">${L("Pemilik kedai? Daftar percuma 3 bulan", "Shop owner? List free for 3 months")}</a></p>`;
  $$("[data-go]", el).forEach((b) => b.onclick = () => { state.town = b.dataset.town; store.set("town", state.town); location.hash = b.dataset.go; });
  // Weather + rain alert (Open-Meteo, free, no key)
  towns.slice(0, 8).forEach(async (t) => {
    if (!t.lat) return; try {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${t.lat}&longitude=${t.lng}&daily=precipitation_sum,temperature_2m_max&timezone=Asia%2FBangkok&forecast_days=3`);
      const j = await r.json(); const rain = Math.max(...j.daily.precipitation_sum); const span = $("#wx-" + t.name.replace(/\W/g, ""));
      if (span) span.textContent = `🌡 ${Math.round(j.daily.temperature_2m_max[0])}°C ${rain >= 50 ? "· 🌧 " + L("AMARAN hujan lebat", "HEAVY rain warning") : rain >= 20 ? "· 🌦 " + L("hujan", "rain") : ""}`;
    } catch (e) {}
  });
};

let planRun = 0;
views.plan = async (el) => {
  const run = ++planRun; const PE = window.NBN_PLANEDIT;
  const [plans, st] = await Promise.all([state.me ? api("/api/plans").catch(() => []) : Promise.resolve([]), load("seasons_templates")]);
  if (run !== planRun) return; // a newer render of this page already started — draw once only
  const tpl = st && (st.templates || []).find((t) => t.town === state.town);
  if (!state.plan || state.plan.town !== state.town) { const sp = store.get("plan", null); state.plan = sp && sp.town === state.town ? sp : null; }
  el.innerHTML = `<h1>🛺 ${L("Plan Trip AI", "AI Trip Planner")}</h1>${quotaMini()}
    ${townPicker()}
    <div class="card"><div class="row"><div style="flex:1"><label>${L("Berapa hari", "Days")}</label><select id="pdays">${[1, 2, 3, 4, 5, 6, 7].map((d) => `<option ${d === 3 ? "selected" : ""} value="${d}">${d}${d > 3 ? L(" · perlu Pas", " · needs Pass") : ""}</option>`).join("")}</select></div>
      <div style="flex:1"><label>${L("Berapa orang", "People")}</label>${PE.peopleSelect(L, "ppeople", store.get("people", ""))}</div></div>
      <div class="row"><div style="flex:1"><label>${L("Bajet (RM)", "Budget (RM)")}</label><input id="pbudget" inputmode="numeric" placeholder="1500"></div>
      <div style="flex:1"><label>${L("Perjalanan", "Travel")}</label><select id="pmode"><option value="car">${L("Kereta", "Car")}</option><option value="flight">${L("Kapal terbang", "Flight")}</option><option value="bus">${L("Bas / kereta api", "Bus / train")}</option></select></div></div>
      ${window.NBN_FX && NBN_FX.myhotel ? NBN_FX.myhotel.formHtml(FX()) : ""}
      <label>${L("Nak buat apa? (cakap atau taip)", "What do you want? (speak or type)")}</label><div class="row"><textarea id="pprefs" style="flex:1" placeholder="${L("cth: shopping, makan seafood halal, budak kecil ikut", "e.g. shopping, halal seafood, small kids")}"></textarea><button class="btn small ghost" id="pmic" title="Voice">🎤</button></div>
      <button class="btn" id="pgo" style="margin-top:10px">✨ ${L("Buat plan saya", "Make my plan")}</button>${!state.me && window.NBN_CONV ? NBN_CONV.freeHint() : ""}</div>
    ${tpl ? `<div id="tpl"><button class="btn ghost" id="tplgo">📋 ${L("Plan siap 3 hari (percuma, tanpa AI)", "Ready 3-day plan (free, no AI)")}</button></div>` : ""}<div id="pout"></div>
    ${plans.length ? `<h2>${L("Plan saya", "My plans")}</h2>${plans.slice().reverse().map((p) => `<button class="pill" data-plan="${p.id}">${esc(rlTitle(p.title))}</button>`).join("")}` : ""}
    <h2>💰 ${L("Bajet kumpulan & bahagi bil", "Group budget & split bills")}</h2><div class="card" id="split"></div>`;
  bindTownPicker(el, () => views.plan(el));
  if (window.NBN_FX && NBN_FX.myhotel) { NBN_FX.myhotel.bind(el, FX()); if (!el.__mhDays) { el.__mhDays = true; el.addEventListener("myhotel:change", (ev) => { const n = ev.detail && ev.detail.nights; const s = $("#pdays", el); if (n && s && s.querySelector(`option[value="${n + 1}"]`)) s.value = String(n + 1); }); } }
  const pout = $("#pout", el);
  if (tpl) $("#tplgo", el).onclick = () => { state.plan = { id: "tpl", title: state.town + " · " + L("Plan siap", "Ready plan"), town: state.town, days: tpl.days.map((d) => ({ day: d.day, title: L("Hari ", "Day ") + d.day, items: (d.items || []).map((i) => ({ time: { morning: L("Pagi", "Morning"), afternoon: L("Petang", "Afternoon"), evening: L("Malam", "Evening") }[i.slot] || i.slot || "", place_id: i.place_id, title: i.title, note: L(i.note_ms, i.note_en), ...(i.transport ? { transport: i.transport } : {}) })) })) }; store.set("plan", state.plan); renderPlan(pout); };
  $("#pmic", el).onclick = () => listen({ ms: "ms-MY", en: "en-MY", zh: "zh-CN", ta: "ta-IN" }[state.lang] || "ms-MY", (t) => ($("#pprefs", el).value += (($("#pprefs", el).value ? " " : "") + t)));
  $("#pgo", el).onclick = async () => {
    // Visitors: 1 free AI plan (≤3 days) without an account; after that, sign up (shared/convert.js + travel-ai).
    const anon = !state.me; const days = +$("#pdays", el).value;
    if (anon && !(window.NBN_CONV && NBN_CONV.canTryFree())) return askLogin(() => $("#pgo").click(), "free_used");
    if (anon && days > 3) return askLogin(() => $("#pgo").click(), "days");
    if (!anon && days > (state.me.quota.plan_max_days)) return showPassOffer("days");
    store.set("people", $("#ppeople", el).value);
    $("#pgo", el).disabled = true; pout.innerHTML = `<p class="muted nbn-wait"><span class="nbn-spin" aria-hidden="true"></span>${L("AI sedang susun plan…", "AI is building your plan…")}</p>`;
    try { const r = await api("/api/plan", { town: state.town, days, people: $("#ppeople", el).value, budget: $("#pbudget", el).value, mode: $("#pmode", el).value, prefs: $("#pprefs", el).value + (window.NBN_LOCALTR ? NBN_LOCALTR.text() : ""), hotel: window.NBN_FX && NBN_FX.myhotel ? NBN_FX.myhotel.get() : null, lang: apiLang() });
      if (state.me) state.me.quota = r.quota; state.plan = r.plan; store.set("plan", r.plan); renderPlan(pout); if (r.anon && window.NBN_CONV) NBN_CONV.afterFreePlan(pout, askLogin); } catch (e) { pout.innerHTML = ""; handleErr(e); }
    $("#pgo", el).disabled = false;
  };
  $$("[data-plan]", el).forEach((b) => b.onclick = () => { state.plan = plans.find((p) => p.id === b.dataset.plan); store.set("plan", state.plan); renderPlan(pout); window.scrollTo(0, 0); });
  if (state.plan) renderPlan(pout);
  renderSplit($("#split", el));
};
// Plan labels saved in an older language are shown in the current one (Day/Hari N, Morning/Pagi…, "Ready plan").
const RL_TIME = { morning: ["Pagi", "Morning"], pagi: ["Pagi", "Morning"], afternoon: ["Petang", "Afternoon"], petang: ["Petang", "Afternoon"], tengahari: ["Tengah hari", "Midday"], noon: ["Tengah hari", "Midday"], evening: ["Malam", "Evening"], malam: ["Malam", "Evening"], night: ["Malam", "Night"] };
function rlTime(t) { const k = String(t || "").trim().toLowerCase(); const p = RL_TIME[k]; return p ? L(p[0], p[1]) : (t || ""); }
function rlDay(t, n) { const m = /^(Day|Hari)\s*(\d+)$/i.exec(String(t || "").trim()); return m ? L("Hari ", "Day ") + m[2] : (t || L("Hari ", "Day ") + n); }
function rlTitle(t) { return String(t || "").replace(/ · (Ready plan|Plan siap)$/, " · " + L("Plan siap", "Ready plan")); }
function renderPlan(box) {
  const p = state.plan; if (!p) return; const places = state.data.places; const PE = window.NBN_PLANEDIT;
  box.innerHTML = `<div class="card frame"><h2 style="margin-top:0">${esc(rlTitle(p.title))}</h2>${p.budget_note ? `<p class="muted">${esc(p.budget_note)}</p>` : ""}${p.mock ? `<p class="small muted">${L("(Mod demo: plan dari data kami. AI penuh aktif bila disambung.)", "(Demo mode: plan from our data. Full AI when connected.)")}</p>` : ""}
    ${(p.days || []).map((d, di) => `<div class="day"><h3>${esc(rlDay(d.title, d.day))}</h3>${(d.items || []).map((it, ii, arr) => { const pl = it.place_id ? places.find((x) => x.id === it.place_id) : null;
      return `${PE.transportLine(it)}<div class="item"><div class="t">${esc(rlTime(it.time))}</div><div style="flex:1"><b>${esc(it.title)}</b> ${pl ? halalBadge(pl.halal_status) : ""}<div class="small muted">${esc(it.note || "")}</div>
      ${pl ? PE.gmapsLink(L, pl.google_maps_search_query || pl.name, pl.google_maps_search_query ? "" : pl.town, pl.lat, pl.lng) : PE.gmapsLink(L, it.title, p.town)}</div>${PE.itemTools(L, di, ii, arr.length)}</div>`; }).join("")}
      ${PE.dayAdd(L, di)}
      <div class="row" style="margin-top:6px"><a class="btn small gold" target="_blank" rel="noopener sponsored" href="${partnerUrl("traveloka", p.town)}">🏨 Traveloka</a><a class="btn small gold" target="_blank" rel="noopener sponsored" href="${partnerUrl("tripcom", p.town)}">🏨 Trip.com</a><a class="btn small gold" target="_blank" rel="noopener sponsored" href="${partnerUrl("klook", p.town)}">🎟 Tour</a></div></div>`).join("")}
    <div class="row">${PE.addDay(L)}${p.edited ? `<span class="small muted">✎ ${L("Diubah sendiri — disimpan dalam telefon ini", "Edited by you — saved on this phone")}</span>` : ""}</div>
    ${(p.tips || []).length ? `<h3>💡 Tips</h3><ul>${p.tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
    ${p.id === "tpl" ? `<p class="small muted">${L("Nak plan ikut citarasa sendiri? Guna butang ✨ di atas.", "Want it personalised? Use the ✨ button above.")}</p>` : `<label>${L("Nak ubah dengan AI? (percuma untuk plan ini)", "Want AI changes? (free for this plan)")}</label><div class="row"><input id="pedit" style="flex:1" placeholder="${L("cth: tukar hari 2 ke pantai", "e.g. change day 2 to beach")}"><button class="btn small" id="peditgo">${L("Ubah", "Edit")}</button></div>`}
    <div class="row" style="margin-top:10px"><a class="btn small" id="pwa" target="_blank" rel="noopener">📲 ${L("Kongsi ke WhatsApp", "Share to WhatsApp")}</a>
    <a class="btn small ghost" target="_blank" rel="noopener" href="https://shopee.com.my/search?keyword=${encodeURIComponent("travel power bank")}">🛍 ${L("Barang trip (NBN)", "Trip shopping (NBN)")}</a></div></div>`;
  const text = `${p.title}\n` + (p.days || []).map((d) => `${d.title || "Day " + d.day}: ` + (d.items || []).map((i) => `${i.time || ""} ${i.title}`.trim()).join(", ")).join("\n") + `\n— NBN Travel ${location.origin}${state.me ? " (kod " + state.me.invite_code + ")" : ""}`;
  $("#pwa", box).href = "https://wa.me/?text=" + encodeURIComponent(text);
  PE.bind(box, FX(), () => state.plan, (np) => { state.plan = np; store.set("plan", np); renderPlan(box); });
  if (p.id !== "tpl") fxAfterPlan(box.firstElementChild || box, p);
  if ($("#peditgo", box)) $("#peditgo", box).onclick = async () => { const note = $("#pedit", box).value.trim(); if (!note) return;
    try { const r = await api("/api/plan", { town: p.town, days: p.days_count || (p.days || []).length, edit_note: note, plan_id: p.id, hotel: window.NBN_FX && NBN_FX.myhotel ? NBN_FX.myhotel.get() : null, lang: apiLang() }); state.plan = r.plan; store.set("plan", r.plan); if (state.me) state.me.quota = r.quota; renderPlan(box); } catch (e) { handleErr(e); } };
}
// Group split bill: N people (Orang 1..N, tap to rename), each expense has a currency and who paid first; totals & settlement per currency.
const SPLIT_CUR = ["RM", "THB", "IDR", "SGD"]; const SPLIT_LOCAL = "THB";
function splitState() {
  const raw = store.get("split", null); let s;
  if (raw && Array.isArray(raw.names)) s = raw;
  else if (raw && Array.isArray(raw.people)) { // old shape: { people: [names], items: [{ what, amt, by: name }] } (amounts in RM)
    const names = raw.people.slice(0, 10); while (names.length < 2) names.push(L("Orang ", "Person ") + (names.length + 1));
    s = { names, items: (raw.items || []).map((i) => ({ what: i.what || "-", amt: +i.amt || 0, cur: "RM", by: Math.max(0, names.indexOf(i.by)) })) };
  } else s = { names: [1, 2].map((n) => L("Orang ", "Person ") + n), items: [] };
  s.items = (s.items || []).filter((i) => i && +i.amt > 0).map((i) => ({ ...i, cur: SPLIT_CUR.includes(i.cur) ? i.cur : "RM", by: Math.min(Math.max(0, +i.by || 0), s.names.length - 1) }));
  return s;
}
function settle(names, items) { // -> { cur: { total, each, moves: [[from, to, amt]] } }
  const out = {}; const n = names.length;
  [...new Set(items.map((i) => i.cur))].forEach((cur) => {
    const its = items.filter((i) => i.cur === cur); const total = its.reduce((a, b) => a + b.amt, 0); const each = total / n;
    const bal = names.map((_, k) => its.filter((i) => i.by === k).reduce((a, b) => a + b.amt, 0) - each);
    const cred = bal.map((v, k) => [k, v]).filter(([, v]) => v > 0.005).sort((a, b) => b[1] - a[1]);
    const debt = bal.map((v, k) => [k, -v]).filter(([, v]) => v > 0.005).sort((a, b) => b[1] - a[1]);
    const moves = []; let i = 0, j = 0;
    while (i < debt.length && j < cred.length) { const m = Math.min(debt[i][1], cred[j][1]); moves.push([debt[i][0], cred[j][0], m]); debt[i][1] -= m; cred[j][1] -= m; if (debt[i][1] <= 0.005) i++; if (cred[j][1] <= 0.005) j++; }
    out[cur] = { total, each, moves };
  });
  return out;
}
const fmtCur = (cur, v) => cur + " " + (cur === "IDR" ? Math.round(v).toLocaleString("en-US") : v.toFixed(2));
function renderSplit(box) {
  const s = splitState(); const save = () => { store.set("split", s); renderSplit(box); };
  const res = settle(s.names, s.items); const curSel = store.get("splitcur", SPLIT_LOCAL);
  box.innerHTML = `<div class="row"><label style="margin:0">👥 ${L("Bilangan orang", "Number of people")}</label><span class="num"><input id="sn" type="text" inputmode="numeric" maxlength="2" value="${s.names.length}" aria-label="${L("Bilangan orang", "Number of people")}"><span><button type="button" data-sn="1" aria-label="${L("Tambah", "More")}"${s.names.length >= 50 ? " disabled" : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg></button><button type="button" data-sn="-1" aria-label="${L("Kurang", "Fewer")}"${s.names.length <= 2 ? " disabled" : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button></span></span><button type="button" class="gl num-n" id="snames">${L("Tukar nama", "Change names")}</button></div>
    <div class="spl"><input id="swhat" placeholder="${L("Item (cth: makan malam)", "Item (e.g. dinner)")}"><input id="samt" inputmode="decimal" placeholder="${L("Jumlah", "Amount")}"><select id="scur" aria-label="${L("Mata wang", "Currency")}">${SPLIT_CUR.map((c) => `<option ${c === curSel ? "selected" : ""}>${c}</option>`).join("")}</select>
      <label for="sby">${L("Siapa bayar dulu", "Who paid first")}</label><select id="sby">${s.names.map((p, k) => `<option value="${k}">${esc(p)}</option>`).join("")}</select><button class="btn small" id="sadd">${L("Tambah", "Add")}</button></div>
    ${s.items.length ? `<table style="margin-top:8px">${s.items.map((i, k) => `<tr><td>${esc(i.what)}</td><td>${esc(s.names[i.by])}</td><td>${fmtCur(i.cur, i.amt)}</td><td><button class="btn small ghost" data-sdel="${k}" aria-label="${L("Buang", "Remove")}">✕</button></td></tr>`).join("")}</table>` : `<p class="small muted">${L("Belum ada perbelanjaan.", "No expenses yet.")}</p>`}
    ${Object.entries(res).map(([cur, r]) => `<div class="card small" style="margin:8px 0"><b>${cur}: ${L("Jumlah", "Total")} ${fmtCur(cur, r.total)} · ${L("seorang", "each")} ${fmtCur(cur, r.each)}</b>
      ${r.moves.length ? `<ul class="nl">${r.moves.map(([f, t, a]) => `<li>${esc(s.names[f])} → ${esc(s.names[t])}: <b>${fmtCur(cur, a)}</b></li>`).join("")}</ul>` : `<div class="muted">${L("Semua sudah seimbang.", "All settled.")}</div>`}</div>`).join("")}
    ${s.items.length ? `<button class="btn small ghost" id="sclear">${L("Kosongkan", "Clear")}</button>` : ""}`;
  const setN = (v) => { const n = Math.min(50, Math.max(2, parseInt(v, 10) || s.names.length)), paid = s.items.find((i) => i.by >= n);
    if (paid) { toast(L(`${s.names[paid.by]} ada bayaran. Buang bayaran itu dulu.`, `${s.names[paid.by]} has a payment. Remove it first.`)); return renderSplit(box); }
    while (s.names.length < n) s.names.push(L("Orang ", "Person ") + (s.names.length + 1)); s.names.length = n; save(); };
  $("#sn", box).onchange = (e) => setN(e.target.value);
  $$("[data-sn]", box).forEach((b) => b.onclick = () => { setN(s.names.length + +b.dataset.sn); const x = $(`[data-sn="${b.dataset.sn}"]`, box); if (x) x.focus({ preventScroll: true }); });
  $("#snames", box).onclick = () => modal(`<h2>${L("Tukar nama", "Change names")}</h2>${s.names.map((nm, k) => `<input data-nm="${k}" maxlength="24" value="${esc(nm)}" aria-label="${L("Orang ", "Person ")}${k + 1}" style="margin-bottom:8px">`).join("")}<button class="btn" id="snok">${L("Simpan", "Save")}</button>`, (m) => {
    $("#snok", m).onclick = () => { $$("[data-nm]", m).forEach((x) => { const v = x.value.trim(); if (v) s.names[+x.dataset.nm] = v; }); closeModal(); save(); }; });
  $("#scur", box).onchange = (e) => store.set("splitcur", e.target.value);
  $("#sadd", box).onclick = () => { const amt = parseFloat(String($("#samt", box).value).replace(/,/g, "")); if (!(amt > 0)) return toast(L("Masukkan jumlah.", "Enter an amount."));
    s.items.push({ what: $("#swhat", box).value.trim() || "-", amt, cur: $("#scur", box).value, by: +$("#sby", box).value }); store.set("splitcur", $("#scur", box).value); save(); };
  $$("[data-sdel]", box).forEach((b) => b.onclick = () => { s.items.splice(+b.dataset.sdel, 1); save(); });
  if ($("#sclear", box)) $("#sclear", box).onclick = () => { s.items = []; save(); };
}

const CUISINES = () => [["all", L("Semua", "All")], ["malay", L("Melayu", "Malay")], ["siam", L("Siam / Thai", "Thai")], ["chinese", L("Cina", "Chinese")], ["indian", L("India", "Indian")], ["western", L("Barat / Arab", "Western / Arab")]];
views.eat = async (el) => {
  const HAL1 = nbnHal(); let sec = store.get("eatsec", "halal"); if (HAL1 && sec === "nonhalal") sec = "halal"; const cu = store.get("eatcu", "all");
  const moreCats = ["money_changer", "mall", "attraction", "spa"]; let more = store.get("eatmore", "money_changer"); if (!moreCats.includes(more)) more = "money_changer";
  const t = (state.data.towns || []).find((x) => x.name === state.town);
  const [comm, merch] = await Promise.all([api("/api/places/community?town=" + encodeURIComponent(state.town)).catch(() => []), api("/api/merchant/listings?town=" + encodeURIComponent(state.town)).catch(() => [])]);
  let contacts = {}; try { if (window.NBN_SB && (merch || []).length) { const r = await window.NBN_SB.rpc("travel_shop_contacts", { p_town: state.town }); (r.data || []).forEach((c) => contacts[c.id] = c); } } catch (e) {}
  const extra = comm.concat((merch || []).map((m) => ({ ...m, ...(contacts[m.id] || {}), from_merchant: true })));
  const isFood = (p) => ["halal_restaurant", "restaurant"].includes(p.category);
  // Cafés & (night) markets sit in the food lists: halal side if their halal_status is certified / Muslim-owned / Muslim-friendly (unknown)
  // or the community marked them halal; everything else goes to "Bukan halal".
  const isSnack = (p) => ["cafe", "night_market", "market"].includes(p.category);
  const snackHalal = (p) => ["certified", "muslim-owned", "unknown"].includes(p.halal_status) || p.halal === true;
  const inSec = (p) => sec === "halal" ? (p.category === "halal_restaurant" || (isFood(p) && p.halal === true) || (isSnack(p) && snackHalal(p)))
    : sec === "nonhalal" ? (p.category === "restaurant" || (isFood(p) && p.halal === false) || (isSnack(p) && !snackHalal(p)))
    : sec === "pray" ? ["mosque", "prayer_room"].includes(p.category) : more === "mall" ? ["mall", "shopping"].includes(p.category) : p.category === more;
  const cuOk = (p) => !["halal", "nonhalal"].includes(sec) || cu === "all" || (p.cuisine || "siam") === cu;
  const HR = { certified: 0, "muslim-owned": 1, local: 2, listed: 3, unknown: 4 };
  const base = state.data.places.filter((p) => p.town === state.town && inSec(p) && cuOk(p)).sort((a, b) => (HR[a.halal_status] ?? 5) - (HR[b.halal_status] ?? 5));
  const ex = extra.filter((p) => inSec(p) && cuOk(p)).sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
  const isFriday = [4, 5].includes(new Date().getDay()); const pt = t && t.lat ? prayerTimes(new Date(), t.lat, t.lng, 7) : null;
  el.innerHTML = `<h1>🍜 ${L("Makan & Surau", "Eat & Pray")}</h1>${townPicker()}${advisoryNote(state.town)}
    <div class="seg">${[["halal", "☪ Halal"], ["nonhalal", L("Bukan halal", "Non-halal")], ["pray", "🕌 " + L("Surau & Masjid", "Surau & Mosque")], ["more", L("Lain-lain", "More")]].filter(([k]) => !(HAL1 && k === "nonhalal")).map(([k, v]) => `<button class="${k === sec ? "on" : ""}" data-sec="${k}">${v}</button>`).join("")}</div>
    <div class="row" style="margin:4px 0"><button type="button" class="btn small ghost nbn-halsw" aria-pressed="${HAL1 ? "true" : "false"}" style="min-height:44px">☪ ${L("Halal sahaja", "Halal only")}: <b>${HAL1 ? L("HIDUP", "ON") : L("MATI", "OFF")}</b></button></div>
    ${["halal", "nonhalal"].includes(sec) ? `<div class="row" style="margin:6px 0"><label for="cuSel" style="margin:0">🍽 ${L("Masakan", "Cuisine")}</label><select id="cuSel" class="compact">${CUISINES().map(([k, v]) => `<option value="${k}" ${k === cu ? "selected" : ""}>${v}</option>`).join("")}</select></div>` : ""}
    ${sec === "more" ? `<div class="pills">${moreCats.map((c) => `<button class="pill ${c === more ? "on" : ""}" data-more="${c}">${catName(c)}</button>`).join("")}</div>` : ""}
    ${sec === "halal" ? `<div class="card small"><b>${L("Lencana", "Badges")}:</b> ${halalBadge("certified")} ${L("ada bukti sijil", "certificate proof")} · ${halalBadge("muslim-owned")} · ${halalBadge("listed")} · ${halalBadge("unknown")}</div>
      <div class="row"><a class="btn" href="#scan">📷 ${L("Imbas menu (semak halal)", "Scan menu (halal check)")}</a></div>` : ""}
    ${sec === "pray" && pt ? `<div class="card pt">${NBN_PRAY.html(L, L("Waktu solat anggaran", "Approx. prayer times"), state.town + " (" + L("waktu Thai", "Thai time") + ")", pt, 7)}
      ${isFriday ? `<p class="small">🕌 <b>${L("Solat Jumaat", "Friday prayer")}</b>: ${L("masjid berdekatan di bawah.", "nearby mosques below.")}</p>` : ""}<p class="small muted">${L("Kiraan anggaran — sahkan dengan masjid tempatan.", "Approximate — confirm with the local mosque.")}</p></div>` : ""}
    ${base.filter((p) => !p.lat).length ? `<div class="card small">📍 <b>${L("Misi Pemburu", "Hunter mission")}:</b> ${base.filter((p) => !p.lat).length} ${L("tempat di sini belum ada pin peta. Bila anda sampai, tekan “📍 Saya di sini” — +5 mata setiap satu.", "places here have no map pin yet. When you get there, tap “📍 I'm here” — +5 points each.")}</div>` : ""}
    <div id="plist">${ex.map(extraCard).join("")}${base.map(placeCard).join("")}
    ${!base.length && !ex.length ? `<div class="card"><p class="muted">${L("Belum ada tempat di sini.", "No places here yet.")}</p></div>` : ""}</div>
    <div class="row"><button class="btn ghost" id="addHere">➕ ${L("Tambah tempat", "Add a place")}</button><a class="btn ghost" href="merchant.html">🏪 ${L("Pemilik kedai? Daftar", "Shop owner? List")}</a></div>
    ${sec === "halal" ? `<h2>🍛 ${L("Apa nak order", "What to order")}</h2><div class="card">${state.data.content.dishes.map((d) => `<div class="item"><div style="flex:1"><b>${esc(d.ms)}</b><div class="thai" lang="th">${esc(d.th)}</div><div class="small muted">${esc(d.rom)}</div></div><button class="btn small ghost" data-say="${esc(d.th)}">🔊</button></div>`).join("")}
      <p class="small muted">${L("Pastikan kedai halal sebelum order.", "Make sure the shop is halal before ordering.")}</p></div>` : ""}`;
  bindTownPicker(el, () => views.eat(el));
  $$("[data-sec]", el).forEach((b) => b.onclick = () => { store.set("eatsec", b.dataset.sec); views.eat(el); });
  { const hs = el.querySelector(".nbn-halsw"); if (hs) hs.onclick = () => { nbnHalSet(!nbnHal()); views.eat(el); }; }
  if ($("#cuSel", el)) $("#cuSel", el).onchange = (e) => { store.set("eatcu", e.target.value); views.eat(el); };
  $$("[data-more]", el).forEach((b) => b.onclick = () => { store.set("eatmore", b.dataset.more); views.eat(el); });
  $("#addHere", el).onclick = () => addPlaceForm(sec);
  bindSay(el);
};
function extraCard(p) {
  return `<div class="card place ${p.featured ? "frame" : ""}"><h3>${esc(p.name)} ${p.featured ? `<span class="badge b-cert">★ ${L("Pilihan", "Featured")}</span>` : ""}</h3><div>${p.halal !== false ? halalBadge(p.halal_status) : ""}</div>
    <div class="meta">${p.from_merchant ? "🏪 " + L("Didaftar oleh kedai", "Listed by the shop") : L("Ditemui oleh", "Found by") + " " + esc(p.added_by_name)} ${p.cert_status === "pending" ? "· " + L("sijil sedang disemak", "certificate under review") : ""}${p.area_address ? " · " + esc(p.area_address) : ""}</div>
    ${p.hunter_deal ? `<p class="small">🎁 ${L("Deal Pemburu", "Hunter deal")}: ${esc(p.hunter_deal)}</p>` : ""}
    <div class="row small">${p.phone && /\d{3}/.test(p.phone) ? `<a href="tel:${esc(String(p.phone).replace(/[^\d+]/g, ""))}">📞 ${L("Telefon", "Call")}</a>` : ""}${p.line_id ? `<a target="_blank" rel="noopener" href="https://line.me/R/ti/p/${p.line_id.trim().startsWith("@") ? "%40" + encodeURIComponent(p.line_id.trim().slice(1)) : "~" + encodeURIComponent(p.line_id.trim())}">💬 LINE</a>` : ""}<a target="_blank" rel="noopener" href="${p.lat ? `https://www.google.com/maps?q=${p.lat},${p.lng}` : mapsUrl(p.name + " " + p.town)}">🗺 ${L("Peta", "Map")}</a></div></div>`;
}
function placeCard(p) {
  return `<div class="card place has-gear"><button class="gear" data-upd="${esc(p.id)}" data-town="${esc(p.town)}" title="Kemas kini / Update" aria-label="Kemas kini / Update">⚙</button><h3>${esc(p.name)}</h3><div>${halalBadge(p.halal_status)}</div>
    <div class="meta">${esc(p.area_address)}${p.opening_hours ? " · 🕒 " + esc(p.opening_hours) : ""}${p.price_level_rm ? " · 💵 " + esc(p.price_level_rm) : ""}</div>
    <p class="small">${esc(L(p.description_ms, p.description_en))}</p>
    ${/restaurant|cafe|food|stall|market/.test(p.category || "") ? fxRate(p) : ""}<div class="row"><a class="btn small" target="_blank" rel="noopener" href="${p.lat ? `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}` : mapsUrl(p.google_maps_search_query || p.name + " " + p.town)}">🗺 ${L("Peta & rating Google", "Map & Google rating")}</a>${!p.lat && p.id ? `<button class="btn small ghost" data-pin="${esc(p.id)}" data-town="${esc(p.town)}" data-name="${esc(p.name)}">📍 ${L("Saya di sini — pin (+5)", "I'm here — pin it (+5)")}</button>` : ""}</div></div>`;
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-pin]"); if (!b) return;
  if (!state.me) return askLogin();
  if (!navigator.geolocation) return toast(L("Telefon tak sokong lokasi.", "Location not supported on this phone."));
  const t = (state.data.towns || []).find((x) => x.name === b.dataset.town);
  modal(`<h2>📍 ${L("Pin tempat ini", "Pin this place")}</h2><p><b>${esc(b.dataset.name)}</b></p>
    <p class="muted">${L("Tekan hanya bila anda <b>berdiri di depan kedai/masjid ini</b>. Kami guna GPS telefon anda untuk letak pin di peta untuk Pemburu lain. +5 mata.", "Only tap when you are <b>standing at this shop/mosque</b>. We use your phone's GPS to place the pin for other Hunters. +5 points.")}</p>
    <button class="btn" id="pgo">📍 ${L("Ya, saya di sini", "Yes, I'm here")}</button>`, (m) => {
    $("#pgo", m).onclick = () => { $("#pgo", m).disabled = true; $("#pgo", m).textContent = L("Mencari GPS…", "Getting GPS…");
      navigator.geolocation.getCurrentPosition(async (pos) => {
        const { latitude: la, longitude: lo, accuracy: ac } = pos.coords;
        const r0 = Math.PI / 180, d = t && t.lat ? 6371 * Math.hypot((lo - t.lng) * r0 * Math.cos((la + t.lat) / 2 * r0), (la - t.lat) * r0) : 0;
        if (ac > 150) { $("#pgo", m).disabled = false; $("#pgo", m).textContent = L("Cuba lagi", "Try again"); return toast(L("GPS kurang tepat (", "GPS not accurate enough (") + Math.round(ac) + L(" m). Pergi ke luar & cuba lagi.", " m). Step outside and try again.")); }
        if (d > 60) { closeModal(); return toast(L("Anda jauh dari ", "You're far from ") + b.dataset.town + L(". Pin hanya bila berada di tempat itu.", ". Only pin when you're at the place.")); }
        try { const r = await api("/api/places/update", { place_id: b.dataset.pin, town: b.dataset.town, note: `PIN ${la.toFixed(6)},${lo.toFixed(6)} ±${Math.round(ac)}m` }); if (r.me) state.me = r.me; closeModal();
          toast(`🎉 +${r.points || 0} ${L("mata! Pin akan muncul selepas disemak.", "points! The pin appears after a quick check.")}`); b.remove();
        } catch (err) { closeModal(); handleErr(err); }
      }, () => { $("#pgo", m).disabled = false; $("#pgo", m).textContent = L("Cuba lagi", "Try again"); toast(L("Benarkan akses lokasi untuk pin.", "Allow location access to pin.")); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
    };
  });
});
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-upd]"); if (!b) return;
  if (!state.me) return askLogin();
  modal(`<h2>${L("Kemas kini tempat", "Update place")}</h2><p class="muted">${L("Waktu buka berubah? Kedai tutup? Menu baharu? (+5 mata)", "Hours changed? Shop closed? New menu? (+5 points)")}</p><textarea id="unote"></textarea><button class="btn" id="ugo">${L("Hantar", "Send")}</button>`, (m) => {
    $("#ugo", m).onclick = async () => { try { const r = await api("/api/places/update", { place_id: b.dataset.upd, town: b.dataset.town, note: $("#unote", m).value }); state.me = r.me; closeModal(); toast(`+${r.points} ${L("mata", "points")}`); } catch (er) { handleErr(er); } };
  });
});

views.scan = async (el) => {
  el.innerHTML = `<h1>📷 ${L("Imbas Menu / Harga", "Scan Menu / Price")}</h1>${quotaLine()}
    <div class="pills"><button class="pill on" data-k="menu">🍜 ${L("Menu / label (halal)", "Menu / label (halal)")}</button><button class="pill" data-k="price">💵 ${L("Harga patut? (anti-scam)", "Fair price? (anti-scam)")}</button></div>
    <div class="card"><p class="muted" id="khelp">${L("Ambil gambar menu Thai atau label makanan. AI tandakan babi, lemak babi atau arak dalam Bahasa Melayu.", "Snap a Thai menu or food label. AI flags pork, lard or alcohol.")}</p>
    <input type="file" accept="image/*" capture="environment" id="simg"><input id="snote" placeholder="${L("Nota (pilihan): cth harga teksi 300 baht", "Note (optional): e.g. taxi asked 300 baht")}" style="margin-top:8px">
    <button class="btn" id="sgo" style="margin-top:8px">🔍 ${L("Semak", "Check")}</button></div><div id="sout"></div>
    <p class="small muted">${L("AI boleh silap. Untuk halal, sijil di kedai adalah rujukan utama.", "AI can be wrong. For halal, the shop's certificate is the main reference.")}</p>`;
  let kind = "menu";
  $$("[data-k]", el).forEach((b) => b.onclick = () => { kind = b.dataset.k; $$("[data-k]", el).forEach((x) => x.classList.toggle("on", x === b));
    $("#khelp", el).textContent = kind === "menu" ? L("Ambil gambar menu Thai atau label makanan. AI tandakan babi, lemak babi atau arak.", "Snap a Thai menu or food label. AI flags pork, lard or alcohol.") : L("Ambil gambar tanda harga / tulis harga yang diminta. AI beritahu harga biasa.", "Snap the price tag / type the asked price. AI tells you the usual price."); });
  $("#sgo", el).onclick = async () => {
    if (!state.me) return askLogin(); const f = $("#simg", el).files[0]; if (!f) return toast(L("Pilih gambar dulu.", "Pick a photo first."));
    $("#sgo", el).disabled = true; $("#sout", el).innerHTML = `<p class="muted nbn-wait"><span class="nbn-spin" aria-hidden="true"></span>${L("Menyemak…", "Checking…")}</p>`;
    try { const { dataUrl } = await readImage(f, 1280, 0.75); const r = await api("/api/scan", { image: dataUrl, kind, note: $("#snote", el).value, lang: apiLang() }); state.me.quota = r.quota; const o = r.result;
      const vtxt = { avoid: L("ELAK", "AVOID"), caution: L("BERHATI-HATI", "CAUTION"), looks_ok: L("NAMPAK OK — semak sijil", "LOOKS OK — check certificate"), unreadable: L("Tak dapat baca", "Unreadable"), fair: L("Harga patut", "Fair price"), a_bit_high: L("Sedikit mahal", "A bit high"), tourist_price: L("Harga pelancong!", "Tourist price!") }[o.verdict] || o.verdict;
      $("#sout", el).innerHTML = `<div class="card frame"><p class="v-${esc(o.verdict)}" style="font-size:20px">${esc(vtxt)}</p><p>${esc(o.summary || "")}</p>
        ${(o.items || []).map((i) => `<div class="item"><div style="flex:1"><b lang="th">${esc(i.thai)}</b> — ${esc(i.meaning)}<div class="small ${i.flag && i.flag !== "ok" ? "v-avoid" : "muted"}">${esc(i.flag)} ${esc(i.why || "")}</div></div></div>`).join("")}
        ${o.typical_thb ? `<p class="small">${L("Biasa", "Typical")}: ${esc(o.typical_thb)} baht</p>` : ""}
        ${kind === "price" && ["tourist_price", "a_bit_high"].includes(o.verdict) ? `<a class="btn small" href="tel:1155">📞 ${L("Polis Pelancong 1155", "Tourist Police 1155")}</a>` : ""}</div>${quotaLine()}`;
    } catch (e) { $("#sout", el).innerHTML = ""; handleErr(e); }
    $("#sgo", el).disabled = false;
  };
};

views.cross = async (el) => {
  const c = state.data.content; state.queue = await api("/api/queue").catch(() => ({}));
  const docs = store.get("docs_done", {}); const veh = store.get("veh", "own");
  const today = new Date().toISOString().slice(0, 10); const peak = c.peaks.find((p) => today >= p.from && today <= p.to) || c.peaks.find((p) => p.from > today);
  el.innerHTML = `<h1>🛂 ${L("Sempadan", "Border")}</h1>${window.NBN_FX && NBN_FX.group ? `<a class="btn small" href="#queue" style="margin-bottom:8px">🚦 ${L("Barisan 2 hala: Ke Thailand / Balik Malaysia", "2-way queue: To Thailand / Back to Malaysia")}</a>` : ""}${c.banners.map((b) => `<div class="banner">${esc(L(b.ms, b.en))}</div>`).join("")}
    ${peak ? `<div class="banner warn">🚗 ${today >= peak.from ? L("Sekarang musim sesak", "Peak now") : L("Musim sesak seterusnya", "Next peak")}: <b>${esc(peak.label_ms)}</b> (${peak.from} → ${peak.to}). ${L("Keluar awal, ikut waktu buka.", "Leave early, at opening time.")}</div>` : ""}
    <h2>🚦 ${L("Barisan live (dari pengguna)", "Live queue (from users)")}</h2><p class="small muted">${L("⚠ Penumpang sahaja tekan — pemandu jangan guna telefon. Jangan ambil gambar di kawasan imigresen.", "⚠ Passengers only — drivers must not use the phone. No photos in immigration areas.")}</p>
    ${c.crossings.map((x) => { const q = state.queue[x.id]; return `<div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${esc(x.my)} → ${esc(x.th)}</h3>
      <span class="status s-${q ? q.status : "none"}">${q ? { jam: L("SESAK", "JAM"), slow: L("PERLAHAN", "SLOW"), clear: L("LANCAR", "CLEAR") }[q.status] + " · " + q.minutes_ago + L(" min lalu", " min ago") : L("Tiada laporan", "No reports")}</span></div>
      <p class="small">🕒 ${esc(x.hours_my)} (${L("waktu Malaysia", "Malaysia time")}) · ${esc(x.to)} · ${esc(x.drive)} ${x.status === "check" ? `<span class="badge b-check">${L("semak dahulu", "check first")}</span>` : `<span class="badge b-cert">${L("disahkan", "confirmed")}</span>`}</p>
      <p class="small muted">${esc(L(x.note_ms, x.note_en))} <a href="${esc(x.source)}" target="_blank" rel="noopener">${L("sumber", "source")}</a></p>
      <div class="row"><button class="btn small" data-q="${x.id}" data-s="jam">🔴 ${L("Sesak", "Jam")}</button><button class="btn small gold" data-q="${x.id}" data-s="slow">🟠 ${L("Perlahan", "Slow")}</button><button class="btn small ghost" data-q="${x.id}" data-s="clear">🟢 ${L("Lancar", "Clear")}</button>
      <a class="small" target="_blank" rel="noopener" href="${mapsUrl(x.th + " checkpoint")}">🗺 ${L("Trafik Google", "Google traffic")}</a></div></div>`; }).join("")}
    <h2>📝 TDAC — ${L("Kad Ketibaan Digital", "Digital Arrival Card")}</h2><div class="card frame"><ol>${c.tdac_steps.map((s) => `<li>${esc(L(s.ms, s.en))}</li>`).join("")}</ol>
      <div class="row"><a class="btn" target="_blank" rel="noopener" href="https://tdac.immigration.go.th">🔗 ${L("Buka laman RASMI TDAC", "Open OFFICIAL TDAC site")}</a><button class="btn ghost" id="remind">⏰ ${L("Peringatan 3 hari sebelum", "Reminder 3 days before")}</button></div></div>
    <h2>🚗 ${L("Dokumen ikut kenderaan", "Documents by vehicle")}</h2>
    <div class="seg">${[["own", L("Kereta sendiri", "Own car")], ["borrowed", L("Kereta pinjam", "Borrowed")], ["bike", L("Motosikal", "Motorbike")], ["rental", L("Sewa", "Rental")], ["none", L("Tanpa kereta", "No car")]].map(([k, v]) => `<button class="${k === veh ? "on" : ""}" data-veh="${k}">${v}</button>`).join("")}</div>
    <div class="card">${vehDocs(veh).map((d, i) => `<label class="check"><input type="checkbox" data-doc="${veh}-${i}" ${docs[veh + "-" + i] ? "checked" : ""}> <span>${esc(L(d[0], d[1]))}</span></label>`).join("")}
      <div class="row" style="margin-top:8px"><a class="btn small gold" target="_blank" rel="noopener sponsored" href="${partnerUrl("carinsurance")}">🛡 ${L("Beli insurans kereta Thai", "Buy Thai car insurance")}</a></div><p class="small muted">${L("Kami hanya pautan rujukan, bukan nasihat insurans.", "We only link; this is not insurance advice.")}</p></div>
    <h2>🏁 ${L("Sebelum keluar Thailand", "Before leaving Thailand")}</h2><div class="card">${[
      [L("Serah balik borang kastam kenderaan (lewat = denda 1,000 ฿ sehari)", "Return the vehicle customs form (late = 1,000 ฿/day fine)")],
      [L("Semak cop pasport keluar setiap orang", "Check every passport's exit stamp")],
      [L("Simpan resit insurans & denda (jika ada) dalam Pek Dokumen", "Keep insurance & any fine receipts in the Document Pack")],
      [L("Semak senarai Balik Malaysia: buah, daging, rokok, vape", "Check the Balik Malaysia list: fruit, meat, cigarettes, vapes")],
      [L("Tukar baki baht atau simpan untuk trip seterusnya", "Change leftover baht or keep it for the next trip")]].map(([t], i) => `<label class="check"><input type="checkbox" data-exit="${i}" ${(store.get("exit", {}))[i] ? "checked" : ""}> <span>${esc(t)}</span></label>`).join("")}
      <a class="small" href="#safe">${L("Senarai Balik Malaysia", "Balik Malaysia list")}</a></div>
    <h2>📁 ${L("Pek dokumen (simpan dalam telefon sahaja)", "Document pack (stored on your phone only)")}</h2><div class="card" id="docpack"></div>`;
  $$("[data-exit]", el).forEach((cb) => cb.onchange = () => { const x = store.get("exit", {}); x[cb.dataset.exit] = cb.checked; store.set("exit", x); });
  $$("[data-q]", el).forEach((b) => b.onclick = async () => {
    if (!state.me) return askLogin(); if (!confirm(L("Anda penumpang, bukan pemandu?", "Are you a passenger, not the driver?"))) return;
    try { await api("/api/queue", { crossing: b.dataset.q, status: b.dataset.s }); toast(L("Terima kasih! Laporan dihantar.", "Thanks! Report sent.")); views.cross(el); } catch (e) { handleErr(e); }
  });
  $$("[data-veh]", el).forEach((b) => b.onclick = () => { store.set("veh", b.dataset.veh); views.cross(el); });
  $$("[data-doc]", el).forEach((cb) => cb.onchange = () => { docs[cb.dataset.doc] = cb.checked; store.set("docs_done", docs); });
  $("#remind", el).onclick = () => {
    const d = prompt(L("Tarikh masuk Thailand (YYYY-MM-DD)?", "Thailand entry date (YYYY-MM-DD)?")); if (!/^\d{4}-\d{2}-\d{2}$/.test(d || "")) return;
    const dt = new Date(d); dt.setDate(dt.getDate() - 3); const ds = dt.toISOString().slice(0, 10).replace(/-/g, "");
    const ics = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//NBN Travel//EN\r\nBEGIN:VEVENT\r\nUID:${Date.now()}@ngambelini.com\r\nDTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z\r\nDTSTART;VALUE=DATE:${ds}\r\nSUMMARY:Isi TDAC (tdac.immigration.go.th) - percuma\r\nDESCRIPTION:Isi TDAC untuk setiap orang. Laman rasmi sahaja.\r\nEND:VEVENT\r\nEND:VCALENDAR`;
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })); a.download = "TDAC-reminder.ics"; a.click();
  };
  renderDocPack($("#docpack", el));
};
function vehDocs(v) {
  const base = [["Pasport sah 6 bulan + TDAC setiap orang", "Passport valid 6 months + TDAC for everyone"], ["Lesen memandu FIZIKAL (MyJPJ tidak diterima) + IDP digalakkan", "PHYSICAL driving licence (MyJPJ not accepted) + IDP recommended"]];
  const car = [["Geran asal (VOC)", "Original grant (VOC)"], ["Insurans wajib Thai (Por Ror Bor)", "Thai compulsory insurance (Por Ror Bor)"], ["Endorsement 101 (+ E57 banjir) dari insurans Malaysia", "Endorsement 101 (+ E57 flood) from your Malaysian insurer"], ["Borang kastam sementara / TM2-TM3 di sempadan — simpan sampai keluar", "Temporary customs form / TM2-TM3 at the border — keep until exit"], ["Cukai jalan & insurans Malaysia sah", "Valid Malaysian road tax & insurance"]];
  const extra = { borrowed: [["Surat kebenaran pemilik + salinan IC pemilik (kereta syarikat: kepala surat syarikat)", "Owner's authorisation letter + owner's IC copy (company car: on letterhead)"], ["Kereta pinjaman bank: semak perlu izin bank", "Car on bank loan: check if the bank must consent"]],
    bike: [["Ekzos ikut had bunyi (90–95 dB) — tiada ekzos racing", "Exhaust within noise limit (90–95 dB) — no racing exhaust"], ["Tiada lampu modifikasi / berkelip", "No modified / flashing lights"], ["Topi keledar untuk penunggang & pembonceng", "Helmets for rider & pillion"]],
    rental: [["Surat kebenaran syarikat sewa untuk masuk Thailand (ramai tak benarkan — semak kontrak)", "Rental company's written OK for Thailand (many refuse — check contract)"], ["Geran atau dokumen yang syarikat berikan", "Grant or documents provided by the company"]],
    none: [] };
  if (v === "none") return base.slice(0, 1).concat([["Simpan nombor polis pelancong 1155", "Save tourist police number 1155"]]);
  return base.concat(car, extra[v] || []);
}
// Document pack: photos stay in this phone (IndexedDB), never uploaded.
function idb() { return new Promise((res, rej) => { const r = indexedDB.open("nbn_travel", 1); r.onupgradeneeded = () => r.result.createObjectStore("docs"); r.onsuccess = () => res(r.result); r.onerror = rej; }); }
async function docGet() { const db = await idb(); return new Promise((res) => { const out = {}; const tx = db.transaction("docs"); const st = tx.objectStore("docs"); const c = st.openCursor(); c.onsuccess = () => { const cur = c.result; if (cur) { out[cur.key] = cur.value; cur.continue(); } else res(out); }; }); }
async function docPut(k, v) { const db = await idb(); return new Promise((res) => { const tx = db.transaction("docs", "readwrite"); v == null ? tx.objectStore("docs").delete(k) : tx.objectStore("docs").put(v, k); tx.oncomplete = res; }); }
async function renderDocPack(box) {
  const items = [["passport", L("Pasport", "Passport")], ["grant", L("Geran kereta", "Car grant")], ["licence", L("Lesen fizikal", "Physical licence")], ["insurance", L("Insurans Thai", "Thai insurance")], ["tdac", "TDAC QR"], ["customs", L("Borang kastam kenderaan", "Vehicle customs form")], ["receipts", L("Resit (insurans/denda)", "Receipts (insurance/fines)")]];
  let have = {}; try { have = await docGet(); } catch (e) {}
  box.innerHTML = `<p class="small muted">${L("Gambar disimpan dalam telefon ini sahaja — tidak dimuat naik ke pelayan kami.", "Photos are kept on this phone only — never uploaded to our server.")}</p>` + items.map(([k, n]) => `<div class="item"><div style="flex:1"><b>${n}</b> ${have[k] ? "✅" : ""}</div>
    ${have[k] ? `<button class="btn small" data-show="${k}">${L("Tunjuk", "Show")}</button><button class="btn small ghost" data-del="${k}">🗑</button>` : `<label class="btn small ghost" style="margin:0">📷<input type="file" accept="image/*" data-add="${k}" hidden></label>`}</div>`).join("");
  $$("[data-add]", box).forEach((i) => i.onchange = async () => { const { dataUrl } = await readImage(i.files[0], 1600, 0.85); await docPut(i.dataset.add, dataUrl); renderDocPack(box); });
  $$("[data-del]", box).forEach((b) => b.onclick = async () => { await docPut(b.dataset.del, null); renderDocPack(box); });
  $$("[data-show]", box).forEach((b) => b.onclick = () => modal(`<img src="${have[b.dataset.show]}" style="width:100%;border-radius:12px" alt="">`));
}

views.safe = async (el) => {
  const c = state.data.content; const safe = await load("safe"); const phrases = state.data.phrases || [];
  const fines = (safe && safe.fines) || [];
  el.innerHTML = `<h1>🛡️ ${L("Selamat", "Safe")}</h1>
    <h2>🆘 SOS</h2><div class="card sos">${c.emergency.concat(safe && safe.emergency && safe.emergency.malaysian_consulate_songkhla ? [{ label: L("Konsulat Malaysia, Songkhla", "Malaysian Consulate, Songkhla"), tel: String(safe.emergency.malaysian_consulate_songkhla.phone || "").split("/")[0].trim() }] : []).concat(safe && safe.emergency && safe.emergency.malaysian_embassy_bangkok && safe.emergency.malaysian_embassy_bangkok.emergency ? [{ label: L("Kedutaan Malaysia (kecemasan)", "Malaysian Embassy (emergency)"), tel: String(safe.emergency.malaysian_embassy_bangkok.emergency).split("/")[0].trim() }] : []).map((x) => { const n = x.label.split(" / "); return NBN_UI.row({ i: "phone", t: esc(L(n[0], n[1] || n[0])), r: esc(x.tel), href: "tel:" + esc(x.tel.replace(/[^\d+]/g, "")) }); }).join("")}</div>
    <h2>🚔 ${L("Perisai Saman", "Saman Shield")}</h2>
    <div class="card"><b>${L("Kesalahan biasa rakyat Malaysia (denda maksimum)", "Common offences by Malaysians (maximum fines)")}</b>
      ${fines.length ? `<table>${fines.map((f) => `<tr><td>${esc(L(f.offence_ms, f.offence_en))}</td><td><b>${esc(typeof f.fine_thb_max === "number" ? f.fine_thb_max.toLocaleString() : f.fine_thb_max)}</b> ฿</td></tr>`).join("")}</table>` :
      `<table><tr><td>${L("Laju / lampu merah / guna telefon", "Speeding / red light / phone")}</td><td><b>4,000</b> ฿</td></tr><tr><td>${L("Tiada tali pinggang / topi keledar", "No seatbelt / helmet")}</td><td><b>2,000</b> ฿</td></tr><tr><td>${L("Tiada lesen fizikal (MyJPJ tidak diterima)", "No physical licence (MyJPJ not accepted)")}</td><td><b>1,000</b> ฿</td></tr><tr><td>${L("Konvoi / halang jalan / pusing U", "Convoy / blocking / U-turns")}</td><td><b>4,000</b> ฿</td></tr><tr><td>${L("Ekzos bising / lampu modifikasi (motor)", "Loud exhaust / modified lights (bikes)")}</td><td>${L("disaman", "fined")}</td></tr><tr><td>${L("Memandu mabuk", "Drink driving")}</td><td><b>5,000–20,000</b> ฿</td></tr></table>`}
      <p class="small">${L("Denda sah ada resit rasmi. Minta resit — jangan bayar tunai tanpa resit.", "Real fines come with an official receipt. Ask for it — don't pay cash without one.")}</p>
      ${safe && safe.how_to_pay_fine ? `<p class="small"><b>${L("Bayar denda secara rasmi", "Pay fines officially")}:</b> ${esc([].concat(L(safe.how_to_pay_fine.official_channels_ms, safe.how_to_pay_fine.official_channels_en)).join(" "))}</p><p class="small"><b>🚩 ${L("Tanda amaran", "Red flags")}:</b> ${esc([].concat(L(safe.how_to_pay_fine.red_flags_ms, safe.how_to_pay_fine.red_flags_en)).join(" "))}</p><p class="small">${esc([].concat(L(safe.how_to_pay_fine.unpaid_fine_warning_ms, safe.how_to_pay_fine.unpaid_fine_warning_en)).join(" "))}</p>` : ""}</div>
    ${safe && safe.if_stopped ? `<div class="card"><b>${L("Jika ditahan polis", "If stopped by police")}</b><ol>${safe.if_stopped.map((s) => `<li>${esc(L(s.ms, s.en))}</li>`).join("")}</ol></div>` : ""}
    ${safe && safe.car_checklist ? `<div class="card"><b>${L("Semakan kereta sebelum bertolak", "Car check before leaving")}</b>${safe.car_checklist.map((s, i) => `<label class="check"><input type="checkbox"> <span>${esc(L(s.ms, s.en))}</span></label>`).join("")}</div>` : ""}
    ${advisoryNote("Narathiwat").replace("warn", "warn")}
    <h2>🗣 ${L("Penterjemah suara", "Voice translator")}</h2>${quotaLine()}
    <div class="card"><div class="row"><input id="trin" style="flex:1" placeholder="${L("Cakap atau taip dalam BM…", "Speak or type…")}"><button class="btn small ghost" id="trmic">🎤</button><button class="btn small gold" id="trgo">➜ ไทย</button></div>
      <div class="row" style="margin-top:6px"><button class="btn small ghost" id="trth">🎤 ${L("Orang Thai cakap → BM", "Thai speaks → Malay")}</button></div><div id="trout" class="result" style="margin-top:8px"></div></div>
    <h2>💬 ${L("Frasa Thai", "Thai phrases")} (${phrases.length})</h2><input id="phq" placeholder="${L("Cari: halal, berapa, tandas…", "Search: halal, how much, toilet…")}"><div id="phlist"></div>
    <p class="small muted">${L("Frasa disemak oleh AI. Jumpa yang salah?", "Phrases checked by AI. Found a mistake?")} <a href="#" id="phrep">${L("Lapor", "Report")}</a></p>
    <h2>💱 ${L("Wang", "Money")}</h2><div class="banner small">💡 ${L("Bayar QR: tunggu skrin \"Berjaya\" dan tunjuk kepada peniaga sebelum pergi — ramai peniaga Thai mengadu bayaran QR gagal.", "QR payment: wait for the \"Successful\" screen and show the seller before leaving — many Thai sellers report failed QR transfers.")}</div><div class="card"><div class="row"><input id="rm" inputmode="decimal" placeholder="RM" style="flex:1"><span>=</span><input id="thb" inputmode="decimal" placeholder="฿" style="flex:1"></div>
      <p class="small muted">RM1 ≈ ${c.money.rate} ฿ (${esc(c.money.rate_date)}). ATM: ${esc(c.money.atm_fee)}</p><ul class="small">${(state.lang === "ms" ? c.money.tips_ms : c.money.tips_en).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
      <a class="btn small gold" href="#scan">💵 ${L("Semak harga patut (anti-scam)", "Check a fair price (anti-scam)")}</a></div>
    ${safe && safe.fair_prices ? `<div class="card"><b>${L("Harga biasa", "Typical prices")}</b><table>${safe.fair_prices.map((f) => `<tr><td>${esc(L(f.item_ms, f.item_en))}</td><td>${esc(f.town)}</td><td>${esc(f.typical_thb_low)}–${esc(f.typical_thb_high)} ฿${f.estimate ? " *" : ""}</td></tr>`).join("")}</table><p class="small muted">* ${L("anggaran", "estimate")}</p></div>` : ""}
    ${safe && safe.balik_malaysia ? `<h2>🇲🇾 ${L("Senarai semak Balik Malaysia", "Balik Malaysia checklist")}</h2><div class="card"><table>${safe.balik_malaysia.map((b) => `<tr><td><b>${esc(L(b.item_ms, b.item_en))}</b></td><td class="small">${esc(b.rule)}</td></tr>`).join("")}</table></div>` : ""}
    ${safe && safe.emergency ? `<h2>🚑 ${L("Kecemasan", "Emergencies")}</h2>${["steps_lost_passport", "steps_accident", "steps_breakdown"].filter((k) => safe.emergency[k]).map((k) => `<div class="card"><b>${{ steps_lost_passport: L("Pasport hilang", "Lost passport"), steps_accident: L("Kemalangan", "Accident"), steps_breakdown: L("Kereta rosak", "Breakdown") }[k]}</b><ol class="small">${[].concat(L(safe.emergency[k].ms, safe.emergency[k].en) || []).map((x) => `<li>${esc(x)}</li>`).join("")}</ol></div>`).join("")}` : ""}`;
  const rate = c.money.rate;
  $("#rm", el).oninput = (e) => ($("#thb", el).value = e.target.value ? (parseFloat(e.target.value) * rate).toFixed(0) : "");
  $("#thb", el).oninput = (e) => ($("#rm", el).value = e.target.value ? (parseFloat(e.target.value) / rate).toFixed(2) : "");
  const renderPh = () => { const q = $("#phq", el).value.toLowerCase(); $("#phlist", el).innerHTML = phrases.filter((p) => !q || (p.malay + p.english + p.category).toLowerCase().includes(q)).slice(0, 40)
    .map((p) => `<div class="item"><div style="flex:1"><b>${esc(L(p.malay, p.english))}</b><div class="thai" lang="th">${esc(p.thai_script)}</div><div class="small muted">${esc(p.romanisation)}</div></div><button class="btn small ghost" data-say="${esc(p.thai_script)}">🔊</button></div>`).join(""); bindSay(el); };
  $("#phq", el).oninput = renderPh; renderPh();
  $("#phrep", el).onclick = (e) => { e.preventDefault(); const t = prompt(L("Frasa mana salah dan betulnya apa?", "Which phrase is wrong and what is correct?")); if (t) api("/api/suggest", { kind: "phrase", text: t }).then(() => toast(L("Terima kasih!", "Thanks!"))); };
  const doTr = async (text, dir) => { if (!state.me) return askLogin(); if (!text) return;
    try { const r = await api("/api/translate", { text, dir }); state.me.quota = r.quota; const o = r.result;
      $("#trout", el).innerHTML = dir === "ms_th" ? `<div class="card frame"><div class="thai" lang="th">${esc(o.thai)}</div><div class="small">${esc(o.roman)}</div><div class="small muted">↩ ${esc(o.back)}</div><button class="btn small" data-say="${esc(o.thai)}">🔊 ${L("Main suara Thai", "Play Thai voice")}</button></div>` : `<div class="card frame"><b>${esc(L(o.malay, o.english))}</b></div>`; bindSay(el);
      if (dir === "ms_th") say(o.thai);
    } catch (e) { handleErr(e); } };
  $("#trgo", el).onclick = () => doTr($("#trin", el).value.trim(), "ms_th");
  $("#trmic", el).onclick = () => listen("ms-MY", (t) => { $("#trin", el).value = t; doTr(t, "ms_th"); });
  $("#trth", el).onclick = () => listen("th-TH", (t) => doTr(t, "th_ms"));
};
function say(text) { try { const u = new SpeechSynthesisUtterance(text); u.lang = "th-TH"; u.rate = 0.9; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { toast(L("Suara tidak disokong di telefon ini.", "Voice not supported on this phone.")); } }
function bindSay(root) { $$("[data-say]", root).forEach((b) => b.onclick = () => say(b.dataset.say)); }
function listen(lang, cb) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return toast(L("Mikrofon tidak disokong. Sila taip.", "Voice input not supported. Please type."));
  const r = new SR(); r.lang = lang; r.interimResults = false; r.onresult = (e) => cb(e.results[0][0].transcript); r.onerror = () => toast(L("Tak dengar. Cuba lagi.", "Didn't catch that.")); r.start(); toast("🎤 …");
}

views.deals = async (el) => {
  const P = state.cfg.partners, U = NBN_UI;
  const d = (k, name, sub, ic) => (P[k] ? U.deal(partnerUrl(k), k, name, sub, ic) : "");
  el.innerHTML = U.dealHead(L("Tempah", "Book"), L("Pilih destinasi", "Choose destination"), townPicker()) + `<div class="bks">
    ${d("traveloka", "Traveloka", L("Hotel & homestay " + state.town, "Hotels & homestays in " + state.town))}
    ${d("tripcom", "Trip.com", L("Hotel di " + state.town, "Hotels in " + state.town))}
    ${d("klook", "Klook", L("Tiket & tour di " + state.town, "Tickets & tours in " + state.town))}
    ${d("easybook", "EasyBook", L("Bas, feri & ETS", "Bus, ferry & ETS"))}
    ${d("busonline", "Bus Online Ticket", L("Tiket bas ekspres", "Express bus tickets"))}
    ${d("kkday", "KKday", L("Tiket tarikan & tour", "Attraction tickets & tours"))}
    ${d("pelago", "Pelago", L("Tour & aktiviti", "Tours & activities"))}
    ${d("airasia", "AirAsia", L("Penerbangan", "Flights"))}
    ${d("airpaz", "Airpaz", L("Banding tiket penerbangan", "Compare flights"))}
    ${d("expedia", "Expedia", L("Hotel & resort", "Hotels & resorts"))}</div>
    <p class="small muted">${L("Harga dan bayaran di laman rakan kongsi.", "Prices and payment are on the partner's site.")}</p>
    <h2>${L("Lain-lain untuk trip Thailand", "More for your Thailand trip")}</h2><div class="bks">
    
    ${d("esim", "eSIM Thai", P.esim ? P.esim.label : "", "phone")}
    ${U.deal("https://12go.asia/en/travel/kuala-lumpur/hat-yai", "twelvego", "12Go", L("Bas & kereta api ke Hat Yai", "Bus & train to Hat Yai"), "bus")}
    ${d("carinsurance", L("Insurans kereta", "Car insurance"), P.carinsurance ? P.carinsurance.label : "", "car")}
    ${d("bikeinsurance", L("Insurans motosikal", "Motorbike insurance"), P.bikeinsurance ? P.bikeinsurance.label : "", "shield")}
    ${d("travelinsurance", L("Insurans perjalanan", "Travel insurance"), P.travelinsurance ? P.travelinsurance.label : "", "shield")}</div>
    <p class="small muted">${L("Pautan rujukan sahaja, bukan nasihat insurans.", "Referral link only, not insurance advice.")}</p>
    ${state.cfg.promo_codes.length ? `<h2>${L("Kod promo rasmi", "Official promo codes")}</h2><div class="card">${state.cfg.promo_codes.map((p) => `<div class="item"><b>${esc(p.partner)}</b> <code>${esc(p.code)}</code> <span class="small muted">${esc(p.desc)}</span></div>`).join("")}</div>` : ""}
    <p class="small muted">${L("NBN mungkin menerima komisen daripada tempahan melalui pautan ini, tanpa kos tambahan kepada anda.", "NBN may earn a commission from bookings via these links, at no extra cost to you.")}</p>`;
  bindTownPicker(el, () => views.deals(el));
};

views.hunter = async (el) => {
  const me = state.me; const lb = await api("/api/leaderboard?town=" + encodeURIComponent(state.town)).catch(() => ({ top: [], crowns: [], hall_of_fame: [] }));
  const t = (state.data.towns || []).find((x) => x.name === state.town);
  const lv = state.cfg.points.levels; const pts = me ? me.points : 0; const next = lv.find((x) => x.min > pts);
  const prev = [...lv].reverse().find((x) => x.min <= pts); const pct = next ? Math.round(((pts - (prev ? prev.min : 0)) / (next.min - (prev ? prev.min : 0))) * 100) : 100;
  el.innerHTML = `<h1>${L("Pemburu Halal", "Halal Hunters")}</h1>
    ${me ? `<div class="card frame"><div class="row" style="justify-content:space-between"><div><b style="font-size:18px">${esc(me.name)}</b><div class="small">${me.level ? "🏅 " + me.level : L("Belum ada tahap", "No level yet")} · ${pts} ${L("mata", "points")} · ${me.places_added} ${L("tempat", "places")}</div></div><button class="btn small ghost" id="lout">${L("Log keluar", "Log out")}</button></div>
      <div class="progress" style="margin:8px 0"><i style="width:${pct}%"></i></div><div class="small muted">${next ? `${next.min - pts} ${L("mata lagi ke", "points to")} ${next.name}` : L("Tahap tertinggi!", "Top level!")}</div>
      <div class="row" style="margin-top:6px">${me.badges.map((b) => `<span class="badge b-cert">${esc(L(b.ms, b.en))}</span>`).join("")}</div>
      <p class="small">${L("Kod jemputan", "Invite code")}: <b>${esc(me.invite_code)}</b></p>
      <div class="row"><button class="btn small" id="shareBadge">📤 ${L("Kongsi lencana", "Share badge")}</button><a class="btn small gold" href="#post">🖼 ${L("Buat post foto", "Make photo post")}</a><a class="btn small ghost" href="#group">🚗 ${L("Konvoi & chat", "Convoy & chat")}</a></div></div>`
      : `<div class="card"><p>${L("Log masuk untuk kumpul mata, lencana & mahkota bandar.", "Log in to earn points, badges & town crowns.")}</p><button class="btn" id="lin">${L("Log masuk", "Log in")}</button></div>`}
    ${townPicker()}
    <h2>🗺 ${L("Misi harta karun", "Treasure hunt quests")} · ${esc(state.town)}</h2>
    <div class="card">${t && t.quests.length ? t.quests.map((q) => `<div class="item"><div style="flex:1"><b>${catName(q.category)}</b> — ${q.have}/${q.target} ${L("dijumpai", "found")}<div class="progress"><i style="width:${Math.round((q.have / q.target) * 100)}%"></i></div></div></div>`).join("") : `<p class="muted">${L("Bandar ini lengkap — terus kemas kini!", "This town is well covered — keep updating!")}</p>`}
      <button class="btn" id="addPlace" style="margin-top:8px">➕ ${L("Tambah tempat (+10)", "Add a place (+10)")}</button>
      <p class="small muted">${L("Mata: tempat baharu 10 · foto sijil halal 20 · kemas kini 5 · jawapan diundi 2. Had: 50 mata, 5 tempat, 3 sijil sehari. Tanda halal ✔ hanya dengan foto sijil.", "Points: new place 10 · halal certificate photo 20 · update 5 · upvoted answer 2. Caps: 50 pts, 5 places, 3 certificates a day. Halal ✔ only with a certificate photo.")}</p></div>
    <h2>👑 ${L("Papan pendahulu bulan ini", "This month's leaderboard")} · ${esc(state.town)}</h2>
    <div class="card">${lb.top.length ? `<table>${lb.top.map((x, i) => `<tr><td>${i === 0 ? "👑" : i + 1}</td><td>${esc(x.name)}</td><td>${x.level || ""}</td><td><b>${x.pts}</b></td></tr>`).join("")}</table>` : `<p class="muted">${L("Belum ada — jadi Raja/Ratu bandar ini!", "Empty — become this town's King/Queen!")}</p>`}
      <p class="small muted">${L("Papan reset setiap 1hb. Tahap kekal selamanya.", "Board resets on the 1st. Levels stay forever.")}</p></div>
    ${lb.crowns.length ? `<div class="card"><b>👑 ${L("Mahkota bandar", "Town crowns")}</b><p class="small">${lb.crowns.map((c) => `${esc(c.title)}: ${esc(c.name)}`).join(" · ")}</p></div>` : ""}
    ${lb.hall_of_fame.length ? `<div class="card"><b>🏛 Hall of Fame ${new Date().getFullYear()}</b><p class="small">${lb.hall_of_fame.map((h, i) => `${i + 1}. ${esc(h.name)} (${h.pts})`).join(" · ")}</p></div>` : ""}`;
  bindTownPicker(el, () => views.hunter(el));
  if ($("#lin", el)) $("#lin", el).onclick = () => askLogin();
  if ($("#lout", el)) $("#lout", el).onclick = async () => { await api("/api/logout", {}); state.me = null; await refreshMe(); route(); };
  if ($("#shareBadge", el)) $("#shareBadge", el).onclick = () => shareBadgeCard();
  $("#addPlace", el).onclick = () => addPlaceForm("halal");
};
views.forum = async (el) => {
  el.innerHTML = `<h1>${L("Forum", "Forum")}</h1>${NBN_UI.tabs("forum", L)}${townPicker()}<div id="forum"></div>${NBN_UI.commMore(L)}`;
  bindTownPicker(el, () => views.forum(el)); await renderForum($("#forum", el));
};
function addPlaceForm(sec) {
  if (!state.me) return askLogin(() => addPlaceForm(sec));
  modal(`<h2>➕ ${L("Tambah tempat", "Add a place")}</h2><label>${L("Nama kedai/tempat", "Shop/place name")}</label><input id="an"><label>${L("Jenis", "Type")}</label><select id="ac">${[["halal_restaurant", L("Kedai makan — HALAL", "Food — HALAL")], ["restaurant", L("Kedai makan — BUKAN halal", "Food — NON-halal")], ["cafe", catName("cafe")], ["mosque", catName("mosque")], ["prayer_room", catName("prayer_room")], ["night_market", catName("night_market")], ["money_changer", catName("money_changer")], ["attraction", catName("attraction")]].map(([c, n]) => `<option value="${c}" ${c === (sec === "nonhalal" ? "restaurant" : sec === "pray" ? "mosque" : "halal_restaurant") ? "selected" : ""}>${n}</option>`).join("")}</select>
    <label>${L("Jenis masakan", "Cuisine")}</label><select id="acu">${CUISINES().slice(1).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
    <label>${L("Foto depan kedai (wajib)", "Shopfront photo (required)")}</label><input type="file" accept="image/*" capture="environment" id="ap">
    <label>${L("Foto sijil halal (pilihan, +20)", "Halal certificate photo (optional, +20)")}</label><input type="file" accept="image/*" capture="environment" id="acert">
    <label>${L("Nota", "Note")}</label><input id="anote" placeholder="${L("cth: dekat Lee Gardens, nasi kerabu sedap", "e.g. near Lee Gardens")}">
    <label class="check"><input type="checkbox" id="agps" checked> ${L("Guna lokasi saya sekarang", "Use my current location")}</label>
    <button class="btn" id="ago">${L("Hantar", "Submit")}</button><p class="small muted">${L("Tanda halal ✔ hanya selepas sijil disemak. Tiada mata untuk pendua atau gambar kabur.", "Halal ✔ only after the certificate is checked. No points for duplicates or blurry photos.")}</p>`, (m) => {
    $("#ago", m).onclick = async () => {
      const f = $("#ap", m).files[0]; if (!f || !$("#an", m).value.trim()) return toast(L("Nama dan foto diperlukan.", "Name and photo required."));
      $("#ago", m).disabled = true;
      const send = async (lat, lng) => { try {
        const photo = (await readImage(f, 1024, 0.7)).dataUrl; const cf = $("#acert", m).files[0]; const cert = cf ? (await readImage(cf, 1400, 0.8)).dataUrl : null;
        const r = await api("/api/places/add", { name: $("#an", m).value, town: state.town, category: $("#ac", m).value, cuisine: $("#acu", m).value, halal: $("#ac", m).value === "halal_restaurant" ? true : $("#ac", m).value === "restaurant" ? false : null, note: $("#anote", m).value, photo, cert_photo: cert, lat, lng });
        state.me = r.me; closeModal(); toast(`🎉 +${r.points} ${L("mata! Terima kasih Pemburu.", "points! Thanks, Hunter.")}`); route(); } catch (e) { $("#ago", m).disabled = false; handleErr(e); } };
      if ($("#agps", m).checked && navigator.geolocation) navigator.geolocation.getCurrentPosition((p) => send(p.coords.latitude, p.coords.longitude), () => send(null, null), { timeout: 8000 }); else send(null, null);
    };
  });
}
async function renderForum(box) {
  const topic = store.get("ftopic", "food"); const flang = store.get("flang", ["en", "zh", "ta"].includes(state.lang) ? state.lang : "ms");
  const LANGS = [["ms", "Bahasa Melayu"], ["en", "English"], ["zh", "中文"], ["ta", "தமிழ்"]];
  const topics = { food: L("Makanan", "Food"), hotel: "Hotel", border: L("Sempadan", "Border"), shopping: "Shopping", safety: L("Keselamatan", "Safety") };
  const threads = await api(`/api/forum?town=${encodeURIComponent(state.town)}&topic=${topic}&lang=${flang}`).catch(() => []);
  box.innerHTML = `<div class="row" style="margin:6px 0"><label for="flSel" style="margin:0">🌐 ${L("Bahasa forum", "Forum language")}</label><select id="flSel" class="compact">${LANGS.map(([k, v]) => `<option value="${k}" ${k === flang ? "selected" : ""}>${v}</option>`).join("")}</select></div>
    <div class="pills">${Object.entries(topics).map(([k, v]) => `<button class="pill ${k === topic ? "on" : ""}" data-ft="${k}">${v}</button>`).join("")}</div>
    <div class="card"><input id="ftitle" placeholder="${L("Tanya atau kongsi tip…", "Ask or share a tip…")}"><textarea id="ftext" placeholder="${L("Butiran (pilihan)", "Details (optional)")}"></textarea><button class="btn small" id="fpost">${L("Hantar", "Post")}</button></div>
    ${threads.map((t) => `<div class="card"><b>${esc(t.title)}</b><div class="small muted">${esc(t.by_name)} · ${new Date(t.t).toLocaleString()}</div><p class="small">${esc(t.text)}</p>
      ${t.replies.map((r) => `<div class="item small"><div style="flex:1"><b>${esc(r.by_name)}</b>: ${esc(r.text)}</div><button class="btn small ghost" data-up="${t.id}|${r.id}">👍 ${r.up.length}</button><button class="btn small ghost" data-rep="${t.id}|${r.id}" title="Report">⚑</button></div>`).join("")}
      <div class="row"><input data-rin="${t.id}" style="flex:1" placeholder="${L("Balas…", "Reply…")}"><button class="btn small" data-rgo="${t.id}">↩</button><button class="btn small ghost" data-rep="${t.id}|" title="Report">⚑</button></div></div>`).join("") || `<p class="muted">${L("Belum ada perbincangan.", "No discussions yet.")}</p>`}`;
  $$("[data-ft]", box).forEach((b) => b.onclick = () => { store.set("ftopic", b.dataset.ft); renderForum(box); });
  $("#flSel", box).onchange = (e) => { store.set("flang", e.target.value); renderForum(box); };
  $("#fpost", box).onclick = async () => { if (!state.me) return askLogin(); try { await api("/api/forum/thread", { town: state.town, topic, lang: flang, title: $("#ftitle", box).value, text: $("#ftext", box).value }); renderForum(box); } catch (e) { handleErr(e); } };
  $$("[data-rgo]", box).forEach((b) => b.onclick = async () => { if (!state.me) return askLogin(); try { await api("/api/forum/reply", { thread_id: b.dataset.rgo, text: $(`[data-rin="${b.dataset.rgo}"]`, box).value }); renderForum(box); } catch (e) { handleErr(e); } });
  $$("[data-up]", box).forEach((b) => b.onclick = async () => { if (!state.me) return askLogin(); const [t, r] = b.dataset.up.split("|"); try { await api("/api/forum/upvote", { thread_id: t, reply_id: r }); renderForum(box); } catch (e) { toast(L("Tak boleh undi jawapan sendiri / dua kali.", "Can't upvote your own / twice.")); } });
  $$("[data-rep]", box).forEach((b) => b.onclick = async () => { if (!state.me) return askLogin(); const [t, r] = b.dataset.rep.split("|"); await api("/api/forum/report", { thread_id: t, reply_id: r || undefined }).catch(() => {}); toast(L("Dilaporkan. Terima kasih.", "Reported. Thanks.")); });
}

// Share card + photo post maker (image work runs on the phone, free)
function drawFrame(ctx, W, H) {
  ctx.strokeStyle = "#C9A227"; ctx.lineWidth = 18; ctx.strokeRect(9, 9, W - 18, H - 18); ctx.strokeStyle = "#E7C65A"; ctx.lineWidth = 3; ctx.setLineDash([12, 8]); ctx.strokeRect(30, 30, W - 60, H - 60); ctx.setLineDash([]);
  ctx.fillStyle = "#8B1E1E"; ctx.fillRect(0, H - 120, W, 120); ctx.fillStyle = "#E7C65A"; ctx.font = "bold 44px system-ui"; ctx.fillText("NBN Travel Thailand", 50, H - 52); ctx.fillStyle = "#fff"; ctx.font = "28px system-ui"; ctx.fillText("ngambelini.com", W - 300, H - 52);
}
async function shareCanvas(canvas, text) {
  const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.9)); const file = new File([blob], "nbn-travel.jpg", { type: "image/jpeg" });
  try { await navigator.clipboard.writeText(text); } catch (e) {}
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text }); return; } catch (e) {} }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "nbn-travel.jpg"; a.click(); toast(L("Gambar dimuat turun & kapsyen disalin.", "Image downloaded & caption copied."));
}
function shareBadgeCard() {
  const me = state.me; const c = document.createElement("canvas"); c.width = 1080; c.height = 1350; const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 0, 1350); g.addColorStop(0, "#8B1E1E"); g.addColorStop(1, "#4A0C0C"); x.fillStyle = g; x.fillRect(0, 0, 1080, 1350);
  x.fillStyle = "#E7C65A"; x.font = "bold 70px system-ui"; x.fillText(me.level ? "Pemburu Halal " + me.level : "Penjelajah NBN", 80, 300);
  x.fillStyle = "#fff"; x.font = "48px system-ui"; x.fillText(me.name, 80, 390); x.fillText(`${me.points} mata · ${me.places_added} tempat`, 80, 470);
  x.font = "40px system-ui"; x.fillText(`Saya bantu Muslim makan dengan tenang di Thailand 🇹🇭`, 80, 600); x.fillText(`Kod jemputan: ${me.invite_code}`, 80, 680);
  drawFrame(x, 1080, 1350); shareCanvas(c, `Jom jadi Pemburu Halal dengan NBN Travel! Kod saya: ${me.invite_code} ${location.origin} #NgamBeliNi #PemburuHalal`);
}
views.post = async (el) => {
  if (!state.me) { el.innerHTML = ""; return askLogin(() => route()); }
  el.innerHTML = `<h1>🖼 ${L("Buat post foto", "Make a photo post")}</h1>${quotaLine()}<p class="muted">${L("Kami potong saiz untuk Instagram/Threads, cerahkan, letak bingkai & tulis kapsyen. 2 foto percuma, kemudian pek 10 foto RM3.94 atau Pas Trip.", "We crop for Instagram/Threads, brighten, add a frame & write the caption. 2 free photos, then 10 for RM3.94 or the Trip Pass.")}</p>
    <div class="card"><input type="file" accept="image/*" id="pimg"><div class="row" style="margin-top:6px"><select id="pfmt" style="flex:1"><option value="45">Instagram / Threads 4:5</option><option value="916">Story / TikTok 9:16</option><option value="11">1:1</option></select></div>
      <label>${L("Tempat", "Place")}</label><input id="pplace" placeholder="${L("cth: Pasar Kim Yong", "e.g. Kim Yong Market")}"><label>${L("Rasa", "Mood")}</label><input id="pmood" placeholder="${L("cth: seronok, sedap", "e.g. fun, delicious")}">
      <button class="btn" id="pmake" style="margin-top:8px">✨ ${L("Hasilkan", "Create")}</button></div><div id="pres"></div>`;
  $("#pmake", el).onclick = async () => {
    const f = $("#pimg", el).files[0]; if (!f) return toast(L("Pilih foto dulu.", "Pick a photo first."));
    try {
      const r = await api("/api/caption", { place: $("#pplace", el).value, town: state.town, mood: $("#pmood", el).value, lang: apiLang() }); state.me.quota = r.quota;
      const { img } = await readImage(f, 2400, 0.92); const fmt = $("#pfmt", el).value; const W = 1080, H = fmt === "916" ? 1920 : fmt === "11" ? 1080 : 1350;
      const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"); x.filter = "brightness(1.08) contrast(1.06) saturate(1.1)";
      const s = Math.max(W / img.width, (H - 120) / img.height); const dw = img.width * s, dh = img.height * s; x.drawImage(img, (W - dw) / 2, (H - 120 - dh) / 2, dw, dh); x.filter = "none";
      if (state.me.level) { x.fillStyle = "#E7C65AEE"; x.fillRect(W - 360, 50, 310, 70); x.fillStyle = "#5E1010"; x.font = "bold 34px system-ui"; x.fillText("🏅 " + state.me.level, W - 340, 98); }
      drawFrame(x, W, H);
      $("#pres", el).innerHTML = `<div class="card frame"><img src="${c.toDataURL("image/jpeg", 0.85)}" style="width:100%;border-radius:10px" alt=""><p class="result">${esc(r.result.caption)}</p><button class="btn" id="pshare">📤 ${L("Kongsi (kapsyen disalin)", "Share (caption copied)")}</button></div>${quotaLine()}`;
      $("#pshare", el).onclick = () => shareCanvas(c, r.result.caption);
    } catch (e) { handleErr(e); }
  };
};

views.convoy = async (el) => { if (window.NBN_FX && NBN_FX.group) { location.hash = "#group"; return; }
  if (!state.me) { el.innerHTML = ""; return askLogin(() => route()); }
  const code = store.get("group", "");
  el.innerHTML = `<h1>🚗 ${L("Konvoi & Chat Kumpulan", "Convoy & Group Chat")}</h1><p class="muted">${L("Untuk pengguna Pas Trip. Lokasi dikongsi hanya bila anda tekan, disimpan 2 jam sahaja.", "For Trip Pass users. Location is shared only when you tap, kept 2 hours only.")}</p>
    <div class="card"><div class="row"><input id="gname" placeholder="${L("Nama trip", "Trip name")}" style="flex:1"><button class="btn small" id="gcreate">${L("Cipta", "Create")}</button></div>
    <div class="row" style="margin-top:6px"><input id="gcode" placeholder="${L("Kod kumpulan", "Group code")}" value="${esc(code)}" style="flex:1"><button class="btn small ghost" id="gjoin">${L("Sertai", "Join")}</button></div></div><div id="gview"></div>`;
  const show = async (c) => { try { const g = await api("/api/group/get", { code: c }); store.set("group", g.code);
      const tot = g.budget.reduce((a, b) => a + b.amount, 0);
      $("#gview", el).innerHTML = `<div class="card frame"><h3>${esc(g.name)} · ${L("kod", "code")} <b>${esc(g.code)}</b></h3><p class="small">${g.members.map((m) => esc(m.name)).join(", ")}</p>
        <button class="btn small" id="gloc">📍 ${L("Kongsi lokasi saya", "Share my location")}</button>
        ${g.locs.map((l) => `<div class="item small"><div style="flex:1">${esc(l.name)} · ${l.minutes_ago} min</div><a target="_blank" rel="noopener" href="https://www.google.com/maps?q=${l.lat},${l.lng}">🗺</a></div>`).join("")}
        <h3>💬 Chat</h3><div style="max-height:220px;overflow:auto">${g.msgs.map((m) => `<div class="small"><b>${esc(m.by)}</b>: ${esc(m.text)}</div>`).join("")}</div>
        <div class="row"><input id="gmsg" style="flex:1"><button class="btn small" id="gsend">➜</button></div>
        <h3>💰 ${L("Belanja kumpulan", "Group spending")} · RM${tot.toFixed(2)} (${L("seorang", "each")} RM${(tot / Math.max(1, g.members.length)).toFixed(2)})</h3>
        <div class="row"><input id="gwhat" placeholder="${L("Apa", "What")}" style="flex:2"><input id="gamt" placeholder="RM" inputmode="decimal" style="flex:1"><button class="btn small" id="gspend">+</button></div></div>`;
      $("#gloc", el).onclick = () => navigator.geolocation && confirm(L("Kongsi lokasi dengan ahli kumpulan selama 2 jam?", "Share your location with the group for 2 hours?")) && navigator.geolocation.getCurrentPosition(async (p) => { await api("/api/group/loc", { code: g.code, lat: p.coords.latitude, lng: p.coords.longitude }); show(g.code); });
      $("#gsend", el).onclick = async () => { await api("/api/group/msg", { code: g.code, text: $("#gmsg", el).value }).catch(handleErr); show(g.code); };
      $("#gspend", el).onclick = async () => { await api("/api/group/spend", { code: g.code, what: $("#gwhat", el).value, amount: $("#gamt", el).value }).catch(handleErr); show(g.code); };
    } catch (e) { handleErr(e); } };
  $("#gcreate", el).onclick = async () => { try { const g = await api("/api/group/create", { name: $("#gname", el).value }); show(g.code); } catch (e) { handleErr(e); } };
  $("#gjoin", el).onclick = async () => { try { const g = await api("/api/group/join", { code: $("#gcode", el).value }); show(g.code); } catch (e) { handleErr(e); } };
  if (code) show(code);
};

views.merchant = async () => { location.href = "merchant.html"; };

views.legal = async (el) => {
  el.innerHTML = `<h1>${L("Notis Privasi, Terma & Penafian", "Privacy Notice, Terms & Disclaimer")}</h1>
    <div class="card small"><p class="muted">${L("DRAF — perlu disemak peguam sebelum pelancaran.", "DRAFT — to be reviewed by a lawyer before launch.")}</p>
    <h3>${L("Siapa kami", "Who we are")}</h3><p>NBN – Ngam Beli Ni, ${L("dimiliki oleh", "owned by")} Restu Jaaya Dot Net Sdn Bhd (202501003440 (1604853-M)). ${L("Hubungi", "Contact")}: hello@ngambelini.com</p>
    <h3>${L("Data yang kami kumpul (PDPA 2010)", "Data we collect (PDPA 2010)")}</h3><ul>
      <li>${L("Nama & akaun log masuk — untuk kira had penggunaan, mata & pas.", "Name & login account — to count usage limits, points & passes.")}</li>
      <li>${L("ID peranti tanpa nama — untuk elak penyalahgunaan kuota percuma.", "Anonymous device ID — to prevent abuse of free quotas.")}</li>
      <li>${L("E-mel — untuk log masuk, satu e-mel selamat datang dan paling banyak satu peringatan. Setiap e-mel ada pautan berhenti langganan. Kami tidak akan mesej anda di WhatsApp dahulu.", "Email — to log in, one welcome email and at most one reminder. Every email has an unsubscribe link. We never message you on WhatsApp first.")}</li>
      <li>${L("Laporan barisan sempadan — disimpan tanpa nama, dipadam selepas 2 hari.", "Border queue reports — kept without names, deleted after 2 days.")}</li>
      <li>${L("Lokasi konvoi — hanya bila anda tekan kongsi, disimpan 2 jam.", "Convoy location — only when you tap share, kept 2 hours.")}</li>
      <li>${L("Foto tempat & sijil yang anda hantar — dipaparkan dengan nama anda sebagai penemu.", "Place & certificate photos you submit — shown with your name as finder.")}</li>
      <li>${L("Foto menu/harga — dihantar ke penyedia AI untuk semakan, tidak disimpan oleh kami.", "Menu/price photos — sent to our AI provider for checking, not stored by us.")}</li>
      <li>${L("Pek dokumen (pasport, geran) — disimpan dalam telefon anda SAHAJA.", "Document pack (passport, grant) — stored on YOUR phone ONLY.")}</li></ul>
    <p>${L("Anda boleh minta akses, pembetulan atau pemadaman data di hello@ngambelini.com.", "You may request access, correction or deletion at hello@ngambelini.com.")}</p>
    <p><a href="/privacy.html">${L("Notis privasi penuh", "Full privacy notice")}</a> · <a href="/delete-account.html">${L("Padam akaun", "Delete account")}</a></p>
    <h3>${L("Penafian", "Disclaimer")}</h3><p>${L("Peraturan sempadan, denda dan status halal boleh berubah. Maklumat dalam app ini panduan sahaja — sentiasa semak dengan pihak berkuasa rasmi dan sijil halal di kedai. Kami tidak bertanggungjawab atas saman, kerugian atau keputusan berdasarkan maklumat ini. AI boleh silap.", "Border rules, fines and halal status can change. This app is a guide only — always check with official authorities and the shop's halal certificate. We're not liable for fines, losses or decisions based on this information. AI can make mistakes.")}</p>
    <h3>${L("Pas Trip & bayaran balik", "Trip Pass & refunds")}</h3><p>${L("Pas sah 7 hari dari pembelian. Bayaran balik penuh jika diminta dalam 24 jam dan belum digunakan untuk ciri AI. Hubungi hello@ngambelini.com.", "The pass is valid 7 days from purchase. Full refund if requested within 24 hours and no AI features were used. Contact hello@ngambelini.com.")}</p>
    <h3>${L("Tempahan hotel, tiket & eSIM", "Hotel, ticket & eSIM bookings")}</h3><p>${L("NBN tidak menjual hotel, tiket atau eSIM. Bila anda tekan butang Deals, anda dibawa ke laman rakan kongsi (cth. Klook, Traveloka, EasyBook) dan membayar terus kepada mereka. Kontrak, harga, pembatalan dan bayaran balik adalah antara anda dan rakan kongsi itu — hubungi khidmat pelanggan mereka untuk sebarang masalah tempahan.", "NBN does not sell hotels, tickets or eSIMs. Deals buttons take you to the partner's site (e.g. Klook, Traveloka, EasyBook) and you pay them directly. The contract, price, cancellation and refund are between you and that partner — contact their customer service for any booking problem.")}</p>
    <h3>${L("Insurans", "Insurance")}</h3><p>${L("NBN bukan syarikat insurans dan tidak memberi nasihat insurans. Butang insurans membawa anda ke CheckDi untuk sebut harga. Polisi dikeluarkan oleh syarikat insurans melalui CheckDi; perlindungan, pengecualian dan tuntutan ikut terma polisi. Tuntutan dibuat terus dengan CheckDi / syarikat insurans. Baca polisi sebelum membeli.", "NBN is not an insurer and does not give insurance advice. Insurance buttons take you to CheckDi for a quote. Policies are issued by the insurer through CheckDi; cover, exclusions and claims follow the policy terms. Claims are made directly with CheckDi / the insurer. Read the policy before you buy.")}</p>
    <h3>${L("Pembantu AI", "AI helper")}</h3><p>${L("Pelan perjalanan, imbasan menu (semakan halal) dan penterjemah dijana oleh AI dan boleh silap. Semak sijil halal sebenar di kedai dan sahkan maklumat penting sendiri. Had percuma: 1 pelan (≤3 hari), 3 imbasan, 10 terjemahan; lebih dengan Pas Trip.", "Trip plans, menu scan (halal check) and translations are AI-generated and can be wrong. Check the shop's real halal certificate and confirm important details yourself. Free limits: 1 plan (≤3 days), 3 scans, 10 translations; more with a Trip Pass.")}</p>
    <h3>${L("Pautan rakan kongsi", "Partner links")}</h3><p>${L("Kami mungkin menerima komisen daripada tempahan melalui pautan rakan kongsi, tanpa kos tambahan kepada anda. Tiada ganjaran untuk tempahan perjalanan.", "We may earn commission from bookings via partner links, at no extra cost to you. No rewards on travel bookings.")}</p>
    <h3>${L("Bantuan", "Help")}</h3><p>${L("Bantuan melalui emel hello@ngambelini.com (balasan dalam 2 hari bekerja) dan pembantu AI di halaman Bantuan. Tiada talian telefon. Jawapan AI adalah panduan sahaja.", "Help is by email at hello@ngambelini.com (reply within 2 working days) and the AI helper on the Help page. There is no phone line. AI answers are a guide only.")}</p>
    <h3>${L("Komuniti", "Community")}</h3><p>${L("Dilarang: scam, tuntutan halal palsu, bahasa kesat, iklan tanpa izin. Kandungan yang dilaporkan 3 kali disembunyikan.", "Not allowed: scams, false halal claims, abusive language, unapproved ads. Content reported 3 times is hidden.")}</p></div>`;
};

// ---------- Guide (extra datasets) ----------
const GUIDE = [ // order as in Figma 315:2444
  ["driving", "Pandu kereta", "Driving"], ["hotels", "Hotel", "Hotels"], ["family", "Keluarga & ibadat", "Family & faith"], ["shopping", "Beli-belah", "Shopping"],
  ["transport", "Pengangkutan", "Getting around"], ["help", "Hospital & bantuan", "Hospitals & help"], ["events", "Acara 2026–27", "Events 2026–27"], ["seasons", "Masa terbaik", "Best time to go"],
  ["scams", "Scam & keselamatan", "Scams & safety"], ["practical", "SIM, ATM & adab", "SIM, ATM & etiquette"],
];
const pickText = (o, base) => L(o[base + "_ms"] ?? o[base + "_en"] ?? o[base], o[base + "_en"] ?? o[base + "_ms"] ?? o[base]);
function genericCard(o) {
  if (o == null) return "";
  if (typeof o !== "object") return `<div class="card small">${esc(o)}</div>`;
  const title = o.name || o.name_en ? pickText(o, "name") : o.title_en || o.title_ms ? pickText(o, "title") : o.item_en ? pickText(o, "item") : o.issue_en ? pickText(o, "issue") : o.topic || (o.from && o.to ? `${o.from} → ${o.to}${o.mode ? " (" + o.mode + ")" : ""}` : "") || (o.code && o.name ? o.code : o.code) || o.route || o.region || o.operator || "";
  const skip = new Set(["approx_thb_night_low", "approx_thb_night_high", "approx_rm_night_low", "approx_rm_night_high", "type", "topic", "en", "ms", "from", "to", "id", "name", "name_en", "name_ms", "title_en", "title_ms", "item_en", "item_ms", "issue_en", "issue_ms", "source_url", "source_urls", "uncertain", "google_maps_search_query", "agoda_search_query"]);
  const pairs = new Set(); const rows = [];
  if (o.approx_thb_night_low) rows.push([L("harga semalam", "price per night"), `฿${o.approx_thb_night_low}${o.approx_thb_night_high ? "–" + o.approx_thb_night_high : "+"} (RM${o.approx_rm_night_low || Math.round(o.approx_thb_night_low / 8.27)}${o.approx_rm_night_high ? "–" + o.approx_rm_night_high : "+"})`]); const body = o.en || o.ms ? L(o.ms ?? o.en, o.en ?? o.ms) : "";
  for (const [k, v] of Object.entries(o)) {
    if (skip.has(k) || v == null || v === "" || (k === "town" && v === state.town)) continue;
    const m = k.match(/^(.*)_(en|ms)$/); if (m) { if (pairs.has(m[1])) continue; pairs.add(m[1]); rows.push([m[1], pickText(o, m[1])]); continue; }
    if (Array.isArray(v)) { if (v.length && typeof v[0] === "object") rows.push([k, `<ul class="small nl">${v.map((x) => `<li>${esc(Object.entries(x).filter(([kk, vv]) => vv != null && vv !== "" && !/source|uncertain|^id$/.test(kk) && !(L("x", "") ? /(_|^)en$/ : /(_|^)ms$/).test(kk)).map(([kk, vv]) => (/price_rm|^rm$/.test(kk) ? (/RM/.test(vv) ? vv : "RM" + vv) : /price_thb|^thb$/.test(kk) ? (/฿|THB|baht/i.test(vv) ? vv : vv + "฿") : typeof vv === "object" ? Object.values(vv).join(" ") : vv === true ? "✔" : vv === false ? "✖" : vv)).join(" · "))}</li>`).join("")}</ul>`, 2]); else rows.push([k, v.join(", ")]); continue; }
    if (typeof v === "object"  && (("en" in v || "ms" in v || Object.keys(v).some((x) => /_(en|ms)$/.test(x)) || Object.values(v).some((x) => x && typeof x === "object")))) { rows.push([k, genericCard({ topic: secTitle(k), ...v }), 1]); continue; }
    if (typeof v === "object") { rows.push([k, Object.entries(v).filter(([, vv]) => vv != null).map(([kk, vv]) => `${kk}: ${vv === true ? "✔" : vv === false ? "✖" : vv}`).join(" · ")]); continue; }
    rows.push([k, v === true ? "✔" : v === false ? "✖" : v]);
  }
  const src = o.source_url || (o.source_urls || [])[0]; const q = o.google_maps_search_query || o.agoda_search_query;
  return `<div class="card place">${title ? `<h3>${esc(title)}</h3>` : ""}${body ? `<p class="small">${esc(body)}</p>` : ""}${rows.map(([k, v, raw]) => raw === 2 ? `<div class="small"><span class="muted">${esc(secTitle(k))}:</span>${v}</div>` : raw ? `<div class="sub">${v}</div>` : k === "en" || k === "ms" ? "" : /^(text|description|summary|details|notes)$/.test(k) ? `<p class="small">${esc(v)}</p>` : `<div class="small"><span class="muted">${esc(k.replace(/_/g, " "))}:</span> ${esc(v)}</div>`).join("")}
    <div class="row small" style="margin-top:4px">${o.phone && /\d{3}/.test(o.phone) ? `<a href="tel:${esc(String(o.phone).split(/[,/]/)[0].replace(/[^\d+]/g, ""))}">📞 ${L("Telefon", "Call")}</a>` : ""}${q ? `<a target="_blank" rel="noopener" href="${mapsUrl(q)}">🗺 ${L("Peta", "Map")}</a>` : ""}${o.agoda_search_query ? `<a target="_blank" rel="noopener sponsored" href="${partnerUrl("traveloka", o.town)}">🏨 Traveloka</a>` : ""}${src ? `<a target="_blank" rel="noopener" href="${esc(src)}">${L("sumber", "source")}</a>` : ""}${o.uncertain ? `<span class="badge b-check">${L("semak dahulu", "check first")}</span>` : ""}</div></div>`;
}
const HELP_ORDER = ["tourist_police", "hospital", "clinic", "pharmacy", "immigration", "consulate", "embassy"];
const SEC_LABEL = { sections: ["Langkah demi langkah", "Step by step"], crossings: ["Sempadan untuk kereta", "Car border crossings"], points: ["Perkara penting", "Key points"], tourist_police: ["Polis pelancong", "Tourist police"], hospital: ["Hospital", "Hospitals"], clinic: ["Klinik", "Clinics"], pharmacy: ["Farmasi", "Pharmacies"], immigration: ["Imigresen (lanjut visa)", "Immigration (visa extension)"], consulate: ["Konsulat", "Consulates"], embassy: ["Kedutaan", "Embassies"], airports: ["Lapangan terbang", "Airports"], intercity: ["Antara bandar", "Between cities"], ferries: ["Feri", "Ferries"], city: ["Dalam bandar", "Getting around town"], car_rental: ["Sewa kereta", "Car rental"], bangkok_rail: ["Tren Bangkok (BTS/MRT)", "Bangkok trains (BTS/MRT)"], ride_hailing_by_town: ["Grab / Bolt ikut bandar", "Grab / Bolt by town"], motorbike_rental: ["Sewa motosikal", "Motorbike rental"], ride_hailing: ["Grab / Bolt", "Grab / Bolt"], stations_halal_mosque: ["Stesen dekat halal / masjid", "Stations near halal food / mosques"] };
const secTitle = (k) => (SEC_LABEL[k] ? L(SEC_LABEL[k][0], SEC_LABEL[k][1]) : k.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()));
const townMatch = (o) => /\(Malaysia\)/.test(o.town || "") ? true : !o.town && !o.towns ? true : o.town ? o.town === state.town : (o.towns || []).some((t) => String(t).toLowerCase().includes(state.town.toLowerCase()) || /all|semua|thailand|nationwide/i.test(t));
views.guide = (el) => guideView(el, "driving");
async function guideView(el, key) {
  const file = { seasons: "seasons_templates", family: "faith_family", scams: "scams_safety" }[key] || key, perTown = ["shopping", "hotels", "help", "family"].includes(key);
  const d = await load(file); const head = `<h1>${L("Panduan Thailand", "Thailand Guide")}</h1>${perTown ? townPicker() : ""}<div class="gt" role="tablist">${GUIDE.map(([k, ms, en]) => `<button role="tab" data-gt="${k}"${k === key ? ' class="on" aria-selected="true"' : ""}>${L(ms, en)}</button>`).join("")}</div>`;
  const tabs = () => { $$("[data-gt]", el).forEach((b) => b.onclick = () => { history.replaceState(null, "", "#g-" + b.dataset.gt); guideView(el, b.dataset.gt); }); const on = $(".gt .on", el); if (on) on.parentNode.scrollLeft = on.offsetLeft - on.parentNode.offsetLeft - 40; };
  if (!d) { el.innerHTML = head + `<div class="card"><p class="muted">${L("Data sedang disediakan.", "Data is being prepared.")}</p></div>`; tabs(); return; }
  let sections = Object.entries(d).filter(([k, v]) => Array.isArray(v) && k !== "templates" && k !== "meta");
  if (key === "help") { const by = {}; (d.help || []).forEach((o) => (by[o.type] = by[o.type] || []).push(o)); sections = HELP_ORDER.filter((t) => by[t]).map((t) => [t, by[t]]); }
  el.innerHTML = head + sections.map(([k, arr]) => {
    const list = perTown || key === "events" || key === "scams" ? arr.filter((o) => !perTown || townMatch(o)) : arr;
    return `<h2>${esc(secTitle(k))} (${list.length})</h2>${list.slice(0, 120).map(genericCard).join("") || `<p class="muted">${L("Tiada untuk bandar ini lagi.", "None for this town yet.")}</p>`}`;
  }).join("") + Object.entries(d).filter(([k, v]) => !Array.isArray(v) && typeof v === "object").filter(([k]) => k !== "meta").map(([k, v]) => `<h2>${esc(secTitle(k))}</h2>${Object.values(v).every((x) => x && typeof x === "object") ? Object.entries(v).map(([kk, vv]) => Array.isArray(vv) ? `<h3>${esc(secTitle(kk))}</h3>` + vv.map(genericCard).join("") : genericCard({ topic: secTitle(kk), ...vv })).join("") : genericCard(v)}`).join("");
  tabs(); if (perTown) bindTownPicker(el, () => guideView(el, key));
}
GUIDE.forEach(([k]) => (views["g-" + k] = (el) => guideView(el, k)));

views.pass = async (el) => { el.innerHTML = `<h1>🎫 ${L("Pas Trip", "Trip Pass")}</h1>`; showPassOffer(""); };
views.paid = async (el) => {
  const q = new URLSearchParams((location.hash.split("?")[1] || "") + "&" + location.search.slice(1));
  const bill = q.get("billcode") || "";
  el.innerHTML = `<h1>🎫 ${L("Status bayaran", "Payment status")}</h1><div class="card"><p id="pst">⏳ ${L("Menyemak bayaran…", "Checking payment…")}</p></div>`;
  if (!bill) { $("#pst", el).textContent = L("Tiada bayaran untuk disemak.", "No payment to check."); return; }
  for (let i = 0; i < 6; i++) {
    let r = null; try { r = await api("/api/paystatus", { billcode: bill }); } catch (e) {}
    if (r && r.status === "paid") { await refreshMe(); $("#pst", el).innerHTML = `✅ <b>${L("Bayaran berjaya!", "Payment successful!")}</b> ${r.product === "pass" ? L("Pas Trip 7 hari anda sudah aktif.", "Your 7-day Trip Pass is active.") : L("10 foto ditambah.", "10 photos added.")} <br><a class="btn" href="#plan" style="margin-top:8px">${L("Mula plan trip", "Start planning")}</a>`; return; }
    if (q.get("status_id") === "3") break;
    await new Promise((x) => setTimeout(x, 2500));
  }
  $("#pst", el).innerHTML = q.get("status_id") === "3" ? `❌ ${L("Bayaran tidak berjaya. Tiada caj dibuat.", "Payment not successful. You were not charged.")}` : `⏳ ${L("Bayaran sedang diproses. Pas akan aktif sebaik disahkan — semak semula dalam beberapa minit.", "Payment is processing. Your pass activates once confirmed — check again in a few minutes.")}`;
};


views.help = async (el) => {
  const faq = [
    [L("Tempahan hotel/tiket/eSIM bermasalah?", "Problem with a hotel/ticket/eSIM booking?"), L("Tempahan dibuat di laman rakan kongsi (Klook, Traveloka, EasyBook). Hubungi khidmat pelanggan mereka dalam app/laman mereka — hanya mereka boleh ubah atau pulangkan wang.", "Bookings are made on the partner's site (Klook, Traveloka, EasyBook). Contact their customer service in their app/site — only they can change or refund it.")],
    [L("Tuntutan insurans?", "Insurance claim?"), L("Polisi dari syarikat insurans melalui CheckDi. Buat tuntutan terus dengan CheckDi / syarikat insurans. NBN bukan syarikat insurans.", "Policies come from the insurer via CheckDi. Claim directly with CheckDi / the insurer. NBN is not an insurer.")],
    [L("Bayaran balik Pas Trip?", "Trip Pass refund?"), L("Penuh jika diminta dalam 24 jam dan belum guna ciri AI. Emel hello@ngambelini.com dengan emel pembayaran anda.", "Full refund if asked within 24 hours and no AI feature used. Email hello@ngambelini.com with your payment email.")],
    [L("Kecemasan di Thailand?", "Emergency in Thailand?"), L("Polis Pelancong 1155 · Ambulans 1669 · lihat tab Selamat.", "Tourist Police 1155 · Ambulance 1669 · see the Safe tab.")],
    [L("Hubungi kedai di Thailand?", "Contact a shop in Thailand?"), L("Tekan 📞 atau 💬 LINE pada kad kedai. Kebanyakan kedai Thai guna LINE, bukan WhatsApp. Guna Penterjemah kami jika perlu.", "Tap 📞 or 💬 LINE on the shop card. Most Thai shops use LINE, not WhatsApp. Use our Translator if needed.")],
  ];
  el.innerHTML = `<h1>❓ ${L("Bantuan", "Help")}</h1>
    <div class="card"><h3>🤖 ${L("Tanya AI kami", "Ask our AI")}</h3><p class="small muted">${L("Percuma. Jawapan AI boleh silap — untuk hal wang, emel kami.", "Free. AI answers can be wrong — for money matters, email us.")}</p>
      <textarea id="hq" placeholder="${L("Tulis soalan anda…", "Type your question…")}"></textarea><button class="btn" id="hgo">${L("Tanya", "Ask")}</button><div id="hout"></div></div>
    <div class="card"><h3>✉️ ${L("Emel kami", "Email us")}</h3><p><a class="btn ghost" href="mailto:hello@ngambelini.com?subject=NBN%20Travel%20help">hello@ngambelini.com</a></p><p class="small muted">${L("Kami balas dalam 2 hari bekerja. Tiada talian telefon.", "We reply within 2 working days. No phone line.")}</p></div>
    <h3>${L("Soalan lazim", "Common questions")}</h3>${faq.map(([q, a]) => `<div class="card small"><b>${esc(q)}</b><p>${esc(a)}</p></div>`).join("")}`;
  $("#hgo", el).onclick = async () => { const text = $("#hq", el).value.trim(); if (!text) return; if (!state.me) return askLogin();
    $("#hout", el).innerHTML = `<div class="nbn-load" role="status"><img src="/icons/icon-192.png" alt="NBN" width="56" height="56"><b>Loading</b><i></i></div>`;
    try { const r = await api("/api/help", { text, lang: state.lang }); const o = r.result || {};
      $("#hout", el).innerHTML = `<div class="card frame"><p>${esc(o.answer || "")}</p>${fxSpeak(o.answer || "")}${o.email_needed ? `<a class="btn small" href="mailto:hello@ngambelini.com?subject=NBN%20Travel%20help&body=${encodeURIComponent(text)}">✉️ ${L("Emel kami", "Email us")}</a>` : ""}</div>`;
    } catch (e) { if (e.status === 429) { $("#hout", el).innerHTML = `<p class="small">${L("Had soalan hari ini habis. Emel hello@ngambelini.com.", "Today's question limit reached. Email hello@ngambelini.com.")}</p>`; return; } $("#hout", el).innerHTML = ""; handleErr(e); } };
};
// ---------- router ----------
async function route() {
  const name = (location.hash || "#home").slice(1).split("?")[0];
  const v = views[name] || fxView(name) || views.home; const el = $("#view");
  $$(".tabs a").forEach((a) => a.classList.toggle("on", a.dataset.tab === name || (name === "scan" && a.dataset.tab === "eat") || (["post", "convoy"].includes(name) && a.dataset.tab === "community")));
  $$("[data-ms]").forEach((n) => (n.textContent = L(n.dataset.ms, n.dataset.en)));
  { const order = state.i18n ? LANG_CYCLE : ["ms", "en"]; $("#langBtn").textContent = LANG_LABEL[order[(order.indexOf(state.lang) + 1) % order.length]]; } document.documentElement.lang = state.lang;
  el.innerHTML = `<div class="nbn-load nbn-load-full" role="status"><img src="/icons/icon-192.png" alt="NBN" width="72" height="72"><b>Loading</b><i></i></div>`;
  try { await v(el); if (v === views.home) await fxHome(el); if (window.NBN_FX && NBN_FX.community && NBN_FX.community.bindRatings) NBN_FX.community.bindRatings(el, FX()); } catch (e) { console.error(e); el.innerHTML = `<p>${L("Ralat memuatkan. Muat semula.", "Load error. Refresh.")}</p>`; }
  el.focus({ preventScroll: true }); window.scrollTo(0, 0);
}
$("#langBtn").onclick = () => { const order = state.i18n ? LANG_CYCLE : ["ms", "en"]; state.lang = order[(order.indexOf(state.lang) + 1) % order.length]; store.set("lang", state.lang); try { localStorage.setItem("nbn_lang", state.lang); } catch (e) {} refreshMe(); route(); };
$("#meBtn").onclick = () => (state.me ? (location.hash = "hunter") : askLogin());
window.addEventListener("hashchange", route);

(async function init() {
  state.cfg = await api("/api/config");
  try { const r = await fetch("data/i18n.json"); if (r.ok) state.i18n = await r.json(); } catch (e) {}
  if (!state.i18n && !["ms", "en"].includes(state.lang)) state.lang = "en";
  const [places, towns, content, phrases] = await Promise.all([load("places"), load("towns"), load("content"), load("phrases")]);
  Object.assign(state.data, { places, towns, content, phrases });
  if (!towns.find((t) => t.name === state.town) && towns[0]) state.town = towns[0].name;
  fxInit(); await refreshMe(); route();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
