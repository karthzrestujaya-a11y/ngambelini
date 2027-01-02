/* KolabKu "Raw clip -> short video" (31 Dec 2026, branch kolabku-raw-to-short-31dec).
   Raw phone video -> render server finds the key moments (contact sheet) -> AI writes the plan and
   slang captions -> seller edits -> server renders 15 s and 30 s vertical videos with ffmpeg.
   Uses the existing render server (window.KK_SRV), the app's login (window.kkSb) and AI call (window.kkApi).
   Each clip counts once: the first is free, then 50 a month with the plan. No prices are shown (safe for the Play app). */
(function () {
  "use strict";
  var $ = function (i) { return document.getElementById(i); };
  if (!$("rcCard")) return;
  var T = function (t) { try { return window.kkTr ? window.kkTr(t) : t; } catch (e) { return t; } };
  var toast = function (m) { if (window.kkToast) window.kkToast(T(m)); else alert(T(m)); };
  var st = { file: null, job: null, an: null, plan: null, urls: [], cc: [], ed: "MY", out: {}, lens: [15] };

  var css = document.createElement("style");
  css.textContent =
    "#app[data-on=rawcut] #cCard{display:none}" +
    "#rcGo,#rcMake{position:sticky;bottom:calc(92px + env(safe-area-inset-bottom));z-index:5;box-shadow:0 6px 18px rgba(224,51,95,.28)}" +
    ".rcGrid3{display:grid!important;grid-template-columns:repeat(3,1fr)}.rcGrid4{display:grid!important;grid-template-columns:repeat(4,1fr)}" +
    ".rcGrid3 .pill,.rcGrid4 .pill{padding:9px 4px;text-align:center;white-space:normal;line-height:1.2;display:flex;align-items:center;justify-content:center;min-height:44px}" +
    ".rcTabs{margin-top:10px}.rcTabs .pill{min-width:52px;text-align:center}" +
    ".rcV.hide{display:none}.rcVids.one{grid-template-columns:1fr;max-width:300px;margin-left:auto;margin-right:auto}" +
    "#rcCard .rcH{font-size:18px;font-weight:700;margin:4px 0 2px}" +
    "#rcRows{display:flex;flex-direction:column;gap:8px;margin-top:10px}" +
    ".rcRow{display:grid;grid-template-columns:46px 1fr;gap:10px;align-items:start;background:var(--card2,#fff);border:1px solid var(--line,#ECE6E1);border-radius:14px;padding:8px 10px}" +
    ".rcRow.off{opacity:.55}" +
    ".rcRow .rcTh{width:46px;height:82px;border-radius:10px;background:#EFEAE5 center/cover no-repeat}" +
    ".rcRow .rcTop{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:28px}" +
    ".rcRow .rcK{font-weight:700;font-size:14px}" +
    ".rcRow .rcT{font-size:12px;color:var(--mute,#6E6875)}" +
    ".rcRow .rcSp{display:inline-block;font-size:12px;font-weight:700;color:#8A6400;background:#FFF7E0;border:1px solid #F3DFA2;border-radius:999px;padding:1px 8px;margin-left:6px}" +
    ".rcRow textarea{width:100%;box-sizing:border-box;margin-top:4px;min-height:44px;padding:10px 12px;resize:none;font:600 16px/1.3 inherit}" +
    ".rcRow label.rcUse{display:flex;align-items:center;gap:6px;margin:0;font-size:13px;color:var(--ink,#1F1B24);min-height:36px;cursor:pointer}" +
    ".rcRow label.rcUse input{width:20px;height:20px;accent-color:#E0335F;margin:0}" +
    ".rcVids{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}" +
    ".rcV{display:flex;flex-direction:column;gap:6px;align-items:stretch;text-align:center}" +
    ".rcV video{width:100%;aspect-ratio:9/16;max-height:58vh;background:#000;border-radius:14px;object-fit:contain}" +
    ".rcV .btn{margin-top:2px;padding:12px 8px;font-size:14px}" +
    "";
  document.head.appendChild(css);

  function pills(id) { var box = $(id); box.addEventListener("click", function (e) { var p = e.target.closest(".pill"); if (!p) return; [].forEach.call(box.children, function (x) { x.classList.toggle("on", x === p); }); }); }
  pills("rcLen"); pills("rcMusic");
  $("rcCC").addEventListener("click", function (e) { var p = e.target.closest(".pill"); if (!p) return;
    if (p.classList.contains("on") && $("rcCC").querySelectorAll(".pill.on").length === 1) { toast("Pick at least one country."); return; }
    p.classList.toggle("on"); });
  /* 2 Jan 2027: tick the seller's own country, not Malaysia for everyone; stop once the seller has chosen */
  var ccTouched = false; $("rcCC").addEventListener("click", function (e) { if (e.target.closest(".pill")) ccTouched = true; }, true);
  function ownCC() { if (ccTouched) return; var c = window.kkCtry ? window.kkCtry() : "MY"; if (c === "IN") c = "TA";
    var p = $("rcCC").querySelector('.pill[data-c="' + c + '"]') || $("rcCC").querySelector('.pill[data-c="MY"]');
    [].forEach.call($("rcCC").children, function (x) { x.classList.toggle("on", x === p); }); }
  ownCC(); window.kkOwnCC = ownCC;
  function ccs() { return [].map.call($("rcCC").querySelectorAll(".pill.on"), function (p) { return p.getAttribute("data-c"); }); }
  function lens() { var v = pick("rcLen", "data-n"); return v === "both" ? [15, 30] : [+v || 15]; }
  var CCN = { MY: "MY", ID: "ID", PH: "PH", TH: "TH", VN: "VN", BR: "BR", TA: "IN", TR: "TR" };
  function pick(id, a) { var p = $(id).querySelector(".pill.on"); return p ? p.getAttribute(a) : ""; }

  function noClip(m) { toast(m); setTimeout(function () { if (window.kkOpenPlans) window.kkOpenPlans(); }, 1800); }
  function show(which) { ["rcPick", "rcWork", "rcEdit", "rcDone"].forEach(function (k) { $(k).classList.toggle("hide", k !== which); }); }
  function status(t, pc) { $("rcStatus").textContent = T(t); if (pc != null) $("rcBar").style.width = Math.max(3, Math.min(97, pc)) + "%"; }
  function srv() { var c = window.KK_SRV; return c && c.url ? c.url : ""; }
  async function tok() { var s = window.kkSb ? (await window.kkSb.auth.getSession()).data.session : null; if (!s) throw new Error("Please log in first."); return s.access_token; }
  async function call(path, opt) {
    opt = opt || {}; opt.headers = Object.assign({ Authorization: "Bearer " + (await tok()) }, opt.headers || {});
    var r = await fetch(srv() + path, opt);
    if (r.status === 429) { var j = await r.json().catch(function () { return {}; }); throw new Error(j.message || "Server is busy. Please try again in a minute."); }
    if (!r.ok) throw new Error("Something went wrong. Please try again.");
    return r;
  }
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function mmss(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function blobUrl(b) { var u = URL.createObjectURL(b); st.urls.push(u); return u; }
  function toData(b) { return new Promise(function (ok, no) { var f = new FileReader(); f.onload = function () { ok(f.result); }; f.onerror = no; f.readAsDataURL(b); }); }

  $("rcFile").addEventListener("change", function () {
    var f = this.files && this.files[0]; st.file = f || null;
    var n = $("rcFileName"); n.classList.toggle("hide", !f); n.textContent = f ? f.name : "";
  });

  async function poll(id, until, onTick, max) {
    var t0 = Date.now();
    for (;;) {
      await wait(1500);
      var j = await (await call("/rawcut/" + id + "/status")).json();
      if (j.status === "error") throw new Error(j.error === "too_long" ? "Video is too long. Use up to 6 minutes." : j.error === "too_short" ? "Video is too short. Use at least 8 seconds." : "Something went wrong. Please try again.");
      if (until.indexOf(j.status) >= 0) return j;
      onTick((Date.now() - t0) / 1000);
      if (Date.now() - t0 > (max || 300) * 1000) throw new Error("Taking too long. Please try again.");
    }
  }

  $("rcGo").onclick = async function () {
    if (!st.file) { toast("Choose a video first."); return; }
    if (st.file.size > 590 * 1024 * 1024) { toast("Video file is too big. Record in 1080p or send a shorter clip."); return; }
    if (!$("rcProd").value.trim()) { toast("Type the product name."); $("rcProd").focus(); return; }
    if (!srv()) { toast("Video server is not ready. Please try again later."); return; }
    var q = window.kkME && window.kkME.clips; // 1 Jan 2027: first video free, then the plan. Checked before the upload, and again by the server.
    if (q && q.left < 1) { noClip(q.plan ? "You have used all 50 clips for this month." : "Your free video is used. Get 50 clips a month with the plan."); return; }
    st.cc = ccs(); st.ed = st.cc[0];
    show("rcWork"); status("Sending your video…", 5);
    try {
      var fd = new FormData(); fd.append("clip", st.file, "raw.mp4");
      var j = await (await call("/rawcut", { method: "POST", body: fd })).json();
      st.job = j.id;
      status("Finding the key moments…", 25);
      var s = await poll(st.job, ["ready"], function (el) { status("Finding the key moments…", 25 + el * 2); }, 240);
      st.an = s.analysis;
      status("Writing the captions…", 70);
      var plan = null;
      try {
        var sheet = await toData(await (await call("/rawcut/" + st.job + "/sheet")).blob());
        var r = await window.kkApi("rawcut_plan", { sheet: sheet, duration: st.an.duration, tiles: st.an.tiles, product: $("rcProd").value.trim(), brand: $("rcBrand").value.trim(), countries: st.cc });
        plan = r.plan; if (window.kkLoadMe) window.kkLoadMe();
      } catch (e) {
        if (e && e.code === "need_plan") { show("rcPick"); toast(e.message); return; }
        if (e && e.code === "daily_limit") toast(e.message);
        else toast("The AI is busy, so we made a simple cut. Please check the captions.");
      }
      st.plan = plan || st.an.plan;
      st.plan.tr = st.plan.tr || {};
      st.cc.forEach(function (c) { if (!st.plan.tr[c]) st.plan.tr[c] = { hook: st.plan.hook.text, steps: (st.plan.steps || []).map(function (x) { return x.text; }), finish: st.plan.finish.text }; });
      tabs("rcEdTabs", st.ed, function (c) { save(); st.ed = c; rows(); });
      /* 2 Jan 2027: a caption the AI wrote too long arrives cut at 60 (opening) or 40 (step, ending) letters, in the middle of a word: drop the broken word */
      var whole = function (s, n) { s = String(s || ""); return s.length === n && !/[!?.…)]$/.test(s) && /\s/.test(s) ? s.replace(/\s+\S*$/, "").replace(/\s+(e|y|and|dan|at|và|ve|&)$/i, "") : s; };
      st.cc.forEach(function (c) { var t = st.plan.tr[c]; t.hook = whole(t.hook, 60); t.finish = whole(t.finish, 40); t.steps = (t.steps || []).map(function (x) { return whole(x, 40); }); });
      rows(); show("rcEdit");
    } catch (e) { show("rcPick"); toast((e && e.message) || "Something went wrong. Please try again."); }
  };

  function row(kind, idx, seg) {
    var lab = kind === "hook" ? T("Opening") : kind === "finish" ? T("Ending") : T("Step") + " " + (idx + 1);
    var len = seg.end - seg.start;
    var d = document.createElement("div"); d.className = "rcRow"; d.dataset.kind = kind; d.dataset.i = idx;
    d.innerHTML = '<div class="rcTh"></div><div><div class="rcTop"><div><span class="rcK">' + esc(lab) + '</span> <span class="rcT mono">' + mmss(seg.start) + "–" + mmss(seg.end) + "</span>" +
      (kind === "step" && len > 6 ? '<span class="rcSp">' + esc(T("sped up")) + "</span>" : "") + "</div>" +
      (kind === "step" ? '<label class="rcUse"><input type="checkbox" checked> <span>' + esc(T("Use")) + "</span></label>" : "") +
      '</div><textarea maxlength="' + (kind === "hook" ? 60 : 40) + '" rows="1" aria-label="' + esc(lab) + '">' + esc(seg.text) + "</textarea></div>";
    var ta = d.querySelector("textarea"), fit = function () { ta.style.height = "auto"; ta.style.height = Math.max(44, ta.scrollHeight) + "px"; };
    ta.addEventListener("input", fit); setTimeout(fit, 0);
    var cb = d.querySelector("input[type=checkbox]"); if (cb) cb.onchange = function () { d.classList.toggle("off", !cb.checked); };
    call("/rawcut/" + st.job + "/thumb?t=" + (seg.start + Math.min(1, len / 2)).toFixed(1)).then(function (r) { return r.blob(); })
      .then(function (b) { d.querySelector(".rcTh").style.backgroundImage = "url(" + blobUrl(b) + ")"; }).catch(function () {});
    return d;
  }
  function tabs(id, on, cb) {
    var box = $(id); box.innerHTML = ""; box.classList.toggle("hide", st.cc.length < 2);
    st.cc.forEach(function (c) { var b = document.createElement("div"); b.className = "pill" + (c === on ? " on" : ""); b.textContent = CCN[c]; b.setAttribute("data-c", c);
      b.onclick = function () { [].forEach.call(box.children, function (x) { x.classList.toggle("on", x === b); }); cb(c); }; box.appendChild(b); });
  }
  function tx(c) { return st.plan.tr[c] || { hook: "", steps: [], finish: "" }; }
  function rows() {
    var box = $("rcRows"), t = tx(st.ed), off = st.off || {}; box.innerHTML = "";
    box.appendChild(row("hook", 0, Object.assign({}, st.plan.hook, { text: t.hook })));
    (st.plan.steps || []).forEach(function (s, i) { var r = row("step", i, Object.assign({}, s, { text: t.steps[i] || "" }));
      if (s.on === false) { r.classList.add("off"); r.querySelector("input[type=checkbox]").checked = false; } box.appendChild(r); });
    box.appendChild(row("finish", 0, Object.assign({}, st.plan.finish, { text: t.finish })));
  }
  function save() {
    var t = tx(st.ed);
    [].forEach.call($("rcRows").children, function (d) {
      var v = d.querySelector("textarea").value.trim(), k = d.dataset.kind;
      if (k === "step") { t.steps[+d.dataset.i] = v; st.plan.steps[+d.dataset.i].on = d.querySelector("input[type=checkbox]").checked; }
      else t[k] = v;
    });
    st.plan.tr[st.ed] = t;
  }
  function edited() {
    save();
    var p = JSON.parse(JSON.stringify(st.plan)), m = tx(st.cc[0]);
    p.hook.text = m.hook; p.finish.text = m.finish; p.steps.forEach(function (s, i) { s.text = m.steps[i] || s.text; });
    return p;
  }

  $("rcMake").onclick = async function () {
    var plan = edited();
    if (!plan.steps.some(function (s) { return s.on !== false; })) { toast("Keep at least one step."); return; }
    show("rcWork"); status("Making your videos…", 5);
    try {
      st.lens = lens();
      await call("/rawcut/" + st.job + "/render", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        plan: plan, lengths: st.lens, countries: st.cc,
        meta: { product: $("rcProd").value.trim(), brand: $("rcBrand").value.trim(), watermark: $("rcBrand").value.trim(), company: $("rcCo").value.trim(), phone: $("rcPhone").value.trim(), music: pick("rcMusic", "data-m") } }) });
      var est = 25 + st.lens.length * st.cc.length * 12;
      var js = await poll(st.job, ["done"], function (el) { status("Making your videos…", 5 + el / est * 90); }, 600);
      status("Almost done…", 96);
      st.out = {};
      for (var c of st.cc) for (var n of st.lens) {
        var b = await (await call("/rawcut/" + st.job + "/file/" + n + "/" + c)).blob();
        (st.out[c] = st.out[c] || {})[n] = blobUrl(b); (st.blob = st.blob || {})[c + n] = b;
      }
      var tl = js.timeline || {};
      st.len = {}; st.lens.forEach(function (n) { st.len[n] = Math.round((tl[String(n)] || []).reduce(function (x, s) { return x + (+s.out_len || 0); }, 0)) || n; });
      $("rcShort").classList.toggle("hide", !(st.len[30] && st.len[30] < 29));
      [15, 30].forEach(function (n) { $("rcC" + n).classList.toggle("hide", st.lens.indexOf(n) < 0); });
      document.querySelector("#rcDone .rcVids").classList.toggle("one", st.lens.length === 1);
      tabs("rcOutTabs", st.cc[0], showOut); showOut(st.cc[0]);
      st.plan = plan; show("rcDone");
    } catch (e) { show("rcEdit"); toast((e && e.message) || "Something went wrong. Please try again."); }
  };
  function showOut(c) {
    st.lens.forEach(function (n) { var u = (st.out[c] || {})[n]; if (!u) return; $("rcV" + n).src = u; $("rcD" + n).href = u;
      $("rcD" + n).setAttribute("download", "kolabku-" + c + "-" + st.len[n] + "s.mp4"); $("rcL" + n).textContent = CCN[c] + " · " + st.len[n] + " s";
      shareBtn(n, c); });
  }
  /* 1 Jan 2027: iPhone saves a downloaded blob to Files, not Photos. Where the browser can share files
     (iPhone Safari, Android Chrome), add "Save / share" like the app's other tools, so "Save Video" puts it in Photos. */
  function shareBtn(n, c) {
    var b = (st.blob || {})[c + n], box = $("rcC" + n); if (!b || !box) return;
    var f = new File([b], "kolabku-" + c + "-" + st.len[n] + "s.mp4", { type: "video/mp4" }), can = false;
    try { can = !!(navigator.canShare && navigator.canShare({ files: [f] })); } catch (e) {}
    var x = $("rcS" + n);
    if (!can) { if (x) x.remove(); return; }
    if (!x) { x = document.createElement("button"); x.type = "button"; x.className = "btn alt"; x.id = "rcS" + n; x.style.cssText = "margin-top:0;padding:12px 8px;font-size:14px;min-height:44px"; box.appendChild(x); }
    x.textContent = T("Save / share");
    x.onclick = function () { navigator.share({ files: [f] }).catch(function (e) { if (e && e.name !== "AbortError") toast("Use the Download button instead."); }); };
  }
  $("rcBackEdit").onclick = function () { show("rcEdit"); };
  $("rcAgain").onclick = function () {
    if (st.job) call("/rawcut/" + st.job, { method: "DELETE" }).catch(function () {});
    st.urls.forEach(function (u) { URL.revokeObjectURL(u); }); st.urls = [];
    st.job = st.an = st.plan = null; $("rcFile").value = ""; st.file = null; $("rcFileName").classList.add("hide");
    show("rcPick");
  };
})();
