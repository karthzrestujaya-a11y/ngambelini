(function () {
  try {
    if (document.getElementById("waSusila")) return;
    var NUM = "60164413310";
    var path = location.pathname || "/";
    var topic = "NestLearn One";
    var msg = "Hi Susila.ai, I'd like to know more about " + topic;
    var url = "https://wa.me/" + NUM + "?text=" + encodeURIComponent(msg);
    var mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "");
    var css = document.createElement("style");
    css.textContent =
      "#waSusila{position:fixed;left:14px;bottom:20px;z-index:9990;display:flex;align-items:center;gap:8px;background:#25D366;color:#fff;border:none;border-radius:28px;padding:10px 14px;font:600 14px/1.1 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer;text-decoration:none}" +
      "#waSusila svg{width:22px;height:22px;flex:none}" +
      "#waSusila .t{white-space:nowrap}" +
      "@media(max-width:420px){#waSusila .t{display:none}#waSusila{padding:12px;border-radius:50%}}" +
      "#waQR{position:fixed;left:14px;bottom:78px;z-index:9991;background:#fff;border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.3);padding:14px;width:230px;text-align:center;font:14px/1.35 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#0B2A55}" +
      "#waQR img{width:180px;height:180px;display:block;margin:6px auto}" +
      "#waQR a{color:#128C7E;font-weight:600}" +
      "#waQR button{position:absolute;right:8px;top:6px;border:none;background:none;font-size:18px;cursor:pointer;color:#555}";
    document.head.appendChild(css);
    var b = document.createElement("a");
    b.id = "waSusila";
    b.href = url;
    b.target = "_blank";
    b.rel = "noopener";
    b.setAttribute("aria-label", "Chat with Susila.ai on WhatsApp");
    b.innerHTML =
      '<svg viewBox="0 0 32 32" fill="#fff" aria-hidden="true"><path d="M16 3C9 3 3.4 8.6 3.4 15.5c0 2.4.7 4.7 1.9 6.7L3 29l7-2.2c1.9 1 4 1.6 6 1.6 7 0 12.6-5.6 12.6-12.5S23 3 16 3zm0 22.8c-1.9 0-3.8-.5-5.4-1.5l-.4-.2-4.1 1.3 1.3-4-.3-.4c-1.1-1.7-1.7-3.6-1.7-5.6C5.4 9.8 10.2 5.1 16 5.1s10.6 4.7 10.6 10.4S21.8 25.8 16 25.8zm5.8-7.8c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.3-.5-2.5-1.6-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.5-.6c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.2.2 2.1 3.2 5.1 4.5 2.5 1 3 .8 3.6.8.6-.1 1.9-.8 2.1-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z"/></svg>' +
      '<span class="t">Chat with Susila.ai</span>';
    if (!mobile) {
      b.addEventListener("click", function (e) {
        e.preventDefault();
        var q = document.getElementById("waQR");
        if (q) { q.remove(); return; }
        q = document.createElement("div");
        q.id = "waQR";
        q.innerHTML =
          '<button aria-label="Close">&#10005;</button><b>Scan with your phone</b>' +
          '<img src="https://ngambelini.com/img/wa-016-qr.png" alt="WhatsApp QR code for 016-441 3310">' +
          '<div style="margin:4px 0 2px;font-size:13px">or just WhatsApp this number:</div><div style="font-size:24px;font-weight:800;letter-spacing:1px;color:#128C7E">016-441 3310</div>Susila.ai replies in your language<br><a href="' + url + '" target="_blank" rel="noopener">or open WhatsApp Web</a>';
        q.querySelector("button").onclick = function () { q.remove(); };
        document.body.appendChild(q);
      });
    }
    (document.body || document.documentElement).appendChild(b);
    // 12 Dec 2026: hide the chat button while the sign-up / log-in box is open, so it never covers the Sign Up button.
    function authOpen() {
      var ids = ["auForm", "auBody", "auG"];
      for (var i = 0; i < ids.length; i++) {
        var el = document.getElementById(ids[i]);
        if (el && el.offsetParent !== null && el.getClientRects().length) return true;
      }
      return false;
    }
    // 27 Dec 2026 (audit): never cover the app's bottom tab bar (#nloTabs), an open quiz or the account setup form.
    function busyScreen() {
      var de = document.documentElement;
      if (de.classList.contains("nlo-qopen") || de.classList.contains("nlo-setup")) return true;
      var qm = document.getElementById("quizModal");
      if (qm && !qm.hidden) return true;
      if (de.classList.contains("nlo-app")) return true; // app: no chat float (covered tabs and cards)
      return !!(document.body && document.body.classList.contains("pmode"));
    }
    function liftAboveTabs() {
      var t = document.getElementById("nloTabs");
      var h = t && t.offsetParent !== null ? t.getBoundingClientRect().height : 0;
      b.style.bottom = h ? (Math.round(h) + 12) + "px" : "";
    }
    setInterval(function () {
      liftAboveTabs();
      var hide = authOpen() || busyScreen();
      b.style.display = hide ? "none" : "";
      var q = document.getElementById("waQR");
      if (hide && q) q.remove();
    }, 300);
    // 12 Dec 2026: simpler sign-up box - Google first; the email form is folded under "Sign up with email instead".
    var suOpen = false;
    function simplifySignup() {
      var f = document.getElementById("auForm"), g = document.getElementById("auG");
      var tab = document.querySelector('button[data-m="signup"]');
      if (!f || !g || !tab) return;
      var signup = tab.classList.contains("on");
      var link = document.getElementById("nlEmailInstead");
      var extras = g.querySelectorAll(".auor,.auem");
      var fold = signup && !suOpen;
      f.style.display = fold ? "none" : "";
      for (var i = 0; i < extras.length; i++) extras[i].style.display = fold ? "none" : "";
      if (fold && !link) {
        link = document.createElement("button");
        link.type = "button";
        link.id = "nlEmailInstead";
        link.textContent = "Sign up with email instead";
        link.style.cssText = "display:block;margin:14px auto 4px;background:none;border:0;color:#2b6cff;font:700 15px Nunito,system-ui,sans-serif;text-decoration:underline;cursor:pointer;padding:8px";
        link.onclick = function () { suOpen = true; simplifySignup(); };
        g.parentNode.insertBefore(link, g.nextSibling);
      }
      if (!fold && link) link.remove();
    }
    setInterval(simplifySignup, 250);
    // 12 Dec 2026: Entry Exam page (/n3/) - new parents see "Sign up free / Log in", and the page uses more of a laptop screen.
    if (/^\/n3(\/|$)/.test(path)) {
      var n3css = document.createElement("style");
      n3css.textContent = "@media(min-width:900px){.wrap{max-width:760px!important}#s-exam .opts{display:grid!important;grid-template-columns:1fr 1fr;gap:12px}#s-exam .opts .opt{margin:0!important}}";
      document.head.appendChild(n3css);
      var fixLogin = function () {
        var links = document.querySelectorAll('a[href*="join=login"]');
        for (var j = 0; j < links.length; j++) {
          var a = links[j];
          if (a.getAttribute("data-nl-su")) continue;
          if (!/log in/i.test(a.textContent || "")) continue;
          a.setAttribute("data-nl-su", "1");
          a.textContent = "Sign up free / Log in \u25B6";
          a.setAttribute("href", "/?join=signup&next=%2Fn3%2F");
        }
      };
      fixLogin();
      new MutationObserver(fixLogin).observe(document.documentElement, { childList: true, subtree: true });
    }
  } catch (e) {}
})();
