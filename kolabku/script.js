/* KolabKu — Script & voice preview (8 Dec 2026).
   Pick a slang script style (Funny / Normal / Short), edit any line, hear line 1 voiced.
   window.KKScript.mount(el, { api, getLines, setLines, country, voice, transcript?, toast? })
   -> returns { refresh(country?), voice(v), destroy() }
   setLines(lines, info) gets the full list (same order, same start/end/g) plus
   info = { style, changed:[indexes whose text changed in this call] }. */
(function () {
  "use strict";
  var CSS = ".kks-li{display:flex;gap:8px;align-items:flex-start;padding:9px 4px;border-top:1px solid var(--line);cursor:pointer;font-size:14px}" +
    ".kks-li:active{background:var(--card2)}.kks-t{color:var(--mute);min-width:44px;font-size:12px;font-variant-numeric:tabular-nums;padding-top:2px}" +
    ".kks-g{font-size:13px;padding-top:1px}.kks-x{flex:1;min-width:0;word-break:break-word}.kks-x .kks-ed{display:inline-block;margin-left:6px;font-size:11px;color:var(--yel)}" +
    ".kks-x .kks-long{display:block;font-size:11px;color:var(--yel)}.kks-li.kks-open{cursor:default;background:var(--card2);border-radius:12px}" +
    ".kks-li textarea{min-height:64px;margin-top:4px}.kks-row{display:flex;gap:8px}.kks-row .btn{margin-top:8px;padding:10px}" +
    ".kks-note{font-size:12px;color:var(--ok);min-height:16px;margin-top:6px}.kks-pills .pill small{display:block;font-size:11px;color:var(--mute);font-weight:500}";
  var STYLES = [["original", "📝 Original", "as checked"], ["funny", "😂 Funny", "witty"], ["normal", "🙂 Normal", "clear"], ["short", "⚡ Short", "fewer words"]];

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function ts(t) { var m = Math.floor(t / 60), s = (t % 60).toFixed(1); return m + ":" + (s < 10 ? "0" : "") + s; }
  function size(text, c) { return c === "TH" ? String(text).replace(/\s/g, "").length : String(text).split(/\s+/).filter(Boolean).length; }
  function cap(l, c) { var w = Math.max(0.6, l.end - l.start); return c === "TH" ? Math.max(6, Math.floor(w * 10)) : Math.max(2, Math.floor(w * 3)); }

  function mount(el, opts) {
    if (!document.getElementById("kks-css")) { var st = document.createElement("style"); st.id = "kks-css"; st.textContent = CSS; document.head.appendChild(st); }
    var toast = opts.toast || window.toast || function (m) { alert(m); };
    var st8 = { country: opts.country || "MY", voice: opts.voice === "male" ? "male" : "female", style: "original", open: -1, cache: {}, audio: null, snd: {} };
    // per country: { orig:[texts], styles:{funny:[..],...}|null, cur:[texts], base:[texts of chosen style], idx:[indexes into getLines()] }
    function data() {
      var c = st8.country, all = opts.getLines() || [], idx = [], lines = [];
      all.forEach(function (l, i) { if (l && String(l.text || "").trim() && +l.end > +l.start) { idx.push(i); lines.push({ start: +l.start, end: +l.end, g: l.g === "m" || l.g === "f" ? l.g : "", text: String(l.text) }); } });
      var d = st8.cache[c];
      var sig = lines.map(function (l) { return l.start + "|" + l.end; }).join(",");
      if (!d || d.sig !== sig) { d = st8.cache[c] = { sig: sig, idx: idx, lines: lines, orig: lines.map(function (l) { return l.text; }), styles: null, style: "original" }; d.base = d.orig.slice(); }
      else {
        d.idx = idx; d.lines = lines;
        // text changed outside this panel (e.g. the dub shortened a line): adopt it
        if (d.cur) lines.forEach(function (l, j) { if (l.text !== d.cur[j]) { d.cur[j] = l.text; d.base[j] = l.text; } });
      }
      st8.style = d.style;
      return d;
    }

    el.innerHTML = '<h3 style="margin-top:4px">✍️ Your script</h3>' +
      '<p class="small mute">Pick a style, then tap any line to change it. Do this before making the voice.</p>' +
      '<div class="pills kks-pills" data-k="styles"></div>' +
      '<button class="btn alt" data-k="gen">✨ Write Funny / Normal / Short</button>' +
      '<div data-k="list" style="margin-top:8px"></div>' +
      '<div class="kks-note" data-k="note"></div>' +
      '<div class="small mute" style="margin-top:10px">Sample voice (line 1)</div>' +
      '<div class="pills" data-k="voice"><div class="pill" data-v="female">Female</div><div class="pill" data-v="male">Male</div></div>' +
      '<button class="btn cy" data-k="play">▶️ Hear a sample</button>';
    var q = function (k) { return el.querySelector('[data-k="' + k + '"]'); };

    function apply(d, changed) {
      var all = (opts.getLines() || []).map(function (l) { return Object.assign({}, l); });
      d.idx.forEach(function (oi, j) { if (all[oi]) all[oi].text = d.cur[j]; });
      opts.setLines(all, { style: d.style, changed: changed.map(function (j) { return d.idx[j]; }) });
      d.lines.forEach(function (l, j) { l.text = d.cur[j]; });
      q("note").textContent = changed.length ? "✓ Saved to your video (" + changed.length + " line" + (changed.length > 1 ? "s" : "") + " changed)" : "";
    }

    function renderPills(d) {
      q("styles").innerHTML = STYLES.map(function (s) {
        var dis = s[0] !== "original" && !d.styles;
        return '<div class="pill' + (d.style === s[0] ? " on" : "") + '" data-s="' + s[0] + '"' + (dis ? ' style="opacity:.45"' : "") + ">" + s[1] + "<small>" + s[2] + "</small></div>";
      }).join("");
      q("gen").classList.toggle("hide", !!d.styles);
      Array.prototype.forEach.call(q("styles").children, function (p) {
        p.onclick = function () {
          var s = p.dataset.s;
          if (s !== "original" && !d.styles) { gen(s); return; }
          pick(d, s);
        };
      });
    }

    function pick(d, s) {
      if (s === d.style) return;
      var edits = d.cur ? d.cur.filter(function (t, j) { return t !== d.base[j]; }).length : 0;
      if (edits && !confirm("Switch style? Your " + edits + " typed change" + (edits > 1 ? "s" : "") + " will be replaced.")) return;
      var next = s === "original" ? d.orig : d.styles[s];
      var prev = d.cur || d.lines.map(function (l) { return l.text; });
      d.style = s; st8.style = s; d.base = next.slice(); d.cur = next.slice(); st8.open = -1;
      var changed = []; d.cur.forEach(function (t, j) { if (t !== prev[j]) changed.push(j); });
      apply(d, changed); render();
    }

    function renderList(d) {
      var c = st8.country;
      q("list").setAttribute("dir", c === "SA" ? "rtl" : "ltr");
      q("list").innerHTML = d.lines.map(function (l, j) {
        var t = d.cur[j], edited = t !== d.base[j], long = size(t, c) > cap(l, c) + 1;
        if (st8.open === j) {
          return '<div class="kks-li kks-open" data-j="' + j + '"><span class="kks-t">' + ts(l.start) + '</span><div class="kks-x">' +
            '<textarea data-k="ta" maxlength="200">' + esc(t) + '</textarea>' +
            '<div class="small mute">Fits about ' + cap(l, c) + (c === "TH" ? " Thai letters" : " words") + ' (' + (l.end - l.start).toFixed(1) + 's)</div>' +
            '<div class="kks-row"><button class="btn alt" data-k="cancel">Cancel</button><button class="btn" data-k="save">Save line</button></div></div></div>';
        }
        return '<div class="kks-li" data-j="' + j + '"><span class="kks-t">' + ts(l.start) + '</span><span class="kks-g">' + (l.g === "m" ? "👨" : l.g === "f" ? "👩" : "🗣️") + '</span>' +
          '<span class="kks-x">' + esc(t) + (edited ? '<span class="kks-ed">✏️ edited</span>' : "") + (long ? '<span class="kks-long">⚠️ A bit long for ' + (l.end - l.start).toFixed(1) + 's — the voice may be shortened</span>' : "") + "</span></div>";
      }).join("") || '<p class="small mute">No spoken lines yet.</p>';
      Array.prototype.forEach.call(q("list").querySelectorAll(".kks-li"), function (row) {
        var j = +row.dataset.j;
        if (st8.open === j) {
          var ta = row.querySelector("textarea"); setTimeout(function () { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }, 0);
          row.querySelector('[data-k="cancel"]').onclick = function (e) { e.stopPropagation(); st8.open = -1; renderList(d); };
          row.querySelector('[data-k="save"]').onclick = function (e) {
            e.stopPropagation();
            var v = ta.value.replace(/\s+/g, " ").trim();
            if (!v) { toast("A line can't be empty."); return; }
            st8.open = -1;
            if (v !== d.cur[j]) { d.cur[j] = v; apply(d, [j]); }
            renderList(d);
          };
        } else row.onclick = function () { st8.open = j; renderList(d); };
      });
    }

    function render() { var d = data(); if (!d.cur) d.cur = d.lines.map(function (l) { return l.text; }); renderPills(d); renderList(d); renderVoice(); }

    function setBusy(btn, on, label) { if (on) { btn.dataset.l = btn.innerHTML; btn.innerHTML = '<span class="spin"></span> ' + label; btn.disabled = true; } else { btn.innerHTML = btn.dataset.l || btn.innerHTML; btn.disabled = false; } }

    async function gen(want) {
      var d = data(), c = st8.country, btn = q("gen");
      if (!d.lines.length) { toast("No lines to rewrite yet."); return; }
      setBusy(btn, true, "Writing 3 styles… (about 10 seconds)");
      try {
        var j = await opts.api("script_styles", { country: c, lines: d.lines.map(function (l, k) { return { start: l.start, end: l.end, g: l.g, text: d.orig[k] }; }), transcript: opts.transcript ? opts.transcript() : undefined });
        if (st8.cache[c] !== d) return; // country/video changed while waiting
        var S = {}; ["funny", "normal", "short"].forEach(function (k) { S[k] = d.lines.map(function (l, i) { var x = (j[k] || [])[i]; return x && String(x.text || "").trim() ? String(x.text).trim() : d.orig[i]; }); });
        d.styles = S; setBusy(btn, false);
        render(); pick(d, want || "normal");
      } catch (e) { setBusy(btn, false); toast(e.message || "Could not write the script. Try again."); }
    }
    q("gen").onclick = function () { gen("normal"); };

    function renderVoice() { Array.prototype.forEach.call(q("voice").children, function (p) { p.classList.toggle("on", p.dataset.v === st8.voice); }); }
    Array.prototype.forEach.call(q("voice").children, function (p) { p.onclick = function () { st8.voice = p.dataset.v; renderVoice(); stop(); }; });

    function stop() { if (st8.audio) { st8.audio.pause(); st8.audio = null; } q("play").innerHTML = "▶️ Hear a sample"; q("play").disabled = false; }
    q("play").onclick = async function () {
      if (st8.audio) { stop(); return; }
      var d = data(), t = (d.cur || [])[0];
      if (!t) { toast("No line to voice yet."); return; }
      t = t.slice(0, 120);
      var k = st8.country + "|" + st8.voice + "|" + t, b64 = st8.snd[k], btn = q("play");
      if (!b64) {
        setBusy(btn, true, "Making the sample…");
        try { var j = await opts.api("dub_sample", { country: st8.country, voice: st8.voice, text: t }); b64 = st8.snd[k] = j.audio; }
        catch (e) { setBusy(btn, false); toast(e.message || "Voice is busy. Try again."); return; }
        setBusy(btn, false);
      }
      var a = new Audio("data:audio/wav;base64," + b64); st8.audio = a;
      a.onended = stop; a.onerror = function () { stop(); toast("Could not play the sample."); };
      btn.innerHTML = "⏹ Stop";
      a.play().catch(function () { stop(); toast("Tap again to play."); });
    };

    render();
    return {
      refresh: function (country) { if (country) st8.country = country; stop(); st8.open = -1; render(); },
      voice: function (v) { st8.voice = v === "male" ? "male" : "female"; renderVoice(); },
      destroy: function () { stop(); el.innerHTML = ""; }
    };
  }
  window.KKScript = { mount: mount };
})();
