// NBN Travel Thailand AI: trip planner, menu/price scan, translator, photo caption. Uses the existing GEMINI_API_KEY.
// Limits (agreed): free = 1 plan (trip up to 3 days, edits free), 3 scans, 10 translations, 2 photo posts.
// Trip Pass (7 days) = plans up to 7 days (20/week fair use), 100 scans, 300 translations/week, 50 photo posts/day.
// Deploy with "Verify JWT" OFF; the user's login is checked in code.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { ANON, anonCheck, cleanTag, clientIp, sha } from "./anon.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const clean = (s: unknown, n = 300) => String(s ?? "").replace(/[<>]/g, "").trim().slice(0, n);

const F = { plan_max_days: 3, plans: 1, scans: 3, translations: 10, photo_posts: 2 };
const P = { plan_max_days: 7, plans_week: 20, scans: 100, translations_week: 300, photo_posts_day: 50 };
const MODELS = ["gemini-3.1-flash-lite", "gemini-3.5-flash", "gemini-3.8-flash"];

const admin = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
type DB = ReturnType<typeof admin>;

const PLACES: Record<string, any[]> = {};
async function places(c = "TH") {
  const url = c === "ID" ? "https://ngambelini.com/travel/id/data/places.json" : c === "MY" ? "https://ngambelini.com/travel/my/data/places.json" : "https://ngambelini.com/travel/data/places.json";
  if (!PLACES[c] || !PLACES[c].length) { const r = await fetch(url).then((r) => r.json()).catch(() => []); if (Array.isArray(r) && r.length) PLACES[c] = r; else return []; }
  return PLACES[c];
}

async function gemini(prompt: string, image?: { mime: string; data: string }) {
  const parts: any[] = [{ text: prompt }];
  if (image) parts.push({ inline_data: { mime_type: image.mime, data: image.data } });
  for (const model of MODELS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": Deno.env.get("GEMINI_API_KEY")! },
        signal: AbortSignal.timeout(25000),
        body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseMimeType: "application/json", temperature: 0.4 } }),
      });
      if (!r.ok) { console.warn("gemini", model, r.status, (await r.text()).slice(0, 200)); continue; }
      const j = await r.json();
      const text = (j?.candidates?.[0]?.content?.parts ?? []).map((p: any) => (p.thought ? "" : p.text ?? "")).join("");
      const one = (v: any) => (Array.isArray(v) ? v[0] : v);
      try { return one(JSON.parse(text)); } catch { const m = text.match(/\{[\s\S]*\}/); if (m) try { return one(JSON.parse(m[0])); } catch { /* next */ } }
    } catch (e) { console.warn("gemini timeout", model, String(e).slice(0, 100)); }
  }
  return null;
}

async function count(db: DB, uid: string, kind: string, since?: string) {
  let q = db.from("travel_usage").select("id", { count: "exact", head: true }).eq("user_id", uid).eq("kind", kind);
  if (since) q = q.gte("created_at", since);
  const { count: c } = await q;
  return c || 0;
}
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

async function quota(db: DB, uid: string) {
  const { data: p } = await db.from("travel_profiles").select("pass_until, photo_credits").eq("user_id", uid).maybeSingle();
  const pass = !!(p?.pass_until && new Date(p.pass_until) > new Date());
  const passStart = pass ? new Date(new Date(p!.pass_until).getTime() - 7 * 864e5).toISOString() : undefined;
  if (pass) {
    return {
      pass, pass_until: p!.pass_until, plan_max_days: P.plan_max_days, free_plan_used: false,
      scans_left: Math.max(0, P.scans - (await count(db, uid, "scan", passStart))),
      translations_left: Math.max(0, P.translations_week - (await count(db, uid, "translate", ago(7 * 864e5)))),
      photo_posts_left: Math.max(0, P.photo_posts_day - (await count(db, uid, "photo", ago(864e5)))),
      plans_left_week: Math.max(0, P.plans_week - (await count(db, uid, "plan", ago(7 * 864e5)))),
    };
  }
  return {
    pass, pass_until: p?.pass_until || null, plan_max_days: F.plan_max_days,
    // 6 Dec 2026: +1 free AI plan for each friend who joined through this member's share link (profiles.referred_by).
    free_plan_used: (await count(db, uid, "plan")) >= F.plans + ((await db.from("profiles").select("id", { count: "exact", head: true }).eq("referred_by", uid)).count || 0),
    scans_left: Math.max(0, F.scans - (await count(db, uid, "scan"))),
    translations_left: Math.max(0, F.translations - (await count(db, uid, "translate"))),
    photo_posts_left: Math.max(0, F.photo_posts + (p?.photo_credits || 0) - (await count(db, uid, "photo"))),
  };
}
const LN = (l: string, malay: string) => l === "en" ? "English" : l === "zh" ? "Simplified Chinese (as Malaysian Chinese read it; keep place names in their usual form)" : l === "ta" ? "Tamil (as Malaysian Tamil speakers read it; keep place names in their usual form)" : malay;
const use = (db: DB, uid: string, kind: string) => db.from("travel_usage").insert({ user_id: uid, kind });

