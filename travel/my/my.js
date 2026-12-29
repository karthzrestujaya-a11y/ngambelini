// NBN Travel Malaysia — free, AI-first trip planner for Malaysians travelling at home. Shares login & AI with NBN Travel.
"use strict";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = { get: (k, d) => { try { const v = localStorage.getItem("nbnm_" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem("nbnm_" + k, JSON.stringify(v)); } catch (e) {} } };
// One Halal switch shared with the NBN app (localStorage "nbn-halal", default on; 30 Dec 2026).
const nbnHal = () => { try { let v = localStorage.getItem("nbn-halal"); if (v === null) v = localStorage.getItem("nbn-world-halal"); return v !== "0"; } catch (e) { return true; } };
const nbnHalSet = (on) => { try { localStorage.setItem("nbn-halal", on ? "1" : "0"); localStorage.setItem("nbn-world-halal", on ? "1" : "0"); } catch (e) {} };
const state = { lang: (() => { try { return (localStorage.getItem("nbn_lang") || "").replace(/"/g, "") || store.get("lang", "ms"); } catch (e) { return store.get("lang", "ms"); } })(), town: store.get("town", "Kuala Lumpur"), me: null, cfg: null, data: {}, plan: store.get("plan", null) };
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
  return { Subuh: fmt(noon - T(18) + 3 / 60), Syuruk: fmt(noon - T(0.833)), Zohor: fmt(noon + 3 / 60), Asar: fmt(noon + T(asrA) + 2 / 60), Maghrib: fmt(noon + T(0.833) + 3 / 60), Isyak: fmt(noon + T(18) + 2 / 60) };
}
function shopCard(p) {
  const ph = String(p.phone || "").replace(/[^\d+]/g, ""); const wa = ph.replace(/^\+/, "").replace(/^0/, "60");
  return `<div class="card place ${p.featured ? "frame" : ""}"><h3>${esc(p.name)} ${p.featured ? `<span class="badge b-cert">★ ${L("Pilihan", "Featured")}</span>` : ""}</h3>
    <div class="meta">🏪 ${L("Didaftar oleh kedai", "Listed by the shop")}${p.cert_status === "pending" ? " · " + L("sijil sedang disemak", "certificate under review") : ""}${p.area_address ? " · " + esc(p.area_address) : ""}</div>
    ${p.hunter_deal ? `<p class="small">🎁 ${esc(p.hunter_deal)}</p>` : ""}
    <div class="row small">${/\d{6}/.test(ph) ? `<a href="tel:${esc(ph)}">📞 ${L("Telefon", "Call")}</a><a target="_blank" rel="noopener" href="https://wa.me/${esc(wa)}">💬 WhatsApp</a>` : ""}<a target="_blank" rel="noopener" href="${p.lat ? `https://www.google.com/maps?q=${p.lat},${p.lng}` : mapsUrl(p.name + " " + p.town)}">🗺 ${L("Peta", "Map")}</a></div></div>`;
}
// ---------- NBN Travel Malaysia: free, AI-first, school-holiday friendly ----------
function handleErr(e) {
  if (e.status === 401) return askLogin(null, e.data && e.data.reason);
  if (e.status === 402) return showPassOffer(e.data && e.data.reason);
  if (e.status === 503 && /datang|soon/i.test(e.message)) return toast(L("Bayaran akan dibuka tidak lama lagi.", "Payment opens soon."));
  if (e.status === 429) return toast(L("Had harian dicapai (adil untuk semua). Cuba esok.", "Daily fair-use limit reached. Try tomorrow."));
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
    $("#gLogin", m).onclick = async () => { try { localStorage.setItem("nbn_return", "/travel/my/" + (location.hash || "#home")); } catch (e) {}
      const { error } = await window.NBN_SB.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + "/" } }); if (error) toast(error.message); };
    /* In-app browsers (Facebook, Instagram, TikTok) block Google sign-in: show the email code first there. */
    if (/FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|Bytedance|; wv\)/i.test(navigator.userAgent || "")) { $("#gLogin", m).hidden = true; $("#gLogin", m).style.display = "none"; $("#orMail", m).hidden = true; }
    let mail = "";
    $("#lmailGo", m).onclick = async () => { mail = ($("#lmail", m).value || "").trim().toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return toast(L("Masukkan emel yang betul.", "Enter a valid email."));
      $("#lmailGo", m).disabled = true; const { error } = await window.NBN_SB.auth.signInWithOtp({ email: mail, options: { emailRedirectTo: location.origin + "/travel/my/" } }); $("#lmailGo", m).disabled = false;
      if (error) return toast(error.message); $("#mailStep1", m).hidden = true; $("#mailStep2", m).hidden = false; $("#lcode", m).focus(); };
    $("#lcodeGo", m).onclick = async () => { const token = ($("#lcode", m).value || "").replace(/\D/g, ""); if (token.length < 6) return toast(L("Taip kod dari emel.", "Type the code from the email."));
      $("#lcodeGo", m).disabled = true; const { error } = await window.NBN_SB.auth.verifyOtp({ email: mail, token, type: "email" }); $("#lcodeGo", m).disabled = false;
      if (error) return toast(L("Kod salah atau tamat. Cuba lagi.", "Wrong or expired code. Try again."));
      closeModal(); await refreshMe(); toast(L("Selamat datang!", "Welcome!")); after ? after() : route(); };
  });
}
function showPassOffer(reason) {
  const c = (state.cfg && state.cfg.pass) || { launch_promo_active: true, launch_price: 5.92, name_ms: "Pas Trip 7 Hari", name_en: "7-Day Trip Pass" }; const price = c.launch_promo_active ? c.launch_price : c.normal_price;
  const why = { plans: L("Plan AI percuma anda sudah digunakan.", "Your free AI plan is used."), help: L("Soalan AI percuma hari ini sudah habis.", "Today's free AI questions are used up.") }[reason] || "";
  modal(`<h2>${esc(L(c.name_ms, c.name_en))}</h2><p>${esc(why)}</p>
    <div class="card frame"><p style="font-size:28px;margin:0"><b>RM${price.toFixed(2)}</b></p><p class="muted">${L("Sah 7 hari · Malaysia, Thailand & Indonesia", "Valid 7 days · Malaysia, Thailand & Indonesia")}</p>
    <ul><li>${L("Plan AI road trip tanpa had (guna adil)", "Unlimited AI road-trip plans (fair use)")}</li><li>${L("Plan sehingga 14 hari", "Plans up to 14 days")}</li><li>${L("Lebih banyak soalan AI", "More AI questions")}</li></ul>
    <button class="btn" id="buyPass">${window.NBN_PLAY ? L("Beli dengan Google Play", "Buy with Google Play") : L("Bayar dengan DuitNow QR / FPX", "Pay with DuitNow QR / FPX")}</button></div>
    <p class="small muted">${L("Panduan, tempat anak-anak, makanan & hotel sentiasa percuma.", "Guides, kids' spots, food & hotels are always free.")}</p>`, (m) => { $("#buyPass", m).onclick = checkout;
    if (window.NBN_PLAY && window.NBN_PLAYBILL) window.NBN_PLAYBILL.prices().then((pr) => { const v = pr[window.NBN_PLAYBILL.sku.pass], b = m.querySelector(".card.frame p b"); if (v && b) b.textContent = v; }).catch(() => {}); });
}
async function checkout() {
  if (!state.me) return askLogin();
  if (window.NBN_PLAY) return window.NBN_PLAYBILL ? window.NBN_PLAYBILL.buy("pass") : null; /* Play app: Google Play Billing, same price */
  try { const r = await api("/api/checkout", { product: "pass", country: "MY" }); if (r.url) { location.href = r.url; return; } toast(L("Ralat bayaran.", "Payment error.")); } catch (e) { handleErr(e); }
}
const P = () => (state.cfg && state.cfg.partners) || {};
const DEALS = () => {
  const t = curTown(); const u = t.hotel_urls || {}; const p = P();
  const list = [[u.traveloka || (p.traveloka && p.traveloka.url), "traveloka", "Traveloka", L("Hotel & homestay " + t.town, "Hotels & homestays in " + t.town)],
    [p.tripcom && p.tripcom.url && p.tripcom.url.replace("{city}", encodeURIComponent(t.town || "")), "tripcom", "Trip.com", L("Hotel di " + t.town, "Hotels in " + t.town)],
    [t.tour_url || (p.klook && p.klook.url), "klook", "Klook", L("Tiket & tour di " + t.town, "Tickets & tours in " + t.town)],
    [p.easybook && p.easybook.url, "easybook", "EasyBook", L("Bas, feri & ETS — tempah awal musim cuti", "Bus, ferry & ETS — book early in the holidays")],
    [p.busonline && p.busonline.url, "busonline", "Bus Online Ticket", L("Tiket bas ekspres seluruh Malaysia", "Express bus tickets across Malaysia")],
    [p.kkday && p.kkday.url, "kkday", "KKday", L("Tiket tarikan & tour", "Attraction tickets & tours")],
    [p.pelago && p.pelago.url, "pelago", "Pelago", L("Tour & aktiviti", "Tours & activities")],
    [p.airasia && p.airasia.url, "airasia", "AirAsia", L("Penerbangan ke Sabah, Sarawak, Langkawi, Penang", "Flights to Sabah, Sarawak, Langkawi, Penang")],
    [p.airpaz && p.airpaz.url, "airpaz", "Airpaz", L("Banding tiket penerbangan", "Compare flights")],
    [p.expedia && p.expedia.url, "expedia", "Expedia", L("Hotel & resort", "Hotels & resorts")]];
  return list.map(([url, key, name, sub]) => NBN_UI.deal(url, key, name, sub)).join("");
};
const curTown = () => (state.data.towns || []).find((x) => x.town === state.town) || (state.data.towns || [])[0] || {};
function townPicker() { return `<label class="small muted">📍 ${L("Destinasi", "Destination")}</label><select id="townSel">${GROUPS().map(([g, ts]) => `<optgroup label="${esc(g)}">${ts.map((t) => `<option ${t.town === state.town ? "selected" : ""}>${esc(t.town)}</option>`).join("")}</optgroup>`).join("")}</select>`; }
function bindTown(el, re) { const s = $("#townSel", el); if (s) s.onchange = () => { state.town = s.value; store.set("town", state.town); re(el); }; }
const REG = [["Lembah Klang & Selangor", "Klang Valley & Selangor", ["Kuala Lumpur", "Putrajaya", "Selangor", "Kuala Selangor", "Sepang", "Kuala Kubu"]], ["Tanah Tinggi & Pahang Barat", "Highlands & West Pahang", ["Genting", "Bentong", "Fraser", "Cameron", "Raub", "Kuala Lipis", "Taman Negara"]], ["Utara", "North", ["Ipoh", "Taiping", "Pangkor", "Penang", "Pulau Pinang", "Langkawi", "Alor Setar", "Perlis", "Kangar", "Sungai Petani", "Kuala Kangsar", "Gopeng", "Teluk Intan", "Bukit Merah"]], ["Selatan", "South", ["Melaka", "Port Dickson", "Seremban", "Johor", "Desaru", "Muar", "Batu Pahat", "Kota Tinggi", "Pontian", "Kluang", "Endau", "Segamat"]], ["Pantai Timur", "East Coast", ["Kuantan", "Cherating", "Pekan", "Tasik Chini", "Tioman", "Mersing", "Terengganu", "Kemaman", "Dungun", "Setiu", "Redang", "Perhentian", "Kenyir", "Kota Bharu", "Gua Musang"]], ["Sabah & Labuan", "Sabah & Labuan", ["Kota Kinabalu", "Kundasang", "Semporna", "Sandakan", "Tawau", "Kudat", "Labuan", "Lahad Datu"]], ["Sarawak", "Sarawak", ["Kuching", "Santubong", "Sibu", "Bintulu", "Miri", "Mulu"]]];
function GROUPS() {
  const ts = state.data.towns || []; const used = new Set();
  const out = REG.map(([ms, en, keys]) => [L(ms, en), ts.filter((t) => { const hit = !used.has(t.town) && keys.some((k) => t.town.includes(k)); if (hit) used.add(t.town); return hit; })]);
  const rest = ts.filter((t) => !used.has(t.town)); if (rest.length) out.push([L("Lain-lain", "Others"), rest]);
  return out.filter(([, l]) => l.length);
}
const halalBadge = (h) => h === "local" ? `<span class="badge b-cert">${L("Kedai Melayu/Muslim — semak logo halal", "Malay/Muslim eatery — check halal logo")}</span>` : h === "certified" ? `<span class="badge b-cert">✔ ${L("Halal (JAKIM / Muslim)", "Halal (JAKIM / Muslim)")}</span>` : h === "muslim-owned" ? `<span class="badge b-cert">✔ ${L("Milik Muslim", "Muslim-run")}</span>` : h === "non-halal" ? `<span class="badge b-check">${L("Bukan halal", "Non-halal")}</span>` : h === "unknown" ? `<span class="badge b-check">⚠ ${L("Tanya status halal", "Ask about halal")}</span>` : "";
const CAT = { family: "👨‍👩‍👧", theme_park: "🎢", nature: "🌳", beach: "🏖", island: "🏝", museum: "🏛", attraction: "📸", mall: "🛍", shopping: "🛍", market: "🧺", mosque: "🕌", halal_restaurant: "🍛", restaurant: "🍜" };
function placeCard(p) {
  return `<div class="card place"><h3>${CAT[p.category] || ""} ${esc(p.name)} ${p.kids ? `<span class="badge b-cert">🧒 ${L("Sesuai anak", "Kid-friendly")}</span>` : ""}</h3>${p.food ? `<div>${halalBadge(p.halal_status)}</div>` : ""}<div class="meta">${esc(p.area_address || "")}${p.hours ? " · 🕒 " + esc(p.hours) : ""}${p.price ? " · 💵 " + esc(p.price) : ""}</div><p class="small">${esc(L(p.note_ms, p.note_en))}</p>
    ${p.food ? fxRate(p) : ""}<a class="small" target="_blank" rel="noopener" href="${p.lat ? `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}` : mapsUrl(p.name + " " + p.town)}">🗺 ${L("Peta & rating Google", "Map & Google rating")}</a></div>`;
}

