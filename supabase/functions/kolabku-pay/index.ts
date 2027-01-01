// 1 Jan 2027: RM14.90 plan (50 clips a month); Lite, Starter and Pro are no longer sold.
// KolabKu payments (Stripe Checkout) — 7 Dec 2026. Early bird added 8 Dec 2026 (see eb.ts + kkearly/migration.sql).
// Plans: Starter / Pro (monthly), Extra AI Video (one-off). Prices live in Stripe (6 currencies).
// Secret needed: STRIPE_SECRET_KEY (Supabase > Edge Functions > Secrets). No webhook secret is used:
// every Stripe event is fetched back from Stripe with our key before anything is credited.
// Deploy with "Verify JWT" OFF: Stripe's webhook has no Supabase token. User calls are checked in code.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { claimEarlyBird } from "./eb.ts";
import { form, reprice, TARGETS } from "./reprice.ts";
import { USD_COUNTRIES, usdLineItem } from "./usd.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, stripe-signature",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });

const KEY = () => Deno.env.get("STRIPE_SECRET_KEY") || "";
const SITE = "https://ngambelini.com/kolabku/app/"; // app moved to /kolabku/app/ at go-live (landing is /kolabku/)
// India (17 Dec 2026): the app stores Tamil Nadu as "ta-IN"; pay.js sends "IN". Both map to INR.
const CURRENCY: Record<string, string> = { MY: "myr", ID: "idr", PH: "php", TH: "thb", VN: "vnd", BR: "brl", IN: "inr", "ta-IN": "inr", ...USD_COUNTRIES };
const PLANS: Record<string, { product: string; mode: "subscription" | "payment"; add: { video_credits: number; dub_credits: number; photo_credits: number; lipsync_credits?: number } }> = {
  starter: { product: "KolabKu Starter", mode: "subscription", add: { video_credits: 2, dub_credits: 30, photo_credits: 5 } },
  pro: { product: "KolabKu Pro", mode: "subscription", add: { video_credits: 5, dub_credits: 100, photo_credits: 15, lipsync_credits: 12 } }, // 27 Dec 2026: Pro gets 12 premium (ElevenLabs) dubs a month
  lite: { product: "KolabKu Lite", mode: "subscription", add: { video_credits: 0, dub_credits: 20, photo_credits: 0 } },
  extra: { product: "KolabKu Extra AI Video", mode: "payment", add: { video_credits: 1, dub_credits: 0, photo_credits: 0 } },
  // 20 Dec 2026: one grant document (RM5, Malaysia only). No credits; kolabku-docs counts kk_payments rows with plan "doc".
  doc: { product: "KolabKu Grant Document", mode: "payment", add: { video_credits: 0, dub_credits: 0, photo_credits: 0 } },
};
// 1 Jan 2027 (Kaarti): one plan, 50 clips a month for RM14.90, Malaysia first. Other currencies are added here once he sets each price.
// No credits: the kolabku function counts the clips from the newest "clips50" row in kk_payments.
PLANS.clips50 = { product: "KolabKu 50 Clips", mode: "subscription", add: { video_credits: 0, dub_credits: 0, photo_credits: 0 } };
const CLIPS50: Record<string, number> = { myr: 1490 };
// Not sold any more. The rows above stay so that a renewal of an old subscription is still credited.
const OLD_PLANS = ["lite", "starter", "pro"];
const DOC_PAGE = "https://ngambelini.com/kolabku/grants/docs.html";

async function stripe(path: string, body?: Record<string, unknown>) {
  const r = await fetch("https://api.stripe.com/v1/" + path, {
    method: body ? "POST" : "GET",
    headers: { Authorization: "Bearer " + KEY(), "Content-Type": "application/x-www-form-urlencoded", "Stripe-Version": "2024-06-20" },
    body: body ? form(body).join("&") : undefined,
  });
  const j = await r.json();
  if (!r.ok) throw new Error((j && j.error && j.error.message) || "Stripe error " + r.status);
  return j;
}

