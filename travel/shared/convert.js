/* NBN Travel: turn visitors into members (6 Dec 2026). Shared by Thailand (/travel/), Malaysia (/travel/my/), Indonesia (/travel/id/).
   - One free AI trip plan without an account (per phone; the server also limits it, see travel-ai/anon.ts).
   - After the free plan: "Sign up free to save it / get 1 more free plan".
   - One login sheet for all three pages: "Continue with Google" first, email code as fallback
     (Google is hidden inside TikTok / Facebook / Instagram app browsers, where Google blocks sign-in).
   - Sign-ups are logged as events 'join' (new account) / 'login' (returning) with the same first-touch
     source (src) as the 'visit' events, so the admin can see which ads bring members.
   - Welcome email right after sign-up (edge function member-mail; harmless if not deployed yet).
   - Optional "Chat with us on WhatsApp" button (we only reply; we never message members first).
   All texts in BM / EN / 中文 / தமிழ். No build step, plain ES5. */
(function () {
  var GOOGLE_ON = true;                 // Supabase Google provider is enabled (checked 6 Dec 2026). Set false to hide the button.
  var WA_NUMBER = "60164413310";        // NBN Travel WhatsApp (chat on request only)
  var SB_URL = "https://okotkpoagvnrktpsftap.supabase.co";
  var K_DEV = "nbn-anon-dev", K_FREE = "nbn-free-plan", K_FREE_PLAN = "nbn-free-plan-data", K_SAVED = "nbn-free-saved", K_PEND = "nbn-auth-pending";

  function rd(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function wr(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function lang() { try { var l = (localStorage.getItem("nbn_lang") || "ms").replace(/"/g, ""); return { ms: 1, en: 1, zh: 1, ta: 1 }[l] ? l : "ms"; } catch (e) { return "ms"; } }
  function country() { return window.NBN_COUNTRY || (/\/travel\/id(\/|$)/.test(location.pathname) ? "ID" : /\/travel\/my(\/|$)/.test(location.pathname) ? "MY" : "TH"); }
  function base() { var c = country(); return c === "MY" ? "/travel/my/" : c === "ID" ? "/travel/id/" : "/travel/"; }

  var S = {
    signupH: { ms: "Daftar percuma", en: "Sign up free", zh: "免费注册", ta: "இலவசமாக பதிவு செய்யுங்கள்" },
    loginH: { ms: "Log masuk", en: "Log in", zh: "登录", ta: "உள்நுழைக" },
    google: { ms: "Teruskan dengan Google", en: "Continue with Google", zh: "使用 Google 继续", ta: "Google மூலம் தொடரவும்" },
    orMail: { ms: "atau guna emel (kod 8 digit, tanpa kata laluan)", en: "or use your email (8-digit code, no password)", zh: "或使用电邮（8位验证码，无需密码）", ta: "அல்லது மின்னஞ்சல் (8 இலக்கக் குறியீடு, கடவுச்சொல் இல்லை)" },
    mailPh: { ms: "emel anda", en: "your email", zh: "您的电邮", ta: "உங்கள் மின்னஞ்சல்" },
    send: { ms: "Hantar kod", en: "Send code", zh: "发送验证码", ta: "குறியீட்டை அனுப்பு" },
    sent: { ms: "Kod dihantar ke emel anda (semak Spam juga). Taip kod di sini.", en: "Code sent to your email (check Spam too). Type it here.", zh: "验证码已发送到您的电邮（也请查看垃圾邮件）。请在此输入。", ta: "குறியீடு உங்கள் மின்னஞ்சலுக்கு அனுப்பப்பட்டது (Spam-ஐயும் பார்க்கவும்). இங்கே தட்டச்சு செய்யவும்." },
    codePh: { ms: "Kod 8 digit", en: "8-digit code", zh: "8位验证码", ta: "8 இலக்கக் குறியீடு" },
    go: { ms: "Log masuk", en: "Log in", zh: "登录", ta: "உள்நுழைக" },
    badMail: { ms: "Masukkan emel yang betul.", en: "Enter a valid email.", zh: "请输入正确的电邮。", ta: "சரியான மின்னஞ்சலை உள்ளிடவும்." },
    typeCode: { ms: "Taip kod dari emel.", en: "Type the code from the email.", zh: "请输入电邮中的验证码。", ta: "மின்னஞ்சலில் உள்ள குறியீட்டை உள்ளிடவும்." },
    badCode: { ms: "Kod salah atau tamat. Cuba lagi.", en: "Wrong or expired code. Try again.", zh: "验证码错误或已过期，请重试。", ta: "தவறான அல்லது காலாவதியான குறியீடு. மீண்டும் முயலவும்." },
    welcome: { ms: "Selamat datang!", en: "Welcome!", zh: "欢迎！", ta: "வரவேற்கிறோம்!" },
    agree: { ms: "Dengan mendaftar, anda setuju dengan", en: "By signing up you agree to the", zh: "注册即表示您同意", ta: "பதிவு செய்வதன் மூலம் நீங்கள் ஒப்புக்கொள்கிறீர்கள்:" },
    privacy: { ms: "Notis Privasi & Terma", en: "Privacy Notice & Terms", zh: "隐私声明与条款", ta: "தனியுரிமை அறிவிப்பு & விதிமுறைகள்" },
    later: { ms: "Nanti dulu", en: "Not now", zh: "以后再说", ta: "பிறகு" },
    inapp: { ms: "Dalam app TikTok/Facebook, Google tidak dibenarkan. Guna WhatsApp (paling cepat) atau emel.", en: "Google sign-in is blocked inside the TikTok/Facebook app. Use WhatsApp (fastest) or email.", zh: "在 TikTok/Facebook 应用内无法用 Google 登录。请用 WhatsApp（最快）或电邮。", ta: "TikTok/Facebook செயலிக்குள் Google உள்நுழைவு தடுக்கப்படுகிறது. WhatsApp (வேகமானது) அல்லது மின்னஞ்சலைப் பயன்படுத்தவும்." },
    perks: { ms: "Simpan plan · 1 lagi plan AI percuma · mata & ganjaran Shopee", en: "Save plans · 1 more free AI plan · points & Shopee rewards", zh: "保存行程 · 再送1个免费AI行程 · 积分与Shopee奖励", ta: "திட்டங்களைச் சேமிக்கவும் · இன்னொரு இலவச AI திட்டம் · புள்ளிகள் & Shopee வெகுமதி" },
    why_free_used: { ms: "Plan AI percuma anda (tanpa akaun) sudah digunakan. Daftar percuma untuk dapat 1 lagi plan AI dan simpan plan anda.", en: "You've used your free AI plan (no account). Sign up free to get 1 more AI plan and keep your plans.", zh: "您已用完免注册的免费AI行程。免费注册即可再获得1个AI行程并保存行程。", ta: "கணக்கு இல்லாத இலவச AI திட்டத்தைப் பயன்படுத்திவிட்டீர்கள். இலவசமாகப் பதிவு செய்து இன்னொரு AI திட்டம் பெறுங்கள், திட்டங்களைச் சேமியுங்கள்." },
    why_days: { ms: "Plan percuma tanpa akaun: sehingga 3 hari. Daftar percuma untuk teruskan.", en: "Free plans without an account: up to 3 days. Sign up free to continue.", zh: "免注册的免费行程最多3天。免费注册即可继续。", ta: "கணக்கு இல்லாத இலவச திட்டம்: 3 நாட்கள் வரை. தொடர இலவசமாகப் பதிவு செய்யுங்கள்." },
    why_edit: { ms: "Daftar percuma untuk ubah plan ini dengan AI dan simpan dalam akaun anda.", en: "Sign up free to change this plan with AI and keep it in your account.", zh: "免费注册即可用AI修改此行程并保存到您的账户。", ta: "இந்தத் திட்டத்தை AI மூலம் மாற்றி உங்கள் கணக்கில் வைத்திருக்க இலவசமாகப் பதிவு செய்யுங்கள்." },
    why_free_busy: { ms: "Ramai sedang guna plan AI percuma sekarang. Daftar percuma (10 saat) untuk terus dapat plan anda.", en: "Lots of people are using the free AI plan right now. Sign up free (10 seconds) to get your plan straight away.", zh: "现在使用免费AI行程的人很多。免费注册（10秒）即可立即获得行程。", ta: "இப்போது பலர் இலவச AI திட்டத்தைப் பயன்படுத்துகின்றனர். உடனே திட்டம் பெற இலவசமாகப் பதிவு செய்யுங்கள் (10 வினாடி)." },
    why_feature: { ms: "Ciri ini perlukan akaun percuma.", en: "This feature needs a free account.", zh: "此功能需要免费账户。", ta: "இந்த அம்சத்திற்கு இலவச கணக்கு தேவை." },
    afterH: { ms: "Suka plan ini? Simpan percuma", en: "Like this plan? Save it free", zh: "喜欢这个行程？免费保存", ta: "இந்தத் திட்டம் பிடித்ததா? இலவசமாகச் சேமியுங்கள்" },
    afterP: { ms: "Plan ini hanya ada dalam telefon ini. Daftar percuma untuk simpan dalam akaun, ubah dengan AI, dan dapat 1 lagi plan AI percuma.", en: "This plan is only on this phone. Sign up free to keep it in your account, change it with AI, and get 1 more free AI plan.", zh: "此行程只保存在这部手机。免费注册即可保存到账户、用AI修改，并再获得1个免费AI行程。", ta: "இந்தத் திட்டம் இந்தத் தொலைபேசியில் மட்டுமே உள்ளது. கணக்கில் சேமிக்க, AI மூலம் மாற்ற, இன்னொரு இலவச AI திட்டம் பெற இலவசமாகப் பதிவு செய்யுங்கள்." },
    useMail: { ms: "Guna emel", en: "Use email", zh: "使用电邮", ta: "மின்னஞ்சல் பயன்படுத்து" },
    saved: { ms: "Plan percuma anda disimpan dalam akaun.", en: "Your free plan is saved to your account.", zh: "您的免费行程已保存到账户。", ta: "உங்கள் இலவசத் திட்டம் கணக்கில் சேமிக்கப்பட்டது." },
    tryFree: { ms: "1 plan AI PERCUMA, tanpa daftar (≤3 hari)", en: "1 FREE AI plan, no sign-up (≤3 days)", zh: "1个免费AI行程，无需注册（≤3天）", ta: "1 இலவச AI திட்டம், பதிவு தேவையில்லை (≤3 நாள்)" },
    waLogin: { ms: "Log masuk dengan WhatsApp", en: "Continue with WhatsApp", zh: "使用 WhatsApp 继续", ta: "WhatsApp மூலம் தொடரவும்" },
    waStep: { ms: "Tekan butang hijau, WhatsApp akan buka dengan mesej siap. Tekan Hantar, kemudian kembali ke sini.", en: "Tap the green button. WhatsApp opens with the message ready. Tap Send, then come back here.", zh: "点绿色按钮，WhatsApp 会打开并已填好信息。点发送，然后回到这里。", ta: "பச்சை பொத்தானை அழுத்தவும். செய்தி தயாராக WhatsApp திறக்கும். அனுப்பு அழுத்தி, இங்கே திரும்பவும்." },
    waOpen: { ms: "Buka WhatsApp & hantar kod", en: "Open WhatsApp & send code", zh: "打开 WhatsApp 发送验证码", ta: "WhatsApp திறந்து குறியீட்டை அனுப்பு" },
    waWait: { ms: "Menunggu mesej anda… (log masuk automatik)", en: "Waiting for your message… (signs in automatically)", zh: "等待您的信息…（自动登录）", ta: "உங்கள் செய்திக்காகக் காத்திருக்கிறோம்… (தானாக உள்நுழையும்)" },
    waExp: { ms: "Kod tamat. Tekan semula untuk kod baru.", en: "Code expired. Tap again for a new code.", zh: "验证码已过期，请重新获取。", ta: "குறியீடு காலாவதியானது. புதிய குறியீட்டிற்கு மீண்டும் அழுத்தவும்." },
    waErr: { ms: "Tidak dapat mula. Cuba lagi atau guna emel.", en: "Couldn't start. Try again or use email.", zh: "无法开始，请重试或使用电邮。", ta: "தொடங்க முடியவில்லை. மீண்டும் முயலவும் அல்லது மின்னஞ்சல் பயன்படுத்தவும்." },
    wa: { ms: "Chat dengan kami di WhatsApp", en: "Chat with us on WhatsApp", zh: "WhatsApp 联系我们", ta: "WhatsApp-இல் எங்களுடன் பேசுங்கள்" },
    waText: { ms: "Hai NBN Travel, saya ada soalan tentang trip ke ", en: "Hi NBN Travel, I have a question about a trip to ", zh: "你好 NBN Travel，我想问关于去以下地方旅行的问题：", ta: "வணக்கம் NBN Travel, இந்தப் பயணம் பற்றி கேள்வி உள்ளது: " },
    waNote: { ms: "Kami balas waktu pejabat. Kami hanya mesej anda jika anda setuju.", en: "We reply in office hours. We only message you if you said yes.", zh: "我们在办公时间回复。只有在您同意后才会发信息给您。", ta: "அலுவலக நேரத்தில் பதிலளிப்போம். நீங்கள் ஒப்புக்கொண்டால் மட்டுமே செய்தி அனுப்புவோம்." },
    optin: { ms: "Ya, hantar update ganjaran & tip berguna ke WhatsApp saya (maks 2 seminggu, balas STOP untuk berhenti)", en: "Yes, send my reward updates & useful tips to my WhatsApp (max 2 a week, reply STOP to stop)", zh: "是的，把奖励更新和实用提示发到我的 WhatsApp（每周最多2条，回复 STOP 停止）", ta: "ஆம், என் வெகுமதி புதுப்பிப்புகளையும் பயனுள்ள குறிப்புகளையும் WhatsApp-க்கு அனுப்பவும் (வாரம் அதிகபட்சம் 2, நிறுத்த STOP என பதிலளிக்கவும்)" },
  };
  var CNAME = { TH: { ms: "Thailand", en: "Thailand", zh: "泰国", ta: "தாய்லாந்து" }, MY: { ms: "Malaysia", en: "Malaysia", zh: "马来西亚", ta: "மலேசியா" }, ID: { ms: "Indonesia", en: "Indonesia", zh: "印尼", ta: "இந்தோனேசியா" } };
  function t(k) { var o = S[k] || {}; return o[lang()] || o.en || k; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var INAPP = /FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|Bytedance|; wv\)/i.test(navigator.userAgent || "");

  // ---------- visitor ids (same as /attrib.js) ----------
  function device() { var d = rd(K_DEV, null); if (!d) { d = "a" + Math.random().toString(36).slice(2) + Date.now().toString(36); wr(K_DEV, d); } return d; }
  function sid() { try { var s = localStorage.getItem("nbn-sid"); if (!s) { s = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem("nbn-sid", s); } return s; } catch (e) { return "x" + Math.random().toString(36).slice(2, 14); } }
  function src() { try { return window.nbnSrc ? window.nbnSrc("direct") : "direct"; } catch (e) { return "direct"; } }

  // ---------- events (RLS allows visit/search/compare/buy/join/otp_sent/login) ----------
  function track(ev, detail, uid) {
    var sb = window.NBN_SB; if (!sb) return;
    try { sb.from("events").insert({ sid: sid(), ev: ev, src: src(), detail: detail ? String(detail).slice(0, 120) : null, user_id: uid || null }).then(function () {}, function () {}); } catch (e) {}
  }

  // ---------- member-mail (welcome email + "came back" ping). Fire and forget. ----------
  function memberMail(action, session) {
    if (!session || !session.access_token) return;
    try {
      fetch(SB_URL + "/functions/v1/member-mail", { method: "POST", keepalive: true,
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
        body: JSON.stringify({ action: action, lang: lang(), country: country(), src: src() }) }).catch(function () {});
    } catch (e) {}
  }

  // ---------- after a sign-in: log join/login once, welcome email, save the free plan ----------
  // WhatsApp opt-in for Susila.ai updates (unticked by default). Saved to nudge_prefs once signed in.
  // supabase/susila_nudge.sql must be run first; until then the call fails quietly and is retried next visit.
  var K_OPT = "nbn-wa-optin";
  function syncOptin(sb) {
    var v = rd(K_OPT, null); if (v == null || rd(K_OPT + "-sent", null) === v || !sb || !sb.rpc) return;
    sb.rpc("nudge_optin", { p_on: v === 1, p_lang: lang() === "en" ? "en" : "ms" }).then(function (r) { if (!r.error) wr(K_OPT + "-sent", v); }, function () {});
  }
  function onSession(s) {
    if (!s || !s.user) return;
    try { syncOptin(window.NBN_SB); } catch (e) {}
    var u = s.user, key = "nbn-joinlog-" + u.id, pend = rd(K_PEND, null);
    if (pend && Date.now() - (pend.at || 0) > 3600e3) { pend = null; wr(K_PEND, null); }
    var isNew = u.created_at && Date.now() - Date.parse(u.created_at) < 30 * 60e3;
    if (!rd(key, null)) {
      wr(key, 1);
      if (pend || isNew) {
        var how = (pend && pend.m) || ((u.app_metadata && u.app_metadata.provider) === "google" ? "google" : /@wa\.ngambelini\.com$/i.test(u.email || "") ? "whatsapp" : "email");
        track(isNew ? "join" : "login", "travel:" + country() + ":" + how + ":" + (isNew ? "new" : "returning"), u.id);
        if (window.fbq && isNew) try { window.fbq("track", "CompleteRegistration", { content_name: "travel" }); } catch (e) {}
      }
      if (isNew && !/@wa\.ngambelini\.com$/i.test(u.email || "")) memberMail("welcome", s);
    }
    wr(K_PEND, null);
    var day = "nbn-seen-" + u.id + "-" + new Date().toISOString().slice(0, 10);
    if (!isNew && !rd(day, null)) { wr(day, 1); memberMail("seen", s); }
    saveFreePlan();
  }
  function saveFreePlan() {
    var p = rd(K_FREE_PLAN, null); if (!p || !p.days) return;
    wr(K_FREE_PLAN, null);
    fetch("/api/save_plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan: p, country: country() }) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (r) {
        if (r.ok && r.j && r.j.plan && r.j.plan.id) { var m = rd(K_SAVED, {}); m[p.id] = r.j.plan.id; wr(K_SAVED, m); toastMsg(t("saved")); }
        else if (!r.ok && r.j && r.j.error !== "bad_input") wr(K_FREE_PLAN, p);   // retry next time
      }, function () { wr(K_FREE_PLAN, p); });
  }
  function toastMsg(m) { var el = document.getElementById("toast"); if (!el) return; el.textContent = m; el.hidden = false; clearTimeout(toastMsg.t); toastMsg.t = setTimeout(function () { el.hidden = true; }, 3200); }

  // ---------- Google button (official colours) ----------
  var GSVG = '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.2-8.5 2.2-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';
  function googleBtnHtml(id) { return '<button type="button" class="btn nbn-g" id="' + id + '">' + GSVG + "<span>" + esc(t("google")) + "</span></button>"; }
  function startGoogle() {
    var sb = window.NBN_SB; if (!sb) return;
    wr(K_PEND, { m: "google", at: Date.now() });
    try { localStorage.setItem("nbn_return", base() + (location.hash || "#home")); } catch (e) {}
    sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + "/" } }).then(function (r) { if (r && r.error) toastMsg(r.error.message); });
  }
  function waHref() { var c = CNAME[country()] || CNAME.TH; return "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(t("waText") + (c[lang()] || c.en) + ". "); }
  function waBtnHtml(small) {
    return '<a class="nbn-wa' + (small ? " sm" : "") + '" target="_blank" rel="noopener" href="' + esc(waHref()) + '"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg><span>' + esc(t("wa")) + "</span></a>";
  }

  // ---------- log in with WhatsApp (code sent from the member's own WhatsApp to 016; see supabase/functions/wa-login) ----------
  var K_WA = "nbn-wa-login", WA_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z"/></svg>';
  function waFn(body) { return fetch(SB_URL + "/functions/v1/wa-login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(function (r) { return r.json(); }); }
  var waTimer = null;
  function waPoll(onOk, onState) {
    clearTimeout(waTimer);
    var p = rd(K_WA, null);
    if (!p || !p.nonce || Date.now() - p.at > 10 * 60e3) { wr(K_WA, null); if (p && onState) onState("expired"); return; }
    waFn({ action: "check", nonce: p.nonce }).then(function (j) {
      if (j && j.status === "ok" && j.token_hash) {
        wr(K_WA, null);
        var sb = window.NBN_SB; if (!sb) return;
        sb.auth.verifyOtp({ token_hash: j.token_hash, type: "magiclink" }).then(function (r) { if (r.error) { if (onState) onState("error"); return; } onOk && onOk(); });
        return;
      }
      if (j && (j.status === "expired" || j.status === "gone")) { wr(K_WA, null); if (onState) onState("expired"); return; }
      waTimer = setTimeout(function () { waPoll(onOk, onState); }, 2500);
    }, function () { waTimer = setTimeout(function () { waPoll(onOk, onState); }, 4000); });
  }
  function waStart(box, o, finish) {
    box.innerHTML = '<p class="small muted">…</p>';
    waFn({ action: "start" }).then(function (j) {
      if (!j || !j.code || !j.nonce) { box.innerHTML = '<p class="small nbn-why">' + esc(t("waErr")) + "</p>"; return; }
      wr(K_WA, { nonce: j.nonce, at: Date.now() }); wr(K_PEND, { m: "whatsapp", at: Date.now() });
      track("otp_sent", "travel:" + country() + ":whatsapp");
      var href = "https://wa.me/" + (j.wa || WA_NUMBER) + "?text=" + encodeURIComponent("LOGIN " + j.code + " NBN");
      box.innerHTML = '<p class="small">' + esc(t("waStep")) + '</p><p class="nbn-wa-code">' + esc(j.code.slice(0, 3) + " " + j.code.slice(3)) + "</p>" +
        '<a class="btn nbn-wa-go" target="_blank" rel="noopener" href="' + esc(href) + '">' + WA_ICON + "<span>" + esc(t("waOpen")) + "</span></a>" +
        '<p class="small muted nbn-wa-wait">⏳ ' + esc(t("waWait")) + "</p>";
      waPoll(finish, function (st) { box.innerHTML = '<p class="small nbn-why">' + esc(st === "expired" ? t("waExp") : t("waErr")) + "</p>"; });
    }, function () { box.innerHTML = '<p class="small nbn-why">' + esc(t("waErr")) + "</p>"; });
  }
  // a member who went to WhatsApp and the page reloaded: finish the sign-in when they come back
  function waResume() { if (rd(K_WA, null)) waPoll(function () { wr("nbn-has-account", 1); toastMsg(t("welcome")); setTimeout(function () { location.reload(); }, 600); }); }
  document.addEventListener("visibilitychange", function () { if (!document.hidden && rd(K_WA, null) && !document.querySelector(".nbn-wa-wait")) waResume(); });
  setTimeout(waResume, 1500);

  // ---------- the login / sign-up sheet ----------
  // o: { modal, closeModal, toast, done (async, after login), after, why }
  function login(o) {
    var sb = window.NBN_SB; if (!sb || !o || !o.modal) return false;
    var why = o.why && S["why_" + o.why] ? t("why_" + o.why) : "";
    var signup = !!o.why || !rd("nbn-has-account", null);
    o.modal('<h2 class="login-h">' + esc(signup ? t("signupH") : t("loginH")) + "</h2>" +
      (why ? '<p class="small nbn-why">' + esc(why) + "</p>" : "") +
      '<p class="small muted nbn-perks">✓ ' + esc(t("perks")) + "</p>" +
      '<label class="small nbn-optin" style="display:flex;gap:10px;align-items:flex-start;min-height:44px;margin:8px 0;cursor:pointer"><input type="checkbox" id="waOptin" style="width:22px;height:22px;flex:none;margin-top:1px"' + (rd(K_OPT, 0) === 1 ? " checked" : "") + "><span>" + esc(t("optin")) + "</span></label>" +
      '<button type="button" class="btn nbn-wa-login" id="waLogin">' + WA_ICON + "<span>" + esc(t("waLogin")) + '</span></button><div id="waBox"></div>' +
      (GOOGLE_ON && !INAPP ? googleBtnHtml("gLogin") : "") +
      (INAPP ? '<p class="small nbn-why">' + esc(t("inapp")) + "</p>" : "") +
      '<p class="small muted" id="orMail" style="text-align:center;margin:10px 0 6px">' + esc(GOOGLE_ON && !INAPP ? t("orMail") : t("orMail").replace(/^(atau|or|或|அல்லது)\s*/, "")) + "</p>" +
      '<div id="mailStep1"><input id="lmail" type="email" inputmode="email" autocomplete="email" placeholder="' + esc(t("mailPh")) + '"><button class="btn ghost" id="lmailGo" type="button" style="margin-top:6px;width:100%;justify-content:center">' + esc(t("send")) + "</button></div>" +
      '<div id="mailStep2" hidden><p class="small muted">' + esc(t("sent")) + '</p><input id="lcode" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="' + esc(t("codePh")) + '"><button class="btn" id="lcodeGo" type="button" style="margin-top:6px;width:100%;justify-content:center">' + esc(t("go")) + "</button></div>" +
      '<p class="small muted">' + esc(t("agree")) + ' <a href="/travel/#legal" class="nbn-legal">' + esc(t("privacy")) + "</a>.</p>" +
      '<button class="btn login-later" type="button">' + esc(t("later")) + "</button>" +
      '<div class="nbn-wa-row">' + waBtnHtml(true) + "</div>", function (m) {
      var q = function (s) { return m.querySelector(s); };
      var close = function () { o.closeModal && o.closeModal(); };
      q(".login-later").onclick = close; q(".nbn-legal").onclick = close;
      if (q("#waOptin")) q("#waOptin").onchange = function () { wr(K_OPT, this.checked ? 1 : 0); wr(K_OPT + "-sent", null); };
      if (q("#gLogin")) q("#gLogin").onclick = startGoogle;
      q("#waLogin").onclick = function () {
        q("#waLogin").hidden = true;
        waStart(q("#waBox"), o, function () {
          wr("nbn-has-account", 1); close();
          Promise.resolve(o.done && o.done()).then(function () { o.toast(t("welcome")); if (o.after) o.after(); else if (o.route) o.route(); });
        });
      };
      var mail = "";
      q("#lmailGo").onclick = function () {
        mail = (q("#lmail").value || "").trim().toLowerCase();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return o.toast(t("badMail"));
        q("#lmailGo").disabled = true; wr(K_PEND, { m: "email", at: Date.now() });
        sb.auth.signInWithOtp({ email: mail, options: { emailRedirectTo: location.origin + base() } }).then(function (r) {
          q("#lmailGo").disabled = false;
          if (r.error) return o.toast(r.error.message);
          track("otp_sent", "travel:" + country());
          q("#mailStep1").hidden = true; q("#mailStep2").hidden = false; q("#lcode").focus();
        });
      };
      q("#lcodeGo").onclick = function () {
        var token = (q("#lcode").value || "").replace(/\D/g, ""); if (token.length < 6) return o.toast(t("typeCode"));
        q("#lcodeGo").disabled = true;
        sb.auth.verifyOtp({ email: mail, token: token, type: "email" }).then(function (r) {
          q("#lcodeGo").disabled = false;
          if (r.error) return o.toast(t("badCode"));
          wr("nbn-has-account", 1); close();
          Promise.resolve(o.done && o.done()).then(function () { o.toast(t("welcome")); if (o.after) o.after(); else if (o.route) o.route(); });
        });
      };
    });
    return true;
  }

  // ---------- the free plan ----------
  function canTryFree() { return !rd(K_FREE, null); }
  function freeDone(plan) { wr(K_FREE, Date.now()); if (plan && plan.days) wr(K_FREE_PLAN, plan); }
  // Card under the free plan: sign up to save it / get more.
  function afterFreePlan(box, askLogin) {
    if (!box || box.querySelector(".nbn-after")) return;
    var d = document.createElement("div"); d.className = "card nbn-after";
    d.innerHTML = "<h3>💾 " + esc(t("afterH")) + '</h3><p class="small">' + esc(t("afterP")) + "</p>" +
      (GOOGLE_ON && !INAPP ? googleBtnHtml("gAfter") : "") +
      '<button type="button" class="btn ghost nbn-mail" style="width:100%;justify-content:center;margin-top:6px">✉️ ' + esc(t("useMail")) + "</button>" +
      '<div class="nbn-wa-row">' + waBtnHtml(true) + "</div>";
    box.appendChild(d);   // under the plan: value first, then the ask
    if (d.querySelector("#gAfter")) d.querySelector("#gAfter").onclick = startGoogle;
    d.querySelector(".nbn-mail").onclick = function () { askLogin && askLogin(null, ""); };
  }
  // Small hint under the plan button for visitors.
  function freeHint() { return canTryFree() ? '<p class="small nbn-free">🎁 ' + esc(t("tryFree")) + "</p>" : ""; }

  // ---------- requests to /api/* (used by static.js) ----------
  function planPayload(body, hasSession) {
    var b = Object.assign({}, body, { sid: sid(), src: src() });
    if (!hasSession) b.device = device();
    else if (b.plan_id && /^free-/.test(String(b.plan_id))) { var m = rd(K_SAVED, {}); if (m[b.plan_id]) b.plan_id = m[b.plan_id]; else delete b.plan_id; }
    return b;
  }

  // ---------- WhatsApp chat card on the home page (optional, low-key) ----------
  function homeWa() {
    var v = document.getElementById("view"); if (!v) return;
    var h = (location.hash || "#home").slice(1).split(/[\/?]/)[0];
    if (h !== "" && h !== "home" && h !== "help" && h !== "country") return;
    if (v.querySelector(".nbn-wa-home")) return;
    var d = document.createElement("div"); d.className = "nbn-wa-home";
    d.innerHTML = waBtnHtml(false) + '<p class="small muted">' + esc(t("waNote")) + "</p>";
    v.appendChild(d);
  }

  window.NBN_CONV = { login: login, canTryFree: canTryFree, freeDone: freeDone, afterFreePlan: afterFreePlan, freeHint: freeHint,
    planPayload: planPayload, track: track, t: t, waHref: waHref, _onSession: onSession };

  /* 14 Dec 2026: ad landing page (/cuti/) sends ?go=wa (WhatsApp) or ?go=g (Google).
     Logged in -> straight to the free trip plan. Not logged in -> open the sign-up sheet and start that method. */
  (function () {
    var m = /[?&]go=(wa|g)\b/.exec(location.search); if (!m) return;
    var how = m[1], tries = 0;
    try { history.replaceState(null, "", location.pathname + location.search.replace(/([?&])go=(wa|g)&?/, "$1").replace(/[?&]$/, "") + (location.hash || "#plan")); } catch (e) {}
    function goPlan() { if (location.hash !== "#plan") location.hash = "#plan"; }
    function run() {
      if (typeof window.askLogin !== "function" || !document.querySelector("#modal")) { if (++tries < 40) return setTimeout(run, 250); return; }
      var s = window.NBN_SB;
      var open = function () {
        window.askLogin(goPlan, "");
        setTimeout(function () { var b = document.querySelector(how === "wa" ? "#waLogin" : "#gLogin"); if (b) b.click(); }, 150);
      };
      if (!s) return open();
      s.auth.getSession().then(function (r) { if (r && r.data && r.data.session) goPlan(); else open(); }, open);
    }
    setTimeout(run, 400);
  })();

  var sb = window.NBN_SB;
  if (sb) {
    sb.auth.getSession().then(function (r) { var s = r && r.data && r.data.session; if (s) { wr("nbn-has-account", 1); onSession(s); } }, function () {});
    sb.auth.onAuthStateChange(function (e, s) { if (s && (e === "SIGNED_IN" || e === "INITIAL_SESSION")) { wr("nbn-has-account", 1); onSession(s); } });
  }
  var v = document.getElementById("view");
  if (v && window.MutationObserver) new MutationObserver(function () { setTimeout(homeWa, 50); }).observe(v, { childList: true });
  window.addEventListener("hashchange", function () { setTimeout(homeWa, 300); });
})();
