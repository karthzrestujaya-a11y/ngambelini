// NBN Travel Indonesia (lite) — simple, AI-first. Shares login, Trip Pass and AI with NBN Travel Thailand.
"use strict";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = { get: (k, d) => { try { const v = localStorage.getItem("nbni_" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem("nbni_" + k, JSON.stringify(v)); } catch (e) {} } };
const state = { lang: store.get("lang", "ms"), town: store.get("town", "Batam"), me: null, cfg: null, data: {}, plan: store.get("plan", null) };
const L = (ms, en) => (state.lang === "en" ? en : ms);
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
  if (e.status === 401) return askLogin();
  if (e.status === 402) return showPassOffer(e.data && e.data.reason);
  if (e.status === 429) return toast(L("Had hari ini dicapai. Emel hello@ngambelini.com.", "Today's limit reached. Email hello@ngambelini.com."));
  toast(e.message === "ai_busy" ? L("AI sibuk. Cuba lagi sebentar.", "AI is busy. Try again shortly.") : L("Ralat. Cuba lagi.", "Error. Try again."));
}
async function refreshMe() { try { state.me = await api("/api/me"); } catch (e) { state.me = null; } $("#meBtn").textContent = state.me ? "👤 " + state.me.name.split(" ")[0] : L("Log masuk", "Log in"); }
function askLogin() {
  modal(`<h2>${L("Log masuk", "Log in")}</h2><p>${L("Guna akaun NBN anda (Google). Percuma. Selepas log masuk, anda kembali ke sini.", "Use your NBN account (Google). Free. You come back here after logging in.")}</p>
    <button class="btn" id="gLogin">G&nbsp; ${L("Log masuk dengan Google", "Log in with Google")}</button>
    <p class="small muted">${L("Dengan log masuk, anda setuju dengan", "By logging in you agree to the")} <a href="/travel/#legal">${L("Notis Privasi & Terma", "Privacy Notice & Terms")}</a>.</p>`, (m) => {
    $("#gLogin", m).onclick = async () => { try { localStorage.setItem("nbn_return", "/travel/id/" + (location.hash || "#home")); } catch (e) {}
      const { error } = await window.NBN_SB.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + "/" } }); if (error) toast(error.message); };
  });
}
function showPassOffer(reason) {
  const c = state.cfg.pass; const price = c.launch_promo_active ? c.launch_price : c.normal_price;
  const why = { days: L("Plan lebih 3 hari perlukan Pas Trip.", "Plans longer than 3 days need the Trip Pass."), plans: L("Plan percuma anda sudah digunakan.", "Your free plan is used.") }[reason] || "";
  modal(`<h2>🎫 ${esc(L(c.name_ms, c.name_en))}</h2><p>${esc(why)}</p>
    <div class="card frame"><p style="font-size:28px;margin:0"><b>RM${price.toFixed(2)}</b></p><p class="muted">${L("Sah 7 hari · Thailand & Indonesia", "Valid 7 days · Thailand & Indonesia")}</p>
    <ul><li>${L("Plan AI sehingga 7 hari", "AI plans up to 7 days")}</li><li>${L("Lebih banyak soalan & imbasan AI", "More AI questions & scans")}</li></ul>
    <button class="btn" id="buyPass">${L("Beli Pas", "Buy Pass")}</button></div>
    <p class="small muted">${L("Pautan tempahan hotel, tiket & eSIM sentiasa percuma.", "Hotel, ticket & eSIM booking links are always free.")}</p>`, (m) => { $("#buyPass", m).onclick = checkout; });
}
async function checkout() {
  if (!state.me) return askLogin();
  try { const r = await api("/api/checkout", { product: "pass" }); if (r.url) { location.href = r.url; return; } toast(L("Ralat bayaran.", "Payment error.")); } catch (e) { handleErr(e); }
}

