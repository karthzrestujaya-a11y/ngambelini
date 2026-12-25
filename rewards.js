/* v2 25 Dec 2026 (Kaarti: "is this the best layout?"): premium rewards view - hero total + progress to RM5,
   coloured state chips, 4-step timeline, big withdraw button, Susila.ai helper, 3D icons (img/rw, ElevenLabs).
   Data and payout rules unchanged. v1 notes below.
   25 Dec 2026 (Kaarti: "how do people see the money they earn? it is confusing"):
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


  add('en', { rwHero:'My Rewards', rwReady:'ready to withdraw', rwProg:'{a} of RM5 ready to withdraw', rwProgOk:'You can withdraw now',
    rwSusTag:'Susila.ai · NBN helper', rwSusR:'Your rewards are ready! {a} can go to your DuitNow now.',
    rwSusN:'Only {a} more and you can withdraw. Keep buying through NBN.', rwSusW:'Shopee is checking your orders. I will tell you when your rewards are ready.',
    rwSusG:'Buy through NBN and I will track your rewards for you.', rwCel:'{a} is ready for you', rwCelS:'Withdraw to your DuitNow in one tap',
    rwT1:'You buy', rwT2:'Shopee confirms', rwT3:'Ready', rwT4:'Paid', rwSteps:'How it works', rwChW:'waiting', rwChR:'ready', rwChP:'paid' });
  add('ms', { rwHero:'Ganjaran saya', rwReady:'sedia dikeluarkan', rwProg:'{a} daripada RM5 sedia dikeluarkan', rwProgOk:'Anda boleh keluarkan sekarang',
    rwSusTag:'Susila.ai · Pembantu NBN', rwSusR:'Ganjaran anda sedia! {a} boleh masuk DuitNow anda sekarang.',
    rwSusN:'Lagi {a} sahaja, anda boleh keluarkan. Teruskan beli melalui NBN.', rwSusW:'Shopee sedang semak pesanan anda. Saya akan beritahu bila ganjaran sedia.',
    rwSusG:'Beli melalui NBN, saya jejak ganjaran anda.', rwCel:'{a} sedia untuk anda', rwCelS:'Keluarkan ke DuitNow dengan satu tekan',
    rwT1:'Anda beli', rwT2:'Shopee sahkan', rwT3:'Sedia', rwT4:'Dibayar', rwSteps:'Cara ia berfungsi', rwChW:'menunggu', rwChR:'sedia', rwChP:'dibayar' });
  add('zh', { rwHero:'我的奖励', rwReady:'可提取', rwProg:'RM5 中已有 {a} 可提取', rwProgOk:'现在可以提取',
    rwSusTag:'Susila.ai · NBN 助手', rwSusR:'您的奖励已就绪！{a} 现在可以转入您的 DuitNow。',
    rwSusN:'再 {a} 就能提取。继续通过 NBN 购买吧。', rwSusW:'Shopee 正在核对您的订单，奖励就绪时我会通知您。',
    rwSusG:'通过 NBN 购买，我帮您追踪奖励。', rwCel:'{a} 已为您准备好', rwCelS:'一键提取到 DuitNow',
    rwT1:'您购买', rwT2:'Shopee 确认', rwT3:'可提取', rwT4:'已支付', rwSteps:'如何运作', rwChW:'等待中', rwChR:'可提取', rwChP:'已支付' });
  add('ta', { rwHero:'என் வெகுமதிகள்', rwReady:'எடுக்கத் தயார்', rwProg:'RM5-ல் {a} எடுக்கத் தயார்', rwProgOk:'இப்போது எடுக்கலாம்',
    rwSusTag:'Susila.ai · NBN உதவியாளர்', rwSusR:'உங்கள் வெகுமதி தயார்! {a} இப்போது உங்கள் DuitNow-க்கு அனுப்பலாம்.',
    rwSusN:'இன்னும் {a} மட்டுமே, பிறகு எடுக்கலாம். NBN வழியாகத் தொடர்ந்து வாங்குங்கள்.', rwSusW:'Shopee உங்கள் ஆர்டர்களைச் சரிபார்க்கிறது. வெகுமதி தயாரானதும் சொல்வேன்.',
    rwSusG:'NBN வழியாக வாங்குங்கள், உங்கள் வெகுமதியை நான் கண்காணிப்பேன்.', rwCel:'{a} உங்களுக்குத் தயார்', rwCelS:'ஒரே தட்டலில் DuitNow-க்கு எடுங்கள்',
    rwT1:'நீங்கள் வாங்குகிறீர்கள்', rwT2:'Shopee உறுதி', rwT3:'தயார்', rwT4:'செலுத்தப்பட்டது', rwSteps:'எப்படி வேலை செய்கிறது', rwChW:'காத்திருப்பு', rwChR:'தயார்', rwChP:'செலுத்தப்பட்டது' });

  /* 25 Dec 2026 friend reward v2 (Kaarti approved): RM5 to the inviter, shown in-app only */
  add('en', { frT:'Invite a friend, get a RM5 Ganjaran', frS:'Your friend joins with your link. When their first Shopee order through NBN (RM30 or more) is confirmed by Shopee, RM5 is added to your rewards.', frW:'Waiting', frWs:'{n} friend(s) joined', frR:'Ready', frWk:'This week: {n}/3', frBtn:'Invite on WhatsApp', frLogin:'Log in to get your invite link', frOff:'The friend reward has ended (budget used up). Thank you!', frRules:'Max 3 rewarded friends a week · RM5 for you, the inviter · Shopee orders only · new accounts only · free AI trip plan stays', frMsg:'Hi! I use *NBN – Ngam Beli Ni* 🛒✈️\nShop on Shopee as usual and get *Ganjaran*, plus free travel guides.\n👉 {link}', frTnc:'Terms' });
  add('ms', { frT:'Ajak kawan, dapat Ganjaran RM5', frS:'Kawan daftar guna link anda. Bila pesanan Shopee pertama mereka melalui NBN (RM30 ke atas) disahkan Shopee, RM5 masuk ke ganjaran anda.', frW:'Menunggu', frWs:'{n} kawan sudah daftar', frR:'Sedia', frWk:'Minggu ini: {n}/3', frBtn:'Ajak di WhatsApp', frLogin:'Log masuk untuk dapat link jemputan anda', frOff:'Ganjaran ajak kawan sudah tamat (bajet habis). Terima kasih!', frRules:'Maksimum 3 kawan seminggu · RM5 untuk anda yang mengajak · pesanan Shopee sahaja · akaun baharu sahaja · plan trip AI percuma kekal', frMsg:'Hi! Aku guna *NBN – Ngam Beli Ni* 🛒✈️\nBeli kat Shopee macam biasa dan dapat *Ganjaran*, plus panduan melancong percuma.\n👉 {link}', frTnc:'Terma' });
  add('zh', { frT:'邀请好友，获得 RM5 奖励', frS:'好友通过您的链接注册。当他们通过 NBN 的第一笔 Shopee 订单（RM30 或以上）获 Shopee 确认后，RM5 将加入您的奖励。', frW:'等待中', frWs:'{n} 位好友已注册', frR:'可提取', frWk:'本周：{n}/3', frBtn:'在 WhatsApp 邀请', frLogin:'登录以获取您的邀请链接', frOff:'邀请好友奖励已结束（预算已用完）。谢谢！', frRules:'每周最多 3 位好友 · RM5 给邀请人 · 仅限 Shopee 订单 · 仅限新账户 · 免费 AI 行程保留', frMsg:'Hi! 我在用 *NBN – Ngam Beli Ni* 🛒✈️\n照常在 Shopee 购物即可获得*奖励*，还有免费旅游指南。\n👉 {link}', frTnc:'条款' });
  add('ta', { frT:'நண்பரை அழையுங்கள், RM5 வெகுமதி பெறுங்கள்', frS:'உங்கள் லிங்க் மூலம் நண்பர் பதிவு செய்கிறார். NBN வழியாக அவரது முதல் Shopee ஆர்டர் (RM30 அல்லது அதற்கு மேல்) Shopee உறுதி செய்தவுடன், RM5 உங்கள் வெகுமதியில் சேரும்.', frW:'காத்திருப்பு', frWs:'{n} நண்பர்(கள்) சேர்ந்தனர்', frR:'தயார்', frWk:'இந்த வாரம்: {n}/3', frBtn:'WhatsApp-இல் அழையுங்கள்', frLogin:'உங்கள் அழைப்பு லிங்க் பெற உள்நுழையுங்கள்', frOff:'நண்பர் வெகுமதி முடிந்தது (பட்ஜெட் தீர்ந்தது). நன்றி!', frRules:'வாரம் அதிகபட்சம் 3 நண்பர்கள் · RM5 அழைப்பவருக்கு · Shopee ஆர்டர்கள் மட்டும் · புதிய கணக்குகள் மட்டும் · இலவச AI பயணத் திட்டம் தொடரும்', frMsg:'Hi! நான் *NBN – Ngam Beli Ni* பயன்படுத்துகிறேன் 🛒✈️\nShopee-இல் வழக்கம் போல் வாங்கி *வெகுமதி* பெறுங்கள், இலவச பயண வழிகாட்டிகளும் உண்டு.\n👉 {link}', frTnc:'விதிமுறைகள்' });
  function lang(){ try{ return (typeof LANG !== 'undefined' && L[LANG]) ? LANG : 'en'; }catch(e){ return 'en'; } }
  function tx(k, o){ var s = (L[lang()] && L[lang()][k]) || L.en[k] || ''; if(o) for(var q in o) s = s.split('{'+q+'}').join(o[q]); return s; }
  function rm(n){ return 'RM' + (Number(n) || 0).toFixed(2); }
  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]; }); }
  function loggedIn(){ try{ return !!USER; }catch(e){ return false; } }
  var MIN = 5, IMG = '/img/rw/', SUS = '/icons/susila.jpg';

  var css = document.createElement('style');
  css.textContent = [
    'html body #tabung .tb-pills,html body #tabung .tb-pay,html body #earnDash{display:none!important}',
    'html body #tabung .tb-card.rw-old{display:none!important}',
    'html body #miniSave .ms-row,html body #miniSave .cj-blocks,html body #miniSave .cj-line,html body #miniSave .cj-note,html body #miniSave .v2prog,html body #miniSave .v2progtxt{display:none!important}',
    /* home rewards card */
    'html body #miniSave .ms-coin,html body #miniSave .ms-top>svg{display:none!important}',
    'html body #miniSave .ms-top{display:flex!important;align-items:center;gap:12px}',
    'html body #miniSave .ms-cta{position:static!important;display:inline-flex!important;align-items:center;justify-content:center;align-self:flex-start;margin-top:12px;min-height:44px;padding:0 16px;border-radius:999px;background:#FFD54A!important;color:#0A2A66!important;font-weight:800}',
    '.rw-hjar{width:72px;height:62px;object-fit:contain;flex:none;filter:drop-shadow(0 3px 6px rgba(0,0,0,.35))}',
    '.rw-hbox{display:flex;flex-direction:column;gap:8px;margin-top:10px;width:100%}',
    '.rw-chips{display:flex;flex-wrap:wrap;gap:6px}',
    '.rw-chip{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:5px 11px;font-size:13px;font-weight:800;line-height:1.2;white-space:nowrap}',
    '.rw-chip i{width:8px;height:8px;border-radius:50%;flex:none}',
    '.rw-chip.w{background:#FFF1D2;color:#8A5300}.rw-chip.w i{background:#F2A81D}',
    '.rw-chip.r{background:#DDF6E6;color:#0F6B37}.rw-chip.r i{background:#1FA35B}',
    '.rw-chip.p{background:#E1EEFD;color:#1B5DAA}.rw-chip.p i{background:#2F7DD1}',
    '.rw-bar{height:8px;border-radius:999px;background:rgba(255,255,255,.18);overflow:hidden}',
    '.rw-bar b{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#FFD54A,#3DDC84);min-width:6px}',
    '.rw-bart{font-size:12.5px;font-weight:700;color:#DCE7FF;text-align:left}',
    '.rw-hg{font-size:13px;font-weight:600;color:#DCE3F5;text-align:left;line-height:1.35}',
    /* page */
    '.rw{display:flex;flex-direction:column;gap:14px}',
    '.rw-hero{position:relative;overflow:hidden;border-radius:24px;padding:20px 18px 18px;color:#fff;background:radial-gradient(120% 90% at 100% 0%,#2F6FD6 0%,rgba(47,111,214,0) 55%),linear-gradient(155deg,#16408A 0%,#0A2A66 55%,#071C47 100%);box-shadow:0 14px 34px rgba(10,42,102,.28)}',
    '.rw-hero:before{content:"";position:absolute;right:-30px;top:-10px;width:210px;height:210px;border-radius:50%;background:radial-gradient(circle,rgba(255,236,170,.55) 0%,rgba(255,236,170,.12) 45%,rgba(255,236,170,0) 70%)}',
    '.rw-hero .rw-jarimg{position:absolute;right:6px;top:14px;width:132px;height:auto;filter:drop-shadow(0 10px 16px rgba(0,0,0,.35))}',
    '.rw-hero .lab{position:relative;font-size:13px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#FFE38A}',
    '.rw-hero .big{position:relative;font-size:44px;font-weight:900;line-height:1.05;margin:6px 0 2px;letter-spacing:-.02em}',
    '.rw-hero .big small{font-size:22px;font-weight:800;margin-right:2px;opacity:.9}',
    '.rw-hero .sub{position:relative;font-size:13px;color:#C9D7F3;margin-bottom:14px;max-width:calc(100% - 128px)}',
    '.rw-hero .rw-chips{position:relative;margin-bottom:14px}',
    '.rw-hero .rw-bar{position:relative;height:10px;background:rgba(255,255,255,.16)}',
    '.rw-hero .rw-bart{position:relative;margin-top:8px;display:flex;justify-content:space-between;gap:8px;color:#E3ECFF}',
    '.rw-sus{display:flex;align-items:flex-start;gap:12px;background:#fff;border:1px solid #E3E8F2;border-radius:18px;padding:12px 14px;box-shadow:0 4px 14px rgba(20,37,73,.06)}',
    '.rw-sus img{width:48px;height:48px;border-radius:50%;object-fit:cover;flex:none;border:2px solid #1FA35B}',
    '.rw-sus .b{flex:1;min-width:0}',
    '.rw-sus .n{font-size:12px;font-weight:800;color:#1FA35B;margin-bottom:3px}',
    '.rw-sus p{margin:0;font-size:14.5px;line-height:1.4;font-weight:600;color:#14254B}',
    '.rw-cta{display:flex;flex-direction:column;gap:12px;border-radius:22px;padding:16px;background:linear-gradient(160deg,#EFFFF5,#D8F5E3);border:1px solid #B9E8CB}',
    '.rw-cta.no{background:#F5F7FB;border-color:#E3E8F2}',
    '.rw-cta .row{display:flex;align-items:center;gap:12px}',
    '.rw-cta .row img{width:84px;height:auto;flex:none;filter:drop-shadow(0 6px 10px rgba(0,0,0,.18))}',
    '.rw-cta .row b{display:block;font-size:20px;font-weight:900;color:#0F5530;line-height:1.2}',
    '.rw-cta .row span{display:block;font-size:13.5px;color:#2C6B47;margin-top:2px}',
    '.rw-btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:58px;border:0;border-radius:16px;background:linear-gradient(180deg,#22B562,#178A49);color:#fff;font-size:17px;font-weight:900;cursor:pointer;padding:12px 16px;box-shadow:0 8px 18px rgba(23,138,73,.35);letter-spacing:.01em}',
    '.rw-btn:active{transform:translateY(1px)}',
    '.rw-btn.no{background:#E4E9F2;color:#4C5B74;box-shadow:none;font-size:15px;font-weight:800}',
    '.rw-card{background:#fff;border:1px solid #E3E8F2;border-radius:20px;padding:14px;box-shadow:0 4px 14px rgba(20,37,73,.05)}',
    '.rw-card h3{margin:0 0 12px;font-size:14px;font-weight:800;color:#5B6B82;text-transform:uppercase;letter-spacing:.05em}',
    '.rw-tl{display:grid;grid-template-columns:repeat(4,1fr);position:relative;margin:0;padding:0;list-style:none}',
    '.rw-tl:before{content:"";position:absolute;left:12.5%;right:12.5%;top:15px;height:4px;border-radius:4px;background:#E3E8F2}',
    '.rw-tl .fill{position:absolute;left:12.5%;top:15px;height:4px;border-radius:4px;background:linear-gradient(90deg,#F2A81D,#1FA35B)}',
    '.rw-tl li{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;font-size:12px;font-weight:700;color:#7A879B;line-height:1.25;padding:0 2px}',
    '.rw-tl li i{width:34px;height:34px;border-radius:50%;background:#fff;border:3px solid #E3E8F2;display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:900;font-size:14px;color:#9AA6B8;box-sizing:border-box}',
    '.rw-tl li.on{color:#14254B}.rw-tl li.on i{background:#1FA35B;border-color:#1FA35B;color:#fff}',
    '.rw-tl li.now i{background:#F2A81D;border-color:#F2A81D;color:#fff;box-shadow:0 0 0 5px rgba(242,168,29,.22)}',
    '.rw-sts{display:grid;grid-template-columns:1fr;gap:10px}',
    '.rw-st{display:flex;align-items:center;gap:12px;border-radius:18px;padding:10px 14px 10px 10px;min-height:72px;box-sizing:border-box;background:#fff;border:1px solid #E3E8F2}',
    '.rw-st img{width:52px;height:52px;object-fit:contain;flex:none}',
    '.rw-st .t{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;font-size:15px;font-weight:800;color:#14254B;line-height:1.25}',
    '.rw-st .t small{font-weight:500;color:#5B6B82;font-size:12.5px}',
    '.rw-st .t .rw-chip{align-self:flex-start;font-size:11.5px;padding:3px 9px}',
    '.rw-st b{font-size:18px;font-weight:900;color:#14254B;white-space:nowrap}',
    '.rw-st.s1{background:linear-gradient(90deg,#FFF8E8,#fff 70%)}.rw-st.s2{background:linear-gradient(90deg,#EAFBF1,#fff 70%);border:2px solid #1FA35B}.rw-st.s3{background:linear-gradient(90deg,#EEF5FE,#fff 70%)}',
    '.rw-ref{margin:0;display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:#5B3FA8;background:#F3EEFF;border-radius:14px;padding:10px 12px}',
    '.rw-note{margin:0;font-size:12.5px;color:#5B6B82;text-align:center;line-height:1.45}',
    '.rw-fr{background:linear-gradient(135deg,#FFF6E0,#fff 60%);border:2px solid #E9C46A;border-radius:22px;padding:16px;display:flex;flex-direction:column;gap:10px}',
    '.rw-fr h3{margin:0;font-size:17px;color:#14254B;font-weight:900}.rw-fr p{margin:0;font-size:13.5px;color:#3B4A63;line-height:1.45}',
    '.rw-fr .frs{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.rw-fr .frs div{background:#fff;border-radius:14px;padding:9px 8px;text-align:center;box-shadow:0 2px 6px rgba(20,37,73,.08)}',
    '.rw-fr .frs b{display:block;font-size:17px;color:#14254B}.rw-fr .frs span{font-size:11.5px;color:#5B6B82;font-weight:700}',
    '.rw-fr .frb{min-height:48px;border:0;border-radius:14px;background:#1FA35B;color:#fff;font-weight:900;font-size:16px;cursor:pointer}',
    '.rw-fr .frr{font-size:11.5px;color:#6B5A2E}.rw-fr .frr a{color:#14254B;font-weight:800}',
    '@media (min-width:700px){.rw-sts{grid-template-columns:repeat(3,1fr)}.rw-st{flex-direction:column;align-items:flex-start;padding:14px}.rw-st b{font-size:22px}.rw-hero{padding:26px 26px 22px}.rw-hero .rw-jarimg{width:170px;right:24px}.rw-hero .big{font-size:54px}.rw-tl li{font-size:13px}}',
    '@media (max-width:370px){.rw-hero .rw-jarimg{width:108px}.rw-hero .big{font-size:38px}.rw-hero .sub{max-width:calc(100% - 104px)}.rw-tl li{font-size:11px}}'
  ].join('');
  document.head.appendChild(css);

  function split(){ return window.__tbSplit || { w:0, r:0, p:0, ref:0, t:0, u: loggedIn() }; }
  function chip(c, a, k){ return '<span class="rw-chip ' + c + '"><i></i>' + esc(a ? rm(a) + ' ' : '') + esc(tx(k)) + '</span>'; }
  function pct(r){ return Math.max(0, Math.min(100, (Number(r) || 0) / MIN * 100)); }

  function paintHome(s){
    var ms = document.getElementById('miniSave'); if(!ms) return;
    var old = ms.querySelector('.rw-hline'); if(old) old.remove();
    var top = ms.querySelector('.ms-top');
    if(top && !top.querySelector('.rw-hjar')){ var j = document.createElement('img'); j.className = 'rw-hjar'; j.src = IMG + 'rw-jar.webp'; j.alt = ''; top.insertBefore(j, top.firstChild); }
    var box = ms.querySelector('.rw-hbox');
    if(!box){ box = document.createElement('span'); box.className = 'rw-hbox'; if(top) top.after(box); else ms.appendChild(box); }
    var h = loggedIn()
      ? '<span class="rw-chips">' + chip('w', s.w, 'rwChW') + chip('r', s.r, 'rwChR') + '</span>' +
        '<span class="rw-bar"><b style="width:' + pct(s.r) + '%"></b></span>' +
        '<span class="rw-bart">' + esc(s.r >= MIN ? tx('rwProgOk') : tx('rwProg', { a: rm(s.r) })) + '</span>'
      : '<span class="rw-hg">' + esc(tx('rwGuest')) + '</span>';
    if(box.__h !== h){ box.innerHTML = h; box.__h = h; }
  }

  function step(s){ if(s.p > 0 && s.r <= 0 && s.w <= 0) return 4; if(s.r > 0) return 3; if(s.w > 0) return 2; return 1; }

  function friendCard(){
    var u = loggedIn(), R = window.__ref || null;
    if(!u) return '<div class="rw-fr" id="rwFr"><h3>' + esc(tx('frT')) + '</h3><p>' + esc(tx('frS')) + '</p><button type="button" class="frb" id="frLogin">' + esc(tx('frLogin')) + '</button><div class="frr">' + esc(tx('frRules')) + ' · <a href="/terms.html#kawan">' + esc(tx('frTnc')) + '</a></div></div>';
    if(R && R.open === false) return '<div class="rw-fr" id="rwFr"><h3>' + esc(tx('frT')) + '</h3><p>' + esc(tx('frOff')) + '</p></div>';
    var pend = R ? Number(R.pending || 0) : 0, ready = R ? Number(R.ready_rm || 0) : 0, wk = R ? Number(R.week_used || 0) : 0;
    return '<div class="rw-fr" id="rwFr"><h3>' + esc(tx('frT')) + '</h3><p>' + esc(tx('frS')) + '</p>' +
      '<div class="frs"><div><b class="num">' + rm(pend * 5) + '</b><span>' + esc(tx('frW')) + '</span></div>' +
      '<div><b class="num">' + rm(ready) + '</b><span>' + esc(tx('frR')) + '</span></div>' +
      '<div><b class="num">' + wk + '/3</b><span>' + esc(tx('frWk', { n: wk }).split(':')[0]) + '</span></div></div>' +
      '<p style="font-size:12.5px;color:#5B6B82">' + esc(tx('frWs', { n: R ? Number(R.joined || 0) : 0 })) + '</p>' +
      '<button type="button" class="frb" id="frInvite">' + esc(tx('frBtn')) + ' ›</button>' +
      '<div class="frr">' + esc(tx('frRules')) + ' · <a href="/terms.html#kawan">' + esc(tx('frTnc')) + '</a></div></div>';
  }
  function wireFriend(){
    var b = document.getElementById('frInvite');
    if(b) b.onclick = function(){ var R = window.__ref || {}; var link = 'https://ngambelini.com/' + (R.code ? '?ajak=' + R.code : '');
      try{ if(typeof track === 'function') track('join', 'invite_sent'); }catch(e){}
      window.open('https://wa.me/?text=' + encodeURIComponent(tx('frMsg', { link: link })), '_blank'); };
    var l = document.getElementById('frLogin');
    if(l) l.onclick = function(){ try{ if(typeof goLogin === 'function') goLogin(); else if(typeof show === 'function') show('join'); }catch(e){} };
  }

  function paintPage(s){
    var tb = document.getElementById('tabung'); if(!tb) return;
    var card = tb.querySelector('.tb-card'); if(!card) return;
    card.classList.add('rw-old');
    var box = document.getElementById('rwBox');
    if(!box){ box = document.createElement('div'); box.id = 'rwBox'; box.className = 'rw'; card.after(box); }
    var u = loggedIn(), ready = s.r >= MIN, st = step(s);
    var sus = !u ? tx('rwSusG') : ready ? tx('rwSusR', { a: rm(s.r) }) : s.r > 0 ? tx('rwSusN', { a: rm(MIN - s.r) }) : s.w > 0 ? tx('rwSusW') : tx('rwSusG');
    var t = Number(s.t) || 0, ti = Math.floor(t), td = (t - ti).toFixed(2).slice(1);
    var tl = ['rwT1','rwT2','rwT3','rwT4'].map(function(k, i){
      var n = i + 1, c = n < st || (n === st && st === 4) ? 'on' : n === st ? 'now' : '';
      return '<li class="' + c + '"><i>' + (c === 'on' ? '✓' : n) + '</i>' + esc(tx(k)) + '</li>';
    }).join('');
    var fill = st >= 4 ? 75 : (st - 1) * 25;
    var h =
      '<div class="rw-hero"><img class="rw-jarimg" src="' + IMG + 'rw-jar.webp" alt="">' +
        '<div class="lab">' + esc(tx('rwHero')) + '</div>' +
        '<div class="big num"><small>RM</small>' + ti + td + '</div>' +
        '<div class="sub">' + esc(s.ref > 0 ? tx('rwRef', { a: rm(s.ref) }) : tx('rwTotal')) + '</div>' +
        '<div class="rw-chips">' + chip('w', s.w, 'rwChW') + chip('r', s.r, 'rwChR') + chip('p', s.p, 'rwChP') + '</div>' +
        '<div class="rw-bar"><b style="width:' + pct(s.r) + '%"></b></div>' +
        '<div class="rw-bart"><span>' + esc(ready ? tx('rwProgOk') : tx('rwProg', { a: rm(s.r) })) + '</span><span>RM5</span></div>' +
      '</div>' +
      '<div class="rw-sus"><img src="' + SUS + '" alt="Susila.ai"><div class="b"><div class="n">' + esc(tx('rwSusTag')) + '</div><p>' + esc(sus) + '</p></div></div>' +
      '<div class="rw-cta' + (ready ? '' : ' no') + '">' +
        (ready ? '<div class="row"><img src="' + IMG + 'rw-gift.webp" alt=""><div><b>' + esc(tx('rwCel', { a: rm(s.r) })) + '</b><span>' + esc(tx('rwCelS')) + '</span></div></div>' : '') +
        '<button type="button" class="rw-btn' + (ready ? '' : ' no') + '" id="rwBtn">' + esc(ready ? tx('rwBtn') + ' ›' : tx('rwNeed', { a: rm(MIN - s.r) })) + '</button>' +
        '<p class="rw-note">' + esc(tx('rwPayNote')) + '</p>' +
      '</div>' +
      '<div class="rw-card"><h3>' + esc(tx('rwSteps')) + '</h3><ol class="rw-tl"><span class="fill" style="width:' + fill + '%"></span>' + tl + '</ol></div>' +
      '<div class="rw-sts">' +
        '<div class="rw-st s1"><img src="' + IMG + 'rw-s1.webp" alt=""><span class="t">' + esc(tx('rwS1')) + '<small>' + esc(tx('rwS1s')) + '</small></span><b class="num">' + rm(s.w) + '</b></div>' +
        '<div class="rw-st s2"><img src="' + IMG + 'rw-s2.webp" alt=""><span class="t">' + esc(tx('rwS2')) + '<small>' + esc(tx('rwS2s')) + '</small></span><b class="num">' + rm(s.r) + '</b></div>' +
        '<div class="rw-st s3"><img src="' + IMG + 'rw-s3.webp" alt=""><span class="t">' + esc(tx('rwS3')) + '<small>' + esc(tx('rwS3s')) + '</small></span><b class="num">' + rm(s.p) + '</b></div>' +
      '</div>' + friendCard();
    if(box.__h !== h){ box.innerHTML = h; box.__h = h; wireFriend();
      /* payout rules unchanged: opens the existing DuitNow settings (hidden #tbSet) */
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
