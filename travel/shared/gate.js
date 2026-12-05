/* NBN Travel: "show a little, then lock".
   Visitors who are not logged in can open the home page and 2 more pages freely.
   On the 3rd page (or when they open Plan or Komuniti) a sign-up sheet appears that cannot be skipped;
   closing it takes them back to the home page. Logged-in users never see it.
   A benefit banner sits at the top of the home page for visitors who are not logged in. */
(function () {
  var FREE_PAGES = 2;                       // pages a visitor may open before the lock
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

  // Sign-up reminder: a small notification that slides up above the bottom bar on the home page.
  // Visitors can close it; it then stays away until the next visit (this browser tab session).
  var DISMISS = "nbn-gate-pop-off";
  function popOff() { var b = document.getElementById("nbnGateBanner"); if (b) b.remove(); }
  function banner() {
    if (loggedIn || OPEN[tab()] !== 1 || tab() === "legal") return;
    try { if (sessionStorage.getItem(DISMISS)) return; } catch (e) {}
    if (document.getElementById("nbnGateBanner")) return;
    var b = document.createElement("div");
    b.id = "nbnGateBanner"; b.className = "nbn-pop"; b.setAttribute("role", "status");
    var ic = document.createElement("img"); ic.src = "/icons/icon-192.png"; ic.alt = ""; ic.width = 40; ic.height = 40;
    var tx = document.createElement("div");
    var h = document.createElement("b");
    h.textContent = T("Daftar percuma, 10 saat", "Sign up free, 10 seconds");
    var p = document.createElement("span");
    p.textContent = T("Plan trip AI, kumpul mata & cashback Shopee.", "AI trip plans, points & Shopee cash back.");
    tx.appendChild(h); tx.appendChild(p);
    var go = document.createElement("button"); go.type = "button"; go.className = "nbn-pop-go";
    go.textContent = T("Daftar", "Sign up");
    go.onclick = function () { if (window.askLogin) window.askLogin(); };
    var x = document.createElement("button"); x.type = "button"; x.className = "nbn-pop-x"; x.setAttribute("aria-label", T("Tutup", "Close"));
    x.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    x.onclick = function () { try { sessionStorage.setItem(DISMISS, "1"); } catch (e) {} b.classList.remove("on"); setTimeout(popOff, 250); };
    b.appendChild(ic); b.appendChild(tx); b.appendChild(go); b.appendChild(x);
    document.body.appendChild(b);
    setTimeout(function () { b.classList.add("on"); }, 1200);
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
      var why = document.createElement("p"); why.className = "small muted";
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