// Builds one AI trip plan (shared by members and the one free plan for visitors without an account).
async function makePlan(body: any, lang: string, town: string, towns: string[], days: number) {
    const ID = body.country === "ID"; const MY = body.country === "MY"; const CTRY = ID ? "Indonesia" : MY ? "Malaysia" : "Thailand";
    const allPlaces = await places(ID ? "ID" : MY ? "MY" : "TH");
    const FOODCAT = /restaurant|cafe|food|stall|market|bakery|dessert/i; const HALALOK = ["certified", "muslim-owned", "local"];
    const tl = towns.length ? towns : [town]; const nonHalalOk = /non.?halal|bukan halal|non.?muslim|bukan muslim|pork|babi/i.test(String(body.prefs || ""));
    const per = Math.max(15, Math.floor(90 / tl.length));
    const H = body.hotel && typeof body.hotel === "object" ? body.hotel : null;
    const hName = H ? clean(H.name, 80) : "";
    const hDate = (s: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(String(s || "")) ? String(s) : "");
    const hTime = (s: unknown, dflt: string) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(s || "")) ? String(s) : dflt);
    const hotelRule = hName ? `
HOTEL (user's own booking): "${hName}"${clean(H.area, 120) ? `, ${clean(H.area, 120)}` : ""}. Check-in ${hDate(H.checkin) || "day 1"} from ${hTime(H.checkin_time, "15:00")}; check-out ${hDate(H.checkout) || "last day"} by ${hTime(H.checkout_time, "12:00")}.
- Day 1: start with the travel leg to the hotel area and a "Check-in" item (kind "rest") at the check-in time (~15:00 if not given); you may drop bags earlier and do nearby things before check-in.
- Every day starts and ends at the hotel (first item leaves from the hotel, last item returns to it).
- Last day: a "Check-out" item (kind "rest") by the check-out time (~12:00 if not given); plan the morning near the hotel and the rest with luggage in mind.
- Prefer places, halal food and mosques/surau NEAR the hotel area; put the rough drive/ride time from the previous stop in each item's note (e.g. "±10 min Grab").
- If the hotel dates cover a different number of nights than Days, follow Days but mention it in tips.
- Never invent the hotel's facilities, prices or phone number.` : "";
    const pool = tl.flatMap((tn) => (allPlaces as any[]).filter((p) => p.town === tn && (nonHalalOk || !FOODCAT.test(String(p.category || "")) || p.category === "halal_restaurant" || HALALOK.includes(String(p.halal_status || "")))).sort((a, b) => (nonHalalOk ? Number(b.category === "restaurant") - Number(a.category === "restaurant") : 0)).slice(0, per))
      .map((p) => `${p.id}|${p.name}|${p.category}|${p.halal_status}|${p.kids ? "kids" : ""}|${p.town}|${p.area_address || ""}`).join("\n");
    const prompt = `You plan trips in ${CTRY} for Malaysian travellers, most of them Muslim. Reply ONLY with JSON: {"title":str,"budget_note":str,"days":[{"day":n,"title":str,"items":[{"time":"HH:MM","place_id":str|null,"title":str,"kind":"eat|see|pray|travel|shop|rest","note":str,"transport":str}]}],"tips":[str]}.
Write in ${LN(lang, "natural Malaysian Malay (KL style, friendly)")}. Prefer places from the list (use their place_id). Include Zohor/Asar/Maghrib prayer stops near mosques. ${MY ? `This is a trip INSIDE Malaysia, usually by car during school holidays: give realistic drive times between towns, suggest R&R/rest stops on long drives, and favour places marked "kids" when children are going.${tl.length > 1 ? ` It is a road trip through these towns in this order: ${tl.join(" → ")}; split the days sensibly and add travel legs.` : ""} ` : ""}${nonHalalOk ? "The user asked for non-halal food: include some meals from restaurant entries (non-halal), and say clearly in the note that it is non-halal; still label halal_restaurant ones as halal. " : ""}Food only from halal_restaurant entries${nonHalalOk ? " or restaurant entries" : ""}${ID && !nonHalalOk ? " (never suggest any other restaurant from your own knowledge, e.g. Chinese seafood places with unknown halal status; if you need more meals, write 'Nasi Padang nearby')" : ""}; never claim a place is certified unless halal_status is certified. Food stops must come only from the list above (halal_restaurant entries or halal_status certified / muslim-owned / local); never add a cafe, dim sum or other eatery from your own knowledge — if you need another meal, write a generic halal option like "Nasi kandar / gerai Melayu berdekatan". Keep travel times realistic. Respect the budget in RM.${hotelRule} In each item set "transport" to how to get there from the previous stop, short, in the reply language (e.g. "Grab ±10 min", "tuk-tuk", "jalan kaki 5 min", "kereta api"); "" for the first item of a day.
Town: ${tl.join(" → ")}\nDays: ${days}\nPeople: ${clean(body.people, 40)}\nBudget RM: ${clean(body.budget, 20)}\nTravel: ${clean(body.mode, 20)}\nWishes: ${clean(body.prefs)}\n${body.edit_note ? "Change request: " + clean(body.edit_note) : ""}\nPlaces:\n${pool}`;
    const plan = await gemini(prompt);
    if (!plan || !Array.isArray(plan.days)) return null;
    Object.assign(plan, { town, towns: tl, country: MY ? "MY" : ID ? "ID" : "TH", days_count: days, created: Date.now(), hotel: hName ? { name: hName, area: clean(H.area, 120) } : undefined });
    return plan;
}


