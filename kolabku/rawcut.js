/* KolabKu "Raw clip -> short video" (31 Dec 2026, branch kolabku-raw-to-short-31dec).
   Raw phone video -> render server finds the key moments (contact sheet) -> AI writes the plan and
   slang captions -> seller edits -> server renders 15 s and 30 s vertical videos with ffmpeg.
   Uses the existing render server (window.KK_SRV), the app's login (window.kkSb) and AI call (window.kkApi).
   No credits are spent and no prices are shown (safe for the Play app). */
(function () {
  "use strict";
  var $ = function (i) { return document.getElementById(i); };
  if (!$("rcCard")) return;
  var T = function (t) { try { return window.kkTr ? window.kkTr(t) : t; } catch (e) { return t; } };
  var toast = function (m) { if (window.kkToast) window.kkToast(T(m)); else alert(T(m)); };
  var st = { file: null, job: null, an: null, plan: null, urls: [] };

  var css = document.createElement("style");
  css.textContent =
    "#app[data-on=rawcut] #cCard{display:none}" +
    "#rcGo,#rcMake{position:sticky;bottom:calc(92px + env(safe-area-inset-bottom));z-index:5;box-shadow:0 6px 18px rgba(224,51,95,.28)}" +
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
  pills("rcLang"); pills("rcMusic");
  function pick(id, a) { var p = $(id).querySelector(".pill.on"); return p ? p.getAttribute(a) : ""; }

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
        var r = await window.kkApi("rawcut_plan", { sheet: sheet, duration: st.an.duration, tiles: st.an.tiles, product: $("rcProd").value.trim(), brand: $("rcBrand").value.trim(), country: pick("rcLang", "data-c") });
        plan = r.plan;
      } catch (e) {
        if (e && e.code === "daily_limit") toast(e.message);
        else toast("The AI is busy, so we made a simple cut. Please check the captions.");
      }
      st.plan = plan || st.an.plan;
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
  function rows() {
    var box = $("rcRows"); box.innerHTML = "";
    box.appendChild(row("hook", 0, st.plan.hook));
    (st.plan.steps || []).forEach(function (s, i) { box.appendChild(row("step", i, s)); });
    box.appendChild(row("finish", 0, st.plan.finish));
  }
  function edited() {
    var p = JSON.parse(JSON.stringify(st.plan));
    [].forEach.call($("rcRows").children, function (d) {
      var t = d.querySelector("textarea").value.trim(), k = d.dataset.kind;
      if (k === "step") { var s = p.steps[+d.dataset.i]; s.text = t; s.on = d.querySelector("input[type=checkbox]").checked; }
      else p[k].text = t;
    });
    return p;
  }

  $("rcMake").onclick = async function () {
    var plan = edited();
    if (!plan.steps.some(function (s) { return s.on !== false; })) { toast("Keep at least one step."); return; }
    show("rcWork"); status("Making your videos…", 5);
    try {
      await call("/rawcut/" + st.job + "/render", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        plan: plan, lengths: [15, 30],
        meta: { product: $("rcProd").value.trim(), brand: $("rcBrand").value.trim(), watermark: $("rcBrand").value.trim(), company: $("rcCo").value.trim(), phone: $("rcPhone").value.trim(), music: pick("rcMusic", "data-m") } }) });
      await poll(st.job, ["done"], function (el) { status("Making your videos…", 5 + el * 3); }, 300);
      status("Almost done…", 95);
      for (var n of [15, 30]) {
        var b = await (await call("/rawcut/" + st.job + "/file/" + n)).blob();
        var u = blobUrl(b); $("rcV" + n).src = u; $("rcD" + n).href = u;
      }
      var tl = (await (await call("/rawcut/" + st.job + "/status")).json()).timeline || {};
      [15, 30].forEach(function (n) { var a = tl[String(n)] || [], d = Math.round(a.reduce(function (x, s) { return x + (+s.out_len || 0); }, 0)) || n; $("rcL" + n).textContent = d + " s"; $("rcD" + n).setAttribute("download", "kolabku-" + d + "s.mp4"); });
      $("rcShort").classList.toggle("hide", !(tl["30"] && Math.round(tl["30"].reduce(function (x, s) { return x + (+s.out_len || 0); }, 0)) < 29));
      st.plan = plan; show("rcDone");
    } catch (e) { show("rcEdit"); toast((e && e.message) || "Something went wrong. Please try again."); }
  };
  $("rcBackEdit").onclick = function () { show("rcEdit"); };
  $("rcAgain").onclick = function () {
    if (st.job) call("/rawcut/" + st.job, { method: "DELETE" }).catch(function () {});
    st.urls.forEach(function (u) { URL.revokeObjectURL(u); }); st.urls = [];
    st.job = st.an = st.plan = null; $("rcFile").value = ""; st.file = null; $("rcFileName").classList.add("hide");
    show("rcPick");
  };
})();
