/* NBN Travel – 11 countries in the 5 tabs (27 Dec 2026, Kaarti: "கட்டி டெஸ்ட் பண்ணு", then "keep it clean, not cluttered").
   Loaded last on /travel/ (TH), /travel/my/, /travel/id/ and /travel/world/ (the other 8 countries).
   - Utama: "Where are you going?" box + 11 country buttons + 2 small cards. The old long home stays at #home?all.
   - Tempah: Hotels & flights · Tours & tickets · Getting around · eSIM & insurance. 3 cards each, the rest under "More".
   - Ganjaran: the existing Shopee rewards view (unchanged) + that country's shops (4 shown, the rest under "More").
   - Makan: unchanged. Saya: AI trip plan + before-you-go checklist above the existing profile.
   Only approved tracked links (same as static.js CFG.partners). No price comparison. Plain ES5. */
(function () {
  var ALL = ["MY", "TH", "ID", "SG", "VN", "BN", "KH", "JP", "KR", "CN", "IN"];
  // code, flag, ms, en, main city (Trip.com search), search words
  var C = {
    MY: ["🇲🇾", "Malaysia", "Malaysia", "Kuala Lumpur", "kuala lumpur kl penang langkawi melaka sabah sarawak johor ipoh kota kinabalu kuching"],
    TH: ["🇹🇭", "Thailand", "Thailand", "Bangkok", "hat yai bangkok phuket krabi songkhla chiang mai danok pattani"],
    ID: ["🇮🇩", "Indonesia", "Indonesia", "Jakarta", "bali jakarta bandung batam medan aceh yogyakarta lombok"],
    SG: ["🇸🇬", "Singapura", "Singapore", "Singapore", "singapore singapura"],
    VN: ["🇻🇳", "Vietnam", "Vietnam", "Ho Chi Minh City", "hanoi saigon ho chi minh da nang hoi an"],
    BN: ["🇧🇳", "Brunei", "Brunei", "Bandar Seri Begawan", "bandar seri begawan bsb"],
    KH: ["🇰🇭", "Kemboja", "Cambodia", "Siem Reap", "phnom penh siem reap kemboja"],
    JP: ["🇯🇵", "Jepun", "Japan", "Tokyo", "tokyo osaka kyoto hokkaido jepun"],
    KR: ["🇰🇷", "Korea Selatan", "South Korea", "Seoul", "seoul busan jeju korea"],
    CN: ["🇨🇳", "China", "China", "Beijing", "beijing shanghai guangzhou xian chengdu"],
    IN: ["🇮🇳", "India", "India", "New Delhi", "delhi mumbai chennai kolkata"]
  };
  // How to get around: one short line each
  var GO = {
    MY: ["LRT, MRT & bas di KL. ETS & bas ekspres antara bandar.", "LRT, MRT & buses in KL. ETS trains & express buses between cities."],
    TH: ["BTS & MRT di Bangkok. Bas & kereta api ke Hat Yai.", "BTS & MRT in Bangkok. Buses & trains to Hat Yai."],
    ID: ["KRL & MRT di Jakarta. Kereta laju Whoosh ke Bandung.", "KRL & MRT in Jakarta. Whoosh fast train to Bandung."],
    SG: ["MRT & bas. Bayar terus dengan kad bank.", "MRT & buses. Pay straight with your bank card."],
    VN: ["Grab murah di bandar. Kereta api Utara–Selatan.", "Grab is cheap in cities. North–South railway."],
    BN: ["Bas awam terhad. Guna teksi atau app Dart.", "Few public buses. Use taxis or the Dart app."],
    KH: ["Tuk-tuk & Grab. Bas Phnom Penh – Siem Reap.", "Tuk-tuks & Grab. Phnom Penh – Siem Reap buses."],
    JP: ["Kereta api JR & Shinkansen. Kad IC Suica/ICOCA.", "JR trains & Shinkansen. Suica/ICOCA IC cards."],
    KR: ["Subway & bas dengan kad T-money. KTX antara bandar.", "Subway & buses with a T-money card. KTX between cities."],
    CN: ["Metro & kereta laju. Bayar dengan Alipay/WeChat Pay.", "Metro & fast trains. Pay with Alipay/WeChat Pay."],
    IN: ["Metro di Delhi & Mumbai. Kereta api India.", "Metro in Delhi & Mumbai. Indian Railways."]
  };
  // Same approved links as static.js CFG.partners (used when the page has no state.cfg, e.g. /travel/world/)
  var PF = {
    tripcom: "https://my.trip.com/hotels/list?keyword={city}&Allianceid=11559808&SID=337359618&trip_sub1=nbntravel&trip_sub3=D21736108",
    traveloka: "https://invl.me/clogdax", klook: "https://invl.me/clob4f1", esim: "https://invl.me/clob60f", easybook: "https://invl.me/clob4f8",
    busonline: "https://invl.me/clobdr2", expedia: "https://invl.me/clobdr7", kkday: "https://invl.me/clobdr9", pelago: "https://invl.me/clobdrc",
    airasia: "https://invl.me/clobdr1", airpaz: "https://invl.me/clobdrf", tiketcom: "https://invl.app/clob6ci", accorplus: "https://invl.me/clo63wz",
    travelinsurance: "https://checkdi.com/th/pass/thailand-pass?lg=en&affid=AG13286", carinsurance: "https://checkdi.com/th/car/foreign-car?lg=en&affid=AG13286",
    bikeinsurance: "https://checkdi.com/th/motorbike/foreign-bike?lg=en&affid=AG13286",
    // 28 Dec 2026 (Kaarti): TrainPal (trains) and Kiwi (flights) stay hidden until their affiliate links are approved.
    // To switch one on: put its tracked link here AND in static.js CFG.partners (approved:true, url). Empty = no card anywhere.
    trainpal: "", kiwi: ""
  };
  var LOGO = { traveloka: "png", tripcom: "png", klook: "png", easybook: "png", busonline: "png", airpaz: "png", expedia: "png", kkday: "svg", pelago: "svg", airasia: "svg", esim: "png" };
  var SHOPEE_AFF = "12111910001", SB = "https://okotkpoagvnrktpsftap.supabase.co/rest/v1/events", KEY = "sb_publishable_Ipx8aDVVWev3uP3SV1ljaw_VL5gkkxJ";
  var WORLD = /\/travel\/world(\/|$)/.test(location.pathname);
  function g(n) { try { return (0, eval)(n); } catch (e) { return undefined; } }
  function st() { var s = g("state"); return s && typeof s === "object" ? s : null; }
  function lang() { var s = st(); if (s && s.lang) return s.lang === "en" ? "en" : "ms"; try { return (localStorage.getItem("nbn_lang") || "ms").replace(/"/g, "") === "en" ? "en" : "ms"; } catch (e) { return "ms"; } }
  function L(ms, en) { return lang() === "en" ? en : ms; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function sid() { try { return localStorage.getItem("nbn-sid") || ""; } catch (e) { return ""; } }
  function log(ev, d) {
    try {
      fetch(SB, { method: "POST", keepalive: true, headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ sid: sid() || null, ev: ev, src: window.nbnSrc ? window.nbnSrc("direct") : "direct", detail: String(d || "").slice(0, 120) }) }).catch(function () {});
    } catch (e) {}
  }
  function cname(cc) { var c = C[cc]; return c ? L(c[1], c[2]) : cc; }
  function home(cc) { return cc === "TH" ? "/travel/" : cc === "MY" ? "/travel/my/" : cc === "ID" ? "/travel/id/" : "/travel/world/?c=" + cc; }
  function cur() {
    if (WORLD) { var w = window.nbnWorld && window.nbnWorld.c; if (w && C[w]) return w; var q = (new URLSearchParams(location.search).get("c") || "").toUpperCase(); return C[q] ? q : "TH"; }
    return window.NBN_COUNTRY || "TH";
  }
  function setPick(cc) { try { localStorage.setItem("nbn-dest", cc); } catch (e) {} }

  // ---------- links ----------
  function P(k) { var s = st(), p = s && s.cfg && s.cfg.partners && s.cfg.partners[k]; if (p && p.approved === false) return ""; return (p && p.url) || PF[k] || ""; }
  function town() { var s = st(); return (s && s.town) || ""; }
  function townRow() { var s = st(), t = town(); if (!s || !s.data || !s.data.towns) return {}; return s.data.towns.find(function (x) { return (x.town || x.name) === t; }) || {}; }
  function city(cc) { return (!WORLD && cc === cur() && town()) || C[cc][3]; }
  function U(k, cc) {
    var t = (!WORLD && cc === cur()) ? townRow() : {}, u = "";
    if (k === "traveloka" && t.hotel_urls && t.hotel_urls.traveloka) u = t.hotel_urls.traveloka;
    else if (k === "klook" && t.tour_url) u = t.tour_url;
    else u = P(k);
    return u.replace("{city}", encodeURIComponent(city(cc)));
  }
  function it(k, name, ms, en, ic) { return { k: k, name: name, sub: L(ms, en), ic: ic }; }
  function groups(cc) {
    var sea = ["MY", "TH", "ID", "SG", "VN", "BN", "KH"].indexOf(cc) >= 0, cn = cname(cc), c1 = city(cc);
    var hotel = [it("tripcom", "Trip.com", "Hotel di " + c1, "Hotels in " + c1)];
    if (sea) hotel.push(it("traveloka", "Traveloka", "Hotel & homestay", "Hotels & homestays"));
    if (cc === "ID") hotel.push(it("tiketcom", "Tiket.com", "Hotel & kereta api", "Hotels & trains", "🚆"));
    hotel.push(it("expedia", "Expedia", "Hotel & resort", "Hotels & resorts"), it("airasia", "AirAsia", "Tiket penerbangan", "Flights"), it("airpaz", "Airpaz", "Tiket penerbangan", "Flight tickets"), it("kiwi", "Kiwi.com", "Tiket penerbangan murah", "Cheap flights", "✈️"), it("accorplus", "Accor Plus", "Keahlian hotel Accor", "Accor hotel membership", "🏨"));
    var tours = [it("klook", "Klook", "Tiket & tour di " + cn, "Tickets & tours in " + cn), it("kkday", "KKday", "Tarikan & tour", "Attractions & tours"), it("pelago", "Pelago", "Aktiviti", "Activities")];
    var go = [];
    if (cc === "MY" || cc === "SG" || cc === "TH") go.push(it("easybook", "EasyBook", cc === "MY" ? "Bas, feri & ETS" : "Bas dari / ke Malaysia", cc === "MY" ? "Bus, ferry & ETS" : "Buses from / to Malaysia"), it("busonline", "Bus Online Ticket", "Tiket bas ekspres", "Express bus tickets"));
    if (cc === "ID") go.push(it("tiketcom", "Tiket.com", "Kereta api (Whoosh)", "Trains (Whoosh)", "🚆"), it("easybook", "EasyBook", "Feri JB ↔ Batam", "Ferry JB ↔ Batam"));
    if (!go.length) go.push(it("klook", "Klook", "Pas pengangkutan & transfer", "Transport passes & transfers"));
    go.push(it("trainpal", "TrainPal", "Tiket kereta api", "Train tickets", "🚆")); // hidden while PF.trainpal / CFG has no approved link
    var es = [(cc === "MY" || cc === "TH") ? it("esim", "Klook eSIM", "eSIM 5G Malaysia + Thailand", "5G eSIM Malaysia + Thailand") : it("klook", "Klook", "Cari eSIM " + cn, "Find an eSIM for " + cn)];
    if (cc === "TH") es.push(it("travelinsurance", "CheckDi", "Insurans perjalanan", "Travel insurance", "🛡️"), it("carinsurance", "CheckDi", "Insurans kereta di Thai", "Car insurance in Thailand", "🚗"), it("bikeinsurance", "CheckDi", "Insurans motosikal", "Motorbike insurance", "🏍️"));
    return [["hotel", L("Hotel & penerbangan", "Hotels & flights"), hotel], ["tour", L("Tour & tiket", "Tours & tickets"), tours],
      ["go", L("Bergerak", "Getting around"), go, L(GO[cc][0], GO[cc][1])], ["esim", L("eSIM & insurans", "eSIM & insurance"), es]];
  }
  function card(x, cc, sec) {
    var url = U(x.k, cc); if (!url) return "";
    var lg = LOGO[x.k] ? '<img src="/travel/img/partners/' + (x.k === "esim" ? "klook" : x.k) + "." + LOGO[x.k] + '" alt="" loading="lazy">' : '<span aria-hidden="true">' + (x.ic || "🎟️") + "</span>";
    return '<a class="nbk-c" target="_blank" rel="noopener sponsored" href="' + esc(url) + '" data-k="' + x.k + '" data-s="' + sec + '"><span class="nbk-l">' + lg + '</span><span class="nbk-t"><b>' + esc(x.name) + "</b><small>" + esc(x.sub) + '</small></span><span class="nbk-go">' + esc(L("Buka", "Open")) + "</span></a>";
  }
  function fold(items, max, label) {
    if (items.length <= max) return items.join("");
    return items.slice(0, max).join("") + '<details class="nbk-more"><summary>' + esc(label || L("Lagi", "More")) + " (" + (items.length - max) + ")</summary>" + items.slice(max).join("") + "</details>";
  }
  function tempah(cc) {
    return groups(cc).map(function (gr) {
      var cs = gr[2].map(function (x) { return card(x, cc, gr[0]); }).filter(Boolean);
      if (!cs.length) return "";
      return '<section class="nbk-s"><h2>' + esc(gr[1]) + "</h2>" + (gr[3] ? '<p class="nbk-p">' + esc(gr[3]) + "</p>" : "") + fold(cs, 3) + "</section>";
    }).join("") + '<p class="nbk-n">' + esc(L("Harga & bayaran di laman rakan kongsi. NBN mungkin dapat komisen kecil, tanpa kos tambahan.", "Prices & payment are on the partner's site. NBN may earn a small commission at no extra cost.")) + "</p>";
  }
  // ---------- country picker ----------
  function picker(cc) {
    return '<section class="nbk-pick"><h1>' + esc(L("Nak ke mana?", "Where are you going?")) + '</h1><input class="nbk-q" type="search" autocomplete="off" placeholder="' + esc(L("Negara atau bandar (cth. Hat Yai, Bali)", "Country or city (e.g. Hat Yai, Bali)")) + '" aria-label="' + esc(L("Nak ke mana?", "Where are you going?")) + '"><div class="nbk-cs">' +
      ALL.map(function (k) { return '<a class="nbk-cc' + (k === cc ? " on" : "") + '" href="' + home(k) + '" data-cc="' + k + '"' + (k === cc ? ' aria-current="true"' : "") + '><span aria-hidden="true">' + C[k][0] + "</span><b>" + esc(cname(k)) + "</b></a>"; }).join("") + '</div><p class="nbk-none" hidden>' + esc(L("Tiada padanan. Pilih negara di atas.", "No match. Pick a country above.")) + "</p></section>";
  }
  function bindPicker(root) {
    var q = root.querySelector(".nbk-q"); if (!q) return;
    var as = [].slice.call(root.querySelectorAll(".nbk-cc"));
    function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim(); }
    q.addEventListener("input", function () {
      var v = norm(q.value), n = 0;
      as.forEach(function (a) { var k = a.dataset.cc, hay = norm(C[k][1] + " " + C[k][2] + " " + C[k][4] + " " + k); var ok = !v || hay.indexOf(v) >= 0; a.hidden = !ok; if (ok) n++; });
      root.querySelector(".nbk-none").hidden = n > 0;
    });
    q.addEventListener("keydown", function (e) { if (e.key === "Enter") { var a = as.find(function (x) { return !x.hidden; }); if (a) { e.preventDefault(); a.click(); } } });
    as.forEach(function (a) {
      a.addEventListener("click", function (e) {
        var k = a.dataset.cc; setPick(k); log("visit", "dest_" + k);
        if (WORLD && window.nbnWorld && ["TH", "MY", "ID"].indexOf(k) < 0) { e.preventDefault(); window.nbnWorld.set(k); }
        else if (!WORLD && k === cur()) { e.preventDefault(); location.hash = "#deals"; }
      });
    });
  }
  function small(href, ic, t, s, ext) { return '<a class="nbk-sm" href="' + href + '"' + (ext ? ' target="_blank" rel="noopener"' : "") + '><span aria-hidden="true">' + ic + "</span><span class=\"nbk-t\"><b>" + esc(t) + "</b><small>" + esc(s) + "</small></span></a>"; }
  function planHref() { return WORLD ? "/travel/#plan" : "#plan"; }
  function utama(cc) {
    var c2 = cc === "MY" ? small("/?shop=1", "🛒", L("Beli & dapat ganjaran", "Shop & earn rewards"), L("Shopee, harga sama", "Shopee, same price"))
      : small(WORLD ? "#eat" : "#eat", "🍛", L("Makan halal", "Halal food"), L("Tempat makan & masjid", "Food places & mosques"));
    return picker(cc) + '<div class="nbk-two">' + small(planHref(), "🤖", L("Plan trip AI", "AI trip plan"), L("Percuma, 1 minit", "Free, 1 minute")) + c2 + "</div>" +
      (WORLD ? "" : '<a class="nbk-all" href="#home?all">' + esc(L("Semua ciri", "All features")) + " ›</a>");
  }
  // ---------- shops (Ganjaran) ----------
  function shops(cc) {
    var S = window.nbnShops; if (!S || !S.list) return "";
    var items = S.list(cc); if (!items.length) return "";
    var cs = items.map(function (s) {
      return '<a class="nsh-i nbk-c" target="_blank" rel="noopener sponsored" href="' + esc(s[1]) + '" data-n="' + esc(s[0]) + '"><span class="nbk-l"><span class="nbk-ab" style="background:' + s[2] + '">' + esc(s[0].replace(/[^A-Za-z]/g, "").slice(0, 2).toUpperCase()) + '</span></span><span class="nbk-t"><b>' + esc(s[0]) + "</b><small>" + esc(L(s[3][0], s[3][1])) + '</small></span><span class="nbk-go">' + esc(L("Beli", "Shop")) + "</span></a>";
    });
    return '<section class="nbn-shops nbk-s nbk-shops" data-cc="' + cc + '"><h2>' + esc(L("Kedai online · " + cname(cc), "Online shops · " + cname(cc))) + '</h2><p class="nbk-p">' + esc(L("Harga sama. Beli melalui butang ini.", "Same price. Shop through these buttons.")) + "</p>" + fold(cs, 4) + "</section>";
  }
  // ---------- Saya: AI plan + checklist ----------
  function shopee(kw) { return "https://shope.ee/an_redir?origin_link=" + encodeURIComponent("https://shopee.com.my/search?keyword=" + kw) + "&affiliate_id=" + SHOPEE_AFF + "&sub_id=" + encodeURIComponent(("check-" + (sid() || "guest")).slice(0, 40)); }
  function checklist(cc) {
    var es = (cc === "MY" || cc === "TH") ? U("esim", cc) : U("klook", cc);
    var row = function (ic, t, href) { return '<li><span aria-hidden="true">' + ic + "</span><b>" + esc(t) + "</b>" + (href ? '<a target="_blank" rel="noopener sponsored" href="' + esc(href) + '">' + esc(L("Beli", "Buy")) + "</a>" : "") + "</li>"; };
    return '<details class="nbk-chk"><summary><span aria-hidden="true">🧳</span><span class="nbk-t"><b>' + esc(L("Sebelum pergi", "Before you go")) + "</b><small>" + esc(L("Senarai semak " + cname(cc), cname(cc) + " checklist")) + "</small></span></summary><ul>" +
      row("🔌", L("Adapter plug universal", "Universal plug adapter"), shopee("universal%20travel%20adapter")) +
      row("🧳", L("Beg / luggage", "Luggage"), shopee("luggage")) +
      row("📶", L("eSIM data", "Data eSIM"), es) +
      row("🛂", L("Pasport sah 6 bulan", "Passport valid 6 months"), "") + "</ul></details>";
  }
  function saya(cc) { return '<div class="nbk-me">' + small(planHref(), "🤖", L("Plan trip AI", "AI trip plan"), L("Plan ke " + cname(cc) + ", percuma", "Plan a trip to " + cname(cc) + ", free")) + checklist(cc) + "</div>"; }

  // ---------- clicks ----------
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a.nbk-c[data-k]"); if (!a) return;
    log("trip_book", a.dataset.k + "|" + cur() + "|" + (a.dataset.s || ""));
  }, true);
  // phone app screens (pager.js): a screen with an opened "More" / checklist can scroll, so nothing is hidden
  document.addEventListener("toggle", function (e) {
    var d = e.target; if (!d || !d.matches || !d.matches(".nbk-more,.nbk-chk")) return;
    var s = d.closest(".pg-scr"); if (s && d.open) s.classList.add("pg-y");
  }, true);

  // ---------- styles (each page keeps its own colours via its CSS variables) ----------
  var css = document.createElement("style");
  css.textContent =
    ".nbk-pick h1{font-size:22px;margin:6px 0 10px}.nbk-q{width:100%;min-height:48px;border:1.5px solid var(--line,#d9c7a7);border-radius:14px;padding:0 14px;font-size:16px;background:#fff;color:inherit}" +
    ".nbk-cs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:12px 0 4px}@media(min-width:620px){.nbk-cs{grid-template-columns:repeat(6,minmax(0,1fr))}}" +
    ".nbk-cc{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:64px;padding:6px 4px;border:1.5px solid var(--line,#eadcc4);border-radius:14px;background:#fff;color:var(--ink,#2a1a10);text-decoration:none;text-align:center;min-width:0}" +
    ".nbk-cc span{font-size:22px;line-height:1}.nbk-cc b{font-size:12.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}" +
    ".nbk-cc.on{border-color:var(--red2,#8B1A1A);background:var(--yel2,#FBF1E4);box-shadow:inset 0 0 0 1px var(--red2,#8B1A1A)}.nbk-cc[hidden]{display:none}" +
    ".nbk-none{font-size:13px;color:var(--muted,#6b4f33)}" +
    ".nbk-two{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:16px 0 8px}" +
    ".nbk-sm{display:flex;align-items:center;gap:10px;min-height:64px;padding:10px 12px;border-radius:16px;background:#fff;border:1.5px solid var(--line,#eadcc4);text-decoration:none;color:var(--ink,#2a1a10);min-width:0}" +
    ".nbk-sm>span:first-child{font-size:24px;flex:none}.nbk-t{min-width:0;flex:1}.nbk-t b{display:block;font-size:14.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nbk-t small{display:block;font-size:12px;color:var(--muted,#6b4f33);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
    ".nbk-all{display:inline-flex;align-items:center;min-height:44px;font-size:13.5px;color:var(--red2,#8B1A1A);text-decoration:none;font-weight:600}" +
    ".nbk-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:4px 0 2px;flex-wrap:wrap}.nbk-head h1{font-size:22px;margin:0}.nbk-head select{max-width:180px;min-height:40px;border-radius:10px}" +
    ".nbk-s{margin:18px 0 0}.nbk-s h2{font-size:16px;margin:0 0 4px}.nbk-p{margin:0 0 8px;font-size:13px;color:var(--muted,#6b4f33);line-height:1.4}" +
    ".nbk-c{display:flex;align-items:center;gap:12px;min-height:68px;padding:10px 12px;margin:0 0 8px;border-radius:16px;background:#fff;border:1.5px solid var(--line,#eadcc4);text-decoration:none;color:var(--ink,#2a1a10);min-width:0}" +
    ".nbk-l{flex:none;width:56px;height:40px;display:flex;align-items:center;justify-content:center;font-size:24px}.nbk-l img{max-width:56px;max-height:32px;object-fit:contain}" +
    ".nbk-c[data-k=pelago] .nbk-l img{background:#14213D;padding:6px 7px;border-radius:8px;max-width:58px;box-sizing:content-box}" +
    ".nbk-ab{width:40px;height:40px;border-radius:12px;color:#fff;font-weight:900;font-size:14px;display:flex;align-items:center;justify-content:center}" +
    ".nbk-go{flex:none;min-height:40px;min-width:64px;padding:0 14px;border-radius:999px;background:var(--red2,#8B1A1A);color:#fff;font-size:13.5px;font-weight:700;display:flex;align-items:center;justify-content:center}" +
    ".nbk-more{margin:0 0 4px}.nbk-more summary{cursor:pointer;list-style:none;min-height:44px;display:flex;align-items:center;justify-content:center;border:1.5px dashed var(--line,#d9c7a7);border-radius:14px;font-size:14px;font-weight:600;color:var(--red2,#8B1A1A);margin-bottom:8px}" +
    ".nbk-more summary::-webkit-details-marker{display:none}.nbk-more[open] summary{display:none}" +
    ".nbk-n{font-size:12px;color:var(--muted,#6b4f33);margin:16px 0 8px;line-height:1.4}" +
    ".nbk-me{display:grid;gap:8px;margin:4px 0 16px}" +
    ".nbk-chk{border-radius:16px;background:#fff;border:1.5px solid var(--line,#eadcc4)}.nbk-chk summary{display:flex;align-items:center;gap:10px;min-height:64px;padding:10px 12px;cursor:pointer;list-style:none}.nbk-chk summary::-webkit-details-marker{display:none}.nbk-chk summary>span:first-child{font-size:24px}" +
    ".nbk-chk ul{list-style:none;margin:0;padding:0 12px 10px}.nbk-chk li{display:flex;align-items:center;gap:10px;min-height:48px;border-top:1px solid var(--line,#eadcc4)}.nbk-chk li b{flex:1;font-size:14px;font-weight:600}" +
    ".nbk-chk li a{min-height:40px;padding:0 14px;border-radius:999px;border:1.5px solid var(--red2,#8B1A1A);color:var(--red2,#8B1A1A);text-decoration:none;font-size:13px;font-weight:700;display:flex;align-items:center}" +
    ".nbk-shops{margin:18px 0 8px!important;padding:0!important;background:none!important;box-shadow:none!important;border:0!important}" +
    "html[data-nbnr=deals] #view,html[data-nbnr=home] #view{overflow-x:hidden}";
  document.head.appendChild(css);

  window.NBN_BOOK = { ALL: ALL, C: C, cname: cname, home: home, tempah: tempah, picker: picker, bindPicker: bindPicker, utama: utama, shops: shops, saya: saya, checklist: checklist, L: L, cur: cur };

  if (WORLD) return;
  // ---------- country apps (/travel/, /travel/my/, /travel/id/) ----------
  var V = g("views"); if (!V) return;
  function hashQ(w) { return new RegExp("[?&]" + w + "\\b").test(location.hash); }
  var homePrev = V.home;
  V.home = async function (el) {
    if (hashQ("all") || hashQ("trip")) { el.__nbnClean = false; return homePrev(el); }
    el.__nbnClean = true;
    var cc = cur(); setPick(cc);
    el.innerHTML = '<div class="nbk-home">' + utama(cc) + "</div>";
    bindPicker(el);
    [].slice.call(el.querySelectorAll(".nbk-sm")).forEach(function (a) { a.addEventListener("click", function () { log("visit", "home_" + (a.getAttribute("href") || "").replace(/\W/g, "")); }); });
  };
  var fxPrev = window.fxHome;
  window.fxHome = async function (el) { if (el && el.__nbnClean) return; if (fxPrev) return fxPrev(el); };
  V.deals = async function (el) {
    var cc = cur(), tp = g("townPicker"), s = st();
    el.innerHTML = '<div class="nbk-head"><h1>' + esc(L("Tempah", "Book")) + " · " + C[cc][0] + " " + esc(cname(cc)) + "</h1>" + (tp && s && s.data && s.data.towns ? '<div class="nbk-town">' + tp() + "</div>" : "") + "</div>" + tempah(cc);
    var sel = el.querySelector("#townSel");
    if (sel) sel.onchange = function () { s.town = sel.value; try { g("store").set("town", s.town); } catch (e) {} V.deals(el); };
  };
  var FXS = window.NBN_FX && window.NBN_FX.cashback && window.NBN_FX.cashback.views;
  if (FXS && FXS.cashback) {
    var cbPrev = FXS.cashback;
    FXS.cashback = function (el, ctx) {
      var r = cbPrev(el, ctx);
      try { if (!el.querySelector(".nbk-shops")) el.insertAdjacentHTML("beforeend", shops(cur())); } catch (e) { console.warn("book shops", e); }
      return r;
    };
  }
  function addMe(el) { try { if (!el.querySelector(".nbk-me")) el.insertAdjacentHTML("afterbegin", saya(cur())); } catch (e) {} }
  if (V.hunter) { var huPrev = V.hunter; V.hunter = async function (el) { await huPrev(el); addMe(el); }; }
  var CM = window.NBN_FX && window.NBN_FX.community && window.NBN_FX.community.views;
  if (CM && CM.hunter && !V.hunter) { var huFx = CM.hunter; CM.hunter = async function (el, ctx) { await huFx(el, ctx); addMe(el); }; }
})();