let priceCache: Record<string, string> | null = null;
let productCache: Record<string, string> = {}; // product name -> Stripe product id (for the USD price_data line)
async function priceFor(plan: string): Promise<string> {
  if (!priceCache) {
    priceCache = {}; productCache = {};
    const prods = await stripe("products?active=true&limit=100");
    for (const p of prods.data) {
      productCache[p.name] = p.id;
      const prices = await stripe(`prices?product=${p.id}&active=true&limit=10`);
      const pr = prices.data.find((x: any) => x.currency === "myr") || prices.data[0];
      if (pr) priceCache[p.name] = pr.id;
    }
  }
  const id = priceCache[PLANS[plan].product];
  if (!id) throw new Error("Price not found for " + plan);
  return id;
}
async function productFor(plan: string): Promise<string> {
  if (!priceCache) await priceFor(plan);
  const id = productCache[PLANS[plan].product];
  if (!id) throw new Error("Product not found for " + plan);
  return id;
}

// The RM14.90 price, found by its lookup key and made once if it is missing.
async function clips50Price(currency: string): Promise<string> {
  const amount = CLIPS50[currency], key = `kk_clips50_${currency}_${amount}`;
  const have = await stripe("prices?active=true&limit=1&lookup_keys[]=" + key);
  if (have.data?.[0]) return have.data[0].id;
  const pr = await stripe("prices", { currency, unit_amount: amount, recurring: { interval: "month" }, lookup_key: key, nickname: "50 clips monthly",
    product_data: { name: PLANS.clips50.product } });
  return pr.id;
}
// This user's live RM14.90 subscription, if any (ids are Supabase uuids, so safe inside the query).
async function clips50Sub(uid: string): Promise<any> {
  const r = await stripe("subscriptions/search?limit=10&expand[]=data.latest_invoice&query=" + encodeURIComponent(`metadata["uid"]:"${uid}"`));
  return (r.data || []).find((x: any) => x.metadata?.plan === "clips50" && ["active", "past_due", "trialing"].includes(x.status)) || null;
}

const ADMINS = ["kaarti@rjd7.com", "karthz.restujaya@gmail.com", "kaarthigeyen.ramachandren85@gmail.com", "kaarthigeyen.ramachandren.85@gmail.com"];
// Lite: RM9.50 / Rp32.000 / ₱131 / ฿77 / 59.000₫ / R$13,10 / ₹77 a month (amounts in Stripe's smallest unit; go-live prices 8 Dec 2026, India added 17 Dec 2026)
const LITE = { myr: 995, idr: 3200000, php: 13100, thb: 7700, vnd: 59000, brl: 1310, inr: 7700 };

const admin = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

// credit once per Stripe object id (session or invoice)
async function credit(ref: string, uid: string, plan: string, amount: number, currency: string) {
  const sb = admin();
  const { error } = await sb.from("kk_payments").insert({ ref, user_id: uid, plan, amount, currency });
  if (error) return false; // already credited (unique ref)
  const add = PLANS[plan]?.add; if (!add) return false;
  let { data } = await sb.from("kk_credits").select("video_credits, dub_credits, photo_credits, lipsync_credits").eq("user_id", uid).maybeSingle();
  if (!data) { await sb.from("kk_credits").insert({ user_id: uid }); data = { video_credits: 1, dub_credits: 3, photo_credits: 0, lipsync_credits: 0 }; }
  await sb.from("kk_credits").update({
    video_credits: data.video_credits + add.video_credits,
    dub_credits: data.dub_credits + add.dub_credits,
    photo_credits: data.photo_credits + add.photo_credits,
    lipsync_credits: (data.lipsync_credits || 0) + (add.lipsync_credits || 0),
    updated_at: new Date().toISOString(),
  }).eq("user_id", uid);
  return true;
}

