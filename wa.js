/* WhatsApp 016 button (Susila.ai). Phone: tap opens WhatsApp. Laptop: shows a QR code to scan with the phone.
   Text is prefilled per page so Susila.ai knows what the person is asking about. */
(function () {
  try {
    if (document.getElementById("waSusila")) return;
    var NUM = "60164413310";
    var path = location.pathname || "/";
    var topic = /\/travel/.test(path) ? "NBN Travel" : "NBN";
    var msg = "Hi Susila.ai, I'd like to know more about " + topic;
    var url = "https://wa.me/" + NUM + "?text=" + encodeURIComponent(msg);
    var mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "");
    var css = document.createElement("style");
    css.textContent =
      "#waSusila{position:fixed;left:14px;bottom:88px;z-index:9990;display:flex;align-items:center;gap:8px;background:#25D366;color:#fff;border:none;border-radius:28px;padding:10px 14px;font:600 14px/1.1 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer;text-decoration:none}" +
      "#waSusila svg{width:22px;height:22px;flex:none}" +
      "#waSusila .t,#waSusila .t2{white-space:nowrap}#waSusila .t2{display:none}#waSusila{min-height:48px;box-sizing:border-box;padding:6px 14px 6px 6px}#waSusila .av{width:34px;height:34px;border-radius:50%;object-fit:cover;border:2px solid #fff;flex:none}#waSusila svg{width:18px;height:18px}" +
      "#waSusila .t{display:none}#waSusila .t2{display:block;position:absolute;left:50%;bottom:-9px;transform:translateX(-50%);background:#0A2A66;color:#fff;font-size:10.5px;font-weight:800;padding:2px 7px;border-radius:999px;line-height:1.3}#waSusila{padding:0;width:52px;height:52px;min-height:52px;border-radius:50%;justify-content:center;gap:0}#waSusila .av{width:46px;height:46px}#waSusila svg{position:absolute;right:-4px;top:-4px;width:20px;height:20px;background:#25D366;border-radius:50%;padding:3px;box-sizing:border-box;border:2px solid #fff}" +
      "#waQR{position:fixed;left:14px;bottom:146px;z-index:9991;background:#fff;border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.3);padding:14px;width:230px;text-align:center;font:14px/1.35 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#0B2A55}" +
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
      '<img class="av" src="/icons/susila.jpg" alt="" width="30" height="30"><span class="t">Chat with Susila.ai</span><span class="t2">Susila.ai</span>';
    if (!mobile) {
      b.addEventListener("click", function (e) {
        e.preventDefault();
        var q = document.getElementById("waQR");
        if (q) { q.remove(); return; }
        q = document.createElement("div");
        q.id = "waQR";
        q.innerHTML =
          '<button aria-label="Close">&#10005;</button><b>Scan with your phone</b>' +
          '<img src="/img/wa-016-qr.png" alt="WhatsApp QR code for 016-441 3310">' +
          '<div style="margin:4px 0 2px;font-size:13px">or just WhatsApp this number:</div><div style="font-size:24px;font-weight:800;letter-spacing:1px;color:#128C7E">016-441 3310</div>Susila.ai replies in your language<br><a href="' + url + '" target="_blank" rel="noopener">or open WhatsApp Web</a>';
        q.querySelector("button").onclick = function () { q.remove(); };
        document.body.appendChild(q);
      });
    }
    (document.body || document.documentElement).appendChild(b);
    /* 25 Dec 2026: dock the button at the right end of the bottom nav, inside the nav's own footprint (the nav is
       narrowed by the button's width), so it never covers more of the page than the nav already did.
       Pages without a bottom nav: bottom-right corner, with page padding so the last content clears it. */
    var navOf = function () {
      var best = null;
      [].slice.call(document.querySelectorAll("nav,#tabbar,.tabbar,[class*=tabbar],[class*=bottom-nav],[class*=bnav]")).forEach(function (e) {
        var cs = getComputedStyle(e), r = e.getBoundingClientRect();
        if (cs.position === "fixed" && r.height > 30 && r.width > 200 && r.top > innerHeight * 0.6 && (!best || r.width > best.getBoundingClientRect().width)) best = e;
      });
      return best;
    };
    var dock = function () {
      try {
        if (!b.offsetWidth) { document.documentElement.style.setProperty("--wa-pad", "0px"); return; }   /* hidden on this page */
        /* 30 Dec 2026: laptop (>=1024px) on the 5-tab app: the tab bar is a left sidebar (desk.css); Susila.ai sits at its foot. */
        var side = innerWidth >= 1024 && document.querySelector("nav.tabbar.tabs5");
        if (side) {
          ["left", "right", "width", "max-width", "transform", "margin"].forEach(function (k) { side.style.removeProperty(k); });
          b.style.left = ""; b.style.right = ""; b.style.top = ""; b.style.bottom = "";
          document.documentElement.style.setProperty("--wa-pad", "0px");
          return;
        }
        var n = navOf(), S = 52, G = 10;
        b.style.left = "auto"; b.style.right = "auto"; b.style.top = "auto";
        if (n) {
          ["left", "right", "width", "max-width", "transform", "margin"].forEach(function (k) { n.style.removeProperty(k); });
          var o = n.getBoundingClientRect();               /* the nav's own footprint: we stay inside it */
          n.style.setProperty("left", Math.round(o.left) + "px", "important"); n.style.setProperty("right", "auto", "important");
          n.style.setProperty("transform", "none", "important"); n.style.setProperty("margin", "0", "important");
          n.style.setProperty("max-width", "none", "important"); n.style.setProperty("width", Math.round(o.width - S - G) + "px", "important");
          var bh = b.offsetHeight || S;
          b.style.left = Math.round(o.right - S) + "px";
          b.style.bottom = Math.max(4, Math.round(innerHeight - o.bottom + (o.height - bh) / 2)) + "px";
          document.documentElement.style.setProperty("--wa-pad", Math.round(innerHeight - o.top + 12) + "px");
        } else {
          b.style.right = "14px"; b.style.bottom = "16px";
          document.documentElement.style.setProperty("--wa-pad", (16 + (b.offsetHeight || S) + 16) + "px");
        }
      } catch (e) {}
    };
    var pad = document.createElement("style");
    pad.textContent = "body{padding-bottom:max(var(--wa-pad,0px),env(safe-area-inset-bottom))!important}#waSusila{transition:none}";
    document.head.appendChild(pad);
    dock(); setTimeout(dock, 600); setTimeout(dock, 2000); addEventListener("resize", dock);
  } catch (e) {}
})();