// ---------- shared bits ----------
const DEALS = () => {
  const p = (state.cfg && state.cfg.partners) || {};
  const list = [["traveloka", "🏨", "Traveloka", L("Hotel, tiket kapal terbang, aktiviti", "Hotels, flights, activities")], ["tiketcom", "🚆", "Tiket.com", L("Hotel, kereta api (Whoosh), tarikan", "Hotels, trains (Whoosh), attractions")],
    ["klook", "🎟", "Klook", L("Tiket tarikan & tour", "Attraction tickets & tours")]];
  if (state.town === "Batam") list.push(["easybook", "⛴", "EasyBook", L("Feri JB ↔ Batam", "Ferry JB ↔ Batam")]);
  const extra = { tiketcom: "https://invl.app/clob6ci" };
  return list.map(([k, ic, name, sub]) => { const url = extra[k] || (p[k] && p[k].url); return url ? `<a class="item" target="_blank" rel="noopener sponsored" href="${esc(url)}"><span style="font-size:22px">${ic}</span><div style="flex:1"><b>${name}</b><div class="small muted">${esc(sub)}</div></div>›</a>` : ""; }).join("");
};
function townPicker() { return `<label class="small muted">📍 ${L("Bandar", "Town")}</label><select id="townSel">${(state.data.towns || []).map((t) => `<option ${t.town === state.town ? "selected" : ""}>${esc(t.town)}</option>`).join("")}</select>`; }
function bindTown(el, re) { const s = $("#townSel", el); if (s) s.onchange = () => { state.town = s.value; store.set("town", state.town); re(el); }; }
const halalBadge = (h) => h === "muslim-owned" ? `<span class="badge b-cert">✔ ${L("Milik Muslim", "Muslim-run")}</span>` : h === "unknown" ? `<span class="badge b-check">⚠ ${L("Tanya status halal", "Ask about halal")}</span>` : "";
function placeCard(p) {
  return `<div class="card place"><h3>${esc(p.name)}</h3>${p.food ? `<div>${halalBadge(p.halal_status)}</div>` : ""}<div class="meta">${esc(p.area_address)}</div><p class="small">${esc(L(p.note_ms, p.note_en))}</p>
    <a class="small" target="_blank" rel="noopener" href="${mapsUrl(p.name + " " + p.town)}">🗺 ${L("Peta", "Map")}</a></div>`;
}

