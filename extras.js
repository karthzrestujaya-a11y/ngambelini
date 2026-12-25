// NBN preview (21 Oct 2026): "Rezeki kita, kita kongsi" layout. Loaded only by /preview/index.html.
(function(){
const L = window.NBN_LANGS || {};
const add = (lang, o) => { L[lang] = Object.assign(L[lang] || {}, o); };
add('en', { tabCats:'Categories', guideS:'Guide', guideN:'How to use NBN', soonN:'Coming soon', soonS:'New features and shops' });
add('ms', { tabCats:'Kategori', guideS:'Panduan', guideN:'Cara guna NBN', soonN:'Akan datang', soonS:'Ciri dan kedai baharu' });
add('zh', { tabCats:'分类', guideS:'指南', guideN:'如何使用 NBN', soonN:'即将推出', soonS:'新功能和商店' });
add('ta', { tabCats:'வகைகள்', guideS:'வழிகாட்டி', guideN:'NBN பயன்படுத்தும் முறை', soonN:'விரைவில்', soonS:'புதிய அம்சங்கள், கடைகள்' });
add('en', { yourSavings:'Ganjaran keluarga NBN', ttlItem:'Item', ttlBand:'⚖️ Compare per unit', ttlJoin:'Log in',
  bandBtn:'⚖️ Compare size / shop (price per unit)', bandAdd:'➕ Another size or shop? Add a link to compare',
  bandSub:'Paste 2–3 Shopee links, then type each price and size.', bandLink:'Shopee link (optional)', bandPrice:'Price (RM)', bandSize:'Size',
  bandMore:'➕ Add link 3', bandBest:'Best value', bandBuy:'👉 Buy link {n}', bandSave:'Save {a} per {u}', bandNeed:'Fill in price and size for at least 2 links.',
  bandBuyBtn:'Buy on Shopee through NBN', cbAvail:'✅ Rewards available for this item', howCb:'❓ How rewards work',
  tabCash:'💸 Rewards', tabAjak:'🤝 Invite friends', ajakT:'🤝 Invite friends, share the rezeki', ajakSub:'RM5 goes into your coin box when your friend makes their first order (min RM30). Take it out once you reach RM5.',
  ajakPh:'Friend\'s phone: 01x-xxxxxxx', ajakSend:'📲 Send invite on WhatsApp', ajakPick:'or choose a friend in WhatsApp', ajakToday:'Today: {n}/5', ajakJoined:'Joined: {n}', ajakReward:'Coin box: {a}',
  ajakLogin:'Log in to get your invite link', ajakMax:'You have sent 5 invites today. Try again tomorrow 🙏', ajakHowT:'How it works',
  ajakH1:'Send an invite to a friend', ajakH2:'Your friend signs up and buys for the first time (min RM30)', ajakH3:'When Shopee confirms the order, RM5 goes into your coin box (paid out from RM5)',
  ajakMsg:'Hi! I use *NBN – Ngam Beli Ni* 🛒\nShop on Shopee as usual, but get *rewards*. Free!\n👉 {link}\nRezeki kita, kita kongsi 🤝', smallNote:'Pilot. Prices checked by hand. We share part of our commission with you.' });
add('ms', { yourSavings:'Ganjaran keluarga NBN', ttlItem:'Barang', ttlBand:'⚖️ Banding harga seunit', ttlJoin:'Log masuk',
  bandBtn:'⚖️ Banding saiz / kedai (harga seunit)', bandAdd:'➕ Ada saiz / kedai lain? Tambah link untuk banding',
  bandSub:'Tampal 2–3 link Shopee, kemudian taip harga dan saiz.', bandLink:'Link Shopee (pilihan)', bandPrice:'Harga (RM)', bandSize:'Saiz',
  bandMore:'➕ Tambah link ke-3', bandBest:'Paling jimat', bandBuy:'👉 Beli link {n}', bandSave:'Jimat {a} se{u}', bandNeed:'Isi harga dan saiz untuk sekurang-kurangnya 2 link.',
  bandBuyBtn:'Beli di Shopee melalui NBN', cbAvail:'✅ Ganjaran tersedia untuk barang ini', howCb:'❓ Macam mana ganjaran berfungsi',
  tabCash:'💸 Ganjaran', tabAjak:'🤝 Ajak kawan', ajakT:'🤝 Ajak kawan, kongsi rezeki', ajakSub:'RM5 masuk Tabung Syiling bila kawan anda buat pesanan pertama (min RM30). Keluarkan bila cukup RM5.',
  ajakPh:'No. telefon kawan: 01x-xxxxxxx', ajakSend:'📲 Hantar jemputan di WhatsApp', ajakPick:'atau pilih kawan dalam WhatsApp', ajakToday:'Hari ini: {n}/5', ajakJoined:'Berjaya: {n}', ajakReward:'Tabung Syiling: {a}',
  ajakLogin:'Log masuk untuk dapat link jemputan anda', ajakMax:'Anda dah hantar 5 jemputan hari ini. Cuba esok 🙏', ajakHowT:'Macam mana ia berfungsi',
  ajakH1:'Hantar jemputan kepada kawan', ajakH2:'Kawan daftar & beli kali pertama (min RM30)', ajakH3:'Bila Shopee sahkan pesanan, RM5 masuk Tabung Syiling anda (boleh keluarkan bila cukup RM5)',
  ajakMsg:'Hi! Aku guna *NBN – Ngam Beli Ni* 🛒\nBeli kat Shopee macam biasa, tapi dapat *ganjaran*. Percuma!\n👉 {link}\nRezeki kita, kita kongsi 🤝', smallNote:'Pilot. Harga disemak dengan tangan. Kami kongsi sebahagian komisen dengan anda.' });
['ta','zh'].forEach(l => add(l, { yourSavings:'Ganjaran keluarga NBN' }));

const $ = id => document.getElementById(id);
const tt = (k, v) => t(k, v);
const mk = (tag, cls, html) => { const e = document.createElement(tag); if(cls) e.className = cls; if(html != null) e.innerHTML = html; return e; };
const lsG = k => { try{ return localStorage.getItem(k); }catch(e){ return null; } };
const lsS = (k, v) => { try{ v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); }catch(e){} };

// ---- Referral code from invite link (?ajak=CODE) ----
try{ const a = new URLSearchParams(location.search).get('ajak'); if(a && /^[a-z0-9]{6,12}$/i.test(a)) lsS('nbn-ajak', a.toLowerCase()); }catch(e){}
/* 25 Dec 2026 friend reward v2: a random device id (no personal data) so admin can spot duplicate accounts */
function nbnDevice(){ let d = lsG('nbn-dev'); if(!d){ d = Math.random().toString(36).slice(2,12) + Date.now().toString(36); lsS('nbn-dev', d); } return d; }
window.nbnDevice = nbnDevice;
async function noteSignal(){ if(!sb || !USER) return; const k = 'nbn-sig-' + new Date().toISOString().slice(0,10); if(lsG(k)) return; lsS(k, '1'); try{ await sb.rpc('note_signal', { p_device: nbnDevice() }); }catch(e){} }
async function claimReferral(){
  const code = lsG('nbn-ajak'); if(!code || !sb || !USER) return;
  try{ await sb.rpc('set_referrer', { p_code: code, p_device: nbnDevice() }); }catch(e){}
  lsS('nbn-ajak', null);
}

// ---- Page titles in the slim header ----
const oldShow = window.show;
window.show = function(view){
  oldShow(view);
  const T = { compare: 'ttlItem', join: 'ttlJoin', banding: 'ttlBand' };
  if(view === 'banding'){ ['join','home','results','compare','wallet','me','admin','privacy'].forEach(v => { const e = $(v); if(e) e.hidden = true; }); const b = $('banding'); b.hidden = false; b.style.display = 'flex'; document.body.classList.remove('on-home'); }
  else if($('banding')) $('banding').hidden = true;
  if(T[view]){ $('pageTitle').textContent = tt(T[view]); document.body.classList.add('has-title'); }
  if(USER && lsG('nbn-ajak')) claimReferral();
  if(USER) noteSignal();
};

// ---- Home: Banding button under the savings card ----
const bb = mk('button', 'bandbtn', `<span data-t="bandBtn">${tt('bandBtn')}</span><span>›</span>`); bb.type = 'button';
bb.onclick = () => openBanding();
$('miniSave').after(bb);

// ---- Item page: cash back badge + "add link to compare" ----
const oldOpen = window.openCompare;
window.openCompare = function(it){
  oldOpen(it);
  const c = $('compare');
  c.querySelectorAll('.note.warn, .soon, .note.bad').forEach(e => e.remove());
  const fines = c.querySelectorAll('p.fine'); if(fines.length) fines[fines.length - 1].textContent = tt('smallNote');
  c.querySelectorAll('#offers .offer a.btn.Shopee').forEach(a => { a.before(mk('div', 'cbbadge', tt('cbAvail'))); });
  const ad = mk('button', 'bandadd', tt('bandAdd')); ad.type = 'button';
  const s = [...it.offers].sort((a,b)=>perUnit(a)-perUnit(b))[0];
  ad.onclick = () => openBanding({ link: s && s.url ? s.url : '', price: s ? s.price : '', size: s && s.qty ? s.qty : '', unit: it.unit || 'kg', name: it.name + ' ' + it.size });
  $('offers').after(ad);
};

// ---- Banding page ----
const sec = mk('section', 'view', ''); sec.id = 'banding'; sec.hidden = true; sec.style.cssText = 'flex-direction:column;gap:12px';
document.querySelector('#compare').after(sec);
const UNITS = { g:['kg',0.001], kg:['kg',1], ml:['L',0.001], l:['L',1], pcs:['pc',1] };
function sizeFrom(txt){ const m = String(txt||'').toLowerCase().match(/(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l|liter|litre|pcs|pc|biji|keping)\b/); if(!m) return null;
  let u = m[2]; if(/^(liter|litre)$/.test(u)) u='l'; if(/^(pc|biji|keping)$/.test(u)) u='pcs'; return { size: parseFloat(m[1].replace(',','.')), unit: u }; }
function row(i, d){
  d = d || {};
  const r = mk('div', 'bandrow', `<b>Link ${i}${d.name ? ' · ' + d.name.slice(0,40) : ''}</b>
    <input class="bl" type="url" placeholder="${tt('bandLink')}" value="${d.link || ''}">
    <div class="bandnums"><input class="bp" type="number" inputmode="decimal" step="0.01" placeholder="${tt('bandPrice')}" value="${d.price || ''}">
    <input class="bs" type="number" inputmode="decimal" step="0.01" placeholder="${tt('bandSize')}" value="${d.size || ''}">
    <select class="bu"><option value="g">g</option><option value="kg">kg</option><option value="ml">ml</option><option value="l">L</option><option value="pcs">pcs</option></select></div>
    <div class="bandres"></div>`);
  if(d.unit) r.querySelector('.bu').value = String(d.unit).toLowerCase() === 'l' ? 'l' : String(d.unit).toLowerCase();
  r.querySelector('.bl').addEventListener('change', e => { const n = (typeof nameFromLink === 'function') ? nameFromLink(e.target.value) : ''; const z = sizeFrom(n); if(z){ r.querySelector('.bs').value = z.size; r.querySelector('.bu').value = z.unit; } if(n){ r.querySelector('b').textContent = 'Link ' + i + ' · ' + n.slice(0,40); } calc(); });
  r.querySelectorAll('input,select').forEach(x => x.addEventListener('input', calc));
  return r;
}
function calc(){
  const rows = [...sec.querySelectorAll('.bandrow')]; const out = $('bandOut'); out.innerHTML = '';
  const vals = rows.map((r,i) => { const p = parseFloat(r.querySelector('.bp').value), s = parseFloat(r.querySelector('.bs').value), u = r.querySelector('.bu').value;
    r.classList.remove('win'); const res = r.querySelector('.bandres'); res.textContent = '';
    if(!(p > 0 && s > 0)) return null; const [lab, f] = UNITS[u]; const per = p / (s * f); res.textContent = 'RM' + per.toFixed(2) + ' / ' + lab; return { i: i+1, per, lab, r, link: r.querySelector('.bl').value.trim() }; }).filter(Boolean);
  if(vals.length < 2){ out.appendChild(mk('p','fine', tt('bandNeed'))); return; }
  const labs = new Set(vals.map(v => v.lab)); if(labs.size > 1){ out.appendChild(mk('p','fine','⚠️ g/kg, ml/L, pcs: pilih unit yang sama untuk semua link.')); return; }
  vals.sort((a,b) => a.per - b.per); const w = vals[0], n2 = vals[1];
  w.r.classList.add('win'); w.r.querySelector('.bandres').innerHTML += ` <span class="badge" style="background:var(--gold);color:#0A2A66">${tt('bandBest')}</span>`;
  out.appendChild(mk('div', 'verdict', `<b>${tt('bandBuy',{n:w.i})}</b><span class="num">${tt('bandSave',{a:'RM'+(n2.per-w.per).toFixed(2), u:w.lab})}</span>`));
  const a = mk('a', 'btn Shopee primary', tt('bandBuyBtn')); a.target = '_blank'; a.rel = 'noopener';
  a.href = /shopee|shope\.ee|shp\.ee/i.test(w.link) ? shopeeAff(w.link) : shopeeAff('https://shopee.com.my/');
  a.addEventListener('click', () => { try{ track('buy', 'banding link ' + w.i); }catch(e){} if(sb && !USER) toast(GUEST_TOAST[LANG]||GUEST_TOAST.en); });
  out.appendChild(mk('div','cbbadge', tt('cbAvail'))); out.appendChild(a);
}
window.openBanding = function(pre){
  sec.innerHTML = `<button class="back" type="button" data-go="home">${t('back')}</button><p class="muted" style="margin:0">${tt('bandSub')}</p><div id="bandRows" style="display:flex;flex-direction:column;gap:10px"></div>`;
  const R = sec.querySelector('#bandRows'); R.appendChild(row(1, pre)); R.appendChild(row(2));
  const more = mk('button', 'bandadd', tt('bandMore')); more.type = 'button'; more.onclick = () => { R.appendChild(row(3)); more.remove(); calc(); };
  sec.appendChild(more); const out = mk('div', null, ''); out.id = 'bandOut'; out.style.cssText = 'display:flex;flex-direction:column;gap:10px'; sec.appendChild(out);
  show('banding'); calc(); try{ track('compare', 'banding'); }catch(e){}
};

// ---- Earnings: "how rewards work" collapsed, + Ajak kawan tab ----
const steps = document.querySelector('#wallet .note.warn');
const how = mk('button', 'howrow', `<span>${tt('howCb')}</span><span>›</span>`); how.type = 'button';
steps.before(how); steps.style.display = 'none'; how.onclick = () => { steps.style.display = steps.style.display === 'none' ? '' : 'none'; };
const seg = $('wSeg'); const wa = mk('button', null, tt('tabAjak')); wa.type = 'button'; wa.id = 'wsAjak'; seg.appendChild(wa);
$('wsCash').textContent = tt('tabCash');
const aj = mk('div', 'ajak', ''); aj.id = 'ajakBox'; aj.hidden = true; seg.after(aj);
function ajTab(on){
  $('wsCash').classList.toggle('on', !on); wa.classList.toggle('on', on); aj.hidden = !on;
  const sv = document.querySelector('#wallet .savings'); if(sv) sv.hidden = on; how.hidden = on; if(on) steps.style.display = 'none';
  if(on) loadAjak();
}
wa.onclick = () => ajTab(true); $('wsCash').addEventListener('click', () => ajTab(false));
const dayKey = () => 'nbn-ajak-' + new Date().toISOString().slice(0,10);
async function loadAjak(){
  const sent = Number(lsG(dayKey()) || 0);
  if(!sb || !USER){ aj.innerHTML = `<b class="ajt">${tt('ajakT')}</b><p class="fine" style="margin:0">${tt('ajakSub')}</p><button type="button" class="btn-wide" id="ajLogin">${tt('ajakLogin')}</button>`; $('ajLogin').onclick = () => goLogin(); return; }
  let r = null; try{ ({ data: r } = await sb.rpc('my_referrals')); }catch(e){}
  const code = r && r.code ? r.code : USER.id.replace(/-/g,'').slice(0,10);
  const link = 'https://ngambelini.com/?ajak=' + code;
  aj.innerHTML = `<b class="ajt">${tt('ajakT')}</b><p class="fine" style="margin:0">${tt('ajakSub')}</p>
    <input id="ajPhone" type="tel" inputmode="tel" placeholder="${tt('ajakPh')}">
    <button type="button" class="wabtn" id="ajSend">${tt('ajakSend')}</button>
    <button type="button" class="link" id="ajPick" style="align-self:center;font-weight:700">${tt('ajakPick')}</button>
    <div class="ajstats"><span>${tt('ajakToday',{n:sent})}</span><span>${tt('ajakJoined',{n:r ? r.joined : 0})}</span><span>${tt('ajakReward',{a:'RM'+Number(r ? (r.ready_rm!=null ? Number(r.ready_rm)+Number(r.paid_rm||0) : r.reward_rm) : 0).toFixed(2)})}</span></div>
    <div class="note warn"><b>${tt('ajakHowT')}</b><ol style="margin:6px 0 0;padding-left:18px"><li>${tt('ajakH1')}</li><li>${tt('ajakH2')}</li><li>${tt('ajakH3')}</li></ol></div>`;
  const msg = encodeURIComponent(tt('ajakMsg', { link }));
  const go = num => { const n = Number(lsG(dayKey()) || 0); if(n >= 5){ toast(tt('ajakMax')); return; } lsS(dayKey(), String(n + 1)); try{ track('join', 'invite_sent'); }catch(e){} window.open('https://wa.me/' + (num || '') + '?text=' + msg, '_blank'); setTimeout(loadAjak, 800); };
  $('ajSend').onclick = () => { let p = ($('ajPhone').value || '').replace(/\D/g,''); if(p.startsWith('0')) p = '6' + p; if(p.length < 10){ $('ajPhone').focus(); return; } go(p); };
  $('ajPick').onclick = () => go('');
}
// Snap & Earn stays switched off in this layout
const ss = $('wsSnap'); if(ss){ ss.style.display = 'none'; }
const sc = $('snapCard'); if(sc){ sc.style.display = 'none'; }
window.loadSnap = function(){};

// ---- Paste any Shopee link -> item page with Buy through NBN (21 Oct 2026) ----
add('en', { pasteBtn:'📋 Paste Shopee link', pasteHelp:'Tap and hold the box, then tap Paste.', linkTitle:'Your Shopee item', linkSub:'Buy on Shopee as usual. Same price, same seller.',
  gateT:'Log in to get your rewards', gateS:'Takes 1 minute. No password, just a code to your email.', gateLogin:'Log in', gateSkip:'Continue without rewards', ttlLink:'Item', notShopee:'Please paste a Shopee link.' });
add('ms', { pasteBtn:'📋 Tampal link Shopee', pasteHelp:'Tekan lama dalam kotak, kemudian tekan Paste.', linkTitle:'Barang Shopee anda', linkSub:'Beli di Shopee macam biasa. Harga sama, kedai sama.',
  gateT:'Log masuk untuk dapat ganjaran', gateS:'1 minit sahaja. Tiada kata laluan, hanya kod ke emel anda.', gateLogin:'Log masuk', gateSkip:'Teruskan tanpa ganjaran', ttlLink:'Barang', notShopee:'Sila tampal link Shopee.' });

const lp = mk('section', 'view', ''); lp.id = 'linkpage'; lp.hidden = true; lp.style.cssText = 'flex-direction:column;gap:12px';
sec.after(lp);
const gate = mk('div', '', ''); gate.id = 'nbnGate';
gate.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);display:none;align-items:flex-end;justify-content:center;z-index:999';
gate.innerHTML = `<div style="background:#fff;border-radius:20px 20px 0 0;padding:20px 18px 26px;width:100%;max-width:520px;display:flex;flex-direction:column;gap:10px">
  <b style="font-size:17px;color:#0A2A66" id="gT"></b><p class="fine" style="margin:0" id="gS"></p>
  <button type="button" class="btn-wide" id="gLogin"></button>
  <button type="button" class="link" id="gSkip" style="align-self:center;font-weight:700;padding:6px"></button></div>`;
