/* NBN Travel — small Figma pieces shared by every page: line icons, list rows, partner rows, Cerita/Forum tabs. 3 Dec 2026 */
(function () {
  "use strict";
  var P = {
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    pin: '<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11Z"/><circle cx="12" cy="10" r="2.5"/>',
    map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/>',
    phone: '<path d="M22 16.900v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.700c.1 1 .4 1.9.7 2.800a2 2 0 0 1-.5 2.100L8.1 9.900a16 16 0 0 0 6 6l1.3-1.300a2 2 0 0 1 2.1-.4c.9.3 1.9.6 2.8.7a2 2 0 0 1 1.7 2Z"/>',
    cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
    moon: '<path d="M21 12.800A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.800Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.900l1.4 1.400M17.7 17.700l1.4 1.400M2 12h2M20 12h2M4.9 19.100l1.4-1.400M17.7 6.300l1.4-1.4"/>',
    mosque: '<path d="M3 21h18M5 21V10M19 21V10M9.5 21v-8M14.5 21v-8M3.5 10 12 4l8.5 6z"/>',
    rain: '<path d="M6.5 14.500a4.5 4.5 0 0 1 .8-8.9 6 6 0 0 1 11.2 2.3 3.4 3.4 0 0 1-.5 6.600M8 16v3M12 15v5M16 16v3"/>',
    drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"/>',
    wind: '<path d="M3 9h11a2.5 2.5 0 1 0-2.5-2.500M3 13h15a2.5 2.5 0 1 1-2.5 2.500M3 17h7a2 2 0 1 1-2 2"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    alert: '<path d="M12 3 2 20h20zM12 10v4M12 17h.01"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.5 7.200L3 21l1.8-5.500A8 8 0 1 1 21 12Z"/>',
    car: '<path d="M3 17v-5l2-5h12l4 5v5zM3 12h18"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
    bus: '<rect x="4" y="4" width="16" height="14" rx="2"/><path d="M4 12h16M8 18v2M16 18v2M8 15h.01M16 15h.01"/>',
    ship: '<path d="m3 13 9-3 9 3-2.5 5h-13zM6 12V7h12v5M12 7V3M3 21c2 0 2-1 4.5-1s2.5 1 4.5 1 2.5-1 4.5-1 2.5 1 4.5 1"/>',
    bed: '<path d="M3 19V6M3 16h18v3M21 16v-3a3 3 0 0 0-3-3h-7v6M7 12.500h.01"/>',
    eat: '<path d="M4 3v7a3 3 0 0 0 6 0V3M7 3v18M17 21V3c-2 1.5-3 4-3 7v4h3"/>',
    doc: '<path d="M14 3H6v18h12V7zM14 3v4h4M9 12h6M9 16h6"/>',
    link: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 7.5 8 9 4.5-1.5 8-4 8-9V6z"/>',
    smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14c1 1.5 2.5 2 4 2s3-.5 4-2M9 10h.01M15 10h.01"/>',
    cup: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4.5 3.5 5M17 6h3c0 3-1 4.5-3.5 5M12 14v4M8 21h8M9 21c0-2 1-3 3-3s3 1 3 3"/>',
    bag: '<path d="M5 8h14l1 13H4zM9 8V6a3 3 0 0 1 6 0v2"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    plane: '<path d="M10 13 3 10.500l1.5-1.5 7 .5L16 5c1-1 3-1.5 3.5-1s0 2.5-1 3.500L14 12l.5 7-1.5 1.500z"/>',
    ticket: '<path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v10"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    heart: '<path d="M12 20S3 14.5 3 8.500A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 9 1.500C21 14.5 12 20 12 20Z"/>',
    thumb: '<path d="M7 11v9H3v-9zM7 11l4-8c2 0 3 1 2.5 3.500L13 9h6a2 2 0 0 1 2 2.500l-1.5 7A2 2 0 0 1 17.5 20H7"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
    school: '<path d="m2 9 10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5"/>',
    home: '<path d="M3 11 12 4l9 7M5 10v10h14V10"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>',
    sound: '<path d="M4 10v4h4l5 4V6L8 10zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    med: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/>',
    leaf: '<path d="M5 19C4 10 10 4 20 4c0 10-6 16-15 15zM5 19l8-8"/>',
    coffee: '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 9h1.500a2.500 2.500 0 0 1 0 5H17M8 3v2M12 3v2"/>'
  };
  function icon(n, size) {
    return '<svg class="nbi" viewBox="0 0 24 24"' + (size ? ' style="width:' + size + "px;height:" + size + 'px"' : "") + ' fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[n] || P.info) + "</svg>";
  }
  var CHEV = '<svg class="nbi rw-c" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
  function inner(o) { return (o.i ? icon(o.i, 20) : "") + '<span class="rw-t"><b>' + o.t + "</b>" + (o.s ? "<small>" + o.s + "</small>" : "") + "</span>" + (o.r ? '<span class="rw-r">' + o.r + "</span>" : ""); }
  // o: i icon, t title, s small line, r right side, href, ext (new tab), body (opens below), open. t/s/r/body are ready HTML.
  function row(o) {
    if (o.body) return '<details class="rw"' + (o.open ? " open" : "") + "><summary>" + inner(o) + CHEV + '</summary><div class="rw-b">' + o.body + "</div></details>";
    if (o.href) return '<a class="rw" href="' + o.href + '"' + (o.ext ? ' target="_blank" rel="noopener"' : "") + ">" + inner(o) + CHEV + "</a>";
    return '<div class="rw">' + inner(o) + "</div>";
  }
  function tag(text, kind) { return '<span class="tg tg-' + (kind || "y") + '">' + text + "</span>"; }

  // ---------- Tempah (Figma 336:3811): official partner logos ----------
  var LOGO = { traveloka: "png", tripcom: "png", klook: "png", easybook: "png", busonline: "png", airpaz: "png", expedia: "png", kkday: "svg", pelago: "svg", airasia: "svg" };
  function e(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function deal(url, key, name, sub, ic) {
    if (!url) return "";
    return '<a class="bk" target="_blank" rel="noopener sponsored" href="' + e(url) + '"><span class="bk-l bk-' + key + '">' + (LOGO[key] ? '<img src="/travel/img/partners/' + key + "." + LOGO[key] + '" alt="" loading="lazy">' : icon(ic || "ticket", 26)) + '</span><span class="rw-t"><b>' + e(name) + "</b><small>" + e(sub) + "</small></span>" + CHEV + "</a>";
  }
  function dealHead(title, pick, picker) { return '<div class="bk-h"><h1>' + e(title) + '</h1><div class="bk-p"><span>' + e(pick) + "</span>" + CHEV + picker + "</div></div>"; }

  // ---------- Komuniti (Figma 178:590 / 379:4720) ----------
  function tabs(on, L) {
    return '<div class="tb2"><a href="#community"' + (on === "stories" ? ' class="on" aria-current="page"' : "") + ">" + L("Cerita", "Stories") + '</a><a href="#forum"' + (on === "forum" ? ' class="on" aria-current="page"' : "") + ">" + L("Forum", "Forum") + "</a></div>";
  }
  function commMore(L) {
    return "<h2>" + L("Lagi dalam Komuniti", "More in Community") + '</h2><div class="tb2">' + (window.NBN_COUNTRY === "TH" ? '<a href="#post">' + L("Post foto", "Photo post") + "</a>" : "") + '<a href="#challenges">' + L("Cabaran", "Challenges") + '</a><a href="#hunter">' + L("Pemburu Halal", "Halal Hunters") + "</a></div>";
  }

  // ---------- emoji -> line icon (Figma has no emoji) ----------
  var M = { "🕒": "clock", "🕐": "clock", "⏰": "clock", "⏳": "clock", "📍": "pin", "🗺": "map", "📞": "phone", "💵": "cash", "💰": "cash", "💱": "cash", "🌙": "moon", "🌌": "moon", "☪": "moon", "☀": "sun", "🌅": "sun", "🕌": "mosque", "🌦": "rain", "⛈": "rain", "💧": "drop", "🌊": "drop", "💨": "wind", "⚡": "bolt", "🚨": "alert", "⚠": "alert", "🌋": "alert", "🔒": "lock", "ℹ": "info", "💡": "info", "🗣": "chat", "💬": "chat", "🚗": "car", "🚙": "car", "🚕": "car", "🚌": "bus", "🚍": "bus", "⛴": "ship", "🏨": "bed", "🍛": "eat", "🍳": "eat", "📋": "doc", "📄": "doc", "📝": "doc", "🛡": "shield", "🏆": "cup", "👑": "cup", "🛍": "bag", "🌐": "globe", "✈": "plane", "🎟": "ticket", "🎫": "ticket", "📅": "cal", "🗓": "cal", "✅": "check", "📷": "camera", "🔎": "search", "✉": "mail", "❤": "heart", "🤍": "heart", "👍": "thumb", "🗑": "trash", "🏫": "school" };
  // only when the emoji stands alone (map pins, buttons, list markers), so people's own posts keep their emoji
  var ONE = { "⚙": "edit", "🔊": "sound", "🎤": "mic", "🏥": "med", "🩺": "med", "🎌": "cal", "🚦": "car", "⛔": "alert", "🎉": "cal", "🍜": "eat", "☕": "coffee", "🎢": "smile", "📸": "camera", "🌿": "leaf", "🏛": "school", "🏖": "sun", "🏝": "sun", "🏮": "bag", "💆": "smile" };
  var RE = new RegExp("(" + Object.keys(M).join("|") + ")\\uFE0F?", "gu");
  function swap(t) {
    var one = ONE[t.nodeValue.replace(/\uFE0F/g, "").trim()];
    if (one) { var o = document.createElement("span"); o.className = "nbe"; o.innerHTML = icon(one); t.parentNode.replaceChild(o, t); return true; }
    var v = t.nodeValue; RE.lastIndex = 0; if (!RE.test(v)) return false; RE.lastIndex = 0;
    var f = document.createDocumentFragment(), at = 0, m;
    while ((m = RE.exec(v))) {
      if (m.index > at) f.appendChild(document.createTextNode(v.slice(at, m.index)));
      var s = document.createElement("span"); s.className = "nbe" + (m[1] === "❤" ? " on" : ""); s.innerHTML = icon(M[m[1]]); f.appendChild(s); at = m.index + m[0].length;
    }
    if (at < v.length) f.appendChild(document.createTextNode(v.slice(at)));
    t.parentNode.replaceChild(f, t); return true;
  }
  window.NBN_UI = { icon: icon, row: row, tag: tag, deal: deal, dealHead: dealHead, tabs: tabs, commMore: commMore, swap: swap };
})();
