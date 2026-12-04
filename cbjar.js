/* 4 Dec 2026: cash back is back, Shopee purchases only (decision 4 Dec). Replaces nocb.js.
   Home: paste box on top, then the cash back jar (glass jar that fills + RM1 coin blocks to the RM5 payout).
   Tap the jar to open the full jar page with the stages. Travel has no cash back.
   Snap & Earn and the invite-a-friend coin box stay off. Users see RM amounts only, never a % label. */
(function(){
  var L = window.NBN_LANGS || {};
  var add = function(l, o){ L[l] = Object.assign(L[l] || {}, o); };
  add('en', { v2title:'Paste your Shopee link. Get cash back.', v2chipslab:'Coming soon: more shops',
    cjEx:'Example: {n} {p} → ≈ {a} back. Paste yours to see!', cjFirst:'🎉 Your first coin is in the jar!', tbName:'Your cash back jar', tbOpen:'Open jar ›',
    cjLeft:'{a} more to cash out', cjReady:'Ready to cash out once Shopee pays us', cjGuest:'Log in and start filling your jar',
    cjBlocks:'Each coin = RM1. Fill 5 to cash out.' });
  add('ms', { v2title:'Tampal link Shopee. Dapat duit balik.', v2chipslab:'Akan datang: lebih banyak kedai',
    cjEx:'Contoh: {n} {p} → ≈ {a} balik. Tampal link anda!', cjFirst:'🎉 Syiling pertama anda dah masuk tabung!', tbName:'Tabung duit balik anda', tbOpen:'Buka tabung ›',
    cjLeft:'{a} lagi untuk tunai', cjReady:'Sedia ditunaikan bila Shopee bayar kami', cjGuest:'Log masuk dan mula isi tabung anda',
    cjBlocks:'Setiap syiling = RM1. Isi 5 untuk tunai.' });
  add('zh', { v2title:'粘贴 Shopee 链接，获得返现。', v2chipslab:'即将推出：更多商店', cjLeft:'再 {a} 即可提现', cjReady:'Shopee 付款后即可提现',
    cjGuest:'登录开始存钱', cjBlocks:'每个硬币 = RM1，集满 5 个即可提现。' });
  add('ta', { v2title:'Shopee லிங்கை ஒட்டுங்கள். கேஷ் பேக் பெறுங்கள்.', v2chipslab:'விரைவில்: மேலும் கடைகள்', cjLeft:'பணமாக்க இன்னும் {a}',
    cjReady:'Shopee எங்களுக்கு செலுத்தியதும் பணமாக்கலாம்', cjGuest:'உள்நுழைந்து உங்கள் ஜாடியை நிரப்புங்கள்',
    cjBlocks:'ஒரு நாணயம் = RM1. 5 நிரப்பினால் பணமாக்கலாம்.' });

  function lang(){ try{ return (typeof LANG !== 'undefined' && L[LANG]) ? LANG : 'en'; }catch(e){ return 'en'; } }
  function tx(k, a){ var s = (L[lang()] && L[lang()][k]) || L.en[k] || ''; if(a && typeof a === 'object'){ for(var q in a) s = s.replace('{'+q+'}', a[q]); return s; } return a ? s.replace('{a}', a) : s; }

  var css = document.createElement('style');
  css.textContent = [
    'html body #wSeg,html body #ajakBox,html body #wsAjak,html body #cbByShop{display:none!important}',
    '.hc1>#miniSave{order:1!important}','.hc1>.v2chipslab{order:6!important;margin-top:4px}','.hc1>.v2chips{order:6!important}','.cj-ex{display:block;margin-top:10px;background:rgba(255,227,120,.14);border:1px dashed #FFE378;border-radius:12px;padding:8px 10px;font-size:12.5px;color:#fff;line-height:1.4}','html body #miniSave .v2progtxt{display:none!important}',
    'html body #miniSave.minisave{background:#14254B!important;border:2px solid #FFE378!important;border-radius:20px!important;padding:16px!important}',
    'html body #miniSave .ms-top{display:flex!important;align-items:center!important;gap:14px!important}',
    'html body #miniSave .ms-cta{position:absolute!important;top:14px;right:14px}',
    '.cj-jar{width:78px;height:96px;flex-shrink:0}',
    '.cj-jar .cj-fill{transition:y .8s ease,height .8s ease}',
    '.cj-blocks{display:flex;gap:5px;margin-top:12px}',
    '.cj-blocks i{flex:1;height:16px;border-radius:5px;background:rgba(255,255,255,.16);position:relative;overflow:hidden}',
    '.cj-blocks i b{position:absolute;left:0;top:0;bottom:0;width:0;background:#F2BA25;border-radius:5px;transition:width .6s}',
    '.cj-line{display:flex;justify-content:space-between;gap:8px;margin-top:6px;font-size:12px;color:#DCE3F5}',
    '.cj-line .cj-left{color:#FFE378;font-weight:700}',
    '@keyframes cjDrop{0%{transform:translateY(-40px);opacity:0}60%{opacity:1}100%{transform:translateY(0)}}',
    '.cj-coin-new{animation:cjDrop .9s ease-out}'
  ].join('');
  document.head.appendChild(css);

  var SVG = '<svg class="cj-jar" viewBox="0 0 80 100" aria-hidden="true">'
    + '<defs><clipPath id="cjClip"><path d="M18 18H62Q72 24 72 36V88Q72 96 64 96H16Q8 96 8 88V36Q8 24 18 18Z"/></clipPath></defs>'
    + '<rect x="22" y="5" width="36" height="10" rx="3" fill="#F2BA25" stroke="#B57F08" stroke-width="1.5"/>'
    + '<rect x="32" y="8" width="16" height="3" rx="1.5" fill="#6b4600"/>'
    + '<g clip-path="url(#cjClip)"><rect class="cj-fill" x="0" y="96" width="80" height="0" fill="#FAC775"/><g class="cj-coins"></g></g>'
    + '<path d="M18 18H62Q72 24 72 36V88Q72 96 64 96H16Q8 96 8 88V36Q8 24 18 18Z" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2.5"/>'
    + '<path d="M15 34V78" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/></svg>';
  var SPOTS = [[24,88],[44,89],[60,87],[32,79],[52,78],[20,70],[40,69],[60,70],[30,60],[50,60],[22,51],[42,50],[60,52]];

  function amount(){ var e = document.getElementById('savedMini'); if(!e) return 0;
    var m = (e.textContent || '').replace(/,/g,'').match(/[0-9]+(\.[0-9]+)?/); return m ? parseFloat(m[0]) : 0; }
  function loggedIn(){ try{ return !!USER; }catch(e){ return false; } }

  var lastCoins = -1, EX = null;
  function shortName(n){ n = String(n || '').split(/,| - | – |\|/)[0].trim(); if(n.length > 30) n = n.slice(0, 30).replace(/\s+\S*$/, ''); n = n.split(/\s+/).slice(0, 4).join(' '); return n.toLowerCase().replace(/(^|\s)(\S)/g, function(m, a, b){ return a + b.toUpperCase(); }).replace(/\b(\d+)l\b/gi, '$1L'); }
  fetch('/cats.json?v=' + (window.CATV || 1)).then(function(r){ return r.json(); }).then(function(d){
    var best = null, c = d.cats || {};
    ['elektrik','dapur','rumah'].forEach(function(k){ (c[k] || []).forEach(function(x){
      if(!(x.p >= 20 && x.p <= 150 && x.cr > 0)) return; var cb = Math.floor(x.p * x.cr / 100 * 0.40 * 10 + 1e-9) / 10;
      if(!best || cb > best.cb) best = { n: shortName(x.n), p: x.p, cb: cb }; }); });
    if(best && best.cb >= 0.5){ EX = best; paint(); }
  }).catch(function(){});
  function celebrate(){
    var b = document.createElement('div'); b.textContent = tx('cjFirst');
    b.style.cssText = 'position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:99999;background:#FFE378;color:#14254B;font-weight:800;font-size:17px;padding:16px 22px;border-radius:18px;box-shadow:0 10px 30px rgba(20,37,75,.35);text-align:center;max-width:86vw';
    document.body.appendChild(b); setTimeout(function(){ b.remove(); }, 3500);
  }
  function paint(){
    var ms = document.getElementById('miniSave'); if(!ms) return;
    var top = ms.querySelector('.ms-top'); if(!top) return;
    if(!ms.querySelector('.cj-jar')){
      top.insertAdjacentHTML('afterbegin', SVG);
      var bl = document.createElement('span'); bl.className = 'cj-blocks'; bl.innerHTML = '<i><b></b></i><i><b></b></i><i><b></b></i><i><b></b></i><i><b></b></i>';
      var ln = document.createElement('span'); ln.className = 'cj-line'; ln.innerHTML = '<span class="cj-left"></span><span class="cj-onway"></span>';
      var nt = document.createElement('span'); nt.className = 'cj-note'; nt.style.cssText = 'font-size:11px;color:#B8C3E0;margin-top:4px;display:block';
      top.after(bl); bl.after(ln); ln.after(nt);
    }
    var tot = amount(), min = 5, r = Math.max(0, Math.min(1, tot / min));
    var h = Math.round(r * 74), fill = ms.querySelector('.cj-fill');
    if(fill){ fill.setAttribute('y', String(96 - h)); fill.setAttribute('height', String(h)); }
    var n = Math.min(SPOTS.length, Math.round(r * SPOTS.length)); if(tot > 0 && n === 0) n = 1;
    var cg = ms.querySelector('.cj-coins');
    if(cg && n !== lastCoins){
      var s = '';
      for(var k = 0; k < n; k++){ var p = SPOTS[k];
        s += '<g' + (lastCoins >= 0 && k >= lastCoins ? ' class="cj-coin-new"' : '') + '><ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="8" ry="4" fill="#EF9F27" stroke="#B57F08" stroke-width="1"/></g>'; }
      cg.innerHTML = s; lastCoins = n;
    }
    var bs = ms.querySelectorAll('.cj-blocks b');
    for(var i = 0; i < bs.length; i++){ bs[i].style.width = Math.max(0, Math.min(1, tot - i)) * 100 + '%'; }
    var left = Math.max(0, min - tot);
    var lf = ms.querySelector('.cj-left');
    if(lf) lf.textContent = !loggedIn() ? tx('cjGuest') : (left > 0 ? tx('cjLeft', 'RM' + left.toFixed(2)) : tx('cjReady'));
    var ow = ms.querySelector('.cj-onway'), rt = document.getElementById('retMini');
    if(ow) ow.textContent = '';
    var nt2 = ms.querySelector('.cj-note'); if(nt2) nt2.textContent = tx('cjBlocks');
    var ex = ms.querySelector('.cj-ex');
    if(tot <= 0 && EX){ if(!ex){ ex = document.createElement('span'); ex.className = 'cj-ex'; nt2.after(ex); }
      ex.textContent = tx('cjEx', { n: EX.n, p: 'RM' + EX.p.toFixed(2), a: 'RM' + EX.cb.toFixed(2) }); ex.style.display = ''; }
    else if(ex){ ex.style.display = 'none'; }
    if(tot > 0 && loggedIn()){ var fk = 'nbn-first-coin'; var seen = null; try{ seen = localStorage.getItem(fk); }catch(e){}
      if(!seen){ try{ localStorage.setItem(fk, '1'); }catch(e){} celebrate(); } }
    var row = ms.querySelector('.ms-row'); if(row) row.style.display = (rt && /[1-9]/.test(rt.textContent)) ? '' : 'none';
  }

  function run(){ try{ if(typeof applyLang === 'function') applyLang(); }catch(e){} paint(); }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  ['savedMini','retMini'].forEach(function(id){ var e = document.getElementById(id);
    if(e) new MutationObserver(paint).observe(e, { childList:true, characterData:true, subtree:true }); });
  try{ var oa = window.applyLang; if(typeof oa === 'function'){ window.applyLang = function(){ var r = oa.apply(this, arguments); try{ paint(); }catch(e){} return r; }; } }catch(e){}
  setTimeout(paint, 1500); setTimeout(paint, 4000);
})();