document.body.appendChild(gate);
gate.addEventListener('click', e => { if(e.target === gate) gate.style.display = 'none'; });

let CUR = null;   // { url, name, href }
async function resolveLink(url){
  if(!(sb && USER)) return null;
  try{ const { data } = await sb.functions.invoke('resolve-link', { body: { link: url } }); return data || null; }catch(e){ return null; }
}
function buyHref(){ return shopeeAff(CUR.full || CUR.url); }
function openLinkPage(url){
  const name = (typeof nameFromLink === 'function' ? nameFromLink(url) : '') || '';
  CUR = { url, name, full: /^(https?:\/\/)?(s\.|my\.shp\.ee|shp\.ee|shope\.ee)/i.test(url) ? '' : url };
  lp.innerHTML = `<button class="back" type="button" data-go="home">${t('back')}</button>
    <div class="bandrow" style="gap:6px"><span style="font-size:30px">🛍️</span><b style="font-size:16px" id="lpName">${name || tt('linkTitle')}</b>
    <span class="fine" style="word-break:break-all">${url.replace(/^https?:\/\//,'').slice(0,60)}</span></div>
    <p class="muted" style="margin:0">${tt('linkSub')}</p>
    <div class="cbbadge">${tt('cbAvail')}</div>
    <a class="btn Shopee primary" id="lpBuy" target="_blank" rel="noopener">${tt('bandBuyBtn')}</a>
    <button type="button" class="bandadd" id="lpAdd">${tt('bandAdd')}</button>
    <p class="fine" style="margin:0">${tt('smallNote')}</p>`;
  const buy = lp.querySelector('#lpBuy'); buy.href = buyHref();
  buy.addEventListener('click', e => {
    if(sb && !USER){ e.preventDefault(); openGate(); return; }
    buy.href = buyHref();
    try{ track('buy', 'link ' + (CUR.name || CUR.url).slice(0,80)); }catch(_){}
    if(sb && USER){ sb.from('clicks').insert({ user_id: USER.id, platform: 'shopee', search_term: (CUR.name || CUR.url).slice(0,120), saving_rm: 0 }).then(()=>{}); }
    lsS('nbn-pending', null);
  });
  lp.querySelector('#lpAdd').onclick = () => openBanding({ link: url, name: CUR.name });
  show('linkpage'); try{ track('compare', 'link'); }catch(e){}
  resolveLink(url).then(d => { if(!d || CUR.url !== url) return; if(d.resolved) CUR.full = d.resolved; if(d.name){ CUR.name = d.name; const n = $('lpName'); if(n) n.textContent = d.name; } buy.href = buyHref(); });
}
function openGate(){
  $('gT').textContent = tt('gateT'); $('gS').textContent = tt('gateS'); $('gLogin').textContent = tt('gateLogin'); $('gSkip').textContent = tt('gateSkip');
  gate.style.display = 'flex';
  $('gLogin').onclick = () => { gate.style.display = 'none'; lsS('nbn-pending', CUR.url); goLogin(); };
  $('gSkip').onclick = () => { gate.style.display = 'none'; try{ track('buy', 'link guest'); }catch(e){} lsS('nbn-pending', null); openShopee(CUR.full || CUR.url); };
}
window.searchLink = async function(link){
  const m = String(link).match(/https?:\/\/\S+/i) || String(link).match(/\b(?:s\.shopee\.com\.my|shopee\.com\.my|my\.shp\.ee|shp\.ee|shope\.ee)\/\S*/i);
  if(!m) return false;
  let url = m[0]; if(!/^https?:/i.test(url)) url = 'https://' + url;
  let host = ''; try{ host = new URL(url).hostname; }catch(e){ return false; }
  if(!/shopee\.com\.my|shope\.ee|shp\.ee/i.test(host)){ toast(tt('notShopee')); return true; }
  $('q').value = ''; $('q').blur(); openLinkPage(url); return true;
};
// also catch links typed/pasted without https://
const oldSearch = window.search;
window.search = function(term, done){ if(!done && /(shopee\.com\.my|shp\.ee|shope\.ee)\//i.test(term || '')){ window.searchLink(term); return; } return oldSearch(term, done); };

// Paste button under the box (iPhone shows its own "Allow Paste" prompt: that's normal)
const pb = mk('button', 'bandbtn', `<span>${tt('pasteBtn')}</span><span>›</span>`); pb.type = 'button';
pb.style.cssText = 'margin-top:8px;justify-content:center;gap:8px;background:#1E4A8A;color:#fff;border-color:#1E4A8A';
pb.onclick = async () => {
  try{ const txt = await navigator.clipboard.readText(); if(txt && await window.searchLink(txt)) return; toast(tt('notShopee')); }
  catch(e){ $('q').focus(); toast(tt('pasteHelp')); }
};
$('searchForm').after(pb);

// views: page title + link page visibility; reopen the pasted link after login
const show2 = window.show;
window.show = function(view){
  if(view === 'linkpage'){ show2('home'); ['join','home','results','compare','wallet','me','admin','privacy','banding'].forEach(v => { const e = $(v); if(e) e.hidden = true; });
    lp.hidden = false; lp.style.display = 'flex'; document.body.classList.remove('on-home'); $('pageTitle').textContent = tt('ttlLink'); document.body.classList.add('has-title'); window.scrollTo(0,0); return; }
  lp.hidden = true; show2(view);
  if(view === 'home' && USER){ const p = lsG('nbn-pending'); if(p){ lsS('nbn-pending', null); setTimeout(() => openLinkPage(p), 50); } }
};

// ---- 22 Oct: choose language after first log in + new "How to use" video ----
/* 25 Dec 2026: the v4 video still says the old 'cash back' words, so 'How to use' now shows the new picture guide (same as the PDF) until a new video is made */
add('en', { howBtn:'📖 How to use NBN (picture guide)', howT:'How to use NBN', pickT:'Choose your language' });
add('ms', { howBtn:'📖 Cara guna NBN (panduan bergambar)', howT:'Cara guna NBN', pickT:'Pilih bahasa anda' });
add('ta', { howBtn:'📖 NBN-ஐ எப்படிப் பயன்படுத்துவது (படங்களுடன்)', howT:'NBN-ஐ எப்படிப் பயன்படுத்துவது', pickT:'உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்' });
add('zh', { howBtn:'📖 如何使用 NBN（图文指南）', howT:'如何使用 NBN', pickT:'选择语言' });
const HOWV = 4; // bump when the video files change
const howSrc = () => '/howto/NBN_howto_v' + HOWV + '_' + (['ms','ta','zh'].includes(LANG) ? LANG : 'en') + '.mp4';
// old login-page video (18 Oct) is retired
if($('howto')) $('howto').remove();

function openHow(src, poster, title){
  const guide = typeof src!=='string';
  if(guide){ const g=(['ms','ta','zh'].includes(LANG)?LANG:'en'); title=tt('howT'); src='/howto/guide_'+g+'_'; }
  const o = mk('div', 'nbnHow', `<div class="nbnHowBox"><div class="nbnHowTop"><b>${title}</b><button type="button" aria-label="Close">✕</button></div>
    ${guide ? `<div class="nbnHowG" style="overflow-y:auto;max-height:76vh;display:flex;flex-direction:column;gap:8px;border-radius:12px"><img src="${src}1.webp" alt="" style="width:100%;display:block;border-radius:10px"><img src="${src}2.webp" alt="" style="width:100%;display:block;border-radius:10px"></div>` : `<video controls playsinline autoplay src="${src}" poster="${poster}"></video>`}</div>`);
  o.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(10,30,70,.82);display:flex;align-items:center;justify-content:center;padding:16px';
  const box = o.firstChild; box.style.cssText = 'background:#fff;border-radius:18px;padding:12px;width:100%;max-width:360px;display:flex;flex-direction:column;gap:10px';
  const top = box.firstChild; top.style.cssText = 'display:flex;justify-content:space-between;align-items:center;color:#0A2A66;font-size:16px';
  top.lastChild.style.cssText = 'border:0;background:#F3EED9;border-radius:50%;width:34px;height:34px;font-size:16px;cursor:pointer';
  const v = box.querySelector('video'); if(v) v.style.cssText = 'width:100%;border-radius:12px;background:#0A2A66;aspect-ratio:9/16;max-height:70vh';
  if(guide) box.style.maxWidth = '560px';
  const close = () => { try{ if(v) v.pause(); }catch(e){} o.remove(); };
  top.lastChild.onclick = close; o.onclick = e => { if(e.target === o) close(); };
  document.body.appendChild(o);
}
window.openHow = openHow;
const hb = mk('button', 'bandbtn', `<span data-t="howBtn">${tt('howBtn')}</span><span>›</span>`); hb.type = 'button';
hb.style.marginTop = '10px'; hb.onclick = () => openHow();
bb.after(hb);
// also on the log-in page, under the form
if($('joinForm')){ const hj = hb.cloneNode(true); hj.onclick = () => openHow(); $('joinForm').after(hj);
  const mkI = (label,k,t) => { const b = hb.cloneNode(false); b.type='button'; b.className = hb.className; b.style.marginTop='10px'; b.innerHTML = '<span>'+label+'</span><span>›</span>'; b.onclick = () => openHow('/howto/NBN_pasang_'+k+'.mp4','/howto/poster_pasang_'+k+'.jpg',t); return b; };
  const bi = mkI('▶️ How to install: iPhone','ios','How to install: iPhone'), ba = mkI('▶️ How to install: Android','and','How to install: Android');
  hj.after(bi); bi.after(ba); }

// ---- 22 Oct: "Kedai lain" page (coming soon), split by cash back ----
add('en', { storesBtn:'🏬 Other shops (coming soon)', storesT:'Other shops', storesLive:'Live now', storesCb:'✅ With rewards · coming soon', storesNo:'❌ No rewards · price check only · coming soon',
  storesNote:'Today NBN works with Shopee only. Other shops will be added step by step. Rewards depend on each shop\'s rules.', storesActive:'Rewards · active', storesSoon:'Coming soon' });
add('ms', { storesBtn:'🏬 Kedai lain (akan datang)', storesT:'Kedai lain', storesLive:'Aktif sekarang', storesCb:'✅ Ada ganjaran · akan datang', storesNo:'❌ Tiada ganjaran · semak harga sahaja · akan datang',
  storesNote:'Buat masa ini NBN guna Shopee sahaja. Kedai lain akan ditambah satu demi satu. Ganjaran ikut peraturan setiap kedai.', storesActive:'Ganjaran · aktif', storesSoon:'Akan datang' });
['ta','zh'].forEach(l => add(l, { storesBtn:'🏬 Other shops (coming soon)', storesT:'Other shops', storesLive:'Live now', storesCb:'✅ With rewards · coming soon', storesNo:'❌ No rewards · price check only · coming soon', storesNote:'Today NBN works with Shopee only. Other shops will be added step by step. Rewards depend on each shop\'s rules.', storesActive:'Rewards · active', storesSoon:'Coming soon' }));
const STORES_CB = [['TikTok Shop','#111111'],["Lotus's",'#00A19B'],['Watsons','#00A3AD'],['Sephora','#111111'],['Zalora','#111111'],['Uniqlo','#E60012'],['H&M','#E50010'],['iHerb','#458500'],['Xiaomi','#FF6900'],['Pets Wonderland','#7A3E9D'],['AliExpress','#E62E04'],['Shein','#111111']];
const STORES_NO = [['Lazada','#0F146D']];
function storeChip(n, c, soon){ return `<div style="display:flex;align-items:center;gap:10px;background:#fff;border:1.5px solid #EDE3C3;border-radius:14px;padding:10px 12px">
  <div style="width:40px;height:40px;border-radius:10px;background:${c};color:#fff;font-weight:900;font-size:16px;display:flex;align-items:center;justify-content:center;flex:none">${n.replace(/[^A-Za-z]/g,'').slice(0,2).toUpperCase()}</div>
  <div style="flex:1;font-weight:800;color:#0A2A66;font-size:15px">${n}</div><div style="font-size:11px;font-weight:700;color:${soon?'#8A7A3D':'#1E4A8A'};background:${soon?'#FFF6D6':'#E6EDFA'};border-radius:8px;padding:3px 7px">${soon?tt('storesSoon'):tt('storesActive')}</div></div>`; }
function openStores(){
  const o = mk('div', '', ''); o.id = 'storesPage';
  o.style.cssText = 'position:fixed;inset:0;z-index:9990;background:#FFFBEF;overflow:auto;padding:16px 16px 40px';
  const grid = a => `<div style="display:grid;gap:8px">${a.map(x=>storeChip(x[0],x[1],true)).join('')}</div>`;
  o.innerHTML = `<div style="max-width:520px;margin:0 auto;display:flex;flex-direction:column;gap:14px">
   <div style="display:flex;align-items:center;gap:10px"><button type="button" id="storesBack" style="border:0;background:#F3EED9;border-radius:50%;width:38px;height:38px;font-size:18px;cursor:pointer">‹</button><h2 style="margin:0;color:#0A2A66">${tt('storesT')}</h2></div>
   <div style="font-weight:800;color:#0A2A66">${tt('storesLive')}</div>${storeChip('Shopee','#EE4D2D',false)}
   <div style="font-weight:800;color:#0A2A66;margin-top:6px">${tt('storesCb')}</div>${grid(STORES_CB)}
   <div style="font-weight:800;color:#8A2B2B;margin-top:6px">${tt('storesNo')}</div>${grid(STORES_NO)}
   <p class="fine" style="margin:6px 0 0;color:#5b665f;font-size:13px">${tt('storesNote')}</p></div>`;
  document.body.appendChild(o); o.querySelector('#storesBack').onclick = () => o.remove();
}
window.openStores = openStores;
const sb2 = mk('button', 'bandbtn', `<span data-t="storesBtn">${tt('storesBtn')}</span><span>›</span>`); sb2.type = 'button';
sb2.style.marginTop = '10px'; sb2.onclick = openStores; hb.after(sb2);
// v3 launch layout: Shopee only, so hide the compare and other-shops buttons (code kept for later)
bb.style.display = 'none'; sb2.style.display = 'none'; hb.style.display = 'none'; /* 30 Oct: video button removed; text Guide tab replaces it */

// ---- 22 Oct: Shop by category (items picked from Shopee affiliate offers, data in /cats.json) ----
add('en', { catT:'Shop by category', catSub:'Popular items with rewards. Tap to buy on Shopee.', catNote:'Prices from Shopee, checked {d}. Price may change: Shopee shows the final price. Rewards are an estimate, paid after Shopee confirms the order.',
  catCb:'💸 Est. rewards ~{a}', catCbNo:'💸 Rewards available', catBuy:'Buy on Shopee', catSold:'{n} sold', catLoad:'Loading…', catErr:'Could not load. Check your internet and try again.',
  c_xtra:'Highest rewards', c_laris:'Best sellers', c_dapur:'Kitchen', c_bayi:'Baby & kids', c_rumah:'Home', c_cantik:'Health & beauty', c_elektrik:'Appliances', c_dobi:'Laundry & cleaning', c_kereta:'Car', c_sekolah:'School', c_raya:'Deepavali' });
add('ms', { catT:'Beli ikut kategori', catSub:'Barang popular yang ada ganjaran. Tekan untuk beli di Shopee.', catNote:'Harga dari Shopee, disemak {d}. Harga boleh berubah: harga akhir ikut Shopee. Ganjaran ialah anggaran, dibayar selepas Shopee sahkan pesanan.',
  catCb:'💸 Anggaran ganjaran ~{a}', catCbNo:'💸 Ada ganjaran', catBuy:'Beli di Shopee', catSold:'{n} terjual', catLoad:'Sedang buka…', catErr:'Tak dapat buka. Semak internet dan cuba lagi.',
  c_xtra:'Ganjaran tinggi', c_laris:'Paling laris', c_dapur:'Dapur', c_bayi:'Bayi & kanak-kanak', c_rumah:'Rumah', c_cantik:'Kesihatan & kecantikan', c_elektrik:'Elektrik', c_dobi:'Dobi & cuci', c_kereta:'Kereta', c_sekolah:'Sekolah', c_raya:'Deepavali' });
['ta','zh'].forEach(l => add(l, Object.assign({}, L.en, L[l] || {}, { yourSavings:'Ganjaran keluarga NBN' })));
const CATS = ['xtra','laris','dapur','bayi','rumah','cantik','elektrik','dobi'];
let CATDATA = null;
const rm = v => 'RM' + (v < 10 ? v.toFixed(2) : v.toFixed(v % 1 ? 2 : 0));
const soldTxt = n => n >= 1000 ? (Math.floor(n/100)/10).toString().replace(/\.0$/,'') + 'k+' : String(n);
async function catData(){ if(CATDATA) return CATDATA; const r = await fetch('/cats.json?v=' + (window.CATV || 1)); CATDATA = await r.json(); return CATDATA; }
function catCard(x, key){
  const cb = x.p * x.cr / 100 * CUSTOMER_SHARE; const cbShow = Math.floor(cb * 10 + 1e-9) / 10;
  const img = 'https://down-my.img.susercontent.com/file/' + x.img + '_tn';
  const disc = x.d > 0 && x.pb > x.p ? `<s style="color:#9aa39d;font-size:12px;margin-left:6px">${rm(x.pb)}</s>` : '';
  return `<div style="display:flex;gap:10px;background:#fff;border:1.5px solid #EDE3C3;border-radius:14px;padding:10px">
    <img src="${img}" alt="" referrerpolicy="no-referrer" style="width:84px;height:84px;border-radius:10px;object-fit:cover;flex:none;background:#F3EED9">
    <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:3px">
      <div style="font-size:13px;font-weight:700;color:#1d2a22;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${x.n.replace(/</g,'&lt;')}</div>
      <div><b style="color:#EE4D2D;font-size:16px">${rm(x.p)}</b>${disc}</div>
      <div style="font-size:11.5px;color:#455374"><svg viewBox="0 0 24 24" width="12" height="12" fill="#E0A400" aria-hidden="true" style="vertical-align:-1.5px"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.500 20.200l1-6.200L3 9.600l6.200-.9z"/></svg> ${x.r.toFixed(1)} · ${tt('catSold',{n:soldTxt(x.sold)})}${x.mall ? ' · <b style="color:#D0011B">Mall</b>' : ''}</div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:2px">
        <span class="cat-cb" style="font-size:12px;font-weight:800;color:#1E4A8A;background:#E6EDFA;border-radius:8px;padding:3px 7px">${cbShow >= 0.1 ? tt('catCb',{a:rm(cbShow)}) : tt('catCbNo')}</span>
        <button type="button" data-cbuy="${x.id}" data-ck="${key}" style="margin-left:auto;border:0;background:#EE4D2D;color:#fff;font-weight:800;font-size:13px;border-radius:10px;padding:8px 10px;cursor:pointer;white-space:nowrap">${tt('catBuy')} ›</button>
      </div></div></div>`;
}
async function openCat(key){
  const o = mk('div', '', ''); o.id = 'catPage';
  o.style.cssText = 'position:fixed;inset:0;z-index:9990;background:#FFFBEF;overflow:auto;padding:16px 16px 40px';
  const head = `<div style="display:flex;align-items:center;gap:10px"><button type="button" id="catBack" style="border:0;background:#F3EED9;border-radius:50%;width:38px;height:38px;font-size:18px;cursor:pointer;flex:none">‹</button><h2 style="margin:0;color:#0A2A66;font-size:20px">${tt('c_' + key)}</h2></div>`;
  o.innerHTML = `<div style="max-width:520px;margin:0 auto;display:flex;flex-direction:column;gap:10px">${head}<p style="margin:0;color:#5b665f">${tt('catLoad')}</p></div>`;
  document.body.appendChild(o); o.querySelector('#catBack').onclick = () => o.remove();
  track('cat_open', key);
  let d; try{ d = await catData(); }catch(e){ o.querySelector('p').textContent = tt('catErr'); return; }
  const items = (d.cats[key] || []);
  o.firstChild.innerHTML = head + items.map(x => catCard(x, key)).join('') + `<p class="fine" style="margin:6px 0 0;color:#5b665f;font-size:12.5px">${tt('catNote',{d:d.date})}</p>`;
  o.querySelector('#catBack').onclick = () => o.remove();
  o.onclick = e => {
    const b = e.target.closest('[data-cbuy]'); if(!b) return;
    const x = items.find(i => i.id === b.dataset.cbuy); if(!x) return;
    track('cat_buy', key + ':' + x.id);
    if(sb && USER) sb.from('clicks').insert({ user_id: USER.id, platform: 'Shopee', search_term: ('cat:' + key + ': ' + x.n).slice(0,120), price_rm: x.p, saving_rm: 0 }).then(()=>{});
    openShopee('https://shopee.com.my/product/' + x.shop + '/' + x.id);
  };
}
window.openCat = openCat;
const catBox = mk('div', '', '');
catBox.style.cssText = 'margin-top:12px;background:#fff;border:1.5px solid #C9A227;border-radius:16px;padding:12px';
function drawCats(){
  const tile = (k, wide) => `<button type="button" data-cat="${k}" style="border:1.5px solid #EDE3C3;background:${wide ? '#FFF6D6' : '#FFFDF6'};border-radius:12px;padding:10px 6px;font-weight:800;font-size:12.5px;color:#0A2A66;cursor:pointer;line-height:1.25;${wide ? 'grid-column:span 3;font-size:14px;text-align:left;padding:11px 12px' : ''}">${tt('c_' + k)}</button>`;
  catBox.innerHTML = `<div style="font-weight:700;color:#142549;font-size:17px">${tt('catT')}</div><div style="font-size:12.5px;color:#5b665f;margin:2px 0 10px">${tt('catSub')}</div>
   <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${tile('xtra',1)}${tile('laris',1)}${CATS.slice(2).map(k => tile(k)).join('')}</div>`;
}
drawCats();
catBox.onclick = e => { const b = e.target.closest('[data-cat]'); if(b) openCat(b.dataset.cat); };
$('miniSave').after(catBox);
const applyLang2 = window.applyLang;
if(typeof applyLang2 === 'function') window.applyLang = function(){ applyLang2.apply(this, arguments); drawCats(); };

function langPicker(){
  if($('langPick')) return;
  const o = mk('div', '', ''); o.id = 'langPick';
  o.style.cssText = 'position:fixed;inset:0;z-index:9998;background:linear-gradient(160deg,#C99A2E,#F3DE8A 55%,#fff 55%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px';
  o.innerHTML = `<div style="font-size:44px">🤝</div><div style="font-size:24px;font-weight:900;color:#0A2A66;text-align:center">Choose your language<br><span style="font-size:18px">Pilih bahasa anda</span></div>`;
  for(const k in NBN_LANGS){
    const b = mk('button', '', NBN_LANGS[k].name); b.type = 'button';
    b.style.cssText = 'width:100%;max-width:320px;padding:16px;border-radius:14px;border:2px solid #1E4A8A;background:#fff;color:#0A2A66;font-size:18px;font-weight:800;cursor:pointer';
    b.onclick = () => { LANG = k; lsS('nbn_lang', k); lsS('nbn-lang-chosen', '1'); applyLang(); o.remove(); setTimeout(() => { if(typeof welcome === 'function') welcome(); }, 400); };
    o.appendChild(b);
  }
  document.body.appendChild(o);
}
const show3 = window.show;
window.show = function(view){
  show3(view);
  // 3 Dec 2026: no full-screen language picker after log in / sign up. Keep the current language
  // (changeable any time in Profile > Language) and mark it chosen so the welcome card still shows.
  if(view === 'home' && USER && lsG('nbn-lang-chosen') !== '1') lsS('nbn-lang-chosen', '1');
};


// ---- 24 Oct 2026: More shops page (Involve links, member id as aff_sub) ----
const MS_LIVE = [
  ['✈️ Travel', [['Traveloka','https://invl.me/clo63vm','#0770CD'],['KKday','https://invl.me/clo646v','#FF5B5B'],['Klook','https://invl.me/clo63vo','#FF5B00'],['Accor Plus','https://invl.me/clo63wz','#1B2A5B']]],
  ['💄 Beauty', [['Sephora','https://invl.me/clo5mes','#111111'],['Watsons','https://shope.ee/an_redir?origin_link=https%3A%2F%2Fshopee.com.my%2Fsearch%3Fkeyword%3Dwatsons%2520official%2520store&affiliate_id=12111910001&sub_id=watsons','#00A3AD'],['Sasa','https://invl.me/clo63wq','#E4007F'],['Olive Young','https://invl.me/clo63w4','#7AC143'],['Stylevana','https://miniurl.app/clo63vu','#111111'],['Foreo','https://invl.me/clo649i','#E6007E']]],
  ['👟 Sports & fashion', [['JD Sports','https://invl.me/clo5mfc','#111111'],['Juice Store','https://invl.me/clo649a','#111111']]],
  ['🛍️ Marketplaces & fashion', [['Love Bonito','https://invl.me/clo647e','#111111'],['Poplook','https://invl.me/clo649k','#C2185B'],['Bernardelli','https://invl.me/clo648x','#6B4F3A'],['Corvan','https://invol.co/clo6491','#0F766E'],['AliExpress','https://invl.me/clo642f','#E62E04'],['Shein','https://miniurl.app/clo6438','#111111']]],
  ['💚 Health & wellness', [['Pai Wellness','https://invl.me/clo6495','#2E7D32'],['Total Image','https://invl.me/clo649r','#E4002B']]],
  ['📱 Phones, tech & internet', [['Xiaomi','https://invl.me/clo5mfg','#FF6900'],['Unifi (TM)','https://invl.us/clo63x3','#F26522']]] ];
const MS_WAIT = [['PUMA','#111111'],['Huawei','#C7000B'],["Lotus's",'#00A19B']];
function msLink(u, shop){ const id = (typeof subId === 'function') ? subId() : 'guest'; return u + '?aff_sub=' + encodeURIComponent(id) + '&aff_sub2=' + encodeURIComponent('app-' + shop.toLowerCase().replace(/[^a-z]/g,'')); }
function msLogo(n, c){ return `<div style="width:40px;height:40px;border-radius:10px;background:${c};color:#fff;font-weight:900;font-size:16px;display:flex;align-items:center;justify-content:center;flex:none">${n.replace(/[^A-Za-z]/g,'').slice(0,2).toUpperCase()}</div>`; }
function msGo(name, url){
  const d = mk('div', '', ''); d.style.cssText = 'position:fixed;inset:0;z-index:9995;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:20px';
  d.innerHTML = `<div style="background:#FFFBEF;border-radius:18px;padding:18px;max-width:340px;width:100%;box-shadow:0 10px 30px rgba(0,0,0,.25)">
    <div style="font-weight:900;color:#0A2A66;font-size:17px">Going to ${name}</div>
    <p style="margin:8px 0 14px;color:#3b4a41;font-size:14px;line-height:1.4">Buy through this button to shop on ${name} as usual.</p>
    <button type="button" id="msCont" style="width:100%;border:0;border-radius:12px;background:linear-gradient(135deg,#F7E08A,#C9A227);color:#0A2A66;font-weight:900;font-size:15px;padding:12px;cursor:pointer">Continue</button>
    <button type="button" id="msCancel" style="width:100%;border:0;background:none;color:#6b756f;font-size:14px;padding:10px;cursor:pointer">Cancel</button></div>`;
  document.body.appendChild(d);
  d.querySelector('#msCancel').onclick = () => d.remove();
  d.querySelector('#msCont').onclick = () => {
    try{ if(typeof sb !== 'undefined' && sb && typeof USER !== 'undefined' && USER) sb.from('clicks').insert({ user_id: USER.id, platform: name, search_term: 'moreshops:' + name, saving_rm: 0 }).then(()=>{}); if(typeof track === 'function') track('moreshops_tap', name); }catch(err){}
    window.open(msLink(url, name), '_blank', 'noopener'); d.remove(); };
}
function openMoreShops(){
  const o = mk('div', '', ''); o.id = 'moreShopsPage';
  o.style.cssText = 'position:fixed;inset:0;z-index:9990;background:#FFFBEF;overflow:auto;padding:16px 16px 40px';
  const live = MS_LIVE.map(g => `<details style="margin-top:10px;background:#FFF6D6;border-radius:14px;padding:4px 12px"><summary style="font-weight:800;color:#0A2A66;cursor:pointer;padding:10px 0;list-style:none;display:flex;justify-content:space-between;align-items:center"><span>${g[0]} <span style="font-weight:700;color:#8A7A3D;font-size:13px">(${g[1].length})</span></span><span style="color:#8A7A3D">▾</span></summary><div style="display:grid;gap:8px;margin:0 0 10px">${g[1].map(s => `<div style="display:flex;align-items:center;gap:10px;background:#fff;border:1.5px solid #EDE3C3;border-radius:14px;padding:10px 12px">${msLogo(s[0], s[2])}<div style="flex:1;font-weight:800;color:#0A2A66;font-size:15px">${s[0]}</div><button type="button" data-shop="${s[0]}" data-url="${s[1]}" style="border:0;border-radius:10px;background:linear-gradient(135deg,#F7E08A,#C9A227);color:#0A2A66;font-weight:900;font-size:13px;padding:8px 14px;cursor:pointer">Shop</button></div>`).join('')}</div></details>`).join('');
  const wait = MS_WAIT.map(s => `<div style="display:flex;align-items:center;gap:10px;background:#f4f1e6;border:1.5px dashed #d9cfa6;border-radius:14px;padding:10px 12px;opacity:.75">${msLogo(s[0], s[1])}<div style="flex:1;font-weight:800;color:#6b756f;font-size:15px">${s[0]}</div><div style="font-size:11px;font-weight:700;color:#8A7A3D;background:#FFF6D6;border-radius:8px;padding:3px 7px">Coming soon</div></div>`).join('');
  o.innerHTML = `<div style="max-width:520px;margin:0 auto;display:flex;flex-direction:column;gap:6px">
    <div style="display:flex;align-items:center;gap:10px"><button type="button" id="msBack" style="border:0;background:#F3EED9;border-radius:50%;width:38px;height:38px;font-size:18px;cursor:pointer">‹</button><h2 style="margin:0;color:#0A2A66">More shops</h2></div>
    <p style="margin:6px 0 0;color:#3b4a41;font-size:14px">Shop through these buttons. Same price, nothing extra.</p>
    ${live}
    <details style="margin-top:14px;background:#f4f1e6;border-radius:14px;padding:4px 12px"><summary style="font-weight:800;color:#8A7A3D;cursor:pointer;padding:10px 0;list-style:none;display:flex;justify-content:space-between"><span>⏳ Waiting for approval</span><span>▾</span></summary><div style="display:grid;gap:8px;margin:0 0 10px">${wait}</div></details>
    <p class="fine" style="margin:10px 0 0;color:#5b665f;font-size:13px">Pilot terms may change. Some links earn NBN a small commission at no extra cost to you.</p></div>`;
  document.body.appendChild(o);
  o.querySelector('#msBack').onclick = () => o.remove();
  o.querySelectorAll('button[data-shop]').forEach(b => b.onclick = () => msGo(b.dataset.shop, b.dataset.url));
}
window.openMoreShops = openMoreShops;
const msCard = document.querySelector('#soon .soon-card'); if(msCard){ msCard.style.cursor = 'pointer'; msCard.onclick = openMoreShops; }


/* Search suggestions (typeahead) from suggest.json - lazy loaded, tap = run normal search -> Shopee link */
(function(){
  const q=document.getElementById('q'), form=document.getElementById('searchForm'); if(!q||!form) return;
  let DATA=null, loading=false;
  const box=document.createElement('div'); box.id='sugBox'; box.hidden=true;
  box.style.cssText='position:absolute;left:0;right:0;top:100%;margin-top:4px;background:var(--surface,#fff);border:1px solid var(--line,#ddd);border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.15);z-index:50;max-height:260px;overflow:auto';
  form.style.position='relative'; form.appendChild(box);
  function load(){ if(DATA||loading) return; loading=true; fetch('/suggest.json?v=1').then(r=>r.json()).then(d=>{DATA=d.map(x=>[x[0],x[0].toLowerCase()]);show();}).catch(()=>{loading=false;}); }
  function show(){
    const v=q.value.trim().toLowerCase();
    if(!DATA||v.length<2||/^https?:/.test(v)){box.hidden=true;return;}
    const ws=v.split(/\s+/); const out=[];
    for(const d of DATA){ if(ws.every(w=>d[1].includes(w))){ out.push(d[0]); if(out.length>=6) break; } }
    box.innerHTML='';
    out.forEach(n=>{ const b=document.createElement('button'); b.type='button'; b.textContent=n; b.style.cssText='display:block;width:100%;text-align:left;padding:10px 14px;background:none;border:0;border-bottom:1px solid var(--line,#eee);font:inherit;color:inherit;cursor:pointer';
      b.onmousedown=e=>e.preventDefault();
      b.onclick=()=>{ q.value=n; box.hidden=true; if(typeof search==='function') search(n); else form.requestSubmit(); };
      box.appendChild(b); });
    box.hidden=!out.length;
  }
  q.addEventListener('focus',load); q.addEventListener('input',()=>{load();show();});
  q.addEventListener('blur',()=>setTimeout(()=>{box.hidden=true;},150));
  form.addEventListener('submit',()=>{box.hidden=true;});
})();


/* Guest taps Buy -> after they go to Shopee, gently offer login so cash back can be tracked (never blocks the purchase) */
(function(){
  function offer(){
    try{
      if(typeof USER!=='undefined' && USER) return;
      if(sessionStorage.getItem('nbn_trk')) return;
      sessionStorage.setItem('nbn_trk','1');
    }catch(e){}
    setTimeout(()=>{
      if(typeof USER!=='undefined' && USER) return;
      const bar=document.createElement('div');
      bar.style.cssText='position:fixed;left:12px;right:12px;bottom:76px;z-index:90;background:#0A2A66;color:#fff;border-radius:14px;padding:12px 14px;display:flex;gap:10px;align-items:center;box-shadow:0 8px 24px rgba(0,0,0,.3);font-size:14px';
      const m=document.createElement('span'); m.style.flex='1'; m.textContent=t('trackMsg');
      const y=document.createElement('button'); y.textContent=t('trackYes'); y.style.cssText='background:#f5b82e;color:#222;border:0;border-radius:10px;padding:9px 14px;font:inherit;font-weight:700;cursor:pointer';
      const n=document.createElement('button'); n.textContent=t('trackNo'); n.style.cssText='background:none;color:#fff;border:0;font:inherit;opacity:.8;cursor:pointer';
      y.onclick=()=>{bar.remove(); if(typeof goLogin==='function') goLogin();}; n.onclick=()=>bar.remove();
      bar.append(m,y,n); document.body.appendChild(bar);
    },1500);
  }
  document.addEventListener('click',e=>{ const a=e.target.closest&&e.target.closest('a'); if(!a) return; if(a.id==='goShopee'||(/shopee|involve|s\.shopee/i.test(a.href||'')&&a.closest('#resultsList,#elsewhere'))) offer(); },true);
})();


/* One-tap popular items under the search box: tap = normal search -> Shopee link, no typing */
(function(){
  const form=document.getElementById('searchForm'); if(!form||document.getElementById('quickItems')) return;
  const items=[['🥛','susu tepung'],['🍚','beras'],['🛢️','minyak masak'],['👶','lampin bayi'],['🥚','telur'],['☕','kopi'],['🧴','sabun basuh'],['🧻','tisu']];
  const box=document.createElement('div'); box.id='quickItems';
  box.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin-top:-6px';
  items.forEach(([e,term])=>{ const b=document.createElement('button'); b.type='button'; b.textContent=e+' '+term;
    b.style.cssText='background:var(--surface,#fff);border:1.5px solid var(--line,#ddd);border-radius:999px;padding:8px 13px;font:inherit;font-size:14px;color:inherit;cursor:pointer';
    b.onclick=()=>{ const q=document.getElementById('q'); if(q) q.value=term; if(typeof search==='function') search(term); };
    box.appendChild(b); });
  form.insertAdjacentElement('afterend',box);
})();


// ---- 27 Oct 2026: more attractive home: money first, guide Susila.ai, welcome moment ----
const A27 = {
 en:{ topT:'🔥 Top rewards today', topSub:'Tap Buy. We track your rewards.', gHi:'Paste your Shopee link above 👆 then buy as usual. I track your rewards!', gName:'Susila.ai · AI guide', wT:'Welcome to NBN 🎉', wB:"Hi, I'm Susila.ai! Paste a Shopee link and buy as usual. We track your rewards and it fills this jar.", wGo:"Let's go", wInv:'🤝 Invite a friend: get RM5 when their first order (min RM30) is confirmed.', wInvB:'Invite friends, get RM5' },
 ms:{ topT:'🔥 Ganjaran tinggi hari ni', topSub:'Tekan Beli. Ganjaran kita track untuk anda.', gHi:'Tampal link Shopee kat atas 👆 lepas tu beli macam biasa. Saya track ganjaran anda!', gName:'Susila.ai · Panduan AI', wT:'Selamat datang ke NBN 🎉', wB:'Hai, saya Susila.ai! Tampal link Shopee, beli macam biasa. Ganjaran kita track dan masuk dalam tabung ni.', wGo:'Jom mula', wInv:'🤝 Ajak kawan: dapat RM5 bila pesanan pertama mereka (min RM30) disahkan.', wInvB:'Ajak kawan, dapat RM5' } };
add('en', Object.assign({google:'Continue with Google', orEmail:'or use your email'}, A27.en)); add('ms', {google:'Teruskan dengan Google', orEmail:'atau guna e-mel'}); add('ms', A27.ms);
add('ta', { google:'Google மூலம் தொடரவும்', orEmail:'அல்லது மின்னஞ்சல் பயன்படுத்தவும்', topT:'🔥 இன்று அதிக வெகுமதி', topSub:'வாங்கு அழுத்துங்கள். உங்கள் வெகுமதிகை நாங்கள் கண்காணிக்கிறோம்.', gHi:'மேலே Shopee லிங்கை ஒட்டுங்கள் 👆 பிறகு வழக்கம் போல் வாங்குங்கள். உங்கள் வெகுமதிகை நான் கண்காணிக்கிறேன்!', gName:'Susila.ai · AI வழிகாட்டி', wT:'NBN-க்கு வரவேற்கிறோம் 🎉', wB:'வணக்கம், நான் Susila.ai! Shopee லிங்கை ஒட்டி வழக்கம் போல் வாங்குங்கள். உங்கள் வெகுமதிகை நாங்கள் கண்காணிக்கிறோம்; அது இந்த ஜாடியில் நிரம்பும்.', wGo:'தொடங்குவோம்' });
add('zh', { google:'使用 Google 继续', orEmail:'或使用电子邮件', topT:'🔥 今日高奖励', topSub:'点“购买”，我们帮你追踪奖励。', gHi:'在上方粘贴 Shopee 链接 👆 然后照常下单。我帮你追踪奖励！', gName:'Susila.ai · AI 向导', wT:'欢迎来到 NBN 🎉', wB:'你好，我是 Susila.ai！粘贴 Shopee 链接并照常下单。我们会追踪你的奖励，并装进这个存钱罐。', wGo:'开始吧' });

const dGuide = mk('div', '', ''); dGuide.id = 'dayangGuide';
dGuide.style.cssText = 'display:flex;gap:10px;align-items:center;background:#fff;border:1.5px solid #EDE3C3;border-radius:16px;padding:8px 12px 8px 8px';
function drawGuide(){ dGuide.innerHTML = `<img src="/icons/susila.jpg" alt="" width="46" height="46" style="border-radius:50%;flex:none;border:2px solid #C9A227;object-fit:cover"><div style="flex:1"><div style="font-size:13.5px;color:#1d2a22;line-height:1.35;font-weight:600">${tt('gHi')}</div><div style="font-size:11px;color:#8a948d;margin-top:2px">${tt('gName')}</div></div>`; }
if($('linkHint')) $('linkHint').after(dGuide);
drawGuide();

const topBox = mk('div', '', ''); topBox.id = 'topCb';
topBox.style.cssText = 'margin-top:12px;display:flex;flex-direction:column;gap:8px';
let topItems = [];
async function drawTop(){
  try{
    const d = await catData(); const seen = new Set();
    topItems = [].concat(d.cats.xtra || [], d.cats.laris || []).filter(x => x && !seen.has(x.id) && seen.add(x.id))
      .map(x => ({ x, cb: x.p * x.cr / 100 * CUSTOMER_SHARE })).sort((a, b) => b.cb - a.cb).slice(0, 3).map(o => o.x);
    topBox.innerHTML = `<div><div style="font-weight:700;color:#142549;font-size:17px">${tt('topT')}</div><div style="font-size:12.5px;color:#5b665f">${tt('topSub')}</div></div>` + topItems.map(x => catCard(x, 'top')).join('');
  }catch(e){ topBox.innerHTML = ''; }
}
topBox.onclick = e => {
  const b = e.target.closest('[data-cbuy]'); if(!b) return;
  const x = topItems.find(i => i.id === b.dataset.cbuy); if(!x) return;
  track('cat_buy', 'top:' + x.id);
  if(sb && USER) sb.from('clicks').insert({ user_id: USER.id, platform: 'Shopee', search_term: ('cat:top: ' + x.n).slice(0,120), price_rm: x.p, saving_rm: 0 }).then(()=>{});
  openShopee('https://shopee.com.my/product/' + x.shop + '/' + x.id);
};
catBox.before(topBox); drawTop();

function welcome(){
  const force = /[?&]welcome=1/.test(location.search);
  if(!USER || (lsG('nbn-welcome-2') === '1' && !force) || (lsG('nbn-lang-chosen') !== '1' && !force) || $('welcomeM')) return;
  lsS('nbn-welcome-2', '1');
  const o = mk('div', '', ''); o.id = 'welcomeM';
  o.style.cssText = 'position:fixed;inset:0;z-index:9996;background:rgba(10,40,25,.55);display:flex;align-items:center;justify-content:center;padding:20px';
  let jar = ''; try{ window.__tbDrop = true; jar = tbJarSvg(1); }catch(e){}
  o.innerHTML = `<div style="background:#FFFBEF;border-radius:22px;padding:18px;max-width:340px;width:100%;text-align:center;box-shadow:0 14px 40px rgba(0,0,0,.3)">
    <img src="/icons/susila.jpg" alt="" width="64" height="64" style="border-radius:50%;border:3px solid #C9A227;object-fit:cover">
    <div style="font-weight:900;color:#0A2A66;font-size:20px;margin:8px 0 2px">${tt('wT')}</div>
    <div style="width:120px;margin:4px auto">${jar}</div>
    <p style="margin:6px 0 14px;color:#3b4a41;font-size:14.5px;line-height:1.45">${tt('wB')}</p>
    <button type="button" id="wGo" style="width:100%;border:0;border-radius:12px;background:linear-gradient(135deg,#F7E08A,#C9A227);color:#0A2A66;font-weight:900;font-size:16px;padding:13px;cursor:pointer">${tt('wGo')}</button>
    <div style="font-size:10.5px;color:#9aa39d;margin-top:8px">${tt('gName')}</div></div>`;
  document.body.appendChild(o);
  o.querySelector('#wGo').onclick = () => { o.remove(); window.__tbDrop = false; };
  if(o.querySelector('#wInv')) o.querySelector('#wInv').onclick = () => { o.remove(); window.__tbDrop = false; try{ track('welcome_invite'); }catch(e){} const t = $('tabSave'); if(t) t.click(); setTimeout(() => { const a = $('wsAjak'); if(a) a.click(); }, 250); };
  try{ track('welcome_shown'); }catch(e){}
}
const show4 = window.show;
window.show = function(view){ show4.apply(this, arguments); if(view === 'home') setTimeout(welcome, 500); };
const applyLang3 = window.applyLang;
if(typeof applyLang3 === 'function') window.applyLang = function(){ applyLang3.apply(this, arguments); drawGuide(); drawTop(); };

if(typeof applyLang === 'function') applyLang();
})();


