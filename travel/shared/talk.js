/* NBN Travel — shared "Talk" module (route #talk) for TH / ID / MY.
 * What it does:
 *  1. AI translator: Malay/English → local language (TH: Thai, ID: Bahasa Indonesia, MY: Chinese / Tamil / English)
 *     and back (local → Malay + English). Text box, 🎤 speech input (where the browser supports it),
 *     📷 photo of a sign/menu (read + translate), 🔊 read-aloud. Indonesia shows Malay↔Indonesian word traps.
 *     Uses /api/translate → edge function travel-ai action "translate" with { text|image, target, country, lang }.
 *     Quota = the existing translation quota (free 10, more with Trip Pass); a photo counts as 1 translation.
 *  2. Phrase book: data file "phrases" of the current country, loaded with ctx.load("phrases"):
 *     TH data/phrases.json (array: malay, english, thai_script, romanisation, category)
 *     ID id/data/phrases.json ({ phrases: [malay, english, local, category], traps: [...] })
 *     MY my/data/phrases.json ({ phrases: [malay, english, zh, pinyin, ta, ta_roman, category] })
 *  3. Read-aloud helper for other modules/apps:
 *       NBN_FX.talk.speakButton(text, "th" | "th-TH" | "id" | "ms" | "zh" | "ta" | "en") → HTML string of a 🔊 button.
 *     Clicks are handled by one document-level listener (no bind needed); NBN_FX.talk.bindSpeak(root) is a no-op kept for clarity.
 *       NBN_FX.talk.speak(text, lang) speaks directly.
 * Recent translations are kept on the device (ctx.store "talk_hist", last 12) so re-reading costs nothing.
 */
