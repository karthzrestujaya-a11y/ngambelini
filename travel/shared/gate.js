/* NBN Travel: "show a little, then lock".
   Visitors who are not logged in can open the home page and 1 more page freely.
   On the 2nd page (or when they open Komuniti) a sign-up sheet appears that cannot be skipped;
   closing it takes them back to the home page. Logged-in users never see it.
   6 Dec 2026: Plan is no longer locked — visitors may make ONE free AI plan first (shared/convert.js), then sign up.
   Texts in all four languages (BM / EN / 中文 / தமிழ்).
   A benefit banner sits at the top of the home page for visitors who are not logged in. */
(function () {
  // 25 Dec 2026 (Kaarti): no pop-up and no sign-up card when the app opens or a page changes.
  // Sign-up is asked only when the user saves or earns something (askLogin is called by those buttons).
  if (!window.NBN_GATE_ON) return;
  var FREE_PAGES = 1;                       // pages a visitor may open before the lock (was 2 until 6 Dec 2026)
  var LOCK_NOW = { community: 1 };          // tabs that always need an account
  var FREE_TAB = { plan: 1 };               // never locked and not counted: the free AI plan lives here
  var OPEN = { "": 1, home: 1, country: 1, legal: 1 };   // never locked
  var KEY = "nbn-gate-seen";
  var loggedIn = false, ready = false, lockedHash = "";

  function lang() { try { return (localStorage.getItem("nbn_lang") || "ms").replace(/"/g, ""); } catch (e) { return "ms"; } }
  function T(m, e, z, t) { var l = lang(); return l === "en" ? e : l === "zh" ? (z || e) : l === "ta" ? (t || e) : m; }
  function seen() { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a.slice(-20))); } catch (e) {} }
  function page() { return (location.hash || "").replace(/^#/, ""); }
  function tab() { return page().split(/[\/?]/)[0]; }

  // Sign-up card: a big yellow card at the top of the home page for visitors who are not logged in.
  // It cannot be closed (6 Dec 2026: the small closable pop-up cut sign-ups).
  function popOff() { var b = document.getElementById("nbnGateBanner"); if (b) b.remove(); }
  function banner() {
    if (loggedIn || OPEN[tab()] !== 1 || tab() === "legal") return;
    var v = document.getElementById("view"); if (!v || document.getElementById("nbnGateBanner")) return;
    var b = document.createElement("div");
    b.id = "nbnGateBanner";
    b.setAttribute("style", "margin:12px 14px 4px;padding:14px;border-radius:16px;background:#FFD43B;color:#1b2340;box-shadow:0 2px 8px rgba(0,0,0,.12)");
    var h = document.createElement("b"); h.style.fontSize = "16px";
    h.textContent = T("🎁 Daftar percuma, 10 saat", "🎁 Sign up free, 10 seconds", "🎁 免费注册，只需10秒", "🎁 இலவசப் பதிவு, 10 வினாடி");
    var p = document.createElement("div"); p.style.cssText = "font-size:14px;margin:4px 0 10px";
    p.textContent = T("Rancang trip dengan AI, kumpul mata & lencana, dan dapat cashback Shopee dengan NBN.",
                      "Plan trips with AI, earn points & badges, and get Shopee cash back with NBN.",
                      "用AI规划行程、赚积分和徽章，并通过NBN获得Shopee返现。",
                      "AI மூலம் பயணத் திட்டம், புள்ளிகள் & பதக்கங்கள், NBN மூலம் Shopee cash back.");
    var go = document.createElement("button"); go.type = "button"; go.className = "btn";
    go.textContent = T("Daftar percuma", "Sign up free", "免费注册", "இலவசப் பதிவு");
    go.onclick = function () { if (window.askLogin) window.askLogin(); };
    b.appendChild(h); b.appendChild(p); b.appendChild(go);
    v.insertBefore(b, v.firstChild);
  }

  function lock() {
    if (!window.askLogin) return;
    lockedHash = page();
    window.askLogin(function () { location.hash = "#" + lockedHash; });
    var m = document.getElementById("modal"); if (!m) return;
    var body = m.querySelector(".mbody");
    var h = body && body.querySelector(".login-h");
    if (h) {
      h.textContent = T("Daftar percuma untuk teruskan", "Sign up free to continue", "免费注册以继续", "தொடர இலவசமாகப் பதிவு செய்யுங்கள்");
      // order:1 keeps this right under the title (the login sheet moves every p.small to the bottom)
      var why = document.createElement("p"); why.className = "gate-why";
      why.style.cssText = "order:1;margin:-4px 0 0;font-size:13.5px;line-height:1.45;color:#455374";
      why.textContent = T("Anda sudah lihat beberapa halaman. Daftar percuma untuk buka semua panduan, plan trip AI dan cashback Shopee.",
                          "You've seen a few pages. Sign up free to open every guide, the AI trip planner and Shopee cash back.",
                          "您已浏览了几个页面。免费注册即可打开所有指南、AI行程规划和Shopee返现。",
                          "நீங்கள் சில பக்கங்களைப் பார்த்துவிட்டீர்கள். அனைத்து வழிகாட்டிகள், AI பயணத் திட்டம், Shopee cash back பெற இலவசமாகப் பதிவு செய்யுங்கள்.");
      h.parentNode.insertBefore(why, h.nextSibling);
    }
    var later = body && body.querySelector(".login-later");
    if (later) { later.textContent = T("Kembali ke Utama", "Back to Home", "返回首页", "முகப்புக்குத் திரும்பு"); later.onclick = function () { window.closeModal && window.closeModal(); location.hash = "#home"; }; }
    var x = m.querySelector(".x");
    if (x) x.onclick = function () { window.closeModal && window.closeModal(); location.hash = "#home"; };
  }

  function check() {
    if (!ready) return;
    if (loggedIn) { popOff(); return; }
    var t = tab(), p = page();
    if (OPEN[t] === 1) { setTimeout(banner, 60); return; }
    if (FREE_TAB[t] === 1) { popOff(); return; }
    popOff();
    var a = seen(); if (a.indexOf(p) < 0) { a.push(p); save(a); }
    if (LOCK_NOW[t] === 1 || a.length > FREE_PAGES) setTimeout(lock, 120);
  }

  function setUser(s) { loggedIn = !!s; if (loggedIn) { var m = document.getElementById("modal"); if (m && lockedHash) lockedHash = ""; } check(); }

  window.addEventListener("hashchange", check);
  var v = document.getElementById("view");
  if (v && window.MutationObserver) new MutationObserver(function () { if (!loggedIn && OPEN[tab()] === 1) banner(); }).observe(v, { childList: true });

  var sb = window.NBN_SB;
  if (!sb) return;   // no login system on this page: never lock
  sb.auth.getSession().then(function (r) { ready = true; setUser(r && r.data && r.data.session); }, function () { ready = true; check(); });
  sb.auth.onAuthStateChange(function (e, s) { setUser(s); });
})();