// ---------- one free plan for visitors without an account (added 6 Dec 2026) ----------
// Paid-ad visitors were stopped by the sign-up wall before seeing any value. A visitor may now make ONE AI plan
// (up to 3 days) without signing up. Server-side limits keep Gemini cost safe:
//   - 1 plan per device per 24 h (device id from the browser, hashed),
//   - ANON.per_ip plans per IP address per 24 h (hashed; >1 because Malaysian mobile networks share IPs (CGNAT)),
//   - ANON.per_day plans in total per 24 h for all visitors together (hard cost cap), ANON.per_min per minute (burst cap).
// Each try is recorded in public.events (ev 'plan_free', service role) — no new table needed; hashes only, no raw IP.
// Edits and more plans need a free account (normal member quota applies after sign-up).
async function anonPlan(req: Request, db: DB, body: any) {
  const lang = ["en", "zh", "ta"].includes(body.lang) ? body.lang : "ms";
  const MY = body.country === "MY"; const ID = body.country === "ID";
  const days = Math.max(1, Math.min(14, Number(body.days) || 3));
  if (days > ANON.max_days) return json({ error: "login_required", reason: "days", max: ANON.max_days }, 401);
  const devRaw = cleanTag(body.device, 64);
  if (devRaw.length < 8) return json({ error: "login_required", reason: "no_device" }, 401);
  const dev = await sha("d:" + devRaw); const ipRaw = clientIp(req); const ip = ipRaw ? await sha("i:" + ipRaw) : "";
  const why = await anonCheck(db, dev, ip);
  if (why === "busy") return json({ error: "login_required", reason: "free_busy" }, 401);
  if (why) return json({ error: "login_required", reason: "free_used" }, 401);
  const cc = MY ? "MY" : ID ? "ID" : "TH";
  // Reserve the free plan first (so parallel calls cannot get two), release it if the AI fails.
  const { data: ev } = await db.from("events").insert({
    sid: cleanTag(body.sid, 40).padEnd(8, "x"), ev: "plan_free", src: cleanTag(body.src, 40) || "direct",
    detail: `travel:${cc} dev:${dev}${ip ? " ip:" + ip : ""}`.slice(0, 120),
  }).select("id").single();
  const town = clean(body.town, 40) || (MY ? "Kuala Lumpur" : ID ? "Batam" : "Hat Yai");
  const towns: string[] = MY && Array.isArray(body.towns) ? body.towns.map((t: any) => clean(t, 40)).filter(Boolean).slice(0, 6) : [];
  const plan = await makePlan({ ...body, edit_note: "" }, lang, town, towns, days);
  if (!plan) { if (ev?.id) await db.from("events").delete().eq("id", ev.id); return json({ error: "ai_busy" }, 503); }
  plan.id = "free-" + Date.now().toString(36); plan.anon = true;
  return json({ plan, anon: true, quota: { pass: false, plan_max_days: ANON.max_days, free_plan_used: true, scans_left: 0, translations_left: 0, photo_posts_left: 0 } });
}
// Logs a member's AI plan for the sign-up funnel (ev 'plan_signed', same sid/src as the visit). Never blocks.
async function logSigned(db: DB, body: any, uid: string) {
  try {
    const cc = body.country === "MY" ? "MY" : body.country === "ID" ? "ID" : "TH";
    await db.from("events").insert({ sid: cleanTag(body.sid, 40).padEnd(8, "x"), ev: "plan_signed", src: cleanTag(body.src, 40) || "direct", detail: `travel:${cc}`, user_id: uid });
  } catch (_) { /* ignore */ }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const db = admin();
  const body = await req.json().catch(() => ({}));
  const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: u } = await db.auth.getUser(jwt);
  const user = u?.user;
  if (!user) {
    if (body.action === "plan" && ANON.on && !body.plan_id) return anonPlan(req, db, body);
    return json({ error: "login_required" }, 401);
  }
  const uid = user.id;
  const lang = ["en", "zh", "ta"].includes(body.lang) ? body.lang : "ms";
  const ID = body.country === "ID"; const MY = body.country === "MY"; const CTRY = ID ? "Indonesia" : MY ? "Malaysia" : "Thailand";
  const q = await quota(db, uid);

  if (body.action === "quota") return json({ quota: q });

  // Saves the visitor's free plan into the new account right after sign-up (does not use the member's free plan).
  if (body.action === "save_plan") {
    const plan = body.plan && typeof body.plan === "object" ? body.plan : null;
    if (!plan || !Array.isArray(plan.days) || JSON.stringify(plan).length > 60000) return json({ error: "bad_input" }, 400);
    if ((await db.from("travel_plans").select("id", { count: "exact", head: true }).eq("user_id", uid).gte("created_at", ago(864e5))).count! >= 20) return json({ error: "fair_use" }, 429);
    const keep = { ...plan, anon: undefined, id: undefined, saved_from_free: true };
    const { data } = await db.from("travel_plans").insert({ user_id: uid, plan: keep }).select("id").single();
    return json({ plan: { ...keep, id: data?.id }, quota: q });
  }

  if (body.action === "plans") {
    const { data } = await db.from("travel_plans").select("id, plan").eq("user_id", uid).order("updated_at", { ascending: false }).limit(20);
    return json((data || []).map((r: any) => ({ ...r.plan, id: r.id })));
  }

  if (body.action === "plan") {
    const days = Math.max(1, Math.min(14, Number(body.days) || 3));
    const town = clean(body.town, 40) || "Hat Yai";
    let isEdit = false;
    if (body.plan_id) { const { data } = await db.from("travel_plans").select("id").eq("id", String(body.plan_id)).eq("user_id", uid).maybeSingle(); isEdit = !!data; }
    // Malaysia: multi-town road trips (up to 6 towns).
    const towns: string[] = MY && Array.isArray(body.towns) ? body.towns.map((t: any) => clean(t, 40)).filter(Boolean).slice(0, 6) : [];
    if (MY) {
      // Malaysia: 1 free plan (up to 3 days); Trip Pass = up to 14 days, fair use 15 plans/day.
      if (!q.pass && days > 3) return json({ error: "pass_required", reason: "days", max: 3 }, 402);
      if (!q.pass && !isEdit && (await count(db, uid, "plan_my")) >= 1) return json({ error: "pass_required", reason: "plans" }, 402);
      if (q.pass && !isEdit && (await count(db, uid, "plan_my", ago(864e5))) >= 15) return json({ error: "fair_use" }, 429);
    }
    else {
    if (days > q.plan_max_days) return json({ error: "pass_required", reason: "days", max: q.plan_max_days }, 402);
    if (!q.pass && !isEdit && q.free_plan_used) return json({ error: "pass_required", reason: "plans" }, 402);
    if (q.pass && !isEdit && (q as any).plans_left_week <= 0) return json({ error: "fair_use" }, 429);
    }
    const plan = await makePlan(body, lang, town, towns, days);
    if (!plan) return json({ error: "ai_busy" }, 503);
    let id = body.plan_id;
    if (isEdit) await db.from("travel_plans").update({ plan, updated_at: new Date().toISOString() }).eq("id", id);
    else { const { data } = await db.from("travel_plans").insert({ user_id: uid, plan }).select("id").single(); id = data?.id; await use(db, uid, MY ? "plan_my" : "plan"); await logSigned(db, body, uid); }
    plan.id = id;
    return json({ plan, quota: await quota(db, uid) });
  }

  if (body.action === "booking") {
    // Reads a hotel booking confirmation (screenshot or PDF). Counts as 1 scan. Personal data is discarded.
    if (q.scans_left <= 0) return json({ error: "pass_required", reason: "scans" }, 402);
    const m = String(body.image || "").match(/^data:(image\/[\w.+-]+|application\/pdf);base64,(.+)$/);
    if (!m) return json({ error: "image_required" }, 400);
    if (m[2].length > 2_800_000) return json({ error: "image_too_big" }, 413);
    const prompt = `You read a hotel booking confirmation (Agoda, Traveloka, Booking.com, Trip.com, tiket.com, hotel email, etc.) for a trip in ${CTRY}.
Reply ONLY with JSON: {"hotel_name":str|null,"address":str|null,"city":str|null,"checkin_date":"YYYY-MM-DD"|null,"checkout_date":"YYYY-MM-DD"|null,"checkin_time":"HH:MM"|null,"checkout_time":"HH:MM"|null}.
Rules: use 24-hour times; for a time range like "from 14:00" use the start time; if the year is missing assume the next future date. Use null when a field is not clearly shown — never guess.
PRIVACY: do NOT output guest names, email addresses, phone numbers, booking/confirmation/PIN numbers, prices, payment or card details, or any other personal data — only the 7 fields above. The address must be the HOTEL's address only (short, max 120 characters).`;
    const raw = await gemini(prompt, { mime: m[1], data: m[2] });
    if (!raw) return json({ error: "ai_busy" }, 503);
    const d = (s: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(String(s || "")) ? String(s) : null);
    const t = (s: unknown) => { const v = String(s || "").replace(".", ":"); return /^([01]?\d|2[0-3]):[0-5]\d$/.test(v) ? v.padStart(5, "0") : null; };
    const result = { // whitelist only: anything else Gemini returns is dropped, nothing is stored server-side
      hotel_name: clean(raw.hotel_name, 80) || null, address: clean(raw.address, 120) || null, city: clean(raw.city, 60) || null,
      checkin_date: d(raw.checkin_date), checkout_date: d(raw.checkout_date), checkin_time: t(raw.checkin_time), checkout_time: t(raw.checkout_time),
    };
    await use(db, uid, "scan");
    return json({ result, quota: await quota(db, uid) });
  }
  if (body.action === "scan") {
    if (q.scans_left <= 0) return json({ error: "pass_required", reason: "scans" }, 402);
    const m = String(body.image || "").match(/^data:(image\/\w+);base64,(.+)$/);
    if (!m) return json({ error: "image_required" }, 400);
    if (m[2].length > 2_800_000) return json({ error: "image_too_big" }, 413);
    const L = LN(lang, "natural Malaysian Malay");
    const prompt = ID ? (body.kind === "price"
      ? `You check prices for Malaysian tourists in Indonesia (about RM1 = Rp4,400). Reply ONLY JSON: {"verdict":"fair|a_bit_high|tourist_price|unreadable","item":str,"price_idr":num|null,"price_rm":num|null,"typical_idr":str,"summary":str} in ${L}. Typical 2026: nasi Padang meal Rp25,000-60,000, warung meal Rp15,000-40,000, short Grab ride Rp15,000-40,000, car with driver per day Rp600,000-900,000 (Bali/Yogya/Bandung), 60-min massage Rp100,000-250,000 (more in Batam/Bali spas), bottled water Rp4,000-8,000. If unsure say so; never accuse the seller.`
      : `You read Indonesian food menus and labels for Muslim Malaysian travellers. Reply ONLY JSON: {"verdict":"avoid|caution|looks_ok|unreadable","items":[{"thai":str,"meaning":str,"flag":"pork|lard|alcohol|blood|non_halal_meat|ok|unknown","why":str}],"summary":str}. Put the original menu text in "thai". Watch for babi, B1/B2 (dog/pork in Batak food), BPK (babi panggang Karo), bak/char siu, lap cheong, saren/dideh (blood), arak, ang ciu, mirin, sake, "non-halal". Note if an MUI/BPJPH halal logo is visible. Write meaning/why/summary in ${L}. Never claim certified halal unless a halal logo is visible.`) : body.kind === "price"
      ? `You check prices for Malaysian tourists in Thailand. Reply ONLY JSON: {"verdict":"fair|a_bit_high|tourist_price|unreadable","item":str,"price_thb":num|null,"typical_thb":str,"summary":str} in ${L}. Typical: short Grab ride 60-150 THB, local meal 50-120 THB, Hat Yai airport taxi 400-500 THB. Say clearly when unsure. Note from user: ${clean(body.note, 200)}`
      : `You read Thai food menus and food labels for Muslim Malaysian travellers. Reply ONLY JSON: {"verdict":"avoid|caution|looks_ok|unreadable","items":[{"thai":str,"meaning":str,"flag":"pork|lard|alcohol|blood|non_halal_meat|ok|unknown","why":str}],"summary":str}. Write meaning/why/summary in ${L}. Flag pork (หมู), lard (น้ำมันหมู), alcohol/wine (เหล้า, ไวน์), blood, and meat without halal context. Never say a dish IS halal: only "looks_ok" with a reminder to check the shop's halal certificate. Note from user: ${clean(body.note, 200)}`;
    const out = await gemini(prompt, { mime: m[1], data: m[2] });
    if (!out) return json({ error: "ai_busy" }, 503);
    await use(db, uid, "scan");
    return json({ result: out, quota: await quota(db, uid) });
  }

  if (body.action === "translate") {
    if (q.translations_left <= 0) return json({ error: "pass_required", reason: "translations" }, 402);
    // Talk module (shared/talk.js): body.target = "th"|"id"|"zh"|"ta"|"en" (Malay/English → that language)
    // or "ms" (foreign text or a photo of a sign/menu → Malay + English). Old TH calls send body.dir and no target.
    const TGT: Record<string, string> = { th: "Thai", id: "Bahasa Indonesia", zh: "Simplified Chinese (Mandarin)", ta: "Tamil", en: "English", ms: "Malaysian Malay" };
    const tgt = String(body.target || "");
    if (TGT[tgt] || body.image) {
      const Lx = LN(lang, "natural Malaysian Malay");
      const traps = ID ? ` Malay and Indonesian share words with DIFFERENT meanings (e.g. butuh = need in Indonesian but vulgar in Malay; budak = slave in Indonesian, child in Malay; pusing = dizzy in Indonesian, turn in Malay; percuma = useless/in vain in Indonesian, free in Malay; kereta = train in Indonesian (a car is mobil); bisa = can in Indonesian, venom in Malay; seronok = indecent in Indonesian; banci, gampang, butuh, pantat are rude in one of them). If the text contains such a word, list it in "traps" as {"word":str,"malay":str,"indonesia":str} (meanings written in ${Lx}); otherwise "traps":[].` : "";
      const local = ID ? "Bahasa Indonesia" : MY ? "Chinese, Tamil or English" : "Thai";
      const im = body.image ? String(body.image).match(/^data:(image\/\w+);base64,(.+)$/) : null;
      if (body.image && !im) return json({ error: "image_required" }, 400);
      if (im && im[2].length > 2_800_000) return json({ error: "image_too_big" }, 413);
      const text = clean(body.text, 400);
      if (!im && !text) return json({ error: "text_required" }, 400);
      let prompt: string;
      if (im) {
        prompt = `You help Malaysian travellers in ${CTRY} read signs, menus and notices. Read ALL text in the photo (most likely ${local}). Reply ONLY JSON: {"lang_detected":str,"items":[{"original":str,"roman":str,"malay":str,"english":str}],"summary":str,"warning":str,"traps":[]}. roman = easy pronunciation for Malaysians (pinyin for Chinese, simple romanisation for Thai/Tamil, empty if already Latin script). summary (max 40 words, in ${Lx}) says what the sign/menu is about. warning: in ${Lx}, mention pork (babi/猪/หมู), lard, alcohol, blood or "non-halal" if seen, otherwise "". Never claim a place or dish is halal; only a visible halal logo can be mentioned as "halal logo seen — check the certificate".${traps} Max 25 items.${text ? "\nUser note: " + text : ""}`;
      } else if (tgt === "ms") {
        prompt = `Translate this text (probably ${local}, could be any language) for a Malaysian traveller in ${CTRY}. Reply ONLY JSON: {"lang_detected":str,"original":str,"roman":str,"malay":str,"english":str,"note":str,"traps":[]}. malay = natural Malaysian Malay (not Indonesian), roman = easy pronunciation of the original for Malaysians (pinyin for Chinese; empty if already Latin script), note = short cultural/usage tip in ${Lx} or "".${traps}\nText: ${text}`;
      } else {
        const how = tgt === "th" ? "polite spoken Thai (add ครับ/ค่ะ where natural)" : tgt === "id" ? "natural, polite spoken Bahasa Indonesia as used in Indonesia (NOT Malaysian Malay; e.g. use 'butuh/perlu', 'mobil', 'kereta api', 'gratis', 'anak', 'belok')" : tgt === "zh" ? "simple Mandarin in Simplified Chinese as spoken in Malaysian Chinese shops and restaurants" : tgt === "ta" ? "simple spoken Tamil as used in Malaysian Indian shops and restaurants" : "simple, clear English";
        prompt = `Translate this Malay or English into ${how} for a Malaysian traveller in ${CTRY} to show or say to a local. Reply ONLY JSON: {"out":str,"roman":str,"back":str,"note":str,"traps":[]}. out = the translation in ${TGT[tgt]}${tgt === "zh" || tgt === "ta" || tgt === "th" ? " (native script)" : ""}; roman = easy pronunciation for Malaysians (pinyin with tones for Chinese; empty for Latin-script languages); back = back-translation in ${Lx}; note = short tip in ${Lx} (politeness, a word that could be misunderstood) or "".${traps}\nText: ${text}`;
      }
      const out = await gemini(prompt, im ? { mime: im[1], data: im[2] } : undefined);
      if (!out) return json({ error: "ai_busy" }, 503);
      await use(db, uid, "translate");
      return json({ result: out, quota: await quota(db, uid) });
    }
    const text = clean(body.text, 400); if (!text) return json({ error: "text_required" }, 400);
    const prompt = body.dir === "th_ms"
      ? `Translate this Thai into natural Malaysian Malay. Reply ONLY JSON: {"malay":str,"english":str}.\nText: ${text}`
      : `Translate this Malay or English into polite spoken Thai for a tourist. Reply ONLY JSON: {"thai":str,"roman":str,"back":str} where roman is easy romanisation for Malaysians and back is a Malay back-translation.\nText: ${text}`;
    const out = await gemini(prompt);
    if (!out) return json({ error: "ai_busy" }, 503);
    await use(db, uid, "translate");
    return json({ result: out, quota: await quota(db, uid) });
  }

  if (body.action === "help") {
    // Free helpline answers (no quota), max 20 questions a day per user.
    if ((await count(db, uid, "help", ago(864e5))) >= 20) return json({ error: "help_limit" }, 429);
    if (MY && !q.pass && (await count(db, uid, "help", ago(864e5))) >= 10) return json({ error: "pass_required", reason: "help" }, 402);
    const qn = clean(body.text, 500); if (!qn) return json({ error: "text_required" }, 400);
    const L = LN(lang, "simple Malaysian Malay");
    const prompt = MY ? `You are the NBN Travel Malaysia helpline (ngambelini.com/travel/my), for Malaysians travelling inside Malaysia, often families in the school holidays. Answer in ${L}, short (max 80 words), friendly, practical.
FACTS (only use these plus well-known general knowledge; if unsure say so and give the email):
- NBN is owned by Restu Jaaya Dot Net Sdn Bhd. Help email: hello@ngambelini.com (reply within 2 working days). No phone helpline.
- Travel Malaysia on NBN: guides are free, plus 1 free AI plan (up to 3 days) and 10 AI questions a day. The Trip Pass (RM5.92, 7 days, pay by DuitNow QR or FPX via toyyibPay) unlocks more AI plans (up to 14 days) in Malaysia, Thailand and Indonesia; full refund if asked within 24 hours and no AI feature used. Bookings (Traveloka, Klook, EasyBook) are made and paid on the partner's site; changes/refunds go to that partner.
- Emergency in Malaysia: 999 (police/ambulance), 994 (fire/Bomba). PLUS highway helpline 1800-88-0000.
- East-coast monsoon (about Nov–Mar): many island resorts and ferries (Redang, Perhentian, Tioman, Kapas) close or run less; check before booking. Leave early on the first day of school holidays to avoid jams.
- Halal: look for the JAKIM halal logo; Muslim-run is not the same as certified.
Never promise refunds, prices or legal outcomes. No medical or legal advice.
Reply ONLY JSON: {"answer":str,"email_needed":bool}
Question: ${qn}` : ID ? `You are the NBN Travel Indonesia helpline (ngambelini.com/travel/id), for Malaysians visiting Indonesia. Answer in ${L}, short (max 80 words), friendly, calm, plain words — the goal is a stress-free trip.
FACTS (only use these; if unsure say so and give the email):
- NBN is owned by Restu Jaaya Dot Net Sdn Bhd. Help email: hello@ngambelini.com (reply within 2 working days). No phone helpline.
- Malaysians: visa-free up to 30 days. Fill the free "All Indonesia" arrival card online/app before arrival (up to 3 days before); it is not a visa. Passport valid 6+ months.
- Bali: tourist levy Rp150,000 per person via the official Love Bali site/app only. Bali time = Malaysia time; Batam/Medan/Jakarta/Bandung/Yogyakarta are 1 hour behind.
- Ferry JB Stulang Laut to Batam Centre ~1.5-2 h, about RM70-100.
- Emergency: 112 (general), 110 police, 118/119 ambulance. Malaysian Embassy Jakarta +62 21 522 4947, after-hours emergency +62 813 8081 3036. Consulate General Medan +62 61 453 1342.
- Money: about RM1 = Rp4,400. Always count money last at money changers; use Grab/Gojek, avoid unmetered or fake Bluebird taxis.
- Halal: most food is halal, but in Bali and some Chinese seafood places check for the MUI/BPJPH logo; Nasi Padang is a safe choice.
- Bookings (Traveloka, Tiket.com, Klook, KKday) are made and paid on the partner's site; changes/refunds go to that partner. NBN cannot change or refund partner bookings.
- Trip Pass: 7 days, unlocks more AI. Full refund if asked within 24 hours and no AI feature used.
Never promise refunds, prices or legal outcomes. No medical or legal advice.
Reply ONLY JSON: {"answer":str,"email_needed":bool}
Question: ${qn}` : `You are the NBN Travel Thailand helpline (ngambelini.com/travel), for Malaysians visiting Thailand. Answer in ${L}, short (max 80 words), friendly, plain words.
FACTS (only use these; if unsure say so and give the email):
- NBN is owned by Restu Jaaya Dot Net Sdn Bhd. Help email: hello@ngambelini.com (reply within 2 working days). No phone helpline.
- Hotels, tickets, eSIM (Deals: Klook, Traveloka, EasyBook) are booked and paid on the partner's site. Booking changes, cancellations and refunds: contact that partner's customer service in their app/site. NBN cannot change or refund partner bookings.
- Insurance (car, bike, travel) is via CheckDi; NBN is not an insurer and gives no insurance advice. Claims go to CheckDi / the insurer.
- Trip Pass: 7 days, unlocks more AI (plans up to 7 days, 100 menu scans, 300 translations/week). Full refund if asked within 24 hours and no AI feature used — email hello@ngambelini.com with the payment email.
- Free: 1 trip plan (up to 3 days), 3 menu scans, 10 translations. Login with Google.
- Halal: AI scans can be wrong; always check the shop's real halal certificate.
- Emergency in Thailand: Tourist Police 1155, ambulance 1669. See the Safe tab.
- Shop owners list free via the "Shop owner? List" link (Google or LINE login).
- Data/PDPA requests: hello@ngambelini.com.
Never promise refunds, prices or legal outcomes. No medical or legal advice.
Reply ONLY JSON: {"answer":str,"email_needed":bool}
Question: ${qn}`;
    const out = await gemini(prompt);
    if (!out) return json({ error: "ai_busy" }, 503);
    await use(db, uid, "help");
    return json({ result: out });
  }

  if (body.action === "caption") {
    if (q.photo_posts_left <= 0) return json({ error: "pass_required", reason: "photo_posts" }, 402);
    const L = LN(lang, "Malaysian Malay (KL casual)");
    const prompt = `Write a short social caption (max 220 chars) in ${L} for a Malaysian traveller's photo in ${CTRY} for Instagram/Threads/Facebook. Friendly, no false claims, no "halal" claim. End with 3-5 hashtags incl. #NgamBeliNi and the town. Reply ONLY JSON: {"caption":str}\nPlace: ${clean(body.place, 80)}\nTown: ${clean(body.town, 40)}\nMood: ${clean(body.mood, 80)}`;
    const out = await gemini(prompt);
    if (!out) return json({ error: "ai_busy" }, 503);
    await use(db, uid, "photo");
    return json({ result: out, quota: await quota(db, uid) });
  }

  if (body.action === "moderate") {
    const sid = clean(body.story_id, 40); if (!sid) return json({ error: "bad_input" }, 400);
    const { data: st } = await db.from("travel_stories").select("id, user_id, title, body, mod_status").eq("id", sid).maybeSingle();
    if (!st || st.user_id !== uid) return json({ error: "not_found" }, 404);
    if (st.mod_status !== "pending") return json({ ok: st.mod_status === "ok", reason: "" });
    if ((await count(db, uid, "moderate", ago(864e5))) >= 20) return json({ error: "fair_use" }, 429);
    await use(db, uid, "moderate");
    const prompt = `You are a content moderator for a Malaysian travel community app (stories about trips to ${CTRY}).
Text may be in Malay, English, Indonesian, Thai, Chinese or Tamil. Decide if this user story can stay public.
NOT ok if it contains: hate speech or racial/religious insults (3R: race, religion, royalty), sexual content, threats or harassment,
scams, gambling or drug promotion, spam/advertising with contact numbers or links, other people's personal data (phone numbers,
home addresses, IC/passport numbers, car plates linked to a named person), or false halal-certification claims presented as fact.
OK: honest opinions (including negative reviews of a place), mild slang, prices, tips, travel complaints.
Return ONLY JSON: {"ok": true|false, "reason": "<max 12 words in English, empty if ok>"}
TITLE: ${clean(st.title, 120)}
STORY: ${clean(st.body, 4500)}`;
    const out = await gemini(prompt);
    if (!out || typeof out.ok !== "boolean") return json({ error: "ai_busy" }, 503);   // stays 'pending' = still live; users can still report
    const reason = clean(out.reason, 120);
    await db.from("travel_stories").update(out.ok ? { mod_status: "ok", mod_reason: null } : { mod_status: "flagged", mod_reason: reason, hidden: true }).eq("id", sid);
    return json({ ok: out.ok, reason });
  }
  return json({ error: "bad_action" }, 400);
});
