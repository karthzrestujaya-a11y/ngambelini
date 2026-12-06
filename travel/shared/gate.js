/* NBN Travel: "show a little, then lock".
   Visitors who are not logged in can open the home page and 1 more page freely.
   On the 2nd page (or when they open Plan or Komuniti) a sign-up sheet appears that cannot be skipped;
   closing it takes them back to the home page. Logged-in users never see it.
   A benefit banner sits at the top of the home page for visitors who are not logged in. */
(function () {
  var FREE_PAGES = 1;                       // pages a visitor may open before the lock (was 2 until 6 Dec 2026)
  var LOCK_NOW = { plan: 1, community: 1 }; // tabs that always need an account
  var OPEN = { "": 1, home: 1, country: 1, legal: 1 };   // never locked
  var KEY = "nbn-gate-seen";
  var loggedIn = false, ready = false, lockedHash = "";

  function ms() { try { return (localStorage.getItem("nbn_lang") || "ms").replace(/"/g, "") !== "en"; } catch (e) { return true; } }
  function T(m, e) { return ms() ? m : e; }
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
    h.textContent = T("🎁 Daftar percuma, 10 saat", "🎁 Sign up free, 10 seconds");
    var p = document.createElement("div"); p.style.cssText = "font-size:14px;margin:4px 0 10px";
    p.textContent = T("Rancang trip dengan AI, kumpul mata & lencana, dan dapat cashback Shopee dengan NBN.",
                      "Plan trips with AI, earn points & badges, and get Shopee cash back with NBN.");
    var go = document.createElement("button"); go.type = "button"; go.className = "btn";
    go.textContent = T("Daftar percuma", "Sign up free");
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
      h.textContent = T("Daftar percuma untuk teruskan", "Sign up free to continue");
      // order:1 keeps this right under the title (the login sheet moves every p.small to the bottom)
      var why = document.createElement("p"); why.className = "gate-why";
      why.style.cssText = "order:1;margin:-4px 0 0;font-size:13.5px;line-height:1.45;color:#455374";
      why.textContent = T("Anda sudah lihat beberapa halaman. Daftar percuma untuk buka semua panduan, plan trip AI dan cashback Shopee.",
                          "You've seen a few pages. Sign up free to open every guide, the AI trip planner and Shopee cash back.");
      h.parentNode.insertBefore(why, h.nextSibling);
    }
    var later = body && body.querySelector(".login-later");
    if (later) { later.textContent = T("Kembali ke Utama", "Back to Home"); later.onclick = function () { window.closeModal && window.closeModal(); location.hash = "#home"; }; }
    var x = m.querySelector(".x");
    if (x) x.onclick = function () { window.closeModal && window.closeModal(); location.hash = "#home"; };
  }

  function check() {
    if (!ready) return;
    if (loggedIn) { popOff(); return; }
    var t = tab(), p = page();
    if (OPEN[t] === 1) { setTimeout(banner, 60); return; }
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
