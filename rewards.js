/* 25 Dec 2026 (Kaarti: "how do people see the money they earn? it is confusing"):
   ONE clear rewards view. Wording and layout only - data, APIs and the payout rules are unchanged.
   - Home: one plain line "Your rewards: RM2.40 waiting · RM5.00 ready" (guests see how it works).
   - Rewards page (#wallet): one big total + 3 plain states (waiting for Shopee / ready to withdraw / paid),
     invite-a-friend bonus shown inside the same total, a "Withdraw to DuitNow" button, one how-it-works line.
   - "Bag 1 / Bag 2" wording is gone. No "murah / cheap / cash back / duit balik" words.
   Numbers come from renderTabung() in index.html via window.__tbSplit.
   WhatsApp hook (later, NOT active): when __tbSplit.r goes up for a logged-in user, a server job could send
   a Susila.ai WhatsApp "your reward is ready" with a picture of this page. Nothing is sent from here. */
(function(){
  var L = window.NBN_LANGS || {};
  var add = function(l, o){ L[l] = Object.assign(L[l] || {}, o); };
  add('en', { rwTitle:'My Rewards', rwTotal:'Total rewards', rwHow:'Buy through NBN → Shopee confirms → withdraw to DuitNow',
    rwS1:'Waiting for Shopee to confirm', rwS1s:'Shopee is checking your order', rwS2:'Ready to withdraw', rwS2s:'Confirmed and paid by Shopee',
    rwS3:'Already paid', rwS3s:'Sent to your DuitNow', rwRef:'Includes invite-a-friend bonus: {a}', rwBtn:'Withdraw to DuitNow',
    rwNeed:'{a} more to withdraw (minimum RM5)', rwPayNote:'We pay to your DuitNow every month. Tap to check your DuitNow ID.',
    rwHome:'Your rewards: {w} waiting · {r} ready', rwGuest:'Buy through NBN → Shopee confirms → withdraw to DuitNow',
    bag1:'Waiting for Shopee', bag2:'Ready to withdraw', tbPaid:'Already paid', tbName:'My Rewards', tbOpen:'See rewards ›', yourSavings:'My Rewards', tabSave:'Rewards',
    tbNote:'Amounts are estimates until Shopee confirms the order.',
    cbMore:'A reward counts once Shopee confirms your order (a tap alone does not count) and shows as "Waiting for Shopee". When Shopee pays us, it moves to "Ready to withdraw". We pay to your DuitNow every month once it reaches RM5; smaller amounts carry forward.' });
  add('ms', { rwTitle:'Ganjaran saya', rwTotal:'Jumlah ganjaran', rwHow:'Beli melalui NBN → Shopee sahkan → keluarkan ke DuitNow',
    rwS1:'Menunggu Shopee sahkan', rwS1s:'Shopee sedang semak pesanan anda', rwS2:'Sedia dikeluarkan', rwS2s:'Shopee dah sahkan dan bayar',
    rwS3:'Sudah dibayar', rwS3s:'Masuk ke DuitNow anda', rwRef:'Termasuk bonus ajak kawan: {a}', rwBtn:'Keluarkan ke DuitNow',
    rwNeed:'{a} lagi untuk dikeluarkan (minimum RM5)', rwPayNote:'Kami bayar ke DuitNow anda setiap bulan. Tekan untuk semak ID DuitNow anda.',
    rwHome:'Ganjaran anda: {w} menunggu · {r} sedia', rwGuest:'Beli melalui NBN → Shopee sahkan → keluarkan ke DuitNow',
    bag1:'Menunggu Shopee sahkan', bag2:'Sedia dikeluarkan', tbPaid:'Sudah dibayar', tbName:'Ganjaran saya', tbOpen:'Lihat ganjaran ›', yourSavings:'Ganjaran saya', tabSave:'Ganjaran',
    tbNote:'Jumlah ialah anggaran sehingga Shopee sahkan pesanan.',
    cbMore:'Ganjaran dikira bila Shopee sahkan pesanan anda (tekan sahaja tidak dikira) dan ditunjuk sebagai "Menunggu Shopee sahkan". Bila Shopee bayar kami, ia jadi "Sedia dikeluarkan". Kami bayar ke DuitNow anda setiap bulan bila cecah RM5; jumlah lebih kecil dibawa ke bulan berikutnya.' });
  add('zh', { rwTitle:'我的奖励', rwTotal:'奖励总额', rwHow:'通过 NBN 购买 → Shopee 确认 → 提取到 DuitNow',
    rwS1:'等待 Shopee 确认', rwS1s:'Shopee 正在核对您的订单', rwS2:'可提取', rwS2s:'Shopee 已确认并付款',
    rwS3:'已支付', rwS3s:'已转入您的 DuitNow', rwRef:'含邀请好友奖励：{a}', rwBtn:'提取到 DuitNow',
    rwNeed:'再 {a} 即可提取（最低 RM5）', rwPayNote:'我们每月付款到您的 DuitNow。点击查看您的 DuitNow ID。',
    rwHome:'您的奖励：{w} 等待中 · {r} 可提取', rwGuest:'通过 NBN 购买 → Shopee 确认 → 提取到 DuitNow',
    bag1:'等待 Shopee 确认', bag2:'可提取', tbPaid:'已支付', tbName:'我的奖励', tbOpen:'查看奖励 ›', yourSavings:'我的奖励', tabSave:'奖励',
    tbNote:'在 Shopee 确认订单之前，金额为估算。',
    cbMore:'Shopee 确认您的订单后奖励才计算（仅点击不计算），显示为“等待 Shopee 确认”。Shopee 向我们付款后，变为“可提取”。达到 RM5 时我们每月付款到您的 DuitNow；较小金额结转到下月。' });
  add('ta', { rwTitle:'என் வெகுமதிகள்', rwTotal:'மொத்த வெகுமதி', rwHow:'NBN வழியாக வாங்குங்கள் → Shopee உறுதிப்படுத்தும் → DuitNow-க்கு எடுங்கள்',
    rwS1:'Shopee உறுதிக்காகக் காத்திருக்கிறது', rwS1s:'Shopee உங்கள் ஆர்டரைச் சரிபார்க்கிறது', rwS2:'எடுக்கத் தயார்', rwS2s:'Shopee உறுதிசெய்து செலுத்தியது',
    rwS3:'செலுத்தப்பட்டது', rwS3s:'உங்கள் DuitNow-க்கு அனுப்பப்பட்டது', rwRef:'நண்பரை அழைத்த போனஸ் உட்பட: {a}', rwBtn:'DuitNow-க்கு எடுங்கள்',
    rwNeed:'எடுக்க இன்னும் {a} (குறைந்தது RM5)', rwPayNote:'ஒவ்வொரு மாதமும் உங்கள் DuitNow-க்கு செலுத்துவோம். உங்கள் DuitNow ID-ஐச் சரிபார்க்கத் தட்டவும்.',
    rwHome:'உங்கள் வெகுமதி: {w} காத்திருப்பு · {r} தயார்', rwGuest:'NBN வழியாக வாங்குங்கள் → Shopee உறுதிப்படுத்தும் → DuitNow-க்கு எடுங்கள்',
    bag1:'Shopee உறுதிக்காகக் காத்திருக்கிறது', bag2:'எடுக்கத் தயார்', tbPaid:'செலுத்தப்பட்டது', tbName:'என் வெகுமதிகள்', tbOpen:'வெகுமதிகளைப் பார் ›', yourSavings:'என் வெகுமதிகள்', tabSave:'வெகுமதி',
    tbNote:'Shopee ஆர்டரை உறுதிப்படுத்தும் வரை தொகைகள் மதிப்பீடு மட்டுமே.',
    cbMore:'Shopee உங்கள் ஆர்டரை உறுதிப்படுத்தியதும் வெகுமதி கணக்கிடப்படும் (தட்டுவது மட்டும் கணக்கில் வராது), "Shopee உறுதிக்காகக் காத்திருக்கிறது" என்று காட்டப்படும். Shopee எங்களுக்குச் செலுத்தியதும் "எடுக்கத் தயார்" ஆகும். RM5 எட்டியதும் ஒவ்வொரு மாதமும் உங்கள் DuitNow-க்குச் செலுத்துவோம்; சிறிய தொகைகள் அடுத்த மாதத்திற்குக் கொண்டு செல்லப்படும்.' });

  function lang(){ try{ return (typeof LANG !== 'undefined' && L[LANG]) ? LANG : 'en'; }catch(e){ return 'en'; } }
  function tx(k, o){ var s = (L[lang()] && L[lang()][k]) || L.en[k] || ''; if(o) for(var q in o) s = s.split('{'+q+'}').join(o[q]); return s; }
  function rm(n){ return 'RM' + (Number(n) || 0).toFixed(2); }
  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]; }); }
  function loggedIn(){ try{ return !!USER; }catch(e){ return false; } }
  var MIN = 5;

  var css = document.createElement('style');
  css.textContent = [
    /* old split views that repeated the same money in other words */
    'html body #tabung .tb-pills,html body #tabung .tb-pay,html body #earnDash{display:none!important}','html body #tabung .tb-card{min-height:170px}',
    'html body #miniSave .ms-row,html body #miniSave .cj-blocks,html body #miniSave .cj-line,html body #miniSave .cj-note,html body #miniSave .v2prog,html body #miniSave .v2progtxt{display:none!important}',
    '.rw-hline{display:block;margin-top:10px;font-size:14px;font-weight:700;color:#FFE378;text-align:left;line-height:1.35}',
    '.rw-hline.g{font-weight:600;color:#DCE3F5;font-size:13px}',
    '.rw{display:flex;flex-direction:column;gap:10px;margin-top:12px}',
    '.rw-how{margin:0;background:#F1F5FB;border-radius:12px;padding:10px 12px;font-size:13.5px;font-weight:700;color:#0A2A66;line-height:1.4}',
    '.rw-st{display:flex;align-items:center;gap:12px;background:#fff;border:1px solid #E3E8F2;border-radius:14px;padding:12px 14px;min-height:56px;box-sizing:border-box}',
    '.rw-st i{width:12px;height:12px;border-radius:50%;flex-shrink:0}',
    '.rw-st .t{flex:1;min-width:0;display:flex;flex-direction:column;font-weight:700;color:#14254B;font-size:15px;line-height:1.25}',
    '.rw-st .t small{font-weight:500;color:#5b6b82;font-size:12.5px;margin-top:2px}',
    '.rw-st b{font-size:17px;color:#14254B;white-space:nowrap}',
    '.rw-st.s1 i{background:#F2B84B}.rw-st.s2{border:2px solid #1F8A4C;background:#F1FAF4}.rw-st.s2 i{background:#1F8A4C}.rw-st.s3 i{background:#2F7DD1}',
    '.rw-ref{margin:-4px 2px 0;font-size:12.5px;color:#5b6b82}',
    '.rw-btn{display:block;width:100%;min-height:52px;border:0;border-radius:14px;background:#1F8A4C;color:#fff;font-size:16px;font-weight:800;cursor:pointer;padding:12px}',
    '.rw-btn.no{background:#E9EDF4;color:#5b6b82}',
    '.rw-note{margin:0;font-size:12.5px;color:#5b6b82;text-align:center}'
  ].join('');
  document.head.appendChild(css);

  function split(){
    var s = window.__tbSplit;
    if(s) return s;
    return { w:0, r:0, p:0, ref:0, t:0, u: loggedIn() };
  }

  function paintHome(s){
    var ms = document.getElementById('miniSave'); if(!ms) return;
    var ln = ms.querySelector('.rw-hline');
    if(!ln){ ln = document.createElement('span'); ln.className = 'rw-hline'; var top = ms.querySelector('.ms-top'); if(top) top.after(ln); else ms.appendChild(ln); }
    if(loggedIn()){ ln.className = 'rw-hline'; ln.textContent = tx('rwHome', { w: rm(s.w), r: rm(s.r) }); }
    else { ln.className = 'rw-hline g'; ln.textContent = tx('rwGuest'); }
  }

  function paintPage(s){
    var tb = document.getElementById('tabung'); if(!tb) return;
    var card = tb.querySelector('.tb-card'); if(!card) return;
    var box = document.getElementById('rwBox');
    if(!box){ box = document.createElement('div'); box.id = 'rwBox'; box.className = 'rw'; card.after(box); }
    var ready = s.r >= MIN;
    var h = '<p class="rw-how">' + esc(tx('rwHow')) + '</p>' +
      '<div class="rw-st s1"><i></i><span class="t">' + esc(tx('rwS1')) + '<small>' + esc(tx('rwS1s')) + '</small></span><b class="num">' + rm(s.w) + '</b></div>' +
      '<div class="rw-st s2"><i></i><span class="t">' + esc(tx('rwS2')) + '<small>' + esc(tx('rwS2s')) + '</small></span><b class="num">' + rm(s.r) + '</b></div>' +
      '<div class="rw-st s3"><i></i><span class="t">' + esc(tx('rwS3')) + '<small>' + esc(tx('rwS3s')) + '</small></span><b class="num">' + rm(s.p) + '</b></div>' +
      (s.ref > 0 ? '<p class="rw-ref">' + esc(tx('rwRef', { a: rm(s.ref) })) + '</p>' : '') +
      '<button type="button" class="rw-btn' + (ready ? '' : ' no') + '" id="rwBtn">' + esc(ready ? tx('rwBtn') : tx('rwNeed', { a: rm(MIN - s.r) })) + '</button>' +
      '<p class="rw-note">' + esc(tx('rwPayNote')) + '</p>';
    if(box.__h !== h){ box.innerHTML = h; box.__h = h;
      /* payout rules unchanged: the button opens the existing DuitNow settings (same as the old Settings button) */
      var b = document.getElementById('rwBtn'); if(b) b.onclick = function(){ var o = document.getElementById('tbSet'); if(o) o.click(); };
    }
  }

  function paint(){ try{ var s = split(); paintHome(s); paintPage(s); }catch(e){ console.warn('rewards', e); } }
  window.nbnRewardsPaint = paint;

  function run(){ try{ if(typeof applyLang === 'function') applyLang(); }catch(e){} paint(); }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  try{ var oa = window.applyLang; if(typeof oa === 'function'){ window.applyLang = function(){ var r = oa.apply(this, arguments); try{ paint(); }catch(e){} return r; }; } }catch(e){}
  setTimeout(paint, 1500); setTimeout(paint, 4000);
})();
