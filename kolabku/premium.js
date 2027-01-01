/* KolabKu Premium: the weekly check-up card (1 Jan 2027). TEST COPY: loaded by /kolabku/app-test/ only.
   Uses the app's own call (window.kkApi), toast and login. Strings are in all app languages here, so i18n.js stays as it is. */
(function () {
  "use strict";
  var W = {"en": ["Weekly check-up", "AI looks at what you made this week and tells you what to film next.", "What do you sell?", "e.g. blender, kitchen tools", "How was this week? (optional)", "e.g. sold 4, the glass cleaning video got many comments", "Check my week", "Checking your week, about 1 minute…", "Went well", "Change this", "Film these 3 next week", "Do this today", "Next check-up opens on {d}", "Comes with Premium, once every 7 days.", "See Premium", "AI can make mistakes. It cannot see your views or sales, only what you make here and what you type.", "Type what you sell.", "This is taking too long. Please try again."], "ms": ["Semakan mingguan", "AI tengok apa anda buat minggu ini dan beritahu apa nak rakam lepas ni.", "Anda jual apa?", "cth. blender, barang dapur", "Macam mana minggu ini? (pilihan)", "cth. terjual 4, video cuci cermin dapat banyak komen", "Semak minggu saya", "Menyemak minggu anda, lebih kurang 1 minit…", "Yang bagus", "Ubah yang ini", "Rakam 3 video ini minggu depan", "Buat hari ini", "Semakan seterusnya dibuka pada {d}", "Ada dalam Premium, sekali setiap 7 hari.", "Lihat Premium", "AI boleh tersilap. AI tak nampak tontonan atau jualan anda, hanya apa yang anda buat di sini dan apa yang anda taip.", "Taip apa yang anda jual.", "Lama sangat. Sila cuba lagi."], "id": ["Cek mingguan", "AI melihat apa yang kamu buat minggu ini dan memberi tahu apa yang direkam berikutnya.", "Kamu jual apa?", "mis. blender, alat dapur", "Bagaimana minggu ini? (opsional)", "mis. laku 4, video bersihkan kaca banyak komentar", "Cek mingguku", "Mengecek minggumu, sekitar 1 menit…", "Sudah bagus", "Ubah ini", "Rekam 3 video ini minggu depan", "Lakukan hari ini", "Cek berikutnya dibuka pada {d}", "Ada di Premium, sekali tiap 7 hari.", "Lihat Premium", "AI bisa salah. AI tidak bisa melihat tayangan atau penjualanmu, hanya yang kamu buat di sini dan yang kamu ketik.", "Ketik apa yang kamu jual.", "Terlalu lama. Coba lagi."], "fil": ["Lingguhang check-up", "Titingnan ng AI ang ginawa mo ngayong linggo at sasabihin kung ano ang susunod na ifi-film.", "Ano ang binebenta mo?", "hal. blender, gamit sa kusina", "Kumusta ang linggo mo? (optional)", "hal. 4 ang nabenta, maraming comment sa video ng paglilinis", "I-check ang linggo ko", "Chine-check ang linggo mo, mga 1 minuto…", "Maganda na", "Baguhin ito", "I-film ang 3 ito sa susunod na linggo", "Gawin ngayon", "Magbubukas ang susunod na check-up sa {d}", "Kasama sa Premium, isang beses kada 7 araw.", "Tingnan ang Premium", "Puwedeng magkamali ang AI. Hindi nito nakikita ang views o benta mo, ang ginawa mo lang dito at ang tina-type mo.", "I-type ang binebenta mo.", "Masyadong matagal. Subukan ulit."], "th": ["ตรวจประจำสัปดาห์", "AI ดูสิ่งที่คุณทำในสัปดาห์นี้ แล้วบอกว่าควรถ่ายอะไรต่อ", "คุณขายอะไร", "เช่น เครื่องปั่น ของใช้ในครัว", "สัปดาห์นี้เป็นอย่างไร (ไม่บังคับ)", "เช่น ขายได้ 4 ชิ้น วิดีโอเช็ดกระจกมีคอมเมนต์เยอะ", "ตรวจสัปดาห์ของฉัน", "กำลังตรวจ ใช้เวลาประมาณ 1 นาที…", "ทำได้ดี", "ควรเปลี่ยน", "ถ่าย 3 วิดีโอนี้สัปดาห์หน้า", "ทำวันนี้", "ตรวจครั้งต่อไปได้วันที่ {d}", "มีในพรีเมียม ทุก 7 วันหนึ่งครั้ง", "ดูพรีเมียม", "AI อาจผิดพลาดได้ และมองไม่เห็นยอดวิวหรือยอดขายของคุณ เห็นแค่สิ่งที่คุณทำที่นี่และสิ่งที่คุณพิมพ์", "พิมพ์สิ่งที่คุณขาย", "ใช้เวลานานเกินไป ลองอีกครั้ง"], "vi": ["Kiểm tra hằng tuần", "AI xem những gì bạn làm tuần này và cho biết nên quay gì tiếp.", "Bạn bán gì?", "vd. máy xay, đồ bếp", "Tuần này thế nào? (không bắt buộc)", "vd. bán được 4, video lau kính có nhiều bình luận", "Kiểm tra tuần của tôi", "Đang kiểm tra, khoảng 1 phút…", "Làm tốt", "Nên đổi", "Quay 3 video này tuần sau", "Làm hôm nay", "Lần kiểm tra sau mở vào {d}", "Có trong Premium, 7 ngày một lần.", "Xem Premium", "AI có thể sai. AI không thấy lượt xem hay doanh số của bạn, chỉ thấy những gì bạn làm ở đây và những gì bạn gõ.", "Hãy gõ món bạn bán.", "Lâu quá. Hãy thử lại."], "pt": ["Análise da semana", "A IA vê o que você fez nesta semana e diz o que gravar depois.", "O que você vende?", "ex.: liquidificador, itens de cozinha", "Como foi a semana? (opcional)", "ex.: vendi 4, o vídeo de limpar vidro teve muitos comentários", "Analisar minha semana", "Analisando sua semana, cerca de 1 minuto…", "Foi bem", "Mude isto", "Grave estes 3 na próxima semana", "Faça hoje", "A próxima análise abre em {d}", "Vem no Premium, uma vez a cada 7 dias.", "Ver Premium", "A IA pode errar. Ela não vê suas visualizações nem vendas, só o que você faz aqui e o que digita.", "Digite o que você vende.", "Demorou demais. Tente de novo."], "ta": ["வார check-up", "இந்த வாரம் நீங்க செஞ்சதை AI பார்த்து, அடுத்து என்ன எடுக்கணும்னு சொல்லும்.", "என்ன விற்கிறீங்க?", "உதா. blender, சமையல் பொருள்", "இந்த வாரம் எப்படி இருந்தது? (விருப்பம்)", "உதா. 4 விற்றது, கண்ணாடி துடைக்கும் வீடியோவுக்கு நிறைய comment", "என் வாரத்தை பாரு", "உங்க வாரத்தை பார்க்குது, சுமார் 1 நிமிஷம்…", "நல்லா போனது", "இதை மாத்துங்க", "அடுத்த வாரம் இந்த 3 வீடியோ எடுங்க", "இன்னைக்கு இதை செய்யுங்க", "அடுத்த check-up {d} அன்று திறக்கும்", "Premium-ல இருக்கு, 7 நாளுக்கு ஒரு முறை.", "Premium பாருங்க", "AI தப்பு பண்ணலாம். உங்க views, விற்பனை அதுக்கு தெரியாது. இங்க நீங்க செஞ்சதும் type பண்ணதும் மட்டும் தெரியும்.", "என்ன விற்கிறீங்கன்னு type பண்ணுங்க.", "ரொம்ப நேரம் ஆகுது. மறுபடி try பண்ணுங்க."]};
  function lang() { var l = (document.documentElement.lang || "en").slice(0, 3); return W[l] ? l : W[l.slice(0, 2)] ? l.slice(0, 2) : "en"; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function $(i) { return document.getElementById(i); }
  function day(iso) { try { return new Date(iso).toLocaleDateString(document.documentElement.lang || "en", { day: "numeric", month: "short" }); } catch (e) { return String(iso).slice(0, 10); } }
  var ICON = '<svg viewBox="0 0 24 24"><g fill="none" stroke="#E0335F" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="3" fill="#FCE8EE"/><path d="M3 9h18 M8 2v4 M16 2v4 M8 15l3 3 5-6"/></g></svg>';
  var st = { next: null, out: null, asked: false, busy: false, niche: "", notes: "" };
  try { st.niche = localStorage.getItem("kk-niche") || ""; } catch (e) { /* private mode */ }

  function list(a) { return "<ul class=\"l\">" + a.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>"; }
  function result(r, w) {
    return (r.first ? '<div class="kkWk1"><b>' + w[11] + "</b><p>" + esc(r.first) + "</p></div>" : "") +
      (r.good && r.good.length ? "<h3>" + w[8] + "</h3>" + list(r.good) : "") + (r.fix && r.fix.length ? "<h3>" + w[9] + "</h3>" + list(r.fix) : "") +
      "<h3>" + w[10] + "</h3>" + r.videos.map(function (v, i) { return '<div class="kkWkV"><i>' + (i + 1) + "</i><div><b>" + esc(v.hook || v.day) + '</b><p class="small">' + (v.hook && v.day ? "<span class=\"mute\">" + esc(v.day) + ":</span> " : "") + esc(v.film) + "</p></div></div>"; }).join("") +
      '<p class="small mute">' + w[15] + "</p>";
  }
  function render() {
    var box = $("kkWeek"); if (!box) return; var w = W[lang()], me = window.kkME || {}, on = !!me.premium || !!me.admin;
    var h = '<h2 class="kkH"><i class="ti">' + ICON + "</i><span>" + w[0] + '</span></h2><p class="small mute">' + w[1] + "</p>";
    if (!on) { box.innerHTML = h + "<p><b>" + w[13] + '</b></p><button type="button" class="btn" id="kkWkSee">' + w[14] + "</button>"; $("kkWkSee").onclick = function () { if (window.kkOpenPlans) window.kkOpenPlans(); }; return; }
    var wait = st.next && +new Date(st.next) > Date.now();
    if (!wait) h += '<label for="kkWkN">' + w[2] + '</label><input type="text" id="kkWkN" maxlength="120" placeholder="' + esc(w[3]) + '"><label for="kkWkT">' + w[4] + '</label><textarea id="kkWkT" maxlength="800" placeholder="' + esc(w[5]) + '"></textarea><button type="button" class="btn" id="kkWkGo"' + (st.busy ? " disabled" : "") + ">" + (st.busy ? w[7] : w[6]) + "</button>";
    else h += '<p class="small"><b>' + w[12].replace("{d}", day(st.next)) + "</b></p>";
    if (st.out) h += result(st.out, w);
    box.innerHTML = h;
    if (wait) return;
    $("kkWkN").value = st.niche; $("kkWkT").value = st.notes;
    $("kkWkN").oninput = function () { st.niche = this.value; }; $("kkWkT").oninput = function () { st.notes = this.value; };
    $("kkWkGo").onclick = go;
  }
  async function go() {
    var w = W[lang()]; if (!st.niche.trim()) { window.kkToast(w[16]); return; }
    try { localStorage.setItem("kk-niche", st.niche.trim()); } catch (e) { /* private mode */ }
    st.busy = true; render();
    try {
      var j = await Promise.race([window.kkApi("weekly", { niche: st.niche.trim(), notes: st.notes.trim(), lang: lang(), country: window.kkCtry ? window.kkCtry() : "MY" }), new Promise(function (_, no) { setTimeout(function () { no(new Error(w[17])); }, 14e4); })]);
      st.out = j.result; st.next = j.next;
    } catch (e) { window.kkToast(e.message); if (e.code === "weekly_wait") st.asked = false; }
    st.busy = false; render(); peek();
  }
  async function peek() {
    if (st.asked || !(window.kkME && (window.kkME.premium || window.kkME.admin))) return; st.asked = true;
    try { var j = await window.kkApi("weekly", { peek: true }); if (j.last) { st.out = j.last; st.next = j.next; render(); } } catch (e) { st.asked = false; }
  }
  window.kkWeekRender = function () { render(); peek(); };

  function mount() {
    var sec = document.querySelector('section[data-tab="trends"]'), tools = document.querySelector(".hTools"); if (!sec || $("kkWeek")) return;
    var c = document.createElement("div"); c.className = "card"; c.id = "kkWeek"; sec.insertBefore(c, sec.querySelector(".card"));
    if (tools) { var b = document.createElement("button"); b.type = "button"; b.className = "t3"; b.setAttribute("data-kk", "trends"); b.id = "kkWkTile"; b.innerHTML = '<i class="ti">' + ICON + "</i><span></span>"; tools.insertBefore(b, tools.firstChild); }
    var s = document.createElement("style"); s.textContent = ".kkWk1{background:var(--accSoft,#FCE8EE);border-radius:14px;padding:12px 14px;margin:12px 0}.kkWk1 p{margin:4px 0 0}.kkWkV{display:flex;gap:12px;padding:10px 0;border-top:1px solid var(--line)}.kkWkV i{flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:var(--pink);color:#fff;font-style:normal;font-weight:800;font-size:14px}.kkWkV p{margin:3px 0 0}#kkWeek textarea{min-height:64px}#kkWeek h3{margin:14px 0 4px}#kkWeek button[disabled]{opacity:.7}"; document.head.appendChild(s);
    function all() { var t = $("kkWkTile"); if (t) t.lastChild.textContent = W[lang()][0]; render(); }
    all(); new MutationObserver(all).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