const views = {};
views.home = async (el) => {
  const towns = state.data.towns || []; const places = state.data.places || [];
  const kidsN = places.filter((p) => p.kids).length;
  el.innerHTML = `<section class="hero"><div style="position:absolute;right:14px;top:10px;font-size:64px" aria-hidden="true">🏝️</div><div class="th">Cuti-cuti Malaysia</div><h1>${L("Jom cuti sekolah!", "School holidays, let's go!")}</h1>
    <p style="max-width:70%">${L("Plan trip dalam Malaysia dengan AI — percuma. Tempat untuk anak-anak, makan halal, hotel & road trip.", "Plan trips inside Malaysia with AI — free. Kids' spots, halal food, hotels & road trips.")}</p></section>
    <div class="banner">🆓 ${L("Panduan PERCUMA + 1 plan AI percuma. Nak lebih? Pas Trip RM5.92 / 7 hari (3 negara).", "FREE guides + 1 free AI plan. Want more? Trip Pass RM5.92 / 7 days (3 countries).")}</div>
    <div class="banner">🌧 ${L("Monsun pantai timur (Nov–Mac): banyak resort pulau & feri Redang/Perhentian/Tioman tutup — semak dulu.", "East-coast monsoon (Nov–Mar): many island resorts & ferries (Redang/Perhentian/Tioman) close — check first.")}</div>
    <div class="banner">🚗 ${L("Hari pertama cuti sekolah = jalan sesak. Gerak awal pagi, isi minyak penuh, guna Waze.", "First day of the school holidays = jams. Leave early, fill up, use Waze.")}</div>
    <div class="grid6">
      <a class="tile" href="#plan"><span>🛺</span>Plan<small>${L("AI · road trip", "AI · road trip")}</small></a>
      <a class="tile" href="#kids"><span>🎢</span>${L("Anak-anak", "Kids")}<small>${kidsN} ${L("tempat", "spots")}</small></a>
      <a class="tile" href="#eat"><span>🍛</span>${L("Makan", "Eat")}<small>${L("Halal & bukan halal", "Halal & non-halal")}</small></a>
      <a class="tile" href="#guide"><span>📚</span>${L("Panduan", "Guide")}<small>${L("Tempat & hotel", "Sights & hotels")}</small></a>
      <a class="tile" href="#deals"><span>🎟️</span>${L("Tempah", "Book")}<small>${L("Hotel, tiket, bas", "Hotels, tickets, bus")}</small></a>
      <a class="tile" href="#help"><span>🤖</span>${L("Tanya AI", "Ask AI")}<small>${L("Apa-apa soalan", "Any question")}</small></a>
      <a class="tile" href="#road"><span>🛣️</span>${L("Jalan & R&R", "Roads & R&R")}<small>${L("Surau, makan, minyak", "Surau, food, fuel")}</small></a>
      <a class="tile" href="#cal"><span>📅</span>${L("Cuti & acara", "Holidays & events")}<small>${L("Cuti sekolah, festival", "School breaks, festivals")}</small></a>
      <a class="tile" href="#community"><span>🏆</span>${L("Komuniti", "Community")}<small>${L("Forum NBN", "NBN forum")}</small></a>
    </div>
    <h2>📍 ${L("Destinasi", "Destinations")} (${towns.length})</h2>
    ${GROUPS().map(([g, ts], gi) => `<details class="card" ${gi === 0 ? "open" : ""}><summary><b>${esc(g)}</b> · ${ts.length}</summary>
      ${ts.map((t) => `<div class="card place"><div class="row" style="justify-content:space-between"><h3>${esc(t.town)}</h3><span class="muted small">${places.filter((p) => p.town === t.town).length} ${L("tempat", "places")} · 🧒 ${places.filter((p) => p.town === t.town && p.kids).length}</span></div>
        <div class="muted small">${esc(t.state || "")}</div>
        <div class="row" style="margin-top:6px"><button class="btn small" data-go="kids" data-town="${esc(t.town)}">🎢 ${L("Anak-anak", "Kids")}</button><button class="btn small ghost" data-go="plan" data-town="${esc(t.town)}">🛺 Plan</button><button class="btn small ghost" data-go="guide" data-town="${esc(t.town)}">📚</button><button class="btn small ghost" data-go="eat" data-town="${esc(t.town)}">🍛</button></div></div>`).join("")}</details>`).join("")}
    <p class="foot"><a href="#help">❓ ${L("Bantuan", "Help")}</a> · <a href="/travel/">🇹🇭 ${L("Ke Thailand?", "Going to Thailand?")}</a> · <a href="/travel/id/">🇮🇩 ${L("Ke Indonesia?", "Going to Indonesia?")}</a> · <a href="/travel/#legal">${L("Privasi & Terma", "Privacy & Terms")}</a></p>`;
  $$("[data-go]", el).forEach((b) => b.onclick = () => { state.town = b.dataset.town; store.set("town", state.town); location.hash = b.dataset.go; });
};
views.kids = async (el) => {
  const all = (state.data.places || []).filter((p) => p.town === state.town && p.kids && !p.food), t = curTown(), U = NBN_UI;
  const F = [["all", L("Semua", "All"), null], ["fun", L("Taman tema", "Theme parks"), ["theme_park", "family"]], ["nature", L("Alam", "Nature"), ["nature"]], ["museum", L("Muzium", "Museums"), ["museum"]], ["beach", L("Pantai", "Beach"), ["beach", "island"]], ["more", L("Lain-lain", "Others"), ["attraction", "mall", "shopping", "market", "mosque"]]];
  const has = F.filter((f) => !f[2] || all.some((p) => f[2].includes(p.category))), k = store.get("kidf", "all"), f = has.find((x) => x[0] === k) || has[0];
  const ps = all.filter((p) => !f[2] || f[2].includes(p.category));
  el.innerHTML = `<h1>${L("Untuk anak-anak", "For the kids")}</h1>${townPicker()}
    ${has.length > 2 ? `<div class="pills">${has.map((x) => `<button class="pill ${x === f ? "on" : ""}" data-kf="${x[0]}">${x[1]}</button>`).join("")}</div>` : ""}
    ${ps.length ? `<div class="card">${ps.map((p) => U.row({ i: "smile", t: esc(p.name), s: esc([p.area_address, p.price].filter(Boolean).join(" · ")), body: `<p>${esc(L(p.note_ms, p.note_en))}</p>${p.hours ? `<p>${esc(p.hours)}</p>` : ""}<a class="gl" target="_blank" rel="noopener" href="${p.lat ? `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}` : mapsUrl(p.name + " " + p.town)}">${L("Peta & rating Google", "Map & Google rating")} ›</a>` })).join("")}</div>` : `<p class="muted">${L("Belum ada — lihat Panduan.", "None yet — see Guide.")}</p>`}
    <a class="hl" href="#plan">${U.icon("cup", 22)}<div><b>${L("Jom cuti sekolah!", "School holidays!")}</b><small>${t.school_holiday_tips ? esc(T(t.school_holiday_tips)) : L("Plan trip AI ikut umur anak dan bajet", "AI trip plan by kids' age and budget")}</small></div></a>
    <h2>${L("Tempah", "Book")}</h2><div class="bks">${DEALS()}</div>`;
  $$("[data-kf]", el).forEach((b) => b.onclick = () => { store.set("kidf", b.dataset.kf); views.kids(el); });
  bindTown(el, views.kids);
};
views.plan = async (el) => {
  const t = curTown();
  el.innerHTML = `<h1>🛺 ${L("Plan trip AI", "AI trip planner")}</h1>
    <div class="card frame"><p class="small">${L("Pilih satu atau beberapa destinasi (road trip), AI susun ikut hari, anak-anak & bajet.", "Pick one or several destinations (road trip); the AI plans by day, kids & budget.")}</p><div id="planBox"></div></div>
    ${t.lat ? (() => { const p = prayerTimes(new Date(), t.lat, t.lng, 8); return `<div class="card pt">${NBN_PRAY.html(L, L("Waktu solat anggaran", "Approx. prayer times"), t.town, p, 8)}<p class="small muted">${L("Rujuk e-Solat JAKIM untuk waktu rasmi.", "Check JAKIM e-Solat for official times.")}</p></div>`; })() : ""}
    <div id="saved"></div>`;
  planForm($("#planBox", el));
  if (state.plan) { const b = document.createElement("div"); $("#saved", el).appendChild(b); renderPlan(b); }
};
function planForm(box) {
  const sel = store.get("route", [state.town]);
  const opts = GROUPS().map(([g, ts]) => `<optgroup label="${esc(g)}">${ts.map((t) => `<option>${esc(t.town)}</option>`).join("")}</optgroup>`).join("");
  box.innerHTML = `<label>${L("Destinasi (ikut turutan)", "Destinations (in order)")}</label><div id="route">${sel.map((s, i) => `<div class="row" style="gap:6px;margin-bottom:6px"><select data-ri="${i}">${opts.replace(`<option>${esc(s)}</option>`, `<option selected>${esc(s)}</option>`)}</select>${i ? `<button class="btn small ghost" data-del="${i}">✕</button>` : ""}</div>`).join("")}</div>
    ${sel.length < 6 ? `<button class="btn small ghost" id="addTown">➕ ${L("Tambah destinasi (road trip)", "Add a stop (road trip)")}</button>` : ""}
    <label>${L("Berapa hari?", "How many days?")}</label><select id="pd">${Array.from({ length: 14 }, (_, i) => i + 1).map((d) => `<option ${d === Math.max(3, sel.length * 2) ? "selected" : ""}>${d}</option>`).join("")}</select>
    <label>${L("Bertolak dari", "Starting from")}</label><input id="pf" value="${esc(store.get("from", "Kuala Lumpur"))}">
    <label>${L("Berapa orang", "People")}</label>${NBN_PLANEDIT.peopleSelect(L, "pp", store.get("people", ""))}
    <label>${L("Bajet (RM)", "Budget (RM)")}</label><input id="pb" inputmode="numeric" placeholder="2000">
    <label>${L("Kenderaan", "Transport")}</label><select id="pm"><option value="car">🚗 ${L("Kereta sendiri", "Own car")}</option><option value="public">🚆 ${L("ETS / bas", "ETS / bus")}</option><option value="flight">✈ ${L("Kapal terbang", "Flight")}</option></select>
    <label>${L("Nak buat apa?", "What do you want?")}</label><input id="pw" placeholder="${L("Cth: taman tema, pantai, makan best. (Tulis 'bukan halal OK' jika tiada masalah)", "E.g. theme parks, beach, good food. (Write 'non-halal OK' if fine)")}">
    ${window.NBN_FX && NBN_FX.myhotel ? NBN_FX.myhotel.formHtml(FX()) : ""}
    <button class="btn" id="pgo">✨ ${L("Buat plan", "Make plan")}</button>${!state.me && window.NBN_CONV ? NBN_CONV.freeHint() : ""}<p class="small muted">${L("1 plan percuma (≤3 hari). Lebih: Pas Trip RM5.92 / 7 hari.", "1 free plan (≤3 days). More: Trip Pass RM5.92 / 7 days.")}</p>`;
  const read = () => $$("[data-ri]", box).map((s) => s.value);
  $$("[data-ri]", box).forEach((s) => s.onchange = () => store.set("route", read()));
  $$("[data-del]", box).forEach((b) => b.onclick = () => { const r = read(); r.splice(+b.dataset.del, 1); store.set("route", r); planForm(box); });
  const add = $("#addTown", box); if (add) add.onclick = () => { const r = read(); r.push(r[r.length - 1]); store.set("route", r); planForm(box); };
  if (window.NBN_FX && NBN_FX.myhotel) NBN_FX.myhotel.bind(box, FX());
  $("#pgo", box).onclick = async () => {
    // Visitors: 1 free AI plan (≤3 days) without an account; after that, sign up (shared/convert.js + travel-ai).
    if (!state.me && !(window.NBN_CONV && NBN_CONV.canTryFree())) return askLogin(() => $("#pgo", box).click(), "free_used");
    if (!state.me && +$("#pd", box).value > 3) return askLogin(() => $("#pgo", box).click(), "days");
    const towns = read(); store.set("route", towns); store.set("from", $("#pf", box).value); store.set("people", $("#pp", box).value);
    const body = { town: towns[0], towns, days: +$("#pd", box).value, people: $("#pp", box).value, budget: $("#pb", box).value, prefs: `Starting from ${$("#pf", box).value}. ${$("#pw", box).value}${window.NBN_LOCALTR ? NBN_LOCALTR.text() : ""}`, mode: $("#pm", box).value, lang: state.lang, country: "MY", hotel: window.NBN_FX && NBN_FX.myhotel ? NBN_FX.myhotel.get() : null };
    const out = document.createElement("div"); box.after(out); out.innerHTML = `<p class="muted nbn-wait"><span class="nbn-spin" aria-hidden="true"></span>${L("AI sedang susun trip anda… (±20 saat)", "AI is planning your trip… (~20 s)")}</p>`; out.scrollIntoView({ behavior: "smooth" });
    try { const r = await api("/api/plan", body); state.plan = r.plan; store.set("plan", r.plan); renderPlan(out); if (r.anon && window.NBN_CONV) NBN_CONV.afterFreePlan(out, askLogin); } catch (e) { out.innerHTML = ""; handleErr(e); }
  };
}
function renderPlan(box) {
  const p = state.plan; const places = state.data.places || []; const PE = window.NBN_PLANEDIT;
  box.innerHTML = `<div class="card frame"><h3>${esc(p.title || "")}</h3>${(p.towns || []).length > 1 ? `<p class="small">🚗 ${p.towns.map(esc).join(" → ")}</p>` : ""}${p.budget_note ? `<p class="small">💵 ${esc(p.budget_note)}</p>` : ""}
    ${(p.days || []).map((d, di) => `<h4>${L("Hari", "Day")} ${d.day}: ${esc(d.title || "")}</h4><ul class="small">${(d.items || []).map((i, ii, arr) => { const pl = i.place_id ? places.find((x) => x.id === i.place_id) : null;
      return `<li>${PE.transportLine(i)}<div class="row" style="flex-wrap:nowrap;align-items:flex-start"><div style="flex:1"><b>${esc(i.time || "")}</b> ${esc(i.title || "")}${i.note ? ` — <span class="muted">${esc(i.note)}</span>` : ""}<br>${pl ? PE.gmapsLink(L, pl.name, pl.town, pl.lat, pl.lng) : PE.gmapsLink(L, i.title, d.town || p.town || (p.towns || [])[0] || state.town)}</div>${PE.itemTools(L, di, ii, arr.length)}</div></li>`; }).join("")}</ul>${PE.dayAdd(L, di)}`).join("")}
    <div class="row" style="margin-top:8px">${PE.addDay(L)}${p.edited ? `<span class="small muted">✎ ${L("Diubah sendiri — disimpan dalam telefon ini", "Edited by you — saved on this phone")}</span>` : ""}</div>
    ${(p.tips || []).length ? `<p class="small"><b>💡</b> ${p.tips.map(esc).join(" · ")}</p>` : ""}
    <div class="row"><button class="btn small ghost" id="shareP">📤 ${L("Kongsi WhatsApp", "Share on WhatsApp")}</button></div>
    <p class="small muted">${L("AI boleh silap — semak waktu buka, harga & cuaca.", "AI can be wrong — check opening hours, prices & weather.")}</p></div><h2>${L("Tempah", "Book")}</h2><div class="bks">${DEALS()}</div>`;
  $("#shareP", box).onclick = () => { const txt = `${p.title}\n` + (p.days || []).map((d) => `Hari ${d.day}: ${d.title}\n` + (d.items || []).map((i) => `• ${i.time || ""} ${i.title}`).join("\n")).join("\n\n") + `\n\nPlan percuma: ngambelini.com/travel/my`; window.open("https://wa.me/?text=" + encodeURIComponent(txt), "_blank"); };
  PE.bind(box, FX(), () => state.plan, (np) => { state.plan = np; store.set("plan", np); renderPlan(box); });
  if (p && p.id) fxAfterPlan(box.firstElementChild || box, p);
}
views.eat = async (el) => {
  const HAL1 = nbnHal(); let sec = store.get("eatsec", "halal"); if (HAL1 && sec === "nonhalal") sec = "halal";
  const ps = (state.data.places || []).filter((p) => p.town === state.town);
  const isHalal = (p) => ["certified", "muslim-owned", "local"].includes(p.halal_status);
  const food = ps.filter((p) => p.food && (sec === "halal" ? isHalal(p) : !isHalal(p)));
  const pray = ps.filter((p) => p.category === "mosque");
  let shops = []; try { shops = await api("/api/merchant/listings?town=" + encodeURIComponent(state.town)) || []; } catch (e) {}
  let ct = {}; try { if (window.NBN_SB && shops.length) { const r = await window.NBN_SB.rpc("travel_shop_contacts", { p_town: state.town }); (r.data || []).forEach((x) => ct[x.id] = x); } } catch (e) {}
  shops = shops.map((m) => ({ ...m, ...(ct[m.id] || {}) })).filter((m) => sec === "pray" ? false : sec === "halal" ? m.halal !== false : m.halal === false);
  el.innerHTML = `<h1>🍛 ${L("Makan & Solat", "Eat & Pray")}</h1>${townPicker()}
    <div class="seg">${[["halal", "☪ Halal"], ["nonhalal", L("Bukan halal", "Non-halal")], ["pray", "🕌 " + L("Masjid", "Mosques")]].filter(([k]) => !(HAL1 && k === "nonhalal")).map(([k, v]) => `<button class="${k === sec ? "on" : ""}" data-sec="${k}">${v}</button>`).join("")}</div>
    <div class="row" style="margin:4px 0"><button type="button" class="btn small ghost nbn-halsw" aria-pressed="${HAL1 ? "true" : "false"}" style="min-height:44px">☪ ${L("Halal sahaja", "Halal only")}: <b>${HAL1 ? L("HIDUP", "ON") : L("MATI", "OFF")}</b></button></div>
    ${sec === "pray" ? (pray.map(placeCard).join("") || `<p class="muted">${L("Cari 'masjid' di Google Maps.", "Search 'masjid' on Google Maps.")}</p>`) : `
    ${sec === "halal" ? `<div class="banner small">${L("Cari logo halal JAKIM. 'Milik Muslim' tidak sama dengan sijil halal.", "Look for the JAKIM halal logo. 'Muslim-run' isn't the same as certified.")}</div>` : `<div class="banner small">${L("Untuk pelancong bukan Muslim. Termasuk kedai yang status halalnya belum pasti (⚠).", "For non-Muslim travellers. Includes places whose halal status isn't confirmed (⚠).")}</div>`}
    ${shops.length ? `<h3>🏪 ${L("Kedai berdaftar", "Listed shops")}</h3>${shops.map(shopCard).join("")}` : ""}
    <h3>🍽 ${sec === "halal" ? L("Makan halal", "Halal food") : L("Makan bukan halal", "Non-halal food")} (${food.length})</h3>${food.map(placeCard).join("") || `<p class="muted">—</p>`}`}
    <div class="row"><a class="btn ghost" href="../merchant.html">🏪 ${L("Pemilik kedai? Daftar percuma", "Shop owner? List free")}</a></div>`;
  bindTown(el, views.eat);
  $$("[data-sec]", el).forEach((b) => b.onclick = () => { store.set("eatsec", b.dataset.sec); views.eat(el); });
  { const hs = el.querySelector(".nbn-halsw"); if (hs) hs.onclick = () => { nbnHalSet(!nbnHal()); views.eat(el); }; }
};
function guideTabs(el, secs) { // Figma guide: one section at a time
  const key = store.get("gtab", secs[0][0]), on = secs.some((s) => s[0] === key) ? key : secs[0][0];
  const show = (k) => { $$("[data-gt]", el).forEach((b) => { b.classList.toggle("on", b.dataset.gt === k); b.setAttribute("aria-selected", b.dataset.gt === k); }); $$("[data-gs]", el).forEach((b) => (b.hidden = b.dataset.gs !== k)); };
  el.insertAdjacentHTML("beforeend", `<div class="gt" role="tablist">${secs.map(([k, n]) => `<button role="tab" data-gt="${k}">${n}</button>`).join("")}</div>${secs.map(([k, , h]) => `<div data-gs="${k}" hidden>${h}</div>`).join("")}`);
  $$("[data-gt]", el).forEach((b) => b.onclick = () => { store.set("gtab", b.dataset.gt); show(b.dataset.gt); }); show(on);
}
views.guide = async (el) => {
  const t = curTown();
  const ps = (state.data.places || []).filter((p) => p.town === state.town && !p.food && p.category !== "mosque");
  const hs = ((await load("hotels")) || []).filter((h) => h.town === state.town);
  el.innerHTML = `<h1>${L("Panduan Malaysia", "Malaysia Guide")}</h1>${townPicker()}`;
  const map = (q) => `<a class="small" target="_blank" rel="noopener" href="${mapsUrl(q)}">${L("Peta & rating Google", "Map & Google rating")}</a>`;
  guideTabs(el, [["go", L("Tempat menarik", "Things to do"), ps.map(placeCard).join("") || `<p class="muted">—</p>`],
    ["way", L("Cara ke sana", "Getting there"), (t.how_to_get ? `<div class="card"><h3>${L("Cara ke sana", "Getting there")}</h3><p class="small">${esc(T(t.how_to_get))}</p></div>` : "") + (t.school_holiday_tips ? `<div class="card"><h3>${L("Tip cuti sekolah", "School holiday tips")}</h3><p class="small">${esc(T(t.school_holiday_tips))}</p></div>` : "") || `<p class="muted">—</p>`],
    ["hotel", "Hotel", hs.map((h) => `<div class="card small"><b>${esc(h.name)}</b> · ${esc(h.area)}<br>${esc(L(h.note_ms, h.note_en))}<br>${map(h.name + " " + h.town)}</div>`).join("") || `<p class="muted">—</p>`],
    ["book", L("Tempah", "Book"), `<div class="bks">${DEALS()}</div>`]]);
  bindTown(el, views.guide);
};
views.road = async (el) => {
  const d = await load("rr"), hw = (d && d.highways) || [], U = NBN_UI;
  const has = { surau: "Surau", food_court: "Food court", toilet: L("Tandas", "Toilet"), petrol: "Petrol", ev: L("Pengecas EV", "EV charger"), playground: L("Taman permainan", "Playground") };
  const dir = (s) => /^both/.test(s) ? L("Dua-dua arah", "Both directions") : /^north/.test(s) ? L("Arah utara", "Northbound") : /^south/.test(s) ? L("Arah selatan", "Southbound") : /^east/.test(s) ? L("Arah timur", "Eastbound") : /^west/.test(s) ? L("Arah barat", "Westbound") : "";
  el.innerHTML = `<h1>${L("Jalan raya & R&R", "Highways & R&R")}</h1>
    <div class="card"><h3>${L("Tip cuti sekolah", "School holiday tips")}</h3><p class="small muted">${L("Gerak sebelum 6 pagi atau selepas 9 malam. Semak PLUSTrafik & Waze.", "Leave before 6am or after 9pm. Check PLUS traffic & Waze.")}</p><a class="gl" href="tel:1800880000">${L("Bantuan PLUS", "PLUS help")} 1800-88-0000</a></div>
    <h2>${L("Lebuhraya & hentian", "Highways & stops")}</h2>
    ${hw.map((h, i) => `<div class="card">${U.row({ t: esc(h.name), s: (h.stops || []).length + " R&R", open: i === 0, body: (h.stops || []).map((x) => `<div class="rr"><b>${esc(x.name)}</b><small>${[dir(x.direction || "")].concat((x.has || []).map((k) => has[k])).filter(Boolean).join(" · ")}</small><p>${esc(L(x.note_ms, x.note_en))}</p><a class="gl" target="_blank" rel="noopener" href="${mapsUrl(x.name)}">${L("Peta", "Map")} ›</a></div>`).join("") })}</div>`).join("") || `<p class="muted">${L("Akan datang.", "Coming soon.")}</p>`}`;
};
// Cuti & acara (Figma 192:394 / 192:678): KL photo header, month calendar with a dot on days that have something, filters, event cards. 3 Dec 2026
let calDay = "";
views.cal = async (el) => {
  const d = await load("calendar"); const today = new Date().toISOString().slice(0, 10); const f = store.get("calk", "all");
  const KN = { school: L("Cuti sekolah", "School holiday"), public: L("Cuti umum", "Public holiday"), festival: "Festival", event: L("Acara", "Event") };
  const all = ((d && d.events) || []).filter((x) => (x.to || x.from) >= today && (f === "all" || x.kind === f)).sort((a, b) => a.from.localeCompare(b.from));
  let ym = store.get("calm", ""); if (!/^\d{4}-\d{2}$/.test(ym) || ym < today.slice(0, 7)) ym = today.slice(0, 7);
  const [Y, M] = ym.split("-").map(Number);
  const pad = (n) => String(n).padStart(2, "0"), dstr = (dd) => `${Y}-${pad(M)}-${pad(dd)}`;
  const on = (x, s) => x.from <= s && (x.to || x.from) >= s;
  const ev = calDay ? all.filter((x) => on(x, calDay)) : all;
  const fd = (s) => new Date(s + "T00:00:00").toLocaleDateString(LOCALE[state.lang] || "en-GB", { day: "numeric", month: "short", year: "numeric" });
  const mname = new Date(Y, M - 1, 1).toLocaleDateString(LOCALE[state.lang] || "en-GB", { month: "long", year: "numeric" });
  const first = (new Date(Y, M - 1, 1).getDay() + 6) % 7, n = new Date(Y, M, 0).getDate();
  const wd = state.lang === "ms" ? ["Is", "Se", "Ra", "Kh", "Ju", "Sa", "Ah"] : ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
  let cells = ""; for (let k = 0; k < first; k++) cells += `<span></span>`;
  for (let dd = 1; dd <= n; dd++) {
    const s = dstr(dd), has = all.some((x) => on(x, s)), past = s < today;
    cells += `<button type="button" class="calx-d${has ? " has" : ""}${s === calDay ? " on" : ""}${s === today ? " today" : ""}" data-day="${s}"${past ? " disabled" : ""} aria-label="${esc(fd(s))}${has ? " · " + L("ada cuti/acara", "has holidays/events") : ""}">${dd}</button>`;
  }
  const canPrev = ym > today.slice(0, 7);
  const SV = (p) => `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>`;
  el.innerHTML = `<div class="calx-hero" style="background-image:linear-gradient(180deg,rgba(9,18,36,.15),rgba(9,18,36,.55)),url(../img/explore/kl.jpg)"><h1>${L("Cuti & acara", "Holidays & events")}</h1></div>
    <div class="calx-card"><div class="calx-nav"><button type="button" data-m="-1" aria-label="${L("Bulan lepas", "Previous month")}"${canPrev ? "" : " disabled"}>${SV("m15 6-6 6 6 6")}</button><b>${esc(mname)}</b><button type="button" data-m="1" aria-label="${L("Bulan depan", "Next month")}">${SV("m9 6 6 6-6 6")}</button></div>
      <div class="calx-g">${wd.map((w) => `<i>${w}</i>`).join("")}${cells}</div></div>
    <div class="calx-pills">${[["all", L("Semua", "All")], ["school", L("Cuti sekolah", "School")], ["public", L("Cuti umum", "Public")], ["festival", "Festival"], ["event", L("Acara", "Events")]].map(([k, v]) => `<button class="calx-pill ${k === f ? "on" : ""}" data-k="${k}">${v}</button>`).join("")}</div>
    <div class="calx-h"><b>${calDay ? esc(fd(calDay)) : L("Semua tarikh", "All dates")}</b>${calDay ? `<button type="button" class="calx-all" data-all="1">${L("Semua tarikh", "All dates")}</button>` : ""}</div>
    <div class="calx-list">${ev.map((x) => `<article class="calx-ev"><small>${esc(KN[x.kind] || L("Acara", "Event"))}</small><b>${esc(L(x.name_ms, x.name_en))}</b><span class="calx-dt">${fd(x.from)}${x.to && x.to !== x.from ? " – " + fd(x.to) : ""}</span>${x.state ? `<span class="calx-st">${esc(x.state)}</span>` : ""}${L(x.impact_ms, x.impact_en) ? `<p>${esc(L(x.impact_ms, x.impact_en))}</p>` : ""}</article>`).join("") || `<p class="muted">${L("Tiada cuti atau acara pada tarikh ini.", "No holidays or events on this date.")}</p>`}</div>`;
  $$("[data-k]", el).forEach((b) => b.onclick = () => { store.set("calk", b.dataset.k); views.cal(el); });
  $$("[data-m]", el).forEach((b) => b.onclick = () => { const t = new Date(Y, M - 1 + +b.dataset.m, 1); store.set("calm", `${t.getFullYear()}-${pad(t.getMonth() + 1)}`); calDay = ""; views.cal(el); });
  $$("[data-day]", el).forEach((b) => b.onclick = () => { calDay = calDay === b.dataset.day ? "" : b.dataset.day; views.cal(el); const h = $(".calx-h", el); if (calDay && h) h.scrollIntoView({ behavior: "smooth", block: "start" }); });
  const a = $("[data-all]", el); if (a) a.onclick = () => { calDay = ""; views.cal(el); };
};
views.deals = async (el) => {
  el.innerHTML = NBN_UI.dealHead(L("Tempah", "Book"), L("Pilih destinasi", "Choose destination"), townPicker()) + `<div class="bks">${DEALS()}</div><p class="small muted">${L("Harga dan bayaran di laman rakan kongsi.", "Prices and payment are on the partner's site.")}</p>`;
  bindTown(el, views.deals);
};
views.help = async (el) => {
  el.innerHTML = `<h1>🤖 ${L("Tanya AI", "Ask the AI")}</h1>
    <div class="card"><textarea id="hq" placeholder="${L("Cth: Tempat best untuk anak 5 tahun di Melaka? Redang buka Disember?", "E.g. Best places for a 5-year-old in Melaka? Is Redang open in December?")}"></textarea><button class="btn" id="hgo">${L("Tanya", "Ask")}</button><div id="hout"></div></div>
    <div class="card"><h3>🆘 ${L("Kecemasan", "Emergency")}</h3><div class="list"><a class="item" href="tel:999"><b style="font-size:20px;min-width:52px">999</b><span>${L("Polis / Ambulans", "Police / Ambulance")}</span></a><a class="item" href="tel:994"><b style="font-size:20px;min-width:52px">994</b><span>${L("Bomba", "Fire")}</span></a><a class="item" href="tel:1800880000"><b style="font-size:16px;min-width:52px">PLUS</b><span>1800-88-0000 · ${L("bantuan lebuh raya", "highway help")}</span></a></div></div>
    <div class="card"><h3>✉️ ${L("Emel kami", "Email us")}</h3><a class="btn ghost" href="mailto:hello@ngambelini.com?subject=NBN%20Travel%20Malaysia">hello@ngambelini.com</a><p class="small muted">${L("Tempahan dibuat di laman rakan kongsi — perubahan/bayaran balik melalui mereka.", "Bookings are on the partner's site — changes/refunds go through them.")}</p></div>
    <p class="small"><a href="/travel/#legal">${L("Privasi & Terma", "Privacy & Terms")}</a></p>`;
  $("#hgo", el).onclick = async () => {
    const text = $("#hq", el).value.trim(), box = $("#hout", el); if (!text) return; if (!state.me) return askLogin();
    box.innerHTML = `<div class="nbn-load" role="status"><img src="/icons/icon-192.png" alt="NBN" width="56" height="56"><b>Loading</b><i></i></div>`;
    try { const r = await api("/api/help", { text, lang: state.lang, country: "MY" }); const o = r.result || {}; box.innerHTML = `<div class="card"><p>${esc(o.answer || "")}</p>${fxSpeak(o.answer || "")}<p class="small muted">${L("AI boleh silap.", "AI can be wrong.")}</p></div>`; } catch (e) { box.innerHTML = ""; handleErr(e); }
  };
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
  const [cfg, towns] = await Promise.all([api("/api/config").catch(() => ({})), load("towns"), load("places")]);
  state.cfg = cfg; if (!(towns || []).find((t) => t.town === state.town) && (towns || []).length) state.town = towns[0].town;
  try { const r = await fetch("../data/i18n.json"); if (r.ok) state.i18n = await r.json(); } catch (e) {}
  if (!state.i18n && !["ms", "en"].includes(state.lang)) state.lang = "en";
  fxInit(); await refreshMe(); route();
})();
