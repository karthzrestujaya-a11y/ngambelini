/* NBN 5-tab layout (Kaarti, 30 Dec 2026): Utama · Tempah · Duit Balik · Makan · Saya.
   One Halal switch (localStorage "nbn-halal", default on) shared by Makan, Tempah and the travel pages.
   Rule shown: a Shopee purchase of RM50 or more earns 1 free Travel Pass (server side: supabase/2026-12-30-free-pass.sql). */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- one Halal switch ---------- */
  var HAL = true;
  try { var v = localStorage.getItem('nbn-halal'); if (v === null) v = localStorage.getItem('nbn-world-halal'); HAL = v !== '0'; } catch (e) {}
  function setHal(on) {
    HAL = on;
    try { localStorage.setItem('nbn-halal', on ? '1' : '0'); localStorage.setItem('nbn-world-halal', on ? '1' : '0'); } catch (e) {}
    paintSw(); if (MK.loaded) drawMakan();
  }
  var sw = document.createElement('div');
  sw.className = 't5-halal';
  sw.innerHTML = '<span class="t5-hl-t"><b>Halal sahaja</b><small id="t5HalTxt"></small></span>' +
    '<button type="button" role="switch" id="t5HalBtn" aria-label="Halal sahaja"><i></i></button>';
  function paintSw() {
    var b = sw.querySelector('button');
    b.setAttribute('aria-checked', HAL ? 'true' : 'false');
    sw.classList.toggle('on', HAL);
    sw.querySelector('small').textContent = HAL ? 'Hanya tempat halal dipaparkan' : 'Semua tempat dipaparkan';
  }
  sw.querySelector('button').onclick = function () { setHal(!HAL); };
  paintSw();
  function placeSw(view) { var slot = document.querySelector('#' + view + ' .t5-halal-slot'); if (slot && sw.parentNode !== slot) slot.appendChild(sw); }

  /* ---------- free Travel Pass rule card + "Guna Pas" ---------- */
  var PASS = null, PMSG = '', PBUSY = false;
  function hasSb() { return typeof sb !== 'undefined' && sb && typeof sb.rpc === 'function'; }
  function loggedIn() { return typeof USER !== 'undefined' && !!USER; }
  function passHtml() {
    var st = '';
    if (PASS) st = '<div class="t5-pass-st"><b>' + (PASS.available | 0) + '</b> pas percuma sedia digunakan' + (PASS.earned ? ' · ' + (PASS.earned | 0) + ' diperoleh' : '') + '</div>';
    return '<div class="t5-pass-ic" aria-hidden="true">🎟️</div><div class="t5-pass-b"><b>Beli di Shopee RM50 ke atas = 1 Pas Travel percuma</b>' +
      '<small>Pas diberi bila pesanan Shopee anda disahkan. Satu pesanan, satu pas. Satu pas = 7 hari Pas Travel.</small>' + st +
      '<button type="button" class="t5-use"' + (PBUSY ? ' disabled' : '') + '>' + (PBUSY ? 'Sebentar…' : 'Guna Pas') + '</button>' +
      '<p class="t5-pass-msg" role="status" aria-live="polite">' + esc(PMSG) + '</p></div>';
  }
  function paintPass() {
    ['t5PassBook', 't5PassWallet'].forEach(function (id) {
      var e = $(id); if (!e) return; e.innerHTML = passHtml();
      var b = e.querySelector('.t5-use'); if (b) b.onclick = usePass;
    });
  }
  function fnMissing(err) {
    var m = String((err && (err.message || err.code)) || '');
    return /PGRST202|42883|does not exist|Could not find the function|schema cache/i.test(m) || (err && err.status === 404);
  }
  var MS = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
  function fmtDate(d) { d = new Date(d); return isNaN(d) ? '' : d.getDate() + ' ' + MS[d.getMonth()] + ' ' + d.getFullYear(); }
  function usePass() {
    if (PBUSY) return;
    if (!hasSb()) { PMSG = 'Tak dapat sambung sekarang. Cuba lagi sebentar.'; paintPass(); return; }
    if (!loggedIn()) { PMSG = 'Log masuk dulu untuk guna pas percuma (tab Saya).'; paintPass(); return; }
    PBUSY = true; PMSG = ''; paintPass();
    var done = function (msg) { PBUSY = false; PMSG = msg; paintPass(); };
    try {
      sb.rpc('use_free_pass').then(function (r) {
        if (!r || r.error) { done(fnMissing(r && r.error) ? 'Pas percuma belum dibuka lagi. Akan datang tidak lama lagi.' : 'Tak berjaya. Cuba lagi sebentar.'); return; }
        if (!r.data) { done('Tiada pas percuma lagi. Beli di Shopee RM50 ke atas melalui NBN untuk dapat satu.'); return; }
        done('Pas Travel aktif sehingga ' + fmtDate(r.data) + '. Selamat bercuti!'); loadPass();
      }, function () { done('Tak berjaya. Cuba lagi sebentar.'); });
    } catch (e) { done('Tak berjaya. Cuba lagi sebentar.'); }
  }
  function loadPass() {
    try {
      /* sb / USER are globals from index.html; function exists only after the SQL file is run */
      if (!hasSb() || !loggedIn()) return;
      sb.rpc('my_free_passes').then(function (r) { if (r && !r.error && r.data) { PASS = Array.isArray(r.data) ? r.data[0] : r.data; paintPass(); } }, function () {});
    } catch (e) {}
  }
  var wal = $('wallet');
  if (wal) { var wc = document.createElement('div'); wc.className = 't5-pass'; wc.id = 't5PassWallet'; wal.insertBefore(wc, wal.firstChild); }
  paintPass();

  /* ---------- Tempah: 11 countries ---------- */
  var CT = [
    ['MY', '🇲🇾', 'Malaysia', '/travel/my/'], ['TH', '🇹🇭', 'Thailand', '/travel/'], ['ID', '🇮🇩', 'Indonesia', '/travel/id/'],
    ['SG', '🇸🇬', 'Singapura'], ['BN', '🇧🇳', 'Brunei'], ['VN', '🇻🇳', 'Vietnam'], ['KH', '🇰🇭', 'Kemboja'],
    ['JP', '🇯🇵', 'Jepun'], ['KR', '🇰🇷', 'Korea'], ['CN', '🇨🇳', 'China'], ['IN', '🇮🇳', 'India']
  ];
  function ctUrl(c) { return c[3] || ('/travel/world/?c=' + c[0]); }
  var g = $('t5Countries');
  if (g) g.innerHTML = CT.map(function (c) {
    return '<a class="t5-ct" href="' + ctUrl(c) + '"><span class="t5-fl" aria-hidden="true">' + c[1] + '</span><b>' + esc(c[2]) + '</b><small>' + (c[3] ? 'Panduan penuh' : 'Panduan & makan') + ' ›</small></a>';
  }).join('');
  var cats = $('t5Cats'); if (cats) cats.onclick = function () { var t = $('tabSoon'); if (t) t.click(); };

  /* ---------- Makan ---------- */
  var MK = { c: 'MY', q: '', n: 40, loaded: false, cache: {} };
  var cc = $('t5MkCtry');
  if (cc) {
    cc.innerHTML = CT.map(function (c) { return '<button type="button" role="tab" data-c="' + c[0] + '">' + c[1] + ' ' + esc(c[2]) + '</button>'; }).join('');
    cc.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; MK.c = b.dataset.c; MK.n = 40; loadMakan(); };
  }
  var qi = $('t5MkQ'), tm;
  if (qi) qi.oninput = function () { var v = this.value; clearTimeout(tm); tm = setTimeout(function () { MK.q = v.trim().toLowerCase(); MK.n = 40; drawMakan(); }, 150); };

  var MY_FOOD = { halal_restaurant: 1, restaurant: 1, cafe: 1, night_market: 1, market: 1, food: 1 };
  function normMY(a) {
    return a.filter(function (p) { return p.food || MY_FOOD[p.category]; }).map(function (p) {
      var hs = p.halal_status || '';
      return { n: p.name, t: p.town, d: p.note_ms || p.note_en || '', a: p.area_address || '', h: p.category === 'halal_restaurant' || hs === 'certified' || hs === 'muslim-owned', x: hs === 'non-halal' };
    });
  }
  function normW(a) {
    return a.filter(function (p) { return p.k === 'halal' || p.k === 'eat' || p.k === 'food'; })
      .map(function (p) { return { n: p.n, t: p.t, d: p.d || '', a: '', h: p.k === 'halal', x: false }; });
  }
  function loadMakan() {
    MK.loaded = true;
    if (cc) [].forEach.call(cc.children, function (b) { var on = b.dataset.c === MK.c; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    if (MK.cache[MK.c]) { drawMakan(); return; }
    $('t5MkCnt').textContent = 'Memuatkan…'; $('t5MkList').innerHTML = '';
    var c = MK.c, url = c === 'MY' ? '/travel/my/data/places.json' : '/travel/world/data/places-' + c + '.json';
    fetch(url).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (a) {
      MK.cache[c] = c === 'MY' ? normMY(a) : normW(a);
      if (MK.c === c) drawMakan();
    }).catch(function () { if (MK.c === c) $('t5MkCnt').textContent = 'Tak dapat muat senarai. Cuba lagi.'; });
  }
  var EN = { MY: 'Malaysia', TH: 'Thailand', ID: 'Indonesia', SG: 'Singapore', BN: 'Brunei', VN: 'Vietnam', KH: 'Cambodia', JP: 'Japan', KR: 'South Korea', CN: 'China', IN: 'India' };
  function mapUrl(p) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.n + ', ' + (p.a || p.t || '') + ', ' + (EN[MK.c] || '')); }
  function drawMakan() {
    var all = MK.cache[MK.c]; if (!all) return;
    var r = all.filter(function (p) {
      if (HAL && (!p.h || p.x)) return false;
      if (MK.q && (p.n + ' ' + p.t + ' ' + p.d).toLowerCase().indexOf(MK.q) < 0) return false;
      return true;
    });
    $('t5MkCnt').textContent = r.length + ' tempat' + (HAL ? ' halal' : '');
    $('t5MkList').innerHTML = r.slice(0, MK.n).map(function (p) {
      return '<div class="t5-it"><div class="t5-it-h"><b>' + esc(p.n) + '</b>' + (p.h ? '<span class="t5-tag">Halal</span>' : '') + '</div>' +
        '<small>' + esc(p.t) + '</small>' + (p.d ? '<p>' + esc(p.d) + '</p>' : '') +
        '<a class="t5-map" target="_blank" rel="noopener" href="' + mapUrl(p) + '">Peta ›</a></div>';
    }).join('') + (r.length > MK.n ? '<button type="button" class="t5-link" id="t5MkMore">Tunjuk lagi (' + (r.length - MK.n) + ')</button>' : '') +
      (!r.length ? '<p class="t5-cnt">Tiada tempat dijumpai.</p>' : '');
    var m = $('t5MkMore'); if (m) m.onclick = function () { MK.n += 40; drawMakan(); };
  }

  /* ---------- tab wiring ---------- */
  /* The 5 tab screens get Malay headings that match the tab names. Other screens keep the user's language. */
  var TITLE = { wallet: function () { return 'Duit Balik · ' + MS[new Date().getMonth()]; }, me: function () { return 'Saya'; }, soon: function () { return 'Semua kategori'; }, book: null, makan: null, home: null };
  function fixTitle(view) {
    var pt = $('pageTitle'); if (!pt || !(view in TITLE)) return;
    var f = TITLE[view];
    pt.textContent = f ? f() : ''; document.body.classList.toggle('has-title', !!f);
  }
  if (typeof window.show === 'function') {
    var _show = window.show;
    window.show = function (view) { var r = _show.apply(this, arguments); try { fixTitle(view); if (view === 'book' || view === 'makan') placeSw(view); } catch (e) {} return r; };
  }
  function go(tab, view) {
    if (typeof setTab === 'function') setTab(tab);
    placeSw(view);
    if (typeof show === 'function') show(view);
    fixTitle(view);
  }
  var tb = $('tabBook'); if (tb) tb.onclick = function () { go('tabBook', 'book'); loadPass(); };
  var tk = $('tabMakan'); if (tk) tk.onclick = function () { go('tabMakan', 'makan'); if (!MK.loaded || !MK.cache[MK.c]) loadMakan(); else drawMakan(); };
  var ts = $('tabSave'); if (ts) ts.addEventListener('click', loadPass);
  /* deep links: /?tab=tempah | makan */
  try {
    var q = window.NBN_TAB || new URLSearchParams(location.search).get('tab');
    if (q === 'tempah' || q === 'book') setTimeout(function () { tb && tb.click(); }, 300);
    if (q === 'makan') setTimeout(function () { tk && tk.click(); }, 300);
  } catch (e) {}
  window.NBNHalal = { get: function () { return HAL; }, set: setHal };
})();