async function fromSession(s: any) {
  const uid = s.client_reference_id || s.metadata?.uid, plan = s.metadata?.plan;
  if (!uid || !plan || s.status !== "complete" || (s.payment_status !== "paid" && s.payment_status !== "no_payment_required")) return { added: false, early: null as any };
  const added = await credit(s.id, uid, plan, s.amount_total || 0, s.currency || "");
  let early: any = null;
  if (added && s.mode === "subscription") {
    // price the customer actually subscribed at (kept for the 12-month price lock)
    let priceId: string | null = null;
    try { if (s.subscription) { const sub = await stripe("subscriptions/" + (typeof s.subscription === "string" ? s.subscription : s.subscription.id)); priceId = sub.items?.data?.[0]?.price?.id || null; } } catch (_) {}
    early = await claimEarlyBird((fn, args) => admin().rpc(fn, args) as any, uid, s.id, plan, priceId, s.currency || "");
  }
  return { added, early };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (!KEY()) return json({ ok: false, error: "Payments not set up yet." }, 503);
  try {
    const b = await req.json().catch(() => ({}));

    // Stripe webhook: trust nothing in the body except the event id, fetch the event back from Stripe.
    if (b && b.object === "event" && typeof b.id === "string") {
      const ev = await stripe("events/" + encodeURIComponent(b.id));
      if (ev.type === "checkout.session.completed" || ev.type === "checkout.session.async_payment_succeeded") {
        await fromSession(ev.data.object);
      } else if (ev.type === "invoice.paid") {
        const inv = ev.data.object;
        if (inv.billing_reason === "subscription_cycle") {
          const subId = inv.subscription || inv.parent?.subscription_details?.subscription;
          if (subId) {
            const sub = await stripe("subscriptions/" + subId);
            if (sub.metadata?.uid && sub.metadata?.plan) await credit(inv.id, sub.metadata.uid, sub.metadata.plan, inv.amount_paid || 0, inv.currency || "");
          }
        }
      }
      return json({ received: true });
    }

    // User calls: check the Supabase login.
    const token = (req.headers.get("authorization") || "").replace(/^Bearer /i, "");
    const { data: ud } = await admin().auth.getUser(token);
    const user = ud?.user; if (!user) return json({ ok: false, error: "Please log in first." }, 401);

    if (b.action === "setup_lite") {
      if (!ADMINS.includes(String(user.email || "").toLowerCase())) return json({ ok: false, error: "Admins only." }, 403);
      const prods = await stripe("products/search?query=" + encodeURIComponent("name:'KolabKu Lite' AND active:'true'"));
      if (prods.data && prods.data.length) return json({ ok: true, already: true, product: prods.data[0].id });
      const prod = await stripe("products", { name: "KolabKu Lite", description: "20 slang voice dubs a month" });
      const co: Record<string, unknown> = {};
      for (const [cur, amt] of Object.entries(LITE)) if (cur !== "myr") co[cur] = { unit_amount: amt };
      const price = await stripe("prices", { product: prod.id, currency: "myr", unit_amount: LITE.myr, recurring: { interval: "month" }, currency_options: co, nickname: "Lite monthly" });
      priceCache = null;
      return json({ ok: true, product: prod.id, price: price.id });
    }

    if (b.action === "reprice") {
      // Admin only. {action:"reprice", dry:true} reports; without dry it creates the new prices and archives the old ones.
      if (!ADMINS.includes(String(user.email || "").toLowerCase())) return json({ ok: false, error: "Admins only." }, 403);
      const dry = b.dry === true;
      const summary = await reprice(stripe, dry, TARGETS);
      if (!dry) priceCache = null;
      return json({ ok: summary.every((r) => !String(r.action).startsWith("error")), dry, summary });
    }

    if (b.action === "checkout") {
      const plan = String(b.plan || ""); if (!PLANS[plan]) return json({ ok: false, error: "Unknown plan." }, 400);
      const c = String(b.country || "MY"); const currency = CURRENCY[c] || "myr";
      if (plan === "doc" && c !== "MY") return json({ ok: false, error: "Grant documents are for Malaysia only." }, 400);
      if (OLD_PLANS.includes(plan)) return json({ ok: false, error: "This plan is no longer sold. Please choose the 50 clips plan." }, 410);
      if (plan === "clips50" && !CLIPS50[CURRENCY[c]]) return json({ ok: false, error: "This plan is not on sale in your country yet." }, 400);
      if (plan === "clips50" && await clips50Sub(user.id)) return json({ ok: false, error: "You already have this plan." }, 409);
      const p = PLANS[plan];
      const realEmail = user.email && !/@wa\.ngambelini\.com$/.test(user.email) ? user.email : undefined;
      const body: Record<string, unknown> = {
        mode: p.mode,
        "line_items": { 0: plan === "doc"
          ? { price_data: { currency: "myr", unit_amount: 500, product_data: { name: "KolabKu grant document (1)" } }, quantity: 1 }
          : plan === "clips50" ? { price: await clips50Price(currency), quantity: 1 }
          : currency === "usd" ? usdLineItem(plan, await productFor(plan)) // 27 Dec 2026: International (English) countries pay in US dollars
          : { price: await priceFor(plan), quantity: 1 } },
        currency: plan === "doc" ? "myr" : currency,
        success_url: (plan === "doc" ? DOC_PAGE : SITE) + "?paid={CHECKOUT_SESSION_ID}",
        cancel_url: (plan === "doc" ? DOC_PAGE : SITE) + "?pay=cancel",
        client_reference_id: user.id,
        metadata: { uid: user.id, plan, country: c },
        allow_promotion_codes: "true",
        locale: "auto",
        customer_email: realEmail,
      };
      if (plan === "doc" || plan === "clips50") delete body.allow_promotion_codes;
      if (p.mode === "subscription") body.subscription_data = { metadata: { uid: user.id, plan, country: c } };
      else body.payment_intent_data = { metadata: { uid: user.id, plan, country: c } };
      const s = await stripe("checkout/sessions", body);
      return json({ ok: true, url: s.url });
    }

    // 1 Jan 2027: "my_plan" reads the RM14.90 subscription (and credits a renewal the webhook missed); "cancel" stops it at the end of the paid month.
    if (b.action === "my_plan" || b.action === "cancel") {
      let sub = await clips50Sub(user.id);
      if (!sub) return json({ ok: true, active: false });
      const inv = sub.latest_invoice;
      if (inv && inv.status === "paid" && inv.billing_reason === "subscription_cycle") await credit(inv.id, user.id, "clips50", inv.amount_paid || 0, inv.currency || "");
      if (b.action === "cancel" && !sub.cancel_at_period_end) sub = { ...sub, ...(await stripe("subscriptions/" + sub.id, { cancel_at_period_end: "true" })) };
      return json({ ok: true, active: true, cancelled: !!sub.cancel_at_period_end, until: sub.current_period_end ? new Date(sub.current_period_end * 1000).toISOString() : null });
    }

    if (b.action === "confirm") {
      const id = String(b.session_id || ""); if (!/^cs_/.test(id)) return json({ ok: false, error: "Bad session." }, 400);
      const s = await stripe("checkout/sessions/" + id);
      if (s.client_reference_id !== user.id) return json({ ok: false, error: "Not your payment." }, 403);
      const r = await fromSession(s);
      // early_bird true also on a repeat confirm (claim is idempotent and returns "already")
      const eb = r.early && r.early.claimed ? true : !!(await admin().from("kk_early_bird_claims").select("user_id").eq("user_id", user.id).maybeSingle()).data;
      return json({ ok: true, paid: s.payment_status === "paid" || s.payment_status === "no_payment_required", added: r.added, early_bird: eb, plan: s.metadata?.plan || null });
    }

    return json({ ok: false, error: "Unknown action." }, 400);
  } catch (e) {
    return json({ ok: false, error: String((e as Error).message || e) }, 500);
  }
});
