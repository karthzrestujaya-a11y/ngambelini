/* NBN Figma look for the info pages: "‹ Back + title" header, each section in a white card, no emoji in titles. Same text and links. */
(function () {
  function run() {
    var b = document.body, h1 = b.querySelector("h1"); if (!h1 || b.querySelector(".fp-head")) return;
    h1.textContent = h1.textContent.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}️‍]/gu, "").trim();
    var head = document.createElement("div"); head.className = "fp-head";
    var back = document.createElement("button"); back.type = "button"; back.className = "fp-back";
    back.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>Back';
    back.onclick = function () { if (history.length > 1 && document.referrer && document.referrer.indexOf(location.host) >= 0) history.back(); else location.href = "/"; };
    h1.parentNode.insertBefore(head, h1); head.appendChild(back); head.appendChild(h1);
    // wrap every h2 section (h2 + what follows, up to the next h2) in a card, unless it is already inside a .card
    [].slice.call(document.querySelectorAll("h2")).forEach(function (h) {
      if (h.closest(".card,.fp-card")) return;
      var card = document.createElement("div"); card.className = "fp-card";
      h.parentNode.insertBefore(card, h);
      var n = h; while (n && !(n !== h && n.nodeType === 1 && (n.tagName === "H2" || n.tagName === "SCRIPT"))) { var nx = n.nextSibling; card.appendChild(n); n = nx; }
    });
    [].slice.call(document.querySelectorAll("h2")).forEach(function (h) { h.textContent = h.textContent.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}️‍]/gu, "").trim(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
})();
