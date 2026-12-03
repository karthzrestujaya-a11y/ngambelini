/* NBN Travel — shared SOCIAL module (TH / ID / MY)
 * What it does:
 *   #stories            Trip stories feed for the current country: Latest / Most liked / Following, filter by town and tag.
 *   #stories?id=<id>    One story: full text, photos, like, comments, report, delete (own), share.
 *   #profile            Your own profile (edit display name + 100-char bio, delete all your social data).
 *   #profile?u=<uuid>   Public profile: display name, level + badges (from existing points), places added, stories,
 *                       followers/following, follow button. No email/phone ever shown. Privacy note in BM/EN.
 * Backend: public.travel_api_social (supabase/travel_social.sql). /api paths used:
 *   stories/feed, stories/get, stories/create, stories/like, stories/comment, stories/comment-delete, stories/report,
 *   stories/delete, follow/add, follow/remove, follow/list, profile/get, profile/me, profile/update, profile/delete-data,
 *   moderate (travel-ai action, see /home/claude/patches/social.md; errors ignored until it exists).
 * Photos: up to 3 per story, resized here to max 1280px JPEG (< 2 MB), uploaded with window.NBN_SB to Storage bucket
 *   'travel-stories' under <user id>/ — then only the paths are sent to the API.
 * Data files: none (uses ctx.towns for the town picker).
 */