/* 29 Oct 2026: Shop selector under the search box. Shopee (default) = normal search. Other shops = Involve link, search word copied to clipboard. */
(function(){
  const form=document.getElementById('searchForm'), q=document.getElementById('q'); if(!form||!q||document.getElementById('shopPick')) return;
  const SHOPS=[['Shopee','#EE4D2D',null],['Sephora','#111111','https://invl.me/clo5mes'],['Watsons','#00A3AD','https://shope.ee/an_redir?origin_link=https%3A%2F%2Fshopee.com.my%2Fsearch%3Fkeyword%3Dwatsons%2520official%2520store&affiliate_id=12111910001&sub_id=watsons'],['JD Sports','#111111','https://invl.me/clo5mfc'],['Xiaomi','#FF6900','https://invl.me/clo5mfg'],['AliExpress','#E62E04','https://invl.me/clo642f'],['Shein','#111111','https://miniurl.app/clo6438']];
  let SHOP='Shopee'; const origPh=q.placeholder;
  const row=document.createElement('div'); row.id='shopPick'; row.setAttribute('role','group'); row.setAttribute('aria-label','Choose a shop to search in');
  row.style.cssText='display:flex;gap:8px;overflow-x:auto;padding:2px 2px 4px;margin-top:-6px;-webkit-overflow-scrolling:touch;scrollbar-width:none';
  function paint(){
    row.innerHTML='';
    SHOPS.forEach(s=>{ const on=s[0]===SHOP; const b=document.createElement('button'); b.type='button'; b.dataset.shop=s[0];
      b.style.cssText='flex:none;display:flex;align-items:center;gap:6px;border-radius:999px;padding:6px 12px 6px 6px;font:inherit;font-size:13px;font-weight:800;cursor:pointer;border:1.5px solid '+(on?'#C9A227':'#EDE3C3')+';background:'+(on?'linear-gradient(135deg,#F7E08A,#C9A227)':'#fff')+';color:#0A2A66';
      b.innerHTML='<span style="width:24px;height:24px;border-radius:50%;background:'+s[1]+';color:#fff;font-size:11px;font-weight:900;display:flex;align-items:center;justify-content:center">'+s[0].replace(/[^A-Za-z]/g,'').slice(0,2).toUpperCase()+'</span>'+s[0];
      b.onclick=()=>{ SHOP=s[0]; q.placeholder=SHOP==='Shopee'?origPh:'Search in '+SHOP; paint(); q.focus(); };
      row.appendChild(b); });
  }
  paint();
  /* 30 Oct: ShopBack-style category bar. Shop chips live inside the Stores panel, not on the first screen */
  row.style.cssText='display:flex;flex-wrap:wrap;gap:8px;padding:2px';
  const MS=(typeof LANG!=='undefined'&&LANG==='ms');
  const TABS=[['xtra','🔥','Hot today','Hangat hari ni'],['laris','⭐','Best sellers','Paling laris'],['dapur','🍚','Food & kitchen','Dapur'],['bayi','👶','Baby & kids','Bayi'],['rumah','🏠','Home','Rumah'],['cantik','💄','Health & beauty','Kecantikan'],['elektrik','⚡','Electronics','Elektrik'],['dobi','🧺','Laundry','Dobi']];
  const nav=document.createElement('nav'); nav.id='catNav'; nav.setAttribute('aria-label','Categories');
  nav.innerHTML='<style>#catNav{position:relative;background:#fff;border:1.5px solid #EDE3C3;border-radius:16px;box-shadow:0 2px 10px rgba(10,42,102,.08)}'
   +'#catNav .cn-bar{display:flex;align-items:stretch;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}'
   +'#catNav .cn-bar::-webkit-scrollbar{display:none}'
   +'#catNav .cn-bar button{flex:none;border:0;background:transparent;font:inherit;font-size:13.5px;font-weight:700;color:#14284A;padding:13px 14px;cursor:pointer;border-bottom:3px solid transparent;white-space:nowrap}'
   +'#catNav .cn-bar button.on{border-bottom-color:#F5B800;background:#FFF8D6}'
   +'#catNav .cn-bar button.all{font-weight:900;border-right:1px solid #EDE3C3}'
   +'#catNav .cn-panel{border-top:1px solid #EDE3C3;padding:12px;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:4px 12px;background:#fff;border-radius:0 0 16px 16px}'
   +'#catNav .cn-panel[hidden]{display:none}'
   +'#catNav .cn-panel button.it{border:0;background:transparent;text-align:left;font:inherit;font-size:14.5px;font-weight:600;color:#14284A;padding:10px 6px;border-radius:10px;cursor:pointer}'
   +'#catNav .cn-panel button.it:hover{background:#FFF3B0}'
   +'#catNav .cn-panel h3{grid-column:1/-1;margin:2px 0 4px;font-size:14px;color:#0A2A66}'
   +'@media(min-width:900px){#catNav .cn-bar{overflow:visible;justify-content:space-between}#catNav .cn-bar button{flex:1 1 auto;min-width:0;padding:13px 4px;font-size:12.5px;text-align:center}}'
   +'#catNav .cn-stores{grid-column:1/-1}</style>'
   +'<div class="cn-bar" role="tablist"></div><div class="cn-panel" hidden></div>';
  const bar=nav.querySelector('.cn-bar'), panel=nav.querySelector('.cn-panel');
  const lab=t=>MS?t[3]:t[2];
  function btn(txt,cls,fn){ const b=document.createElement('button'); b.type='button'; b.className=cls||''; b.textContent=txt; b.onclick=fn; return b; }
  let open=null;
  function close(){ panel.hidden=true; open=null; bar.querySelectorAll('button').forEach(x=>x.classList.remove('on')); }
  function show(which,b){
    if(open===which){ close(); return; }
    open=which; panel.hidden=false; panel.innerHTML='';
    bar.querySelectorAll('button').forEach(x=>x.classList.remove('on')); b.classList.add('on');
    if(which==='all'){
      const h=document.createElement('h3'); h.textContent=MS?'Semua kategori':'All categories'; panel.appendChild(h);
      TABS.forEach(t=>{ const i=btn(lab(t),'it',()=>{ close(); window.openCat&&window.openCat(t[0]); }); panel.appendChild(i); });
    } else if(which==='stores'){
      const h=document.createElement('h3'); h.textContent=MS?'Kedai lain: pilih kedai, lepas tu taip barang di kotak carian':'Other shops: pick a shop, then type the item in the search box'; panel.appendChild(h);
      const w=document.createElement('div'); w.className='cn-stores'; w.appendChild(row); panel.appendChild(w);
    }
  }
  const GUIDE_MS=[
   ['Cara beli',['1. Buka Shopee, pilih barang, tekan Kongsi → Salin pautan.','2. Tampal pautan di kotak carian NBN.','3. Tekan Beli di Shopee dan beli macam biasa.','4. Siap! Shopee hantar barang anda.']],
   ['Cara guna NBN',['Cari barang atau tampal pautan Shopee di atas.','Pilih kategori di bar atas untuk lihat barang popular.','Tekan Travel untuk panduan melancong.','Log masuk untuk simpan sejarah anda.']],
   ['Kedai lain?',['Shopee sudah aktif. Kedai lain ada di tab Kedai.']]
  ];
  const GUIDE_EN=[
   ['How to purchase',['1. Open Shopee, pick an item, tap Share → Copy link.','2. Paste the link in the NBN search box.','3. Tap Buy on Shopee and shop as usual.','4. Done! Shopee delivers your order.']],
   ['How to use NBN',['Search an item or paste a Shopee link at the top.','Pick a category in the bar to see popular items.','Open Travel for trip guides.','Log in to save your history.']],
   ['Other shops?',['Shopee is live now. Other shops are under the Stores tab.']]
];
  const allB=btn('☰ '+(MS?'Kategori':'Categories'),'all',()=>show('all',allB)); bar.appendChild(allB);
  TABS.forEach(t=>{ const b=btn(lab(t),'',()=>{ close(); window.openCat&&window.openCat(t[0]); }); b.dataset.k=t[0]; bar.appendChild(b); });
  const stB=btn('🏬 '+(MS?'Kedai':'Stores'),'',()=>show('stores',stB)); bar.appendChild(stB);
  document.addEventListener('click',e=>{ if(open&&!nav.contains(e.target)) close(); });
  form.after(nav);
  /* 30 Oct: Guide = one icon next to the language button, opens a text FAQ on any page */
  (function(){
    const lt=document.getElementById('langTop'); if(!lt||document.getElementById('guideTopBtn')) return;
    const gb=document.createElement('button'); gb.type='button'; gb.id='guideTopBtn'; gb.setAttribute('aria-label','Guide'); gb.innerHTML='📖';
    gb.style.cssText='border:0;background:rgba(255,255,255,.9);color:#0A2A66;border-radius:999px;width:34px;height:31px;font-size:15px;box-shadow:0 2px 8px rgba(10,42,102,.18);cursor:pointer;position:absolute;top:10px;left:-6px;z-index:30;line-height:1';
    gb.className='guidetop'; const stl=document.createElement('style'); stl.textContent='@media (min-width:900px){.guidetop{left:10px!important}}'; document.head.appendChild(stl);
    lt.after(gb);
    gb.onclick=()=>{
      const ms=(typeof LANG!=='undefined'&&LANG==='ms');
      const data=ms?GUIDE_MS:GUIDE_EN;
      const o=document.createElement('div'); o.style.cssText='position:fixed;inset:0;z-index:9996;background:rgba(0,0,0,.45);display:flex;align-items:flex-start;justify-content:center;padding:60px 14px 14px;overflow:auto'; o.id='guideSheet';
      const box=document.createElement('div'); box.style.cssText='background:#FFFBEF;border-radius:18px;padding:16px;max-width:520px;width:100%;box-shadow:0 10px 30px rgba(0,0,0,.3);display:flex;flex-direction:column;gap:8px';
      const h=document.createElement('div'); h.style.cssText='display:flex;justify-content:space-between;align-items:center'; h.innerHTML='<b style="font-size:18px;color:#0A2A66"></b><button type="button" aria-label="Close" style="border:0;background:#F3EED9;border-radius:50%;width:34px;height:34px;font-size:18px;cursor:pointer">×</button>';
      h.querySelector('b').textContent=(ms?'Panduan':'Guide'); box.appendChild(h);
      data.forEach((g,i)=>{ const d=document.createElement('details'); d.style.cssText='border:1px solid #EDE3C3;border-radius:12px;padding:10px 12px;background:#FFFDF3'; if(i===0) d.open=true;
        d.innerHTML='<summary style="font-weight:800;color:#0A2A66;cursor:pointer;font-size:14.5px"></summary><ul style="margin:8px 0 0;padding:0;list-style:none;color:#14284A;font-size:14px;line-height:1.5"></ul>';
        d.querySelector('summary').textContent=g[0]; const u=d.querySelector('ul'); g[1].forEach(x=>{ const li=document.createElement('li'); li.textContent=x; u.appendChild(li); }); box.appendChild(d); });
      o.appendChild(box); document.body.appendChild(o);
      const close=()=>o.remove(); h.querySelector('button').onclick=close; o.addEventListener('click',e=>{ if(e.target===o) close(); });
    };
  })();
  function go(term){
    const s=SHOPS.find(x=>x[0]===SHOP); if(!s||!s[2]) return false;
    term=(term||'').trim(); if(!term){ q.focus(); return true; }
    if(/^https:\/\/shope\.ee\//.test(s[2])){ const kw=SHOP.toLowerCase()+' '+term; window.open('https://shope.ee/an_redir?origin_link='+encodeURIComponent('https://shopee.com.my/search?keyword='+kw)+'&affiliate_id=12111910001&sub_id='+encodeURIComponent(typeof subId==='function'?subId():'guest'),'_blank','noopener'); return true; }
    try{ if(navigator.clipboard) navigator.clipboard.writeText(term).catch(()=>{}); }catch(e){}
    try{ if(typeof sb!=='undefined'&&sb&&typeof USER!=='undefined'&&USER) sb.from('clicks').insert({user_id:USER.id,platform:SHOP,search_term:('shopsearch:'+SHOP+':'+term).slice(0,120),saving_rm:0}).then(()=>{}); if(typeof track==='function') track('shop_search',SHOP+':'+term); }catch(e){}
    const d=document.createElement('div'); d.style.cssText='position:fixed;inset:0;z-index:9995;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:20px';
    d.innerHTML='<div style="background:#FFFBEF;border-radius:18px;padding:18px;max-width:340px;width:100%;box-shadow:0 10px 30px rgba(0,0,0,.25)"><div style="font-weight:900;color:#0A2A66;font-size:17px">Search in '+SHOP+'</div><p style="margin:8px 0 14px;color:#3b4a41;font-size:14px;line-height:1.4">We copied <b></b>. In '+SHOP+', paste it in the search box. Buy through this button so your rewards are tracked.</p><button type="button" id="spGo" style="width:100%;border:0;border-radius:12px;background:linear-gradient(135deg,#F7E08A,#C9A227);color:#0A2A66;font-weight:900;font-size:15px;padding:12px;cursor:pointer">Open '+SHOP+'</button><button type="button" id="spNo" style="width:100%;border:0;background:none;color:#6b756f;font-size:14px;padding:10px;cursor:pointer">Cancel</button></div>';
    d.querySelector('b').textContent='"'+term+'"';
    document.body.appendChild(d);
    d.querySelector('#spNo').onclick=()=>d.remove();
    d.querySelector('#spGo').onclick=()=>{ window.open(s[2]+'?aff_sub='+encodeURIComponent(typeof subId==='function'?subId():'guest')+'&aff_sub2='+encodeURIComponent('app-'+SHOP.toLowerCase().replace(/[^a-z]/g,'')),'_blank','noopener'); d.remove(); };
    return true;
  }
  form.addEventListener('submit',e=>{ if(SHOP==='Shopee') return; if(/^https?:\/\//i.test(q.value.trim())){ SHOP='Shopee'; q.placeholder=origPh; paint(); return; } e.preventDefault(); e.stopImmediatePropagation(); go(q.value); },true);
  if(typeof window.search==='function'){ const o=window.search; window.search=function(t,f){ if(SHOP!=='Shopee'&&t&&!/^https?:\/\//i.test(t)){ q.value=t; return go(t); } return o.apply(this,arguments); }; }
})();


/* 30 Oct 2026: "Rewards by shop" box under search results. INFORMATION ONLY, no links to other shops (Shopee affiliate terms 6.2(e)).
   Rates = Involve Asia "up to" commission read on 30 Oct 2026 x 40% customer share, rounded DOWN. Shopee = typical estimate (4% x 40%). Refresh when rates change. */
(function(){
  const RATES_DATE='30 Oct 2026';
  const SHOPS=[['Shein',21],['AliExpress',6.3],['Sephora',5.6],['Xiaomi',4.2],['JD Sports',3.5]]
    .map(s=>[s[0], Math.floor(s[1]*0.40*10+1e-9)/10]);
  function render(){
    const res=document.getElementById('results'); if(!res) return;
    let box=document.getElementById('cbByShop');
    if(!box){ box=document.createElement('div'); box.id='cbByShop'; box.style.cssText='background:#fff;border:1.5px solid #EDE3C3;border-radius:16px;padding:12px 14px;display:flex;flex-direction:column;gap:6px'; const el=document.getElementById('elsewhere'); (el||res).after(box); }
    const ms=(typeof LANG!=='undefined'&&LANG==='ms');
    const rows=[['Shopee',1.6,true]].concat(SHOPS.map(s=>[s[0],s[1],false])).sort((a,b)=>b[1]-a[1]);
    box.innerHTML='<b style="color:#0A2A66;font-size:15px">💸 '+(ms?'Ganjaran ikut kedai':'Rewards by shop')+'</b>'
      +'<p class="fine" style="margin:0">'+(ms?'Peratus ganjaran untuk anda. Beli di Shopee sekarang.':'Your rewards rate. Buy on Shopee now.')+'</p>';
    rows.forEach(r=>{
      const d=document.createElement('div'); d.style.cssText='display:flex;justify-content:space-between;align-items:center;padding:7px 10px;border-radius:10px;font-size:14px;'+(r[2]?'background:#FFF3B0;font-weight:800;color:#0A2A66':'background:#FAF6E6;color:#14284A');
      d.innerHTML='<span></span><b></b>'; d.firstChild.textContent=r[0]+(r[2]?(ms?' · boleh beli sekarang':' · buy now'):'');
      d.lastChild.textContent=(r[2]?'~':(ms?'Sehingga ':'Up to '))+r[1].toFixed(1)+'%'; box.appendChild(d);
    });
    const n=document.createElement('p'); n.className='fine'; n.style.margin='2px 0 0';
    n.textContent=(ms?'Anggaran. Kadar kedai boleh berubah. Disemak ':'Estimates. Shops can change their rates. Checked ')+RATES_DATE+(ms?'. Shopee: lebih tinggi untuk barang pilihan.':'. Shopee: higher on selected items.');
    box.appendChild(n);
  }
  const prev=window.show; window.show=function(view){ const r=prev.apply(this,arguments); if(view==='results') try{ render(); }catch(e){} return r; };
})();
