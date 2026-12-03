/* 3 Dec 2026: cash back is paused (decision 2 Dec). This file hides every cash back / DuitNow payout part
   of the shop app and changes the wording. Data and admin pages are untouched.
   To bring cash back back: remove the <script src="/nocb.js"> line in index.html. */
(function(){
  var L = window.NBN_LANGS || {};
  var add = function(l, o){ L[l] = Object.assign(L[l] || {}, o); };
  var EN = {
    st4:'Get your order', cbReward:'🛍️ Your orders', yourSavings:'My orders', cbRewardLine:'',
    cbTitle:'Shop smart with NBN 🛒', cb3a:'Done:', cb3b:'Shopee delivers your order', cbMore:'',
    onlyChecked:'🧪 Pilot (beta): comparing prices across platforms is coming soon. For now, buy on Shopee through NBN.',
    commissionNote:'We may earn a small commission when you buy through our links. You never pay extra.',
    trackMsg:'Log in to save your history.', v2eyebrow:'Shop smart, save time', v2title:'Paste any link. Shop smart.',
    v2chipslab:'Shops on NBN', cbAvail:'✅ Available on Shopee', howCb:'❓ How NBN works',
    ajakMsg:'Hi! I use *NBN – Ngam Beli Ni* 🛒✈️\nShopping and travel guides in one app. Free!\n👉 {link}',
    gateT:'Log in to save your history', gateSkip:'Continue without logging in',
    storesCb:'✅ Coming soon', storesNo:'🔎 Price check only',
    storesNote:'Today NBN works with Shopee. Other shops will be added step by step.', storesActive:'Active',
    catSub:'Popular items. Tap to buy on Shopee.', catCb:'⭐ Popular', catCbNo:'⭐ Popular', c_xtra:'🔥 Hot today',
    topT:'🔥 Hot deals today', topSub:'Tap Buy to shop on Shopee.', gHi:'Paste your Shopee link above 👆 then buy as usual!',
    wB:"Hi, I'm Dayang! Paste a Shopee link and buy as usual. Going on a trip? Open Travel for free guides.",
    wInv:'🤝 Invite a friend to NBN.', wInvB:'Invite friends'
  };
  var MS = {
    st4:'Barang sampai', cbReward:'🛍️ Pesanan anda', yourSavings:'Pesanan saya', cbRewardLine:'',
    cbTitle:'Beli bijak dengan NBN 🛒', cb3a:'Siap:', cb3b:'Shopee hantar barang anda', cbMore:'',
    onlyChecked:'🧪 Pilot (beta): banding harga antara platform akan datang. Buat masa ini, beli di Shopee melalui NBN.',
    commissionNote:'Kami mungkin dapat komisen kecil apabila anda beli melalui pautan kami. Anda tidak bayar lebih.',
    trackMsg:'Log masuk untuk simpan sejarah anda.', v2eyebrow:'Beli bijak, jimat masa', v2title:'Tampal link. Beli bijak.',
    v2chipslab:'Kedai di NBN', cbAvail:'✅ Ada di Shopee', howCb:'❓ Cara NBN berfungsi',
    ajakMsg:'Hi! Aku guna *NBN – Ngam Beli Ni* 🛒✈️\nShopping dan panduan melancong dalam satu app. Percuma!\n👉 {link}',
    gateT:'Log masuk untuk simpan sejarah anda', gateSkip:'Teruskan tanpa log masuk',
    storesCb:'✅ Akan datang', storesNo:'🔎 Semak harga sahaja',
    storesNote:'Buat masa ini NBN guna Shopee. Kedai lain akan ditambah satu demi satu.', storesActive:'Aktif',
    catSub:'Barang popular. Tekan untuk beli di Shopee.', catCb:'⭐ Popular', catCbNo:'⭐ Popular', c_xtra:'🔥 Hangat hari ni',
    topT:'🔥 Hangat hari ni', topSub:'Tekan Beli untuk beli di Shopee.', gHi:'Tampal link Shopee kat atas 👆 lepas tu beli macam biasa!',
    wB:'Hai, saya Dayang! Tampal link Shopee, beli macam biasa. Nak melancong? Buka Travel untuk panduan percuma.',
    wInv:'🤝 Ajak kawan guna NBN.', wInvB:'Ajak kawan'
  };
  var ZH = Object.assign({}, EN, {
    st4:'收到商品', yourSavings:'我的订单', cbTitle:'用 NBN 聪明购物 🛒', v2eyebrow:'聪明购物，节省时间', v2title:'粘贴任何链接，聪明购物。',
    v2chipslab:'NBN 上的商店', commissionNote:'您通过我们的链接购买时，我们可能获得少量佣金。您不需多付。',
    trackMsg:'登录以保存您的记录。', gateT:'登录以保存您的记录', gateSkip:'不登录继续', topT:'🔥 今日热门', c_xtra:'🔥 今日热门',
    topSub:'点击购买，前往 Shopee。', gHi:'在上方粘贴 Shopee 链接 👆 然后照常购买！', catSub:'热门商品。点击在 Shopee 购买。'
  });
  var TA = Object.assign({}, EN, {
    st4:'பொருள் வந்து சேரும்', yourSavings:'என் ஆர்டர்கள்', cbTitle:'NBN உடன் புத்திசாலியாக வாங்குங்கள் 🛒',
    v2eyebrow:'புத்திசாலியாக வாங்குங்கள், நேரத்தை மிச்சப்படுத்துங்கள்', v2title:'எந்த லிங்கையும் ஒட்டுங்கள். புத்திசாலியாக வாங்குங்கள்.',
    v2chipslab:'NBN-இல் உள்ள கடைகள்', commissionNote:'எங்கள் லிங்க் மூலம் வாங்கும்போது எங்களுக்கு சிறிய கமிஷன் கிடைக்கலாம். நீங்கள் கூடுதலாக செலுத்த வேண்டாம்.',
    trackMsg:'உங்கள் வரலாற்றைச் சேமிக்க உள்நுழையவும்.', gateT:'உங்கள் வரலாற்றைச் சேமிக்க உள்நுழையவும்', gateSkip:'உள்நுழையாமல் தொடரவும்',
    topT:'🔥 இன்றைய ஹாட்', c_xtra:'🔥 இன்றைய ஹாட்', topSub:'Shopee-யில் வாங்க Buy அழுத்தவும்.',
    gHi:'மேலே Shopee லிங்கை ஒட்டுங்கள் 👆 பிறகு வழக்கம்போல் வாங்குங்கள்!', catSub:'பிரபலமான பொருட்கள். Shopee-யில் வாங்க தட்டவும்.'
  });
  add('en', EN); add('ms', MS); add('zh', ZH); add('ta', TA);

  try {
    Object.assign(GUEST_TXT, { en:'🛒 Free to use. Log in to save your history.', ms:'🛒 Percuma. Log masuk untuk simpan sejarah anda.', zh:'🛒 免费使用。登录以保存记录。', ta:'🛒 இலவசம். வரலாற்றைச் சேமிக்க உள்நுழையவும்.' });
    Object.assign(GUEST_CB, { en:'Log in to save this order in your history', ms:'Log masuk untuk simpan pesanan ini', zh:'登录以保存此订单', ta:'இந்த ஆர்டரைச் சேமிக்க உள்நுழையவும்' });
    Object.assign(GUEST_TOAST, { en:'Opening Shopee.', ms:'Buka Shopee.', zh:'正在打开 Shopee。', ta:'Shopee திறக்கிறது.' });
  } catch(e) {}

  var css = document.createElement('style');
  css.textContent = 'html body #tabSave,#miniSave,#guestBar,#wSeg,#tabung,#earnDash,#cbByShop,#ajakBox,#wsAjak,#wallet .note.warn,.nocb-hide{display:none!important}';
  document.head.appendChild(css);

  function hideMe(){
    var x = document.querySelector('#me .sub[data-t="cbPaidTo"]'); if(!x) return;
    var off = function(e){ if(e){ e.classList.add('nocb-hide'); e.style.setProperty('display','none','important'); } };
    var it = x.closest('.item'); off(it);
    var g = it && it.closest('.p-grp'); if(g && !g.querySelector('.item:not(.nocb-hide),.p-row')){ off(g); var h = g.previousElementSibling; if(h && h.classList.contains('p-gh')) off(h); }
  }
  /* Leftover hard-coded phrases (category tabs, categories page) */
  var REP = [[/Top cash back today/g,'Hot deals today'],[/Top cash back/g,'Hot today'],[/Duit balik tinggi hari ni/g,'Hangat hari ni'],[/Duit balik tinggi/g,'Hangat hari ni']];
  function fix(root){
    var w = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT), n;
    while((n = w.nextNode())){ var v = n.nodeValue, o = v; if(!/cash back|duit balik/i.test(v)) continue;
      REP.forEach(function(r){ v = v.replace(r[0], r[1]); }); if(v !== o) n.nodeValue = v; }
  }
  function box(){ var e = document.querySelector('[data-t="st4"]'), li = e && e.closest('li'), sv = li && li.querySelector('svg');
    if(sv && !sv.dataset.nocb){ sv.dataset.nocb = 1; sv.innerHTML = '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>'; } }
  function run(){ box(); try{ if(typeof applyLang === 'function') applyLang(); }catch(e){} hideMe(); fix(); }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else setTimeout(run, 0);
  window.addEventListener('load', function(){ run(); setTimeout(run, 800); });
  var t; new MutationObserver(function(){ clearTimeout(t); t = setTimeout(function(){ hideMe(); fix(); }, 150); })
    .observe(document.documentElement, { childList:true, subtree:true });
  /* Anyone landing on the old wallet page goes Home */
  document.addEventListener('click', function(e){ if(e.target.closest && e.target.closest('#tabSave,#miniSave')){ e.preventDefault(); e.stopPropagation(); } }, true);

  /* 3 Dec 2026: the invite box lived inside the hidden Wallet, so "Invite friends" did nothing.
     Invite now opens WhatsApp straight away with the user's invite link. */
  var INV = { en:'🤝 Invite friends on WhatsApp', ms:'🤝 Ajak kawan di WhatsApp', zh:'🤝 在 WhatsApp 邀请朋友', ta:'🤝 WhatsApp-இல் நண்பர்களை அழையுங்கள்' };
  function curLang(){ try{ return (typeof LANG !== 'undefined' && L[LANG]) ? LANG : 'en'; }catch(e){ return 'en'; } }
  async function inviteLink(){
    var code = '';
    try{
      if(typeof sb !== 'undefined' && sb && typeof USER !== 'undefined' && USER){
        var r = await sb.rpc('my_referrals');
        code = (r && r.data && r.data.code) ? r.data.code : USER.id.replace(/-/g,'').slice(0,10);
      }
    }catch(e){ try{ if(USER) code = USER.id.replace(/-/g,'').slice(0,10); }catch(e2){} }
    return 'https://ngambelini.com/' + (code ? '?ajak=' + code : '');
  }
  function invite(){
    var w = null; try{ w = window.open('about:blank', '_blank'); }catch(e){}
    inviteLink().then(function(link){
      var tpl = (L[curLang()] && L[curLang()].ajakMsg) || EN.ajakMsg;
      var url = 'https://wa.me/?text=' + encodeURIComponent(tpl.replace('{link}', link));
      try{ track('join', 'invite_sent'); }catch(e){}
      if(w && !w.closed) w.location.href = url; else location.href = url;
    });
  }
  window.nbnInvite = invite;
  document.addEventListener('click', function(e){ if(e.target.closest && e.target.closest('#wInv,#nbnInvBtn')) invite(); }, true);
  function invBtn(){
    var me = document.getElementById('me'); if(!me) return;
    var b = document.getElementById('nbnInvBtn');
    if(!b){
      b = document.createElement('button'); b.type = 'button'; b.id = 'nbnInvBtn'; b.className = 'btn-wide';
      b.style.cssText = 'background:#25D366;color:#fff';
      var after = document.getElementById('meWelcome') || me.firstElementChild;
      if(after && after.parentNode === me) after.after(b); else me.prepend(b);
    }
    var txt = INV[curLang()] || INV.en; if(b.textContent !== txt) b.textContent = txt;
  }
  /* 3 Dec 2026: Shopee only. Other shops (Involve Asia links) are hidden, and a typed search goes straight to Shopee.
     To bring other shops back: delete this block. */
  var css2 = document.createElement('style');
  css2.textContent = 'html body #v2Chips button[data-go="more"],#shopPick button:not([data-shop="Shopee"]),#moreShopsPage,#goLazada,.nocb-shop{display:none!important}';
  document.head.appendChild(css2);
  window.openMoreShops = function(){}; window.openStores = function(){};
  var SHOP_TXT = /^(🏬\s*)?(Stores|Kedai|கடைகள்|商店)$|^More shops|^Kedai lain|^Other shops/i;
  function hideShops(){
    var els = document.querySelectorAll('button,a,summary,[role="button"]');
    for(var i = 0; i < els.length; i++){
      var e = els[i]; if(e.classList.contains('nocb-shop')) continue;
      var tx = (e.textContent || '').replace(/[›»]/g, '').trim();
      if(tx && tx.length < 40 && SHOP_TXT.test(tx)){ var d = e.closest('details') || e; d.classList.add('nocb-shop'); }
    }
  }
  function shopeeSearch(term){
    var u = 'https://shopee.com.my/search?keyword=' + encodeURIComponent(term);
    try{ track('search', 'shopee ' + term); }catch(e){}
    if(typeof openShopee === 'function') openShopee(u);
    else window.open(typeof shopeeDirect === 'function' ? shopeeDirect(u) : u, '_blank');
  }
  if(typeof window.search === 'function' && !window.search.__nocb){
    var origSearch = window.search;
    window.search = function(term, fromLinkDone){
      var s = String(term || '').trim();
      if(!fromLinkDone && s && !/https?:\/\//i.test(s)){ shopeeSearch(s); return; }
      return origSearch.apply(this, arguments);
    };
    window.search.__nocb = true;
  }
  window.addEventListener('load', function(){ hideShops(); setTimeout(hideShops, 800); });
  var t2; new MutationObserver(function(){ clearTimeout(t2); t2 = setTimeout(hideShops, 150); })
    .observe(document.documentElement, { childList:true, subtree:true });

  window.addEventListener('load', function(){ invBtn(); setTimeout(invBtn, 800); });
  new MutationObserver(function(){ if(!document.getElementById('nbnInvBtn')) invBtn(); })
    .observe(document.documentElement, { childList:true, subtree:true });
})();
