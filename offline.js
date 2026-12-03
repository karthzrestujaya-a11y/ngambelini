/* "No internet" sheet for Shop and Travel. 3 Dec 2026
   Opens when the phone loses its connection. After "Close" a small pill stays until the connection is back. */
(function () {
  "use strict";
  var T = {
    ms: ["Tiada internet", "Semak sambungan internet anda dan cuba lagi.", "Cuba lagi", "Tutup", "Masih tiada internet. Cuba sekejap lagi.", "Internet dah kembali", "Menyemak…"],
    en: ["No internet", "Check your internet connection and try again.", "Try again", "Close", "Still no internet. Try again in a moment.", "You're back online", "Checking…"],
    zh: ["没有网络", "请检查网络连接，然后重试。", "重试", "关闭", "仍然没有网络，请稍后再试。", "网络已恢复", "正在检查…"],
    ta: ["இணையம் இல்லை", "உங்கள் இணைய இணைப்பைச் சரிபார்த்து மீண்டும் முயலவும்.", "மீண்டும் முயல்க", "மூடு", "இன்னும் இணையம் இல்லை. சிறிது நேரம் கழித்து முயலவும்.", "இணையம் திரும்பியது", "சரிபார்க்கிறது…"]
  };
  function t(i) {
    var l = "";
    if (/^\/travel\//.test(location.pathname)) try { l = (0, eval)("state").lang; } catch (e) {}
    if (!l) try { l = (localStorage.getItem("nbn_lang") || "").replace(/"/g, ""); } catch (e) {}
    return (T[l] || T[(document.documentElement.lang || "").slice(0, 2)] || T.ms)[i];
  }
  function icon(n) {
    return '<svg viewBox="0 0 24 24" width="' + n + '" height="' + n + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18M8.500 16.400a5 5 0 0 1 7 0M5 12.900a10 10 0 0 1 5.200-2.700M19 12.900a10 10 0 0 0-2-1.500M2 8.800a15 15 0 0 1 4.200-2.600M22 8.800A15 15 0 0 0 10.700 5M12 20h.01"/></svg>';
  }
  var css = ".nbno-ov{position:fixed;inset:0;z-index:100002;display:flex;align-items:flex-end;justify-content:center;background:rgba(20,37,73,.45)}" +
    ".nbno{box-sizing:border-box;width:100%;max-width:480px;padding:28px 20px calc(20px + env(safe-area-inset-bottom));border-radius:24px 24px 0 0;background:#fff;color:#142549;text-align:center;font-family:inherit;animation:nbno .25s ease-out}" +
    "@keyframes nbno{from{transform:translateY(40px);opacity:0}}@media(prefers-reduced-motion:reduce){.nbno{animation:none}}" +
    ".nbno-i{display:flex;align-items:center;justify-content:center;width:80px;height:80px;margin:0 auto 16px;border-radius:50%;background:#FFE07A}" +
    ".nbno h2{margin:0 0 6px;font-size:20px;font-weight:700;line-height:1.3;color:#142549}.nbno p{margin:0 0 20px;font-size:14px;line-height:1.5;color:#455374}" +
    ".nbno button{display:block;width:100%;min-height:48px;margin:0;padding:0 16px;border:0;border-radius:14px;font:inherit;font-size:15px;font-weight:700;cursor:pointer}" +
    ".nbno-r{background:#142549;color:#fff}.nbno-r[disabled]{opacity:.6}.nbno .nbno-c{margin-top:8px;background:#F0F2F7;color:#142549}" +
    ".nbno-p{position:fixed;bottom:calc(104px + env(safe-area-inset-bottom));left:50%;z-index:100001;display:flex;align-items:center;gap:8px;min-height:40px;padding:0 16px;transform:translateX(-50%);border:0;border-radius:999px;background:#142549;color:#fff;font:inherit;font-size:13px;font-weight:600;white-space:nowrap;box-shadow:0 6px 16px rgba(20,37,73,.25);cursor:pointer}" +
    "@media(min-width:600px){.nbno-ov{align-items:center}.nbno{border-radius:24px}}";
  var startedOffline = navigator.onLine === false, ov = null, pill = null, timer = 0, last = null;

  function style() {
    if (document.getElementById("nbno-css")) return;
    var s = document.createElement("style"); s.id = "nbno-css"; s.textContent = css; document.head.appendChild(s);
  }
  function noPill() { if (pill) { pill.remove(); pill = null; } }
  function close() {
    if (!ov) return;
    ov.remove(); ov = null; document.removeEventListener("keydown", key);
    if (last && last.focus && document.contains(last)) last.focus();
  }
  function key(e) {
    if (e.key === "Escape") return dismiss();
    if (e.key === "Tab") { // keep focus inside the sheet
      var b = [].filter.call(ov.querySelectorAll("button"), function (x) { return !x.disabled; });
      var i = b.indexOf(document.activeElement);
      e.preventDefault(); b[(i + (e.shiftKey ? b.length - 1 : 1)) % b.length].focus();
    }
  }
  function dismiss() { close(); if (navigator.onLine === false) showPill(); }
  function showPill() {
    noPill(); style();
    pill = document.createElement("button"); pill.type = "button"; pill.className = "nbno-p";
    pill.innerHTML = icon(16) + "<span>" + t(0) + "</span>"; pill.onclick = open;
    document.body.appendChild(pill);
  }
  function back() {
    close(); noPill(); style();
    var p = document.createElement("div"); p.className = "nbno-p"; p.setAttribute("role", "status"); p.textContent = t(5);
    document.body.appendChild(p); setTimeout(function () { p.remove(); }, 2500);
  }
  function retry() {
    var b = ov.querySelector(".nbno-r"), msg = ov.querySelector("p");
    b.disabled = true; b.textContent = t(6);
    var ping = navigator.onLine === false ? Promise.reject() : fetch("/manifest.webmanifest?ping=" + Date.now(), { method: "HEAD", cache: "no-store" });
    ping.then(function () {
      if (startedOffline) location.reload(); else back(); // nothing loaded yet: start fresh
    }, function () {
      setTimeout(function () { if (!ov) return; b.disabled = false; b.textContent = t(2); msg.textContent = t(4); b.focus(); }, 500);
    });
  }
  function open() {
    if (ov) return;
    noPill(); style(); last = document.activeElement;
    ov = document.createElement("div"); ov.className = "nbno-ov";
    ov.innerHTML = '<div class="nbno" role="alertdialog" aria-modal="true" aria-labelledby="nbno-h" aria-describedby="nbno-d"><div class="nbno-i">' + icon(40) + '</div><h2 id="nbno-h">' + t(0) + '</h2><p id="nbno-d" aria-live="polite">' + t(1) + '</p><button type="button" class="nbno-r">' + t(2) + '</button><button type="button" class="nbno-c">' + t(3) + "</button></div>";
    document.body.appendChild(ov);
    ov.querySelector(".nbno-r").onclick = retry; ov.querySelector(".nbno-c").onclick = dismiss;
    ov.onclick = function (e) { if (e.target === ov) dismiss(); };
    document.addEventListener("keydown", key); ov.querySelector(".nbno-r").focus();
  }
  // wait a moment, so switching between wifi and mobile data does not open the sheet
  function lost() { clearTimeout(timer); timer = setTimeout(function () { if (navigator.onLine === false) open(); }, 1500); }
  window.addEventListener("offline", lost);
  window.addEventListener("online", function () { clearTimeout(timer); if (ov || pill) back(); });
  if (startedOffline) lost();
})();