// ---------- views ----------
const views = {};
views.home = async (el) => {
  const c = await load("country"); const t = state.data.towns.find((x) => x.town === state.town) || state.data.towns[0];
  el.innerHTML = `<div class="card frame"><h1 style="margin:0 0 4px">🇮🇩 ${L("Trip Indonesia tanpa stres", "Stress-free Indonesia trip")}</h1>
      <p class="muted" style="margin:0">${L("Tanya AI kami apa saja — visa, feri, makanan halal, scam, bajet.", "Ask our AI anything — visa, ferry, halal food, scams, budget.")}</p>
      <textarea id="q" placeholder="${L("Cth: Saya nak ke Batam hujung minggu ni dengan keluarga, apa perlu buat?", "E.g. Going to Batam this weekend with family, what do I need?")}"></textarea>
      <button class="btn" id="ask">🤖 ${L("Tanya AI", "Ask AI")}</button><div id="ans"></div></div>
    <div class="card">${townPicker()}<button class="btn ghost" id="planBtn" style="margin-top:8px">📅 ${L("Rancang trip saya dengan AI", "Plan my trip with AI")}</button>
      <p class="small muted">${L("Percuma: 1 plan sehingga 3 hari.", "Free: 1 plan up to 3 days.")}</p><div id="planBox"></div></div>
    <div class="card"><h3>✅ ${L("Sebelum pergi", "Before you go")}</h3><ul class="small">${c.entry.slice(0, 2).map((e) => `<li>${esc(T(e))}</li>`).join("")}${state.town === "Bali" ? `<li>${esc(T(c.entry[3]))}</li>` : ""}</ul>
      <p class="small"><b>${L("Cara ke", "Getting to")} ${esc(t.town)}:</b> ${esc(T(t.how_to_get))}</p></div>
    <h3>🛒 ${L("Tempah (percuma, harga ikut laman rakan)", "Book (free, partner prices)")}</h3><div class="list">${DEALS()}</div>
    <p class="small muted" style="margin-top:12px">${L("Ke Thailand?", "Going to Thailand?")} <a href="/travel/">🇹🇭 NBN Travel Thailand</a></p>`;
  bindTown(el, views.home);
  $("#ask", el).onclick = () => askAI($("#q", el).value.trim(), $("#ans", el));
  $("#planBtn", el).onclick = () => planForm($("#planBox", el));
  if (state.plan && state.plan.town === state.town) renderPlan($("#planBox", el));
};
async function askAI(text, box) {
  if (!text) return; if (!state.me) return askLogin();
  box.innerHTML = `<p class="muted">⏳ ${L("AI sedang fikir…", "AI is thinking…")}</p>`;
  try { const r = await api("/api/help", { text, lang: state.lang, country: "ID" }); const o = r.result || {};
    box.innerHTML = `<div class="card"><p>${esc(o.answer || "")}</p>${o.email_needed ? `<a class="btn small" href="mailto:hello@ngambelini.com?subject=NBN%20Travel%20Indonesia&body=${encodeURIComponent(text)}">✉️ ${L("Emel kami", "Email us")}</a>` : ""}<p class="small muted">${L("AI boleh silap — semak perkara penting.", "AI can be wrong — check important details.")}</p></div>`;
  } catch (e) { box.innerHTML = ""; handleErr(e); }
}
function planForm(box) {
  if (!state.me) return askLogin();
  box.innerHTML = `<label>${L("Berapa hari?", "How many days?")}</label><select id="pd">${[1, 2, 3, 4, 5, 6, 7].map((d) => `<option ${d === 3 ? "selected" : ""}>${d}</option>`).join("")}</select>
    <label>${L("Siapa ikut?", "Who's going?")}</label><input id="pp" placeholder="${L("Cth: 2 dewasa, 2 anak", "E.g. 2 adults, 2 kids")}">
    <label>${L("Bajet (RM)", "Budget (RM)")}</label><input id="pb" inputmode="numeric" placeholder="1500">
    <label>${L("Nak buat apa?", "What do you want?")}</label><input id="pw" placeholder="${L("Cth: makanan laut, beli-belah, santai", "E.g. seafood, shopping, relax")}">
    <button class="btn" id="pgo">✨ ${L("Buat plan", "Make plan")}</button>`;
  $("#pgo", box).onclick = async () => {
    const body = { town: state.town, days: +$("#pd", box).value, people: $("#pp", box).value, budget: $("#pb", box).value, prefs: $("#pw", box).value, mode: "", lang: state.lang, country: "ID" };
    box.innerHTML = `<p class="muted">⏳ ${L("AI sedang susun trip anda…", "AI is planning your trip…")}</p>`;
    try { const r = await api("/api/plan", body); state.plan = r.plan; store.set("plan", r.plan); renderPlan(box); } catch (e) { box.innerHTML = ""; handleErr(e); }
  };
}
function renderPlan(box) {
  const p = state.plan; const places = state.data.places || [];
  box.innerHTML = `<div class="card frame"><h3>${esc(p.title || "")}</h3>${p.budget_note ? `<p class="small">💵 ${esc(p.budget_note)}</p>` : ""}
    ${(p.days || []).map((d) => `<h4>${L("Hari", "Day")} ${d.day}: ${esc(d.title || "")}</h4><ul class="small">${(d.items || []).map((i) => { const pl = places.find((x) => x.id === i.place_id); return `<li><b>${esc(i.time || "")}</b> ${esc(i.title || "")}${i.note ? ` — <span class="muted">${esc(i.note)}</span>` : ""}${pl ? ` · <a target="_blank" rel="noopener" href="${mapsUrl(pl.name + " " + pl.town)}">🗺</a>` : ""}</li>`; }).join("")}</ul>`).join("")}
    ${(p.tips || []).length ? `<p class="small"><b>💡</b> ${p.tips.map(esc).join(" · ")}</p>` : ""}<p class="small muted">${L("AI boleh silap — semak waktu buka & harga.", "AI can be wrong — check opening hours & prices.")}</p></div>`;
}
views.eat = async (el) => {
  const ps = state.data.places.filter((p) => p.town === state.town);
  const food = ps.filter((p) => p.food); const pray = ps.filter((p) => p.category === "mosque");
  const c = await load("country");
  el.innerHTML = `<h1>🍛 ${L("Makan & Solat", "Eat & Pray")}</h1>${townPicker()}
    <div class="banner small">${esc(T(c.money[3]))}</div>
    <h3>🍽 ${L("Makan", "Food")}</h3>${food.map(placeCard).join("") || `<p class="muted">—</p>`}
    <h3>🕌 ${L("Masjid", "Mosques")}</h3>${pray.map(placeCard).join("") || `<p class="muted">${L("Cari 'masjid' di Google Maps berhampiran anda.", "Search 'masjid' on Google Maps near you.")}</p>`}`;
  bindTown(el, views.eat);
};
views.entry = async (el) => {
  const c = await load("country");
  el.innerHTML = `<h1>🛂 ${L("Masuk Indonesia", "Entering Indonesia")}</h1>
    <div class="card"><ol>${c.entry.map((e) => `<li>${esc(T(e))}</li>`).join("")}</ol></div>
    <div class="card"><h3>⛴ ${L("Feri ke Batam", "Ferry to Batam")}</h3><ul class="small">${c.ferry.map((e) => `<li>${esc(T(e))}</li>`).join("")}</ul></div>
    <p class="small muted">${L("Disemak", "Checked")}: ${esc(c.last_checked)} · ${L("Peraturan boleh berubah — semak laman rasmi.", "Rules can change — check official sites.")}</p>`;
};
views.safe = async (el) => {
  const c = await load("country"); const rate = c.fx_rm_idr;
  el.innerHTML = `<h1>🛡️ ${L("Selamat", "Safety")}</h1>
    <div class="card frame"><h3>🆘 ${L("Kecemasan", "Emergency")}</h3><div class="list">${c.emergency.map((e) => `<a class="item" href="tel:${e.tel}"><b style="font-size:20px;min-width:52px">${e.tel}</b><span>${esc(T(e, "name"))}</span></a>`).join("")}</div><p class="small muted">${esc(T(c.emergency_note))}</p></div>
    <div class="card"><h3>🇲🇾 ${L("Kedutaan & Konsulat Malaysia", "Malaysian Embassy & Consulates")}</h3>${c.embassy.map((e) => `<p class="small"><b>${esc(T(e, "name"))}</b><br>${esc(e.address)}<br><a href="tel:${e.tel.replace(/\s/g, "")}">📞 ${esc(e.tel)}</a>${e.tel_emergency ? ` · <a href="tel:${e.tel_emergency.replace(/\s/g, "")}">🚨 ${L("Kecemasan luar waktu", "After-hours emergency")}: ${esc(e.tel_emergency)}</a>` : ""}</p>`).join("")}</div>
    <div class="card"><h3>💱 RM ↔ Rupiah</h3><div class="row"><input id="rm" inputmode="decimal" placeholder="RM"><input id="idr" inputmode="numeric" placeholder="Rp"></div><ul class="small">${c.money.slice(0, 3).map((e) => `<li>${esc(T(e))}</li>`).join("")}</ul></div>
    <div class="card"><h3>🚨 ${L("Elak scam", "Avoid scams")}</h3><ul class="small">${c.scams.map((e) => `<li>${esc(T(e))}</li>`).join("")}</ul></div>`;
  $("#rm", el).oninput = (e) => ($("#idr", el).value = e.target.value ? Math.round(parseFloat(e.target.value) * rate).toLocaleString("id-ID") : "");
  $("#idr", el).oninput = (e) => { const v = parseFloat(String(e.target.value).replace(/\D/g, "")); $("#rm", el).value = v ? (v / rate).toFixed(2) : ""; };
};
views.guide = async (el) => {
  const ps = state.data.places.filter((p) => p.town === state.town && !p.food && p.category !== "mosque");
  const hs = ((await load("hotels")) || []).filter((h) => h.town === state.town);
  el.innerHTML = `<h1>📖 ${L("Panduan", "Guide")}</h1>${townPicker()}
    <h3>📸 ${L("Tempat menarik & beli-belah", "Things to do & shopping")}</h3>${ps.map(placeCard).join("") || `<p class="muted">—</p>`}
    <h3>🏨 ${L("Hotel", "Hotels")}</h3>${hs.map((h) => `<div class="card small"><b>${esc(h.name)}</b> · ${esc(h.area)}<br>${esc(L(h.note_ms, h.note_en))}</div>`).join("") || `<p class="small muted">${L("Cari hotel di Traveloka / Tiket.com di bawah.", "Find hotels on Traveloka / Tiket.com below.")}</p>`}
    <div class="list">${DEALS()}</div>`;
  bindTown(el, views.guide);
};
views.help = async (el) => {
  el.innerHTML = `<h1>❓ ${L("Bantuan", "Help")}</h1>
    <div class="card"><h3>🤖 ${L("Tanya AI kami", "Ask our AI")}</h3><textarea id="hq"></textarea><button class="btn" id="hgo">${L("Tanya", "Ask")}</button><div id="hout"></div></div>
    <div class="card"><h3>✉️ ${L("Emel kami", "Email us")}</h3><a class="btn ghost" href="mailto:hello@ngambelini.com?subject=NBN%20Travel%20Indonesia">hello@ngambelini.com</a><p class="small muted">${L("Balasan dalam 2 hari bekerja. Tiada talian telefon.", "Reply within 2 working days. No phone line.")}</p></div>
    <div class="card small"><b>${L("Masalah tempahan hotel/tiket?", "Booking problem?")}</b><p>${L("Tempahan dibuat di laman rakan kongsi (Traveloka, Tiket.com, Klook). Hubungi khidmat pelanggan mereka — hanya mereka boleh ubah atau pulangkan wang.", "Bookings are made on the partner's site (Traveloka, Tiket.com, Klook). Contact their customer service — only they can change or refund it.")}</p></div>
    <p class="small"><a href="/travel/#legal">${L("Privasi & Terma", "Privacy & Terms")}</a></p>`;
  $("#hgo", el).onclick = () => askAI($("#hq", el).value.trim(), $("#hout", el));
};

