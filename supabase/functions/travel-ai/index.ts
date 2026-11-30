// NBN Travel Thailand AI: trip planner, menu/price scan, translator, photo caption. Uses the existing GEMINI_API_KEY.
// Limits (agreed): free = 1 plan (trip up to 3 days, edits free), 3 scans, 10 translations, 2 photo posts.
// Trip Pass (7 days) = plans up to 7 days (20/week fair use), 100 scans, 300 translations/week, 50 photo posts/day.
// Deploy with "Verify JWT" OFF; the user's login is checked in code.
import { createClient } from "jsr:@supabase/supabase-js@2";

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
    free_plan_used: (await count(db, uid, "plan")) >= F.plans,
    scans_left: Math.max(0, F.scans - (await count(db, uid, "scan"))),
    translations_left: Math.max(0, F.translations - (await count(db, uid, "translate"))),
    photo_posts_left: Math.max(0, F.photo_posts + (p?.photo_credits || 0) - (await count(db, uid, "photo"))),
  };
}
const use = (db: DB, uid: string, kind: string) => db.from("travel_usage").insert({ user_id: uid, kind });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const db = admin();
  const body = await req.json().catch(() => ({}));
  const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: u } = await db.auth.getUser(jwt);
  const user = u?.user;
  if (!user) return json({ error: "login_required" }, 401);
  const uid = user.id;
  const lang = body.lang === "en" ? "en" : "ms";
  const ID = body.country === "ID"; const MY = body.country === "MY"; const CTRY = ID ? "Indonesia" : MY ? "Malaysia" : "Thailand";
  const q = await quota(db, uid);

  if (body.action === "quota") return json({ quota: q });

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
    const allPlaces = await places(ID ? "ID" : MY ? "MY" : "TH");
    const tl = towns.length ? towns : [town]; const nonHalalOk = MY && /non.?halal|bukan halal|non.?muslim|bukan muslim|pork|babi/i.test(String(body.prefs || ""));
    const per = Math.max(15, Math.floor(90 / tl.length));
    const pool = tl.flatMap((tn) => (allPlaces as any[]).filter((p) => p.town === tn && !((ID || (MY && !nonHalalOk)) && p.category === "restaurant")).slice(0, per))
      .map((p) => `${p.id}|${p.name}|${p.category}|${p.halal_status}|${p.kids ? "kids" : ""}|${p.town}|${p.area_address || ""}`).join("\n");
    const prompt = `You plan trips in ${CTRY} for Malaysian travellers, most of them Muslim. Reply ONLY with JSON: {"title":str,"budget_note":str,"days":[{"day":n,"title":str,"items":[{"time":"HH:MM","place_id":str|null,"title":str,"kind":"eat|see|pray|travel|shop|rest","note":str}]}],"tips":[str]}.
Write in ${lang === "en" ? "English" : "natural Malaysian Malay (KL style, friendly)"}. Prefer places from the list (use their place_id). Include Zohor/Asar/Maghrib prayer stops near mosques. ${MY ? `This is a trip INSIDE Malaysia, usually by car during school holidays: give realistic drive times between towns, suggest R&R/rest stops on long drives, and favour places marked "kids" when children are going.${tl.length > 1 ? ` It is a road trip through these towns in this order: ${tl.join(" → ")}; split the days sensibly and add travel legs.` : ""} ` : ""}${nonHalalOk ? "The user is fine with non-halal food; restaurant entries may be used, but still label halal_restaurant ones as halal. " : ""}Food only from halal_restaurant entries${nonHalalOk ? " or restaurant entries" : ""}${ID ? " (never suggest any other restaurant from your own knowledge, e.g. Chinese seafood places with unknown halal status; if you need more meals, write 'Nasi Padang nearby')" : ""}; never claim a place is certified unless halal_status is certified. Keep travel times realistic. Respect the budget in RM.
Town: ${tl.join(" → ")}\nDays: ${days}\nPeople: ${clean(body.people, 40)}\nBudget RM: ${clean(body.budget, 20)}\nTravel: ${clean(body.mode, 20)}\nWishes: ${clean(body.prefs)}\n${body.edit_note ? "Change request: " + clean(body.edit_note) : ""}\nPlaces:\n${pool}`;
    const plan = await gemini(prompt);
    if (!plan || !Array.isArray(plan.days)) return json({ error: "ai_busy" }, 503);
    Object.assign(plan, { town, towns: tl, country: MY ? "MY" : ID ? "ID" : "TH", days_count: days, created: Date.now() });
    let id = body.plan_id;
    if (isEdit) await db.from("travel_plans").update({ plan, updated_at: new Date().toISOString() }).eq("id", id);
    else { const { data } = await db.from("travel_plans").insert({ user_id: uid, plan }).select("id").single(); id = data?.id; await use(db, uid, MY ? "plan_my" : "plan"); }
    plan.id = id;
    return json({ plan, quota: await quota(db, uid) });
  }

  if (body.action === "scan") {
    if (q.scans_left <= 0) return json({ error: "pass_required", reason: "scans" }, 402);
    const m = String(body.image || "").match(/^data:(image\/\w+);base64,(.+)$/);
    if (!m) return json({ error: "image_required" }, 400);
    if (m[2].length > 2_800_000) return json({ error: "image_too_big" }, 413);
    const L = lang === "en" ? "English" : "natural Malaysian Malay";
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
    const L = lang === "en" ? "English" : "simple Malaysian Malay";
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
    const L = lang === "en" ? "English" : "Malaysian Malay (KL casual)";
    const prompt = `Write a short social caption (max 220 chars) in ${L} for a Malaysian traveller's photo in Thailand for Instagram/Threads/Facebook. Friendly, no false claims, no "halal" claim. End with 3-5 hashtags incl. #NgamBeliNi and the town. Reply ONLY JSON: {"caption":str}\nPlace: ${clean(body.place, 80)}\nTown: ${clean(body.town, 40)}\nMood: ${clean(body.mood, 80)}`;
    const out = await gemini(prompt);
    if (!out) return json({ error: "ai_busy" }, 503);
    await use(db, uid, "photo");
    return json({ result: out, quota: await quota(db, uid) });
  }

  return json({ error: "bad_action" }, 400);
});
