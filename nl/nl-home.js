/* NestLearn.One front page add-on (7 Dec 2026), injected by the nestlearn-tracking worker.
   1. "Try first" box under the hero: pick the child's year -> 2 quick sample questions -> free week (#prices).
      Hidden for parents who are already logged in.
   2. Back to School 2027 announcement: small bar at the bottom of the screen with a close (X) button (8 Dec 2026, Syafiqah: banner in the middle of the page looked out of place).
      Closing hides it for 30 days on that device (localStorage nlx-bts-x). Not shown in child practice mode.
   Remove: take the <script> line out of the worker (or roll the worker back). Nothing else on the site changes. */
(function () {
  if (window.__nlHome) return; window.__nlHome = 1;
  var Q = {
    1: [["7 + 5 = ?", ["11", "12", "13", "75"], 1], ["Mana lebih besar? / Which is bigger?", ["18", "81", "Sama / Same", "—"], 1]],
    2: [["36 + 27 = ?", ["53", "63", "513", "61"], 1], ["5 × 3 = ?", ["8", "53", "15", "35"], 2]],
    3: [["6 × 7 = ?", ["42", "36", "48", "13"], 0], ["100 − 47 = ?", ["63", "53", "47", "57"], 1]],
    4: [["¾ daripada 20 = ? / ¾ of 20 = ?", ["5", "10", "15", "75"], 2], ["1 250 + 3 875 = ?", ["4 125", "5 125", "5 025", "4 025"], 1]],
    5: [["0.6 × 40 = ?", ["2.4", "24", "240", "6.4"], 1], ["25% daripada 80 = ? / 25% of 80 = ?", ["20", "25", "40", "32"], 0]],
    6: [["Purata 12, 15, 18 = ? / Average of 12, 15, 18 = ?", ["14", "15", "16", "45"], 1], ["⅖ + ¼ = ?", ["3/9", "13/20", "3/20", "7/10"], 1]]
  };
  function sid() { try { var s = localStorage.getItem("nlx-sid"); if (!s) { s = "nl" + Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem("nlx-sid", s); } return s; } catch (e) { return "nl" + Math.random().toString(36).slice(2, 12); } }
  function log(d) {
    try {
      fetch("https://okotkpoagvnrktpsftap.supabase.co/rest/v1/events", { method: "POST", keepalive: true,
        headers: { apikey: "sb_publishable_Ipx8aDVVWev3uP3SV1ljaw_VL5gkkxJ", Authorization: "Bearer sb_publishable_Ipx8aDVVWev3uP3SV1ljaw_VL5gkkxJ", "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ sid: sid(), ev: "visit", src: "nestlearn", detail: d }) }).catch(function () {});
    } catch (e) {}
  }
  var css = document.createElement("style");
  css.textContent =
    ".nlx{max-width:680px;margin:18px auto;padding:0 16px;font-family:inherit}" +
    ".nlx-card{background:#fff;border-radius:22px;padding:18px;box-shadow:0 8px 24px rgba(30,50,90,.12);border:2px solid #F28C28}" +
    ".nlx-k{margin:0;font-size:12px;font-weight:800;letter-spacing:.6px;color:#F28C28}.nlx-h{margin:4px 0 6px;font-size:21px;color:#1F3A68;line-height:1.25}" +
    ".nlx-p{margin:0 0 12px;color:#4A5876;font-size:14px;line-height:1.45}" +
    ".nlx-yr{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}.nlx-yr button,.nlx-op button{border:1.5px solid #CBD5E6;background:#F6F8FC;border-radius:12px;padding:11px 0;font-size:15px;font-weight:800;color:#1F3A68;cursor:pointer}" +
    ".nlx-q{font-size:19px;font-weight:800;color:#1F3A68;margin:6px 0 10px}.nlx-op{display:grid;grid-template-columns:1fr 1fr;gap:8px}" +
    ".nlx-op button.ok{background:#DFF6E6;border-color:#2BB765}.nlx-op button.no{background:#FDE3E3;border-color:#E25555}" +
    ".nlx-go{display:block;text-align:center;margin-top:12px;padding:14px;border-radius:999px;background:#F28C28;color:#fff!important;font-weight:800;font-size:16px;text-decoration:none}" +
    ".nlx-s{font-size:12.5px;color:#6B7895;text-align:center;margin:8px 0 0}" +
    ".nlx-an{position:fixed;left:16px;bottom:16px;z-index:45;display:flex;align-items:center;gap:4px;max-width:440px;width:calc(100% - 32px);padding:6px 6px 6px 14px;border-radius:16px;background:linear-gradient(120deg,#FFF3D6,#FFE1C2);box-shadow:0 8px 24px rgba(30,50,90,.18);border:1px solid #F7C99A;font-family:inherit;transform:translateY(0);opacity:1;transition:transform .35s ease,opacity .35s ease}" +
    ".nlx-an.off{transform:translateY(140%);opacity:0}" +
    ".nlx-an a{flex:1;min-width:0;display:flex;gap:10px;align-items:center;text-decoration:none;color:#1F3A68;padding:6px 0}" +
    ".nlx-an i{font-style:normal;font-size:24px;line-height:1}.nlx-an b{display:block;font-size:14px;line-height:1.25}.nlx-an small{display:block;font-size:12px;color:#5B6680;line-height:1.3}" +
    ".nlx-an a:focus-visible,.nlx-an button:focus-visible{outline:2px solid #1F3A68;outline-offset:2px;border-radius:10px}" +
    ".nlx-an button{flex:none;width:40px;height:40px;border:0;border-radius:12px;background:transparent;color:#5B6680;font-size:20px;line-height:1;cursor:pointer}.nlx-an button:hover{background:rgba(31,58,104,.08);color:#1F3A68}" +
    "@media (max-width:600px){.nlx-an{left:10px;bottom:10px;width:calc(100% - 20px);max-width:none}body:has(#nlxAn:not(.off)) .to-top{bottom:96px!important}}" +
    "body:has(#waSusila) .nlx-an{bottom:74px}" +
    "@media (max-width:600px){.nlx-an{z-index:61}body:has(#waSusila) .nlx-an{bottom:72px}body:has(#waSusila):has(#nlxAn:not(.off)) .to-top{bottom:150px!important}}" +
    "@media (prefers-reduced-motion:reduce){.nlx-an{transition:none}}";
  document.head.appendChild(css);

  function box(loggedIn) {
    var w = document.createElement("div"); w.className = "nlx"; w.id = "nlxBox";
    /* 28 Dec 2026 (Kaarti): Balik Sekolah 2027 / Back to School banner removed from NestLearn.One. */
    if (loggedIn) return;
    w.innerHTML =
      '<div class="nlx-card" id="nlxCard"><p class="nlx-k">CUBA DULU · TRY FIRST</p>' +
      '<h3 class="nlx-h">Anak anda Tahun berapa? / Your child\'s Standard?</h3>' +
      '<p class="nlx-p">Jawab 2 soalan contoh, tak perlu daftar. / Answer 2 sample questions, no sign-up.</p>' +
      '<div class="nlx-yr">' + [1, 2, 3, 4, 5, 6].map(function (n) { return '<button type="button" data-y="' + n + '">' + n + "</button>"; }).join("") + "</div></div>";
    /* 9 Dis 2026 (Syafiqah): kotak Cuba Dulu dalam intro, tepat di atas "Why parents choose NestLearn.One" (#intro .why-h);
       jika tajuk itu tiada: selepas #intro, kemudian selepas hero */
    var wh = document.querySelector("#intro .why-h"), it = document.getElementById("intro"), hero = document.getElementById("home");
    if (wh) wh.parentNode.insertBefore(w, wh);
    else if (it && it.offsetParent) it.parentNode.insertBefore(w, it.nextSibling);
    else if (hero && hero.parentNode) hero.parentNode.insertBefore(w, hero.nextSibling); else document.body.prepend(w);
    var card = w.querySelector("#nlxCard");
    card.addEventListener("click", function (e) {
      var y = e.target.closest("[data-y]"); if (y) { log("nl_try_y" + y.dataset.y); ask(+y.dataset.y, 0, 0); }
    });
    function ask(yr, i, score) {
      var q = Q[yr][i];
      card.innerHTML = '<p class="nlx-k">TAHUN ' + yr + " · SOALAN " + (i + 1) + "/2</p><div class=\"nlx-q\">" + q[0] + '</div><div class="nlx-op">' +
        q[1].map(function (o, k) { return '<button type="button" data-k="' + k + '">' + o + "</button>"; }).join("") + "</div>";
      card.querySelectorAll("[data-k]").forEach(function (b) {
        b.onclick = function () {
          var k = +b.dataset.k, ok = k === q[2];
          card.querySelectorAll("[data-k]").forEach(function (x) { x.disabled = true; if (+x.dataset.k === q[2]) x.className = "ok"; });
          if (!ok) b.className = "no";
          setTimeout(function () { if (i === 0) ask(yr, 1, score + (ok ? 1 : 0)); else done(yr, score + (ok ? 1 : 0)); }, 900);
        };
      });
    }
    function done(yr, score) {
      log("nl_try_done_y" + yr + "_" + score);
      card.innerHTML = '<p class="nlx-k">KEPUTUSAN · RESULT</p><h3 class="nlx-h">' + (score === 2 ? "Hebat! 2/2 🎉" : score + "/2 — boleh lagi! 💪") + "</h3>" +
        '<p class="nlx-p">Ada ratusan soalan lagi ikut silibus KPM Tahun ' + yr + ". Cuba semua subjek percuma 7 hari. / Hundreds more KPM questions for Standard " + yr + ". Try every subject free for 7 days.</p>" +
        '<a class="nlx-go" href="#prices" id="nlxGo">Mula 7 hari percuma / Start free week ›</a><p class="nlx-s">Tiada kad diperlukan. / No card needed.</p>';
      card.querySelector("#nlxGo").onclick = function () { log("nl_try_cta_y" + yr); };
    }
  }
  /* 14 Dec 2026 (Kaarti): Back to School promo is for Malaysia only. Country from Cloudflare (/cdn-cgi/trace loc=MY); if that fails, Malaysian time zone. */
  function announce() {
    var tzMY = false; try { tzMY = /^Asia\/(Kuala_Lumpur|Kuching)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone); } catch (e) {}
    try {
      fetch("/cdn-cgi/trace", { cache: "no-store" }).then(function (r) { return r.text(); })
        .then(function (t) { var m = /(^|\n)loc=([A-Z]{2})/.exec(t || ""); if (m ? m[2] === "MY" : tzMY) showAnnounce(); })
        .catch(function () { if (tzMY) showAnnounce(); });
    } catch (e) { if (tzMY) showAnnounce(); }
  }
  function showAnnounce() {
    var K = "nlx-bts-x";
    try { var t = +localStorage.getItem(K); if (t && Date.now() - t < 30 * 864e5) return; } catch (e) {}
    if (document.getElementById("nlxAn")) return;
    var a = document.createElement("div"); a.className = "nlx-an off"; a.id = "nlxAn"; a.setAttribute("role", "region"); a.setAttribute("aria-label", "Pengumuman / Announcement");
    a.innerHTML = '<a href="https://ngambelini.com/balik-sekolah/?utm_source=nestlearn" target="_blank" rel="noopener"><i aria-hidden="true">🎒</i><span><b>Balik Sekolah 2027 / Back to School</b><small>Senarai barang sekolah di Shopee + Ganjaran di NBN ›</small></span></a>' +
      '<button type="button" aria-label="Tutup / Close">✕</button>';
    document.body.appendChild(a);
    a.querySelector("a").onclick = function () { log("nl_bts_click"); };
    a.querySelector("button").onclick = function () {
      try { localStorage.setItem(K, String(Date.now())); } catch (e) {}
      log("nl_bts_close"); a.classList.add("off"); setTimeout(function () { a.remove(); }, 400);
    };
    setTimeout(function () { a.classList.remove("off"); }, 1500);
  }
  function start() {
    if (location.pathname !== "/" || document.getElementById("nlxBox")) return;
    if (/[?&](practice|child)=/.test(location.search) || (document.body && document.body.classList.contains("pmode"))) return;
    fetch("/api/me", { credentials: "same-origin" }).then(function (r) { return r.ok; }, function () { return false; })
      .then(function (inn) { if (document.body.classList.contains("pmode")) return; box(inn); log(inn ? "nl_home_member" : "nl_home"); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