async function route() {
  const name = (location.hash || "#home").slice(1); const v = views[name] || views.home; const el = $("#view");
  $$(".tabs a").forEach((a) => a.classList.toggle("on", a.dataset.tab === name));
  $$("[data-ms]").forEach((n) => (n.textContent = L(n.dataset.ms, n.dataset.en)));
  $("#langBtn").textContent = state.lang === "ms" ? "EN" : "BM"; document.documentElement.lang = state.lang;
  el.innerHTML = `<p class="muted">⏳</p>`;
  try { await v(el); } catch (e) { console.error(e); el.innerHTML = `<p>${L("Ralat memuatkan. Muat semula.", "Load error. Refresh.")}</p>`; }
  window.scrollTo(0, 0);
}
$("#langBtn").onclick = () => { state.lang = state.lang === "ms" ? "en" : "ms"; store.set("lang", state.lang); refreshMe(); route(); };
$("#meBtn").onclick = () => (state.me ? toast(L("Anda sudah log masuk.", "You're logged in.")) : askLogin());
window.addEventListener("hashchange", route);
(async function init() {
  const [cfg, towns, places] = await Promise.all([api("/api/config").catch(() => ({})), load("towns"), load("places")]);
  state.cfg = cfg; if (!towns.find((t) => t.town === state.town)) state.town = towns[0].town;
  await refreshMe(); route();
})();