(function () {
  window.NBN_FX = window.NBN_FX || {};
  var VOICE = { th: "th-TH", id: "id-ID", ms: "ms-MY", zh: "zh-CN", ta: "ta-IN", en: "en-GB" };
  var NAME = { th: ["Thai", "Thai"], id: ["Indonesia", "Indonesian"], zh: ["Cina", "Chinese"], ta: ["Tamil", "Tamil"], en: ["Inggeris", "English"], ms: ["Melayu", "Malay"] };
  var FLAG = { th: "🇹🇭", id: "🇮🇩", zh: "中", ta: "த", en: "EN", ms: "🇲🇾" };
  var TARGETS = { TH: ["th"], ID: ["id"], MY: ["zh", "ta", "en"] };
  var CAT = {
    greetings: ["Sapaan", "Greetings"], food_halal: ["Makan & halal", "Food & halal"], numbers: ["Nombor", "Numbers"],
    shopping_bargaining: ["Beli & tawar", "Shopping"], shopping: ["Beli & tawar", "Shopping"], transport: ["Arah & kenderaan", "Directions & transport"],
    directions: ["Arah & kenderaan", "Directions & transport"], emergency_health: ["Kecemasan", "Emergency"], emergency: ["Kecemasan", "Emergency"],
    hotel: ["Hotel", "Hotel"], border_police: ["Sempadan & polis", "Border & police"], prayer_mosque: ["Solat & masjid", "Prayer & mosque"], visit: ["Lawatan", "Visiting"]
  };
  var esc0 = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var voiceCode = function (l) { l = String(l || "ms"); return l.indexOf("-") > 0 ? l : (VOICE[l] || l); };

  // ---------- speech ----------
  var lastCtx = null;
  function note(ms, en) { var c = lastCtx; var msg = c && c.L ? c.L(ms, en) : en; if (c && c.toast) c.toast(msg); }
  function pickVoice(code) {
    try { var vs = speechSynthesis.getVoices() || []; var lc = code.toLowerCase(), pre = lc.split("-")[0];
      return vs.find(function (v) { return String(v.lang).toLowerCase().replace("_", "-") === lc; }) || vs.find(function (v) { return String(v.lang).toLowerCase().indexOf(pre) === 0; }) || null;
    } catch (e) { return null; }
  }
  function speak(text, lang) {
    text = String(text || "").trim(); if (!text) return;
    if (!("speechSynthesis" in window)) return note("Suara tidak disokong di telefon ini.", "Voice not supported on this phone.");
    var code = voiceCode(lang);
    try {
      var u = new SpeechSynthesisUtterance(text); u.lang = code; u.rate = 0.9;
      var v = pickVoice(code); if (v) u.voice = v;
      else if (speechSynthesis.getVoices().length && !/^(en|ms)/.test(code)) note("Suara " + code + " mungkin tiada di telefon ini. Tunjuk skrin sahaja.", "No " + code + " voice on this phone, it may sound wrong. Show the screen instead.");
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch (e) { note("Suara tidak disokong di telefon ini.", "Voice not supported on this phone."); }
  }
  try { if ("speechSynthesis" in window) speechSynthesis.getVoices(); } catch (e) {}
  function speakButton(text, lang, label) {
    return '<button type="button" class="btn small ghost" data-nbn-say="' + esc0(text) + '" data-nbn-lang="' + esc0(voiceCode(lang)) + '" aria-label="🔊 ' + esc0(voiceCode(lang)) + '">🔊' + (label ? " " + esc0(label) : "") + "</button>";
  }
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest && e.target.closest("[data-nbn-say]"); if (!b) return;
    e.preventDefault(); speak(b.getAttribute("data-nbn-say"), b.getAttribute("data-nbn-lang"));
  });
  function listen(lang, cb) {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return note("Mikrofon tidak disokong di pelayar ini. Sila taip.", "Voice input isn't supported in this browser. Please type.");
    try { var r = new SR(); r.lang = voiceCode(lang); r.interimResults = false; r.maxAlternatives = 1;
      r.onresult = function (e) { cb(e.results[0][0].transcript); };
      r.onerror = function () { note("Tak dengar. Cuba lagi.", "Didn't catch that. Try again."); };
      r.start(); note("🎤 Bercakap sekarang…", "🎤 Speak now…");
    } catch (e) { note("Mikrofon tidak dapat dibuka.", "Couldn't open the microphone."); }
  }
  function readImage(file, max, q) {
    return new Promise(function (resolve, reject) {
      var img = new Image(); var url = URL.createObjectURL(file);
      img.onload = function () { var s = Math.min(1, (max || 1280) / Math.max(img.width, img.height)); var c = document.createElement("canvas");
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); resolve(c.toDataURL("image/jpeg", q || 0.75)); };
      img.onerror = reject; img.src = url;
    });
  }

  // ---------- phrases ----------
  function normPhrases(raw, country) {
    var list = Array.isArray(raw) ? raw : (raw && raw.phrases) || [];
    return list.map(function (p) {
      var items = country === "MY" ? [{ text: p.zh, roman: p.pinyin, lang: "zh-CN", tag: "中文" }, { text: p.ta, roman: p.ta_roman, lang: "ta-IN", tag: "தமிழ்" }].filter(function (x) { return x.text; })
        : country === "ID" ? [{ text: p.local, roman: p.roman || "", lang: "id-ID" }]
        : [{ text: p.thai_script, roman: p.romanisation, lang: "th-TH" }];
      return { cat: p.category || "", ms: p.malay || "", en: p.english || "", items: items };
    }).filter(function (p) { return p.items.length; });
  }

  // ---------- view ----------
  async function view(el, ctx) {
    lastCtx = ctx;
    var L = ctx.L, esc = ctx.esc || esc0, C = ctx.country === "ID" || ctx.country === "MY" ? ctx.country : "TH";
    var apiLang = ctx.lang === "ms" ? "ms" : "en";
    var targets = TARGETS[C];
    var target = ctx.store && ctx.store.get("talk_target", targets[0]); if (targets.indexOf(target) < 0) target = targets[0];
    var raw = null; try { raw = await ctx.load("phrases"); } catch (e) {}
    var phrases = normPhrases(raw, C); var traps = (raw && raw.traps) || [];
    var hist = (ctx.store && ctx.store.get("talk_hist", [])) || [];
    var nm = function (k) { return L(NAME[k][0], NAME[k][1]); };
    var quota = function () { var q = ctx.me && ctx.me.quota; return q ? '<p class="small muted">🗣 ' + (q.pass ? "🎫 " : "") + q.translations_left + " " + L("terjemahan lagi", "translations left") + "</p>" : ""; };
    var cats = []; phrases.forEach(function (p) { if (cats.indexOf(p.cat) < 0) cats.push(p.cat); });
    var catName = function (c) { var x = CAT[c]; return x ? L(x[0], x[1]) : c; };

    el.innerHTML = "<h1>🗣 " + L("Cakap & Terjemah", "Talk & Translate") + "</h1>" +
      '<p class="muted small">' + (C === "TH" ? L("Bercakap dengan orang Thai — taip, cakap atau ambil gambar papan tanda.", "Talk with Thai people — type, speak or snap a sign.")
        : C === "ID" ? L("Bahasa Indonesia mirip BM, tapi ada perkataan yang maksudnya lain. Semak di bawah.", "Indonesian is close to Malay, but some words mean something else. See below.")
        : L("Baca menu & papan tanda Cina/Tamil, atau tanya peniaga dalam bahasa mereka.", "Read Chinese/Tamil menus & signs, or ask sellers in their language.")) + "</p>" +
      '<div class="card">' +
        (targets.length > 1 ? '<div class="pills" id="tkT">' + targets.map(function (t) { return '<button class="pill' + (t === target ? " on" : "") + '" data-t="' + t + '">' + FLAG[t] + " " + nm(t) + "</button>"; }).join("") + "</div>" : "") +
        '<div class="seg" id="tkDir" style="margin:6px 0"><button class="pill on" data-d="out">🇲🇾 ' + L("Saya cakap", "I say") + ' →</button><button class="pill" data-d="in">← <span id="tkThem"></span></button></div>' +
        '<textarea id="tkIn" rows="2" maxlength="400" style="width:100%" placeholder=""></textarea>' +
        '<div class="row" style="margin-top:6px"><button class="btn small ghost" id="tkMic">🎤</button><button class="btn" id="tkGo" style="flex:1">➜ ' + L("Terjemah", "Translate") + "</button></div>" +
        '<div class="row" style="margin-top:6px"><label class="btn small ghost" style="margin:0;cursor:pointer">📷 ' + L("Baca papan tanda / menu", "Read a sign / menu") + '<input type="file" accept="image/*" capture="environment" id="tkImg" hidden></label></div>' +
        '<div id="tkQ">' + quota() + "</div>" +
      "</div>" +
      '<div id="tkOut"></div>' +
      (traps.length ? "<h2>⚠ " + L("Perangkap perkataan BM ↔ Indonesia", "Malay ↔ Indonesian word traps") + '</h2><div class="card">' + traps.map(function (t) {
        return '<div class="item"><div style="flex:1"><b>' + esc(t.word) + "</b><div class=\"small\">🇲🇾 " + esc(L(t.malay_ms, t.malay_en)) + " · 🇮🇩 <b>" + esc(L(t.indo_ms, t.indo_en)) + "</b></div>" + (t.say ? '<div class="small muted">💡 ' + esc(t.say) + "</div>" : "") + "</div></div>";
      }).join("") + "</div>" : "") +
      (phrases.length ? "<h2>💬 " + L("Buku frasa", "Phrase book") + " (" + phrases.length + ")</h2>" +
        '<div class="pills" id="tkCat"><button class="pill on" data-c="">' + L("Semua", "All") + "</button>" + cats.map(function (c) { return '<button class="pill" data-c="' + esc(c) + '">' + esc(catName(c)) + "</button>"; }).join("") + "</div>" +
        '<input id="tkPq" placeholder="' + L("Cari: halal, berapa, tandas…", "Search: halal, how much, toilet…") + '" style="margin:6px 0"><div id="tkPl"></div>' +
        '<p class="small muted">' + L("Frasa ditulis dengan bantuan AI. Jumpa yang salah?", "Phrases written with AI help. Found a mistake?") + ' <a href="#" id="tkRep">' + L("Lapor", "Report") + "</a></p>" : "") +
      '<p class="small muted">' + L("Terjemahan AI boleh silap. Untuk halal, sijil di kedai adalah rujukan utama. Suara 🔊 guna suara telefon anda.", "AI translations can be wrong. For halal, the shop's certificate is the main reference. 🔊 uses your phone's voices.") + "</p>";

    var $ = function (s) { return el.querySelector(s); };
    var dir = "out";
    function setLabels() {
      $("#tkThem").textContent = FLAG[target] + " " + L("Mereka cakap", "They say");
      $("#tkIn").placeholder = dir === "out" ? L("Taip atau cakap dalam BM / English…", "Type or speak in Malay / English…") : L("Taip atau rakam ayat dalam bahasa ", "Type or record what they say in ") + nm(target) + "…";
    }
    setLabels();
    el.querySelectorAll("#tkT [data-t]").forEach(function (b) { b.onclick = function () { target = b.dataset.t; ctx.store && ctx.store.set("talk_target", target);
      el.querySelectorAll("#tkT [data-t]").forEach(function (x) { x.classList.toggle("on", x === b); }); setLabels(); }; });
    el.querySelectorAll("#tkDir [data-d]").forEach(function (b) { b.onclick = function () { dir = b.dataset.d;
      el.querySelectorAll("#tkDir [data-d]").forEach(function (x) { x.classList.toggle("on", x === b); }); setLabels(); }; });

    function showErr(e) {
      $("#tkOut").innerHTML = "";
      if (e && e.status === 401) return ctx.askLogin && ctx.askLogin();
      if (e && e.status === 402) { var rs = (e.data && e.data.reason) || "translations";
        if (ctx.showPassOffer) return ctx.showPassOffer(rs); if (ctx.passOffer) return ctx.passOffer(rs); }
      if (ctx.handleErr) return ctx.handleErr(e);
      var m = { ai_busy: L("AI sibuk sekarang. Cuba lagi sebentar.", "AI is busy right now. Try again shortly."), image_too_big: L("Gambar terlalu besar.", "Image too big."),
        pass_required: L("Terjemahan percuma sudah habis. Dapatkan Pas Trip percuma: beli RM50+ di Shopee melalui NBN.", "Free translations are used. Get your free Trip Pass: buy RM50+ on Shopee through NBN.") };
      ctx.toast((e && m[e.message]) || L("Ralat. Cuba lagi.", "Error. Try again."));
    }
    function trapsHtml(list) {
      return (list && list.length) ? '<div class="banner warn small">⚠ ' + list.map(function (t) { return "<b>" + esc(t.word) + "</b>: 🇲🇾 " + esc(t.malay) + " · 🇮🇩 " + esc(t.indonesia); }).join("<br>") + "</div>" : "";
    }
    var langOf = function (det) { det = String(det || "").toLowerCase();
      return /thai/.test(det) ? "th" : /indones/.test(det) ? "id" : /chin|mandarin|canton/.test(det) ? "zh" : /tamil/.test(det) ? "ta" : /english/.test(det) ? "en" : /malay/.test(det) ? "ms" : (C === "TH" ? "th" : C === "ID" ? "id" : target); };
    function render(h) {
      var o = h.r || {};
      if (h.kind === "out") return '<div class="card frame"><div style="font-size:24px;line-height:1.4" lang="' + h.t + '">' + esc(o.out) + "</div>" +
        (o.roman ? '<div class="small">' + esc(o.roman) + "</div>" : "") + (o.back ? '<div class="small muted">↩ ' + esc(o.back) + "</div>" : "") +
        (o.note ? '<div class="small">💡 ' + esc(o.note) + "</div>" : "") + trapsHtml(o.traps) +
        '<div class="row" style="margin-top:6px">' + speakButton(o.out, h.t, L("Main suara", "Play")) + ' <button class="btn small" data-big="' + esc(o.out) + '">🔍 ' + L("Tunjuk skrin", "Show screen") + "</button></div></div>";
      if (h.kind === "in") { var sl = langOf(o.lang_detected);
        return '<div class="card frame"><b style="font-size:20px">' + esc(L(o.malay, o.english)) + "</b>" + '<div class="small muted">' + esc(L(o.english, o.malay)) + "</div>" +
          '<div class="small" style="margin-top:4px">' + esc(o.original || h.q) + (o.roman ? " · " + esc(o.roman) : "") + "</div>" + (o.note ? '<div class="small">💡 ' + esc(o.note) + "</div>" : "") + trapsHtml(o.traps) +
          '<div class="row" style="margin-top:6px">' + speakButton(L(o.malay, o.english), apiLang === "ms" ? "ms" : "en", L("BM", "EN")) + " " + speakButton(o.original || h.q, sl, nm(sl)) + "</div></div>"; }
      var sl2 = langOf(o.lang_detected);
      return '<div class="card frame">' + (o.warning ? '<div class="banner warn">⚠ ' + esc(o.warning) + "</div>" : "") + "<p>" + esc(o.summary || "") + "</p>" +
        (o.items || []).map(function (i) { return '<div class="item"><div style="flex:1"><b>' + esc(i.original) + "</b>" + (i.roman ? ' <span class="small muted">' + esc(i.roman) + "</span>" : "") +
          '<div class="small">' + esc(L(i.malay, i.english)) + "</div></div>" + speakButton(i.original, sl2) + "</div>"; }).join("") + trapsHtml(o.traps) + "</div>";
    }
    function bindOut() {
      el.querySelectorAll("#tkOut [data-big]").forEach(function (b) { b.onclick = function () {
        ctx.modal('<div style="font-size:40px;line-height:1.35;text-align:center;padding:24px 4px" lang="' + target + '">' + esc(b.dataset.big) + "</div>"); }; });
    }
    function showHist() {
      $("#tkOut").innerHTML = hist.length ? "<h2>🕘 " + L("Terjemahan terkini (simpan dalam telefon)", "Recent translations (saved on this phone)") + "</h2>" + hist.map(render).join("") : "";
      bindOut();
    }
    async function run(payload, kind, q) {
      if (!ctx.me) return ctx.askLogin && ctx.askLogin();
      $("#tkGo").disabled = true; $("#tkOut").innerHTML = '<p class="muted nbn-wait"><span class="nbn-spin" aria-hidden="true"></span>' + L("Menterjemah…", "Translating…") + "</p>";
      try {
        var r = await ctx.api("/api/translate", Object.assign({ country: C, lang: apiLang }, payload));
        if (r && r.quota && ctx.me) ctx.me.quota = r.quota; $("#tkQ").innerHTML = quota();
        var h = { kind: kind, t: target, q: q || "", r: r.result || {}, at: Date.now() };
        if (kind === "in" || kind === "img") h.t = langOf(h.r.lang_detected);
        hist.unshift(h); hist = hist.slice(0, 12); ctx.store && ctx.store.set("talk_hist", hist);
        showHist();
        if (kind === "out" && h.r.out) speak(h.r.out, target);
      } catch (e) { showErr(e); }
      $("#tkGo").disabled = false;
    }
    $("#tkGo").onclick = function () { var t = $("#tkIn").value.trim(); if (!t) return ctx.toast(L("Taip sesuatu dulu.", "Type something first."));
      run({ text: t, target: dir === "out" ? target : "ms" }, dir, t); };
    $("#tkMic").onclick = function () { listen(dir === "out" ? (apiLang === "ms" ? "ms-MY" : "en-GB") : VOICE[target], function (t) { $("#tkIn").value = t; $("#tkGo").onclick(); }); };
    $("#tkImg").onchange = async function () { var f = this.files && this.files[0]; if (!f) return; this.value = "";
      if (!ctx.me) return ctx.askLogin && ctx.askLogin();
      try { var img = await readImage(f, 1280, 0.75); run({ image: img, target: "ms", text: $("#tkIn").value.trim() }, "img", ""); }
      catch (e) { ctx.toast(L("Gambar tidak dapat dibaca.", "Couldn't read that photo.")); } };
    showHist();

    // phrase book
    if (phrases.length) {
      var cat = "";
      var renderPh = function () { var q = ($("#tkPq").value || "").toLowerCase();
        $("#tkPl").innerHTML = phrases.filter(function (p) { return (!cat || p.cat === cat) && (!q || (p.ms + " " + p.en + " " + p.cat + " " + p.items.map(function (i) { return i.text + " " + i.roman; }).join(" ")).toLowerCase().indexOf(q) >= 0); }).slice(0, 150)
          .map(function (p) { return '<div class="item"><div style="flex:1"><b>' + esc(L(p.ms, p.en)) + "</b>" + p.items.map(function (i) {
            return '<div class="row" style="justify-content:space-between;margin-top:2px"><div><span style="font-size:18px" lang="' + i.lang + '">' + (i.tag ? '<span class="small muted">' + i.tag + "</span> " : "") + esc(i.text) + "</span>" +
              (i.roman ? '<div class="small muted">' + esc(i.roman) + "</div>" : "") + "</div>" + speakButton(i.text, i.lang) + "</div>"; }).join("") + "</div></div>"; }).join("") ||
          '<p class="muted small">' + L("Tiada frasa. Cuba terjemah di atas.", "No phrase found. Try the translator above.") + "</p>"; };
      el.querySelectorAll("#tkCat [data-c]").forEach(function (b) { b.onclick = function () { cat = b.dataset.c; el.querySelectorAll("#tkCat [data-c]").forEach(function (x) { x.classList.toggle("on", x === b); }); renderPh(); }; });
      $("#tkPq").oninput = renderPh; renderPh();
      $("#tkRep").onclick = function (e) { e.preventDefault(); var t = prompt(L("Frasa mana salah dan betulnya apa?", "Which phrase is wrong and what is correct?"));
        if (t) ctx.api("/api/suggest", { kind: "phrase", country: C, text: t }).then(function () { ctx.toast(L("Terima kasih!", "Thanks!")); }).catch(function () { ctx.toast(L("Ralat. Cuba lagi.", "Error. Try again.")); }); };
    }
  }

  NBN_FX.talk = {
    views: { talk: view },
    tiles: [{ hash: "talk", icon: "🗣", ms: "Cakap", en: "Talk", sub_ms: "Terjemah & frasa", sub_en: "Translate & phrases" }],
    init: function (ctx) { lastCtx = ctx; },
    speak: speak,
    speakButton: speakButton,
    bindSpeak: function () {},
    listen: listen
  };
})();