(function () {
  window.NBN_FX = window.NBN_FX || {};
  var BUCKET = "travel-stories";
  var SB_PUBLIC = "https://okotkpoagvnrktpsftap.supabase.co/storage/v1/object/public/" + BUCKET + "/";
  var TAGS = [
    { id: "food", icon: "🍜", ms: "Makan", en: "Food" },
    { id: "family", icon: "👨‍👩‍👧", ms: "Keluarga", en: "Family" },
    { id: "budget", icon: "💰", ms: "Bajet", en: "Budget" },
    { id: "border", icon: "🛂", ms: "Sempadan", en: "Border" },
    { id: "beach", icon: "🏖", ms: "Pantai", en: "Beach" }
  ];
  var FLAG = { TH: "🇹🇭", ID: "🇮🇩", MY: "🇲🇾" };
  var MAX_WORDS = 600, MAX_PHOTOS = 3, MAX_BYTES = 2 * 1024 * 1024;
  var feedState = { sort: "new", tab: "all", scope: "town", tag: "" };

  function q(sel, el) { return (el || document).querySelector(sel); }
  function qa(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function params() { return new URLSearchParams((location.hash.split("?")[1]) || ""); }
  function tagsFor(ctx) { return TAGS.filter(function (t) { return !(ctx.country === "MY" && t.id === "border"); }); }
  function tagLabel(ctx, id) { var t = TAGS.find(function (x) { return x.id === id; }); return t ? t.icon + " " + ctx.L(t.ms, t.en) : id; }
  function photoUrl(path) {
    try { if (window.NBN_SB) return window.NBN_SB.storage.from(BUCKET).getPublicUrl(path).data.publicUrl; } catch (e) {}
    return SB_PUBLIC + path.split("/").map(encodeURIComponent).join("/");
  }
  function words(s) { s = (s || "").trim(); return s ? s.split(/\s+/).length : 0; }
  function when(ctx, t) {
    var m = Math.round((Date.now() - t) / 60000);
    if (m < 60) return ctx.L(Math.max(1, m) + " min lalu", Math.max(1, m) + " min ago");
    if (m < 1440) return ctx.L(Math.round(m / 60) + " jam lalu", Math.round(m / 60) + " h ago");
    if (m < 10080) return ctx.L(Math.round(m / 1440) + " hari lalu", Math.round(m / 1440) + " d ago");
    return new Date(t).toLocaleDateString((window.NBN_LOCALE ? window.NBN_LOCALE() : "en-GB"), { day: "numeric", month: "short", year: "numeric" });
  }
  function err(ctx, e) {
    if (e && e.status === 401) return ctx.askLogin();
    var c = (e && e.message) || "";
    var map = {
      moderation: ctx.L("Teks ini disekat oleh moderasi.", "This text was blocked by moderation."),
      daily_stories: ctx.L("Had harian: 5 cerita sehari.", "Daily limit: 5 stories a day."),
      daily_comments: ctx.L("Had komen hari ini dicapai.", "Comment limit reached for today."),
      title_text_required: ctx.L("Tajuk dan cerita (sekurang-kurangnya 20 huruf) diperlukan.", "Title and story (at least 20 characters) are needed."),
      too_long: ctx.L("Cerita terlalu panjang (maks 600 patah perkataan).", "Story too long (max 600 words)."),
      bad_name: ctx.L("Nama tidak sah (tiada emel / nombor telefon).", "Invalid name (no email / phone number)."),
      no_contacts: ctx.L("Jangan letak emel atau nombor telefon dalam bio.", "Please don't put email or phone numbers in your bio."),
      not_found: ctx.L("Tidak dijumpai.", "Not found."),
      login_required: ctx.L("Sila log masuk.", "Please log in.")
    };
    ctx.toast(map[c] || ctx.L("Ralat. Cuba lagi.", "Error. Try again."));
  }
  function needLogin(ctx) { if (!ctx.me) { ctx.askLogin(); return true; } return false; }

  // ---------- photo resize + upload ----------
  function loadImg(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); res(img); };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error("bad_image")); };
      img.src = url;
    });
  }
  async function toJpeg(file) {
    var img = await loadImg(file);
    var s = Math.min(1, 1280 / Math.max(img.width, img.height));
    var c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    for (var qual = 0.82; qual >= 0.4; qual -= 0.12) {
      var blob = await new Promise(function (r) { c.toBlob(r, "image/jpeg", qual); });
      if (blob && blob.size <= MAX_BYTES) return { blob: blob, preview: c.toDataURL("image/jpeg", 0.5) };
    }
    throw new Error("image_too_big");
  }
  async function uploadAll(ctx, blobs) {
    if (!blobs.length) return [];
    if (!window.NBN_SB) throw new Error("no_storage");
    var sess = (await window.NBN_SB.auth.getSession()).data.session; if (!sess) { var e = new Error("login_required"); e.status = 401; throw e; }
    var uid = sess.user.id, out = [];
    for (var i = 0; i < blobs.length; i++) {
      var path = uid + "/" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8) + ".jpg";
      var r = await window.NBN_SB.storage.from(BUCKET).upload(path, blobs[i], { contentType: "image/jpeg", upsert: false });
      if (r.error) { await removePhotos(out); throw new Error("upload_failed"); }
      out.push(path);
    }
    return out;
  }
  async function removePhotos(paths) {
    if (!paths || !paths.length || !window.NBN_SB) return;
    try { await window.NBN_SB.storage.from(BUCKET).remove(paths); } catch (e) {}
  }
  async function removeAllMyPhotos() {
    if (!window.NBN_SB) return;
    try {
      var sess = (await window.NBN_SB.auth.getSession()).data.session; if (!sess) return;
      var uid = sess.user.id;
      for (var round = 0; round < 10; round++) {
        var r = await window.NBN_SB.storage.from(BUCKET).list(uid, { limit: 100 });
        var names = ((r && r.data) || []).map(function (f) { return uid + "/" + f.name; });
        if (!names.length) break;
        await window.NBN_SB.storage.from(BUCKET).remove(names);
      }
    } catch (e) {}
  }

  // ---------- rendering ----------
  function levelBadge(ctx, lv) { return lv ? ' <span class="badge b-cert">🏅 ' + ctx.esc(lv) + "</span>" : ""; }
  function storyCard(ctx, s, opts) {
    opts = opts || {};
    var esc = ctx.esc;
    var tags = (s.tags || []).map(function (t) { return '<span class="badge b-na">' + esc(tagLabel(ctx, t)) + "</span>"; }).join(" ");
    var ph = (s.photos || [])[0] ? '<img src="' + esc(photoUrl(s.photos[0])) + '" alt="" loading="lazy" style="width:100%;max-height:220px;object-fit:cover;border-radius:10px;margin:6px 0">' : "";
    return '<div class="card" data-sid="' + esc(s.id) + '">' +
      (s.hidden ? '<div class="banner warn small">' + ctx.L("Disembunyikan (dilaporkan). Hanya anda nampak.", "Hidden (reported). Only you can see it.") + "</div>" : "") +
      '<h3 style="margin:0 0 2px"><a href="#stories?id=' + encodeURIComponent(s.id) + '" style="color:inherit;text-decoration:none">' + esc(s.title) + "</a></h3>" +
      '<div class="small muted">' + (opts.showCountry ? FLAG[s.country] + " " : "") +
      (opts.hideAuthor ? "" : '<a href="#profile?u=' + encodeURIComponent(s.by) + '">' + esc(s.by_name) + "</a>" + levelBadge(ctx, s.by_level) + " · ") +
      (s.town ? "📍 " + esc(s.town) + " · " : "") + esc(when(ctx, s.t)) + "</div>" +
      ph + '<p class="small" style="white-space:pre-wrap">' + esc(s.text) + (s.long ? '… <a href="#stories?id=' + encodeURIComponent(s.id) + '">' + ctx.L("Baca lagi", "Read more") + "</a>" : "") + "</p>" +
      (tags ? '<div class="row">' + tags + "</div>" : "") +
      '<div class="row" style="margin-top:8px">' +
      '<button class="btn small ' + (s.liked ? "" : "ghost") + '" data-like="' + esc(s.id) + '">' + (s.liked ? "❤️" : "🤍") + " " + s.likes + "</button>" +
      '<a class="btn small ghost" href="#stories?id=' + encodeURIComponent(s.id) + '">💬 ' + s.comments + "</a>" +
      "</div></div>";
  }
  function wireCards(ctx, box, onChange) {
    qa("[data-like]", box).forEach(function (b) {
      b.onclick = async function () {
        if (needLogin(ctx)) return;
        try { var r = await ctx.api("/api/stories/like", { id: b.dataset.like }); b.innerHTML = (r.liked ? "❤️" : "🤍") + " " + r.likes; b.classList.toggle("ghost", !r.liked); if (onChange) onChange(); }
        catch (e) { err(ctx, e); }
      };
    });
  }

  // ---------- write a story ----------
  function writeForm(ctx, done) {
    if (needLogin(ctx)) return;
    var L = ctx.L, esc = ctx.esc, files = [], picked = {};
    var towns = (ctx.towns || []).map(function (t) { return t.name; });
    if (ctx.town && towns.indexOf(ctx.town) < 0) towns.unshift(ctx.town);
    ctx.modal(
      "<h2>✍️ " + L("Tulis cerita trip", "Write a trip story") + "</h2>" +
      '<p class="small muted">' + L("Kongsi pengalaman sebenar anda. Jangan letak nombor telefon, alamat rumah atau maklumat peribadi orang lain.", "Share your real experience. No phone numbers, home addresses or other people's personal details.") + "</p>" +
      "<label>" + L("Tajuk", "Title") + '</label><input id="sw-title" maxlength="100">' +
      "<label>" + L("Bandar", "Town") + '</label><select id="sw-town"><option value="">—</option>' +
      towns.map(function (t) { return '<option' + (t === ctx.town ? " selected" : "") + ">" + esc(t) + "</option>"; }).join("") + "</select>" +
      "<label>" + L("Cerita", "Story") + ' <span class="muted small" id="sw-wc">0/' + MAX_WORDS + "</span></label>" +
      '<textarea id="sw-text" style="min-height:160px" maxlength="4500"></textarea>' +
      "<label>" + L("Tag", "Tags") + '</label><div class="pills">' +
      tagsFor(ctx).map(function (t) { return '<button class="pill" data-tg="' + t.id + '">' + t.icon + " " + esc(L(t.ms, t.en)) + "</button>"; }).join("") + "</div>" +
      "<label>📷 " + L("Gambar (maks 3, pilihan)", "Photos (max 3, optional)") + '</label><input type="file" id="sw-ph" accept="image/*" multiple>' +
      '<div class="row" id="sw-prev" style="margin:6px 0"></div>' +
      '<button class="btn" id="sw-go" style="width:100%;justify-content:center;margin-top:8px">' + L("Terbitkan", "Publish") + "</button>" +
      '<p class="small muted">' + L("Cerita, nama paparan dan gambar anda akan dilihat umum. Anda boleh padam bila-bila masa.", "Your story, display name and photos will be public. You can delete them any time.") + "</p>",
      function (m) {
        var ta = q("#sw-text", m), wc = q("#sw-wc", m);
        ta.oninput = function () { var n = words(ta.value); wc.textContent = n + "/" + MAX_WORDS; wc.style.color = n > MAX_WORDS ? "var(--bad)" : ""; };
        qa("[data-tg]", m).forEach(function (b) { b.onclick = function () { picked[b.dataset.tg] = !picked[b.dataset.tg]; b.classList.toggle("on", !!picked[b.dataset.tg]); }; });
        q("#sw-ph", m).onchange = async function (ev) {
          var list = Array.prototype.slice.call(ev.target.files || []);
          for (var i = 0; i < list.length && files.length < MAX_PHOTOS; i++) {
            try { files.push(await toJpeg(list[i])); } catch (e) { ctx.toast(L("Gambar tidak dapat dibaca.", "Couldn't read that photo.")); }
          }
          if (files.length >= MAX_PHOTOS && list.length) ctx.toast(L("Maks 3 gambar.", "Max 3 photos."));
          ev.target.value = ""; drawPrev();
        };
        function drawPrev() {
          q("#sw-prev", m).innerHTML = files.map(function (f, i) {
            return '<div style="position:relative"><img src="' + f.preview + '" style="width:84px;height:84px;object-fit:cover;border-radius:8px" alt="">' +
              '<button class="btn small" data-rm="' + i + '" style="position:absolute;top:2px;right:2px;padding:0 6px">✕</button></div>';
          }).join("") + (files.length >= MAX_PHOTOS ? '<span class="small muted">' + L("Maks 3 gambar.", "Max 3 photos.") + "</span>" : "");
          qa("[data-rm]", m).forEach(function (b) { b.onclick = function () { files.splice(+b.dataset.rm, 1); drawPrev(); }; });
        }
        q("#sw-go", m).onclick = async function () {
          var btn = this, title = q("#sw-title", m).value.trim(), text = ta.value.trim();
          if (!title || text.length < 20) return ctx.toast(L("Isi tajuk dan cerita (sekurang-kurangnya 20 huruf).", "Fill in a title and story (at least 20 characters)."));
          if (words(text) > MAX_WORDS) return ctx.toast(L("Maks 600 patah perkataan.", "Max 600 words."));
          btn.disabled = true; btn.textContent = "Loading…";
          var paths = [];
          try {
            paths = await uploadAll(ctx, files.map(function (f) { return f.blob; }));
            var r = await ctx.api("/api/stories/create", { country: ctx.country, town: q("#sw-town", m).value, title: title, text: text,
              tags: Object.keys(picked).filter(function (k) { return picked[k]; }), photos: paths });
            ctx.api("/api/moderate", { story_id: r.id, country: ctx.country, lang: ctx.lang === "en" ? "en" : "ms" }).catch(function () {});
            ctx.closeModal(); ctx.toast(L("Cerita diterbitkan. Terima kasih!", "Story published. Thank you!"));
            if (done) done(r.id);
          } catch (e) {
            await removePhotos(paths); btn.disabled = false; btn.textContent = L("Terbitkan", "Publish");
            if (e.message === "upload_failed" || e.message === "no_storage") return ctx.toast(L("Muat naik gambar gagal. Cuba lagi atau terbit tanpa gambar.", "Photo upload failed. Try again or publish without photos."));
            err(ctx, e);
          }
        };
      });
  }

  // ---------- feed ----------
  async function feedView(el, ctx) {
    var L = ctx.L, esc = ctx.esc;
    if (feedState.tab === "following" && !ctx.me) feedState.tab = "all";
    el.innerHTML =
      '<h1>📖 ' + L("Cerita Trip", "Trip Stories") + " " + (FLAG[ctx.country] || "") + "</h1>" +
      '<div class="row" style="justify-content:space-between"><p class="muted" style="flex:1">' + L("Pengalaman sebenar pengembara Malaysia.", "Real experiences from Malaysian travellers.") + "</p>" +
      '<button class="btn" id="st-write">✍️ ' + L("Tulis", "Write") + "</button></div>" +
      '<div class="pills" id="st-sort">' +
      [["new", L("Terbaru", "Latest")], ["top", L("Paling disukai", "Most liked")], ["following", L("Mengikuti", "Following")]].map(function (x) {
        var on = x[0] === "following" ? feedState.tab === "following" : feedState.tab !== "following" && feedState.sort === x[0];
        return '<button class="pill' + (on ? " on" : "") + '" data-s="' + x[0] + '">' + esc(x[1]) + "</button>";
      }).join("") + "</div>" +
      '<div class="pills" id="st-scope">' +
      (ctx.town ? '<button class="pill' + (feedState.scope === "town" ? " on" : "") + '" data-sc="town">📍 ' + esc(ctx.town) + "</button>" : "") +
      '<button class="pill' + (feedState.scope === "all" || !ctx.town ? " on" : "") + '" data-sc="all">' + L("Semua bandar", "All towns") + "</button>" +
      tagsFor(ctx).map(function (t) { return '<button class="pill' + (feedState.tag === t.id ? " on" : "") + '" data-tag="' + t.id + '">' + t.icon + " " + esc(L(t.ms, t.en)) + "</button>"; }).join("") +
      "</div>" + '<div id="st-list"><div class="nbn-load" role="status"><img src="/icons/icon-192.png" alt="NBN" width="56" height="56"><b>Loading</b><i></i></div></div><div id="st-more"></div>';

    q("#st-write", el).onclick = function () { writeForm(ctx, function (id) { location.hash = "stories?id=" + encodeURIComponent(id); }); };
    qa("[data-s]", el).forEach(function (b) { b.onclick = function () {
      if (b.dataset.s === "following") { if (needLogin(ctx)) return; feedState.tab = "following"; }
      else { feedState.tab = "all"; feedState.sort = b.dataset.s; }
      feedView(el, ctx);
    }; });
    qa("[data-sc]", el).forEach(function (b) { b.onclick = function () { feedState.scope = b.dataset.sc; feedView(el, ctx); }; });
    qa("[data-tag]", el).forEach(function (b) { b.onclick = function () { feedState.tag = feedState.tag === b.dataset.tag ? "" : b.dataset.tag; feedView(el, ctx); }; });

    var list = q("#st-list", el), more = q("#st-more", el), offset = 0, first = true;
    async function page() {
      var body = { country: ctx.country, sort: feedState.sort, offset: offset };
      if (feedState.tab === "following") body.tab = "following";
      if (feedState.scope === "town" && ctx.town) body.town = ctx.town;
      if (feedState.tag) body.tag = feedState.tag;
      try {
        var r = await ctx.api("/api/stories/feed", body);
        var html = (r.stories || []).map(function (s) { return storyCard(ctx, s); }).join("");
        if (first) {
          list.innerHTML = html || '<div class="card"><p>' + (feedState.tab === "following"
            ? L("Belum ada cerita dari orang yang anda ikuti. Buka profil pengembara dan tekan Ikut.", "No stories yet from people you follow. Open a traveller's profile and tap Follow.")
            : L("Belum ada cerita di sini. Jadi yang pertama!", "No stories here yet. Be the first!")) + "</p></div>";
        } else list.insertAdjacentHTML("beforeend", html);
        first = false; wireCards(ctx, list);
        more.innerHTML = r.next ? '<button class="btn ghost" id="st-next" style="width:100%;justify-content:center">' + L("Lagi", "More") + "</button>" : "";
        if (r.next) { offset = r.next; q("#st-next", more).onclick = page; }
      } catch (e) { list.innerHTML = '<p class="muted">' + L("Tak dapat muat cerita.", "Couldn't load stories.") + "</p>"; if (e.status === 401) ctx.askLogin(); }
    }
    page();
  }

  // ---------- one story ----------
  async function storyView(el, ctx, id) {
    var L = ctx.L, esc = ctx.esc, s;
    try { s = await ctx.api("/api/stories/get", { id: id }); }
    catch (e) { el.innerHTML = '<p><a href="#stories">← ' + L("Cerita", "Stories") + "</a></p><p>" + L("Cerita tidak dijumpai.", "Story not found.") + "</p>"; return; }
    var photos = (s.photos || []).map(function (p) { return '<img src="' + esc(photoUrl(p)) + '" alt="" loading="lazy" style="width:100%;border-radius:12px;margin:6px 0">'; }).join("");
    el.innerHTML = '<p><a href="#stories">← ' + L("Semua cerita", "All stories") + "</a></p>" +
      '<div class="card frame">' +
      (s.hidden ? '<div class="banner warn small">' + L("Disembunyikan selepas dilaporkan. Hanya anda nampak.", "Hidden after reports. Only you can see it.") + "</div>" : "") +
      "<h1 style=\"margin-top:0\">" + esc(s.title) + "</h1>" +
      '<div class="small muted">' + (FLAG[s.country] || "") + ' <a href="#profile?u=' + encodeURIComponent(s.by) + '">' + esc(s.by_name) + "</a>" + levelBadge(ctx, s.by_level) +
      (s.town ? " · 📍 " + esc(s.town) : "") + " · " + esc(when(ctx, s.t)) + "</div>" +
      photos + '<p style="white-space:pre-wrap">' + esc(s.text) + "</p>" +
      '<div class="row">' + (s.tags || []).map(function (t) { return '<span class="badge b-na">' + esc(tagLabel(ctx, t)) + "</span>"; }).join(" ") + "</div>" +
      '<div class="row" style="margin-top:10px">' +
      '<button class="btn small ' + (s.liked ? "" : "ghost") + '" data-like="' + esc(s.id) + '">' + (s.liked ? "❤️" : "🤍") + " " + s.likes + "</button>" +
      '<button class="btn small ghost" id="sv-share">📤 ' + L("Kongsi", "Share") + "</button>" +
      (s.mine ? '<button class="btn small ghost" id="sv-del">🗑 ' + L("Padam", "Delete") + "</button>"
        : '<button class="btn small ghost" id="sv-rep"' + (s.reported ? " disabled" : "") + ">⚑ " + L("Lapor", "Report") + "</button>") +
      "</div></div>" +
      "<h2>💬 " + L("Komen", "Comments") + " (" + (s.comment_list || []).length + ")</h2>" +
      '<div id="sv-cm">' + ((s.comment_list || []).map(function (c) {
        return '<div class="item"><div style="flex:1"><b><a href="#profile?u=' + encodeURIComponent(c.by) + '">' + esc(c.by_name) + "</a></b> " +
          '<span class="small muted">' + esc(when(ctx, c.t)) + "</span><div>" + esc(c.text) + "</div></div>" +
          (c.mine ? '<button class="btn small ghost" data-cdel="' + esc(c.id) + '">🗑</button>' : '<button class="btn small ghost" data-crep="' + esc(c.id) + '" title="' + esc(L("Lapor", "Report")) + '">⚑</button>') + "</div>";
      }).join("") || '<p class="muted small">' + L("Belum ada komen.", "No comments yet.") + "</p>") + "</div>" +
      '<div class="row" style="margin-top:8px"><input id="sv-cin" maxlength="300" placeholder="' + esc(L("Tulis komen ringkas…", "Write a short comment…")) + '" style="flex:1">' +
      '<button class="btn" id="sv-cgo">' + L("Hantar", "Post") + "</button></div>";

    var reload = function () { storyView(el, ctx, id); };
    wireCards(ctx, el);
    q("#sv-share", el).onclick = async function () {
      var url = location.href.split("#")[0] + "#stories?id=" + encodeURIComponent(s.id);
      try { if (navigator.share) await navigator.share({ title: s.title, text: s.title + " — NBN Travel", url: url }); else { await navigator.clipboard.writeText(url); ctx.toast(L("Pautan disalin.", "Link copied.")); } } catch (e) {}
    };
    if (q("#sv-del", el)) q("#sv-del", el).onclick = async function () {
      if (!confirm(L("Padam cerita ini? Tidak boleh dibatalkan.", "Delete this story? This can't be undone."))) return;
      try { var r = await ctx.api("/api/stories/delete", { id: s.id }); await removePhotos(r.photos); ctx.toast(L("Cerita dipadam.", "Story deleted.")); location.hash = "stories"; }
      catch (e) { err(ctx, e); }
    };
    if (q("#sv-rep", el)) q("#sv-rep", el).onclick = async function () {
      if (needLogin(ctx)) return;
      if (!confirm(L("Lapor cerita ini sebagai tidak sesuai?", "Report this story as inappropriate?"))) return;
      try { await ctx.api("/api/stories/report", { id: s.id }); ctx.toast(L("Dilaporkan. Terima kasih.", "Reported. Thanks.")); this.disabled = true; } catch (e) { err(ctx, e); }
    };
    qa("[data-crep]", el).forEach(function (b) { b.onclick = async function () {
      if (needLogin(ctx)) return;
      try { await ctx.api("/api/stories/report", { comment_id: b.dataset.crep }); ctx.toast(L("Dilaporkan. Terima kasih.", "Reported. Thanks.")); b.disabled = true; } catch (e) { err(ctx, e); }
    }; });
    qa("[data-cdel]", el).forEach(function (b) { b.onclick = async function () {
      if (!confirm(L("Padam komen ini?", "Delete this comment?"))) return;
      try { await ctx.api("/api/stories/comment-delete", { comment_id: b.dataset.cdel }); reload(); } catch (e) { err(ctx, e); }
    }; });
    q("#sv-cgo", el).onclick = async function () {
      if (needLogin(ctx)) return;
      var t = q("#sv-cin", el).value.trim(); if (!t) return;
      try { await ctx.api("/api/stories/comment", { id: s.id, text: t }); reload(); } catch (e) { err(ctx, e); }
    };
  }

  // ---------- profile ----------
  function privacyBox(ctx) {
    var L = ctx.L;
    return '<div class="card"><h3 style="margin-top:0">🔒 ' + L("Apa yang umum di profil ini", "What is public on this profile") + "</h3>" +
      '<ul class="small" style="margin:4px 0;padding-left:18px">' +
      "<li>" + L("Umum: nama paparan, bio, tahap & lencana, bilangan tempat ditambah, cerita, komen, bilangan pengikut/diikuti.", "Public: display name, bio, level & badges, number of places added, stories, comments, follower/following counts.") + "</li>" +
      "<li>" + L("Tidak pernah ditunjuk: emel, nombor telefon, lokasi anda.", "Never shown: your email, phone number or location.") + "</li>" +
      "<li>" + L("Gambar dalam cerita boleh dilihat sesiapa yang ada pautannya.", "Photos in stories can be seen by anyone with the link.") + "</li>" +
      "<li>" + L("Anda boleh tukar nama paparan, padam cerita, atau padam semua data sosial anda bila-bila masa.", "You can change your display name, delete stories, or delete all your social data any time.") + "</li>" +
      "</ul></div>";
  }
  function editForm(ctx, done) {
    var L = ctx.L, esc = ctx.esc;
    ctx.api("/api/profile/me", {}).then(function (me) {
      ctx.modal("<h2>✏️ " + L("Edit profil", "Edit profile") + "</h2>" +
        "<label>" + L("Nama paparan (umum)", "Display name (public)") + '</label><input id="pe-name" maxlength="40" value="' + esc(me.display_name || "") + '" placeholder="' + esc(me.name || "") + '">' +
        '<p class="small muted">' + L("Kosongkan untuk guna nama akaun. Jangan guna emel / nombor telefon.", "Leave empty to use your account name. No email / phone number.") + "</p>" +
        "<label>" + L("Bio ringkas", "Short bio") + ' <span class="small muted" id="pe-n">0/100</span></label><textarea id="pe-bio" maxlength="100" style="min-height:60px">' + esc(me.bio || "") + "</textarea>" +
        '<button class="btn" id="pe-go" style="width:100%;justify-content:center;margin-top:8px">' + L("Simpan", "Save") + "</button>",
        function (m) {
          var bio = q("#pe-bio", m), n = q("#pe-n", m); var upd = function () { n.textContent = bio.value.length + "/100"; }; bio.oninput = upd; upd();
          q("#pe-go", m).onclick = async function () {
            try { await ctx.api("/api/profile/update", { display_name: q("#pe-name", m).value, bio: bio.value }); ctx.closeModal(); ctx.toast(L("Disimpan.", "Saved.")); done(); }
            catch (e) { err(ctx, e); }
          };
        });
    }).catch(function (e) { err(ctx, e); });
  }
  function followList(ctx, u, which) {
    var L = ctx.L, esc = ctx.esc;
    ctx.api("/api/follow/list", { u: u, which: which }).then(function (list) {
      ctx.modal("<h2>" + (which === "following" ? L("Mengikuti", "Following") : L("Pengikut", "Followers")) + "</h2>" +
        ((list || []).map(function (p) { return '<div class="item"><a href="#profile?u=' + encodeURIComponent(p.id) + '" data-close>' + esc(p.name) + "</a></div>"; }).join("") ||
          '<p class="muted">' + L("Tiada lagi.", "None yet.") + "</p>"),
        function (m) { qa("[data-close]", m).forEach(function (a) { a.addEventListener("click", function () { ctx.closeModal(); }); }); });
    }).catch(function (e) { err(ctx, e); });
  }
  async function profileView(el, ctx) {
    var L = ctx.L, esc = ctx.esc, u = params().get("u") || "";
    if (!u && !ctx.me) {
      el.innerHTML = "<h1>👤 " + L("Profil", "Profile") + "</h1><p>" + L("Log masuk untuk lihat profil anda.", "Log in to see your profile.") + '</p><button class="btn" id="pf-login">' + L("Log masuk", "Log in") + "</button>" + privacyBox(ctx);
      q("#pf-login", el).onclick = function () { ctx.askLogin(); }; return;
    }
    var p;
    try { p = await ctx.api("/api/profile/get", u ? { u: u } : {}); }
    catch (e) { el.innerHTML = "<p>" + L("Profil tidak dijumpai.", "Profile not found.") + '</p><p><a href="#stories">← ' + L("Cerita", "Stories") + "</a></p>"; return; }
    var badges = (p.badges || []).map(function (b) { return '<span class="badge b-cert">🏅 ' + esc(L(b.ms, b.en)) + "</span>"; }).join(" ");
    var stat = function (n, ms, en, attr) { return '<div class="tile" style="padding:8px 4px;' + (attr ? "cursor:pointer" : "") + '"' + (attr || "") + "><span style=\"font-size:22px\">" + n + "</span><small>" + esc(L(ms, en)) + "</small></div>"; };
    el.innerHTML =
      '<div class="card frame"><div class="row" style="justify-content:space-between;align-items:flex-start">' +
      '<div style="flex:1;min-width:0"><h1 style="margin:0">' + esc(p.name) + "</h1>" +
      (p.bio ? '<p class="muted">' + esc(p.bio) + "</p>" : "") +
      '<div class="row" style="margin-top:4px">' + (p.level ? levelBadge(ctx, p.level) : "") + " " + badges + "</div></div>" +
      (p.is_me ? '<button class="btn small ghost" id="pf-edit">✏️ ' + L("Edit", "Edit") + "</button>"
        : '<button class="btn small ' + (p.is_following ? "ghost" : "") + '" id="pf-follow">' + (p.is_following ? "✓ " + L("Mengikuti", "Following") : "➕ " + L("Ikut", "Follow")) + "</button>") +
      "</div>" +
      '<div class="grid6" style="grid-template-columns:repeat(4,1fr);margin-bottom:0">' +
      stat(p.places_added, "Tempat", "Places") + stat(p.stories_count, "Cerita", "Stories") +
      stat('<span id="pf-fc">' + p.followers + "</span>", "Pengikut", "Followers", ' data-fl="followers"') + stat(p.following, "Mengikuti", "Following", ' data-fl="following"') +
      "</div>" + (p.is_me ? '<p class="small muted" style="margin-top:8px">⭐ ' + p.points + " " + L("mata", "points") + "</p>" : "") + "</div>" +
      (p.is_me ? '<button class="btn" id="pf-write">✍️ ' + L("Tulis cerita", "Write a story") + "</button>" : "") +
      "<h2>📖 " + L("Cerita", "Stories") + "</h2>" +
      ((p.stories || []).map(function (s) { return storyCard(ctx, s, { hideAuthor: true, showCountry: true }); }).join("") ||
        '<p class="muted">' + L("Belum ada cerita.", "No stories yet.") + "</p>") +
      privacyBox(ctx) +
      (p.is_me ? '<div class="card"><h3 style="margin-top:0">🗑 ' + L("Padam data saya", "Delete my data") + '</h3><p class="small">' +
        L("Padam semua cerita, gambar, komen, suka, ikutan dan profil sosial anda. Mata dan tempat yang anda tambah kekal.", "Deletes all your stories, photos, comments, likes, follows and social profile. Your points and places you added stay.") +
        '</p><button class="btn ghost" id="pf-del">' + L("Padam semua data sosial saya", "Delete all my social data") + "</button></div>" : "");

    var reload = function () { profileView(el, ctx); };
    wireCards(ctx, el);
    qa("[data-fl]", el).forEach(function (t) { t.onclick = function () { followList(ctx, p.id, t.dataset.fl); }; });
    if (q("#pf-edit", el)) q("#pf-edit", el).onclick = function () { editForm(ctx, reload); };
    if (q("#pf-write", el)) q("#pf-write", el).onclick = function () { writeForm(ctx, reload); };
    if (q("#pf-follow", el)) q("#pf-follow", el).onclick = async function () {
      if (needLogin(ctx)) return;
      var b = this;
      try {
        var r = await ctx.api(p.is_following ? "/api/follow/remove" : "/api/follow/add", { u: p.id });
        p.is_following = r.following; q("#pf-fc", el).textContent = r.followers;
        b.innerHTML = r.following ? "✓ " + L("Mengikuti", "Following") : "➕ " + L("Ikut", "Follow"); b.classList.toggle("ghost", r.following);
      } catch (e) { err(ctx, e); }
    };
    if (q("#pf-del", el)) q("#pf-del", el).onclick = async function () {
      if (!confirm(L("Padam SEMUA cerita, gambar, komen dan profil sosial anda? Tidak boleh dibatalkan.", "Delete ALL your stories, photos, comments and social profile? This can't be undone."))) return;
      if (!confirm(L("Pasti? Tekan OK sekali lagi untuk padam.", "Sure? Press OK once more to delete."))) return;
      try { var r = await ctx.api("/api/profile/delete-data", {}); await removePhotos(r.photos); await removeAllMyPhotos(); ctx.toast(L("Data sosial anda telah dipadam.", "Your social data has been deleted.")); reload(); }
      catch (e) { err(ctx, e); }
    };
  }

  NBN_FX.social = {
    views: {
      stories: async function (el, ctx) { var id = params().get("id"); return id ? storyView(el, ctx, id) : feedView(el, ctx); },
      profile: profileView
    },
    tiles: [{ hash: "stories", icon: "📖", ms: "Cerita", en: "Stories", sub_ms: "Kisah trip", sub_en: "Trip tales" }],
    homeCards: async function (ctx) {
      try {
        var r = await ctx.api("/api/stories/feed", { country: ctx.country, sort: "new" });
        var s = (r.stories || []).slice(0, 2); if (!s.length) return "";
        return '<div class="card"><div class="row" style="justify-content:space-between"><b>📖 ' + ctx.L("Cerita terbaru", "Latest stories") + '</b><a class="small" href="#stories">' + ctx.L("Semua", "All") + " →</a></div>" +
          s.map(function (x) { return '<div class="item"><a href="#stories?id=' + encodeURIComponent(x.id) + '">' + ctx.esc(x.title) + '</a> <span class="small muted">' + (x.town ? "· " + ctx.esc(x.town) : "") + "</span></div>"; }).join("") + "</div>";
      } catch (e) { return ""; }
    }
  };
})();
