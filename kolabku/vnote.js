/* KolabKu voice-note instructions (vnote.js v1)
   window.KKVoice.mount(containerEl, {api, upload, country, onApply}) -> {setCountry(c), reset()}
   window.KKVoice.slangLine(country) -> "Slangs: KL, Penang, Kelantan, Sabah. Just say it in your voice note."
   Reuses the app's .card .btn .pill .pills .ck .small .mute .spin classes. Plain JS, no build. */
(function () {
  "use strict";
  var SL = { MY: ["KL", "Penang", "Kelantan", "Sabah"], ID: ["Jakarta", "Surabaya", "Medan"], PH: ["Taglish", "Bisaya"], TH: ["Bangkok", "Isan"], VN: ["South", "North"], BR: ["São Paulo", "Rio"] };
  var SLN = { South: "South (Saigon)", North: "North (Hanoi)" };
  var CN = { MY: "🇲🇾 Malaysia", ID: "🇮🇩 Indonesia", PH: "🇵🇭 Philippines", TH: "🇹🇭 Thailand", VN: "🇻🇳 Vietnam", BR: "🇧🇷 Brazil" };
  var MAX = 60;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function ctry(c) { return SL[c] ? c : "MY"; }
  function slangLine(c) { c = ctry(c); return "Slangs: " + SL[c].map(function (x) { return SLN[x] || x; }).join(", ") + ". Just say it in your voice note."; }

  var css = ".kkv-hide{display:none!important}.kkv-mic{display:grid;place-items:center;width:86px;height:86px;margin:14px auto 6px;border-radius:50%;border:0;background:var(--pink,#ff3d6e);color:#fff;font-size:36px;cursor:pointer;box-shadow:0 0 0 0 rgba(255,61,110,.5)}" +
    ".kkv-mic.on{animation:kkvP 1.2s infinite;background:#e0244f}@keyframes kkvP{70%{box-shadow:0 0 0 18px rgba(255,61,110,0)}100%{box-shadow:0 0 0 0 rgba(255,61,110,0)}}" +
    ".kkv-c{text-align:center}.kkv-lnk{display:inline-block;margin-top:8px;color:var(--cyan,#19d3c5);cursor:pointer;font-weight:700;font-size:14px}" +
    ".kkv-list{list-style:none;padding:0;margin:8px 0}.kkv-list li{padding:9px 10px;margin-top:6px;border-radius:12px;background:var(--card2,#201b2b);border:1px solid var(--line,#2d2639);font-weight:600}" +
    ".kkv-make{font-size:18px;padding:18px}.kkv-lbl{font-size:13px;color:var(--mute,#a79fb7);margin-top:12px}.kkv-form .pill{font-size:13px;padding:9px 6px}";
  function addCss() { if (document.getElementById("kkv-css")) return; var st = document.createElement("style"); st.id = "kkv-css"; st.textContent = css; document.head.appendChild(st); }

  function mount(el, opts) {
    opts = opts || {}; addCss();
    var country = ctry(typeof opts.country === "function" ? opts.country() : opts.country);
    var st = null, rec = null, chunks = [], timer = null, t0 = 0, stream = null;
    el.innerHTML =
      '<div class="card kkv">' +
      '<button type="button" class="btn cy kkv-open">🎤 Tell us what you want</button>' +
      '<p class="small mute kkv-sl" style="margin-top:8px"></p>' +
      '<div class="kkv-rec kkv-hide kkv-c">' +
      '<button type="button" class="kkv-mic" aria-label="Record">🎤</button>' +
      '<div class="small mute kkv-tip">Tap and say how you want your video — any language. Max 60 seconds.</div>' +
      '<div class="prog kkv-hide"><i class="kkv-bar"></i></div>' +
      '<span class="kkv-lnk kkv-typeL">⌨️ Type instead</span>' +
      '<div class="kkv-txt kkv-hide" style="text-align:left"><textarea class="kkv-ta" maxlength="1000" placeholder="e.g. Make it funny, 15 seconds, female voice, for Indonesia"></textarea><button type="button" class="btn kkv-send">Send</button></div>' +
      '</div>' +
      '<p class="kkv-busy kkv-hide"><span class="spin"></span> Understanding what you want…</p>' +
      '<div class="kkv-res kkv-hide">' +
      '<h3 style="margin-top:4px">Here’s your video plan</h3><ul class="kkv-list"></ul><p class="small mute kkv-heard"></p>' +
      '<button type="button" class="btn kkv-make">🚀 Make it</button>' +
      '<div class="row"><button type="button" class="btn alt kkv-edit">✏️ Edit</button><button type="button" class="btn alt kkv-again">🎤 Say again</button></div>' +
      '<div class="kkv-form kkv-hide"></div>' +
      '</div></div>';
    var q = function (c) { return el.querySelector("." + c); };
    function show(c, on) { q(c).classList.toggle("kkv-hide", !on); }
    function msg(m) { var t = document.createElement("div"); t.className = "toast"; t.textContent = m; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3500); }
    function setCountry(c) { country = ctry(c); q("kkv-sl").textContent = slangLine(country); }
    setCountry(country);

    q("kkv-open").onclick = function () { show("kkv-rec", true); show("kkv-res", false); this.classList.add("kkv-hide"); };
    q("kkv-typeL").onclick = function () { show("kkv-txt", true); q("kkv-ta").focus(); };
    q("kkv-send").onclick = function () { var t = q("kkv-ta").value.trim(); if (!t) { msg("Type what you want first."); return; } send({ text: t }); };
    q("kkv-mic").onclick = function () { if (rec && rec.state === "recording") stop(); else start(); };
    q("kkv-again").onclick = function () { reset(); q("kkv-open").click(); };
    q("kkv-edit").onclick = function () { var f = q("kkv-form"); if (f.classList.contains("kkv-hide")) { drawForm(); show("kkv-form", true); } else show("kkv-form", false); };
    q("kkv-make").onclick = function () { if (st && opts.onApply) opts.onApply(Object.assign({}, st)); };

    function pickMime() {
      var c = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/mp4;codecs=mp4a.40.2"];
      for (var i = 0; i < c.length; i++) if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(c[i])) return c[i];
      return "";
    }
    async function start() {
      if (!navigator.mediaDevices || !window.MediaRecorder) { msg("Voice recording is not supported here. Please type instead."); q("kkv-typeL").click(); return; }
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
      catch (e) { msg("Microphone blocked. Allow the mic, or type instead."); q("kkv-typeL").click(); return; }
      var mime = pickMime(); chunks = [];
      try { rec = mime ? new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 32000 }) : new MediaRecorder(stream); }
      catch (e) { rec = new MediaRecorder(stream); }
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = function () {
        clearInterval(timer); stream.getTracks().forEach(function (t) { t.stop(); });
        q("kkv-mic").classList.remove("on"); q("kkv-mic").textContent = "🎤"; show("prog", false);
        var type = (rec.mimeType || mime || "audio/webm").split(";")[0], blob = new Blob(chunks, { type: type });
        if ((Date.now() - t0) < 1200 || blob.size < 1500) { q("kkv-tip").textContent = "Too short. Tap the mic and talk a bit longer."; return; }
        // The storage bucket accepts video/webm and video/mp4 containers; an audio-only file in them is still valid.
        var mp4 = /mp4|aac|m4a/.test(type);
        send({ file: new File([blob], "voice-note." + (mp4 ? "mp4" : "webm"), { type: mp4 ? "video/mp4" : "video/webm" }) });
      };
      rec.start(250); t0 = Date.now();
      q("kkv-mic").classList.add("on"); q("kkv-mic").textContent = "⏹"; show("prog", true); q("kkv-bar").style.width = "0%";
      timer = setInterval(function () {
        var s = (Date.now() - t0) / 1000;
        q("kkv-bar").style.width = Math.min(100, s / MAX * 100) + "%";
        q("kkv-tip").textContent = "Listening… " + Math.floor(s) + "s / " + MAX + "s — tap ⏹ when done";
        if (s >= MAX) stop();
      }, 250);
    }
    function stop() { if (rec && rec.state === "recording") rec.stop(); }

    async function send(input) {
      show("kkv-rec", false); show("kkv-busy", true); show("kkv-res", false);
      try {
        var body = { country: country };
        if (input.file) body.path = await opts.upload(input.file);
        if (input.text) body.text = input.text;
        var j = await opts.api("voice_brief", body);
        st = j.settings; st.edited = false; draw();
      } catch (e) {
        msg((e && e.message) || "Something went wrong. Please try again.");
        show("kkv-rec", true); q("kkv-tip").textContent = "Tap and say how you want your video — any language. Max 60 seconds.";
      } finally { show("kkv-busy", false); }
    }

    function localLines() {
      var L = [CN[st.country].replace(/^\S+\s/, "") + " — " + (SLN[st.slang] || st.slang) + " slang", st.length ? st.length + " seconds (best parts)" : "Full length",
        st.style === "funny" ? "Funny style" : st.style === "short" ? "Short & punchy" : "Normal style"];
      if (st.dub) L.push((st.voice === "auto" ? "AI" : st.voice === "male" ? "Male" : "Female") + " slang voice");
      L.push(st.subtitles ? (st.bubbles ? "Slang subtitles as speech bubbles" : "Slang subtitles") : "No subtitles");
      if (st.notes) L.push(st.notes);
      return L;
    }
    function draw() {
      var L = (!st.edited && st.summary && st.summary.length) ? st.summary : localLines();
      q("kkv-list").innerHTML = L.map(function (x) { return "<li>✅ " + esc(x) + "</li>"; }).join("");
      q("kkv-heard").textContent = st.heard && !st.edited ? "We heard: “" + st.heard + "”" : "";
      show("kkv-res", true); show("kkv-sl", false);
    }
    function pills(name, items, cur) {
      return '<div class="kkv-lbl">' + name + '</div><div class="pills">' + items.map(function (it) {
        return '<div class="pill' + (String(it[0]) === String(cur) ? " on" : "") + '" data-k="' + name + '" data-v="' + esc(it[0]) + '">' + esc(it[1]) + "</div>";
      }).join("") + "</div>";
    }
    function drawForm() {
      var f = q("kkv-form");
      f.innerHTML =
        pills("Country", Object.keys(CN).map(function (c) { return [c, CN[c].split(" ")[0] + " " + c]; }), st.country) +
        pills("Slang", SL[st.country].map(function (x) { return [x, SLN[x] || x]; }), st.slang) +
        pills("Length", [[0, "Full"], [60, "60s"], [30, "30s"], [15, "15s"]], st.length) +
        pills("Style", [["normal", "Normal"], ["funny", "Funny"], ["short", "Short"]], st.style) +
        pills("Voice", [["auto", "Auto"], ["female", "Female"], ["male", "Male"]], st.voice) +
        '<label class="ck"><input type="checkbox" data-b="subtitles"' + (st.subtitles ? " checked" : "") + "> 💬 Slang subtitles</label>" +
        '<label class="ck"><input type="checkbox" data-b="bubbles"' + (st.bubbles ? " checked" : "") + "> 🗯️ Speech bubbles</label>" +
        '<label class="ck"><input type="checkbox" data-b="dub"' + (st.dub ? " checked" : "") + "> 🎙️ Slang AI voice</label>";
      f.querySelectorAll(".pill").forEach(function (p) {
        p.onclick = function () {
          var k = p.dataset.k, v = p.dataset.v;
          if (k === "Country") { st.country = v; st.slang = SL[v][0]; }
          else if (k === "Slang") st.slang = v;
          else if (k === "Length") st.length = +v;
          else if (k === "Style") st.style = v;
          else if (k === "Voice") { st.voice = v; if (v !== "auto") st.dub = true; }
          st.edited = true; drawForm(); draw();
        };
      });
      f.querySelectorAll("input[data-b]").forEach(function (i) {
        i.onchange = function () {
          st[i.dataset.b] = i.checked;
          if (i.dataset.b === "bubbles" && i.checked) st.subtitles = true;
          if (i.dataset.b === "subtitles" && !i.checked) st.bubbles = false;
          st.edited = true; drawForm(); draw();
        };
      });
    }
    function reset() {
      stop(); st = null; show("kkv-res", false); show("kkv-busy", false); show("kkv-rec", false); show("kkv-form", false); show("kkv-txt", false);
      q("kkv-open").classList.remove("kkv-hide"); q("kkv-ta").value = ""; show("kkv-sl", true);
      q("kkv-tip").textContent = "Tap and say how you want your video — any language. Max 60 seconds.";
    }
    return { setCountry: setCountry, reset: reset, settings: function () { return st; } };
  }

  window.KKVoice = { mount: mount, slangLine: slangLine, SLANGS: SL };
})();
