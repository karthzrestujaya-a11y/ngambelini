// KolabKu payments (Stripe Checkout) — 7 Dec 2026.
// Plans: Starter / Pro (monthly), Extra AI Video (one-off). Prices live in Stripe (6 currencies).
// Secret needed: STRIPE_SECRET_KEY (Supabase > Edge Functions > Secrets). No webhook secret is used:
// every Stripe event is fetched back from Stripe with our key before anything is credited.
// Deploy with "Verify JWT" OFF: Stripe's webhook has no Supabase token. User calls are checked in code.
import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, stripe-signature",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });

const KEY = () => Deno.env.get("STRIPE_SECRET_KEY") || "";
const SITE = "https://ngambelini.com/kolabku/";
const CURRENCY: Record<string, string> = { MY: "myr", ID: "idr", PH: "php", TH: "thb", VN: "vnd", BR: "brl" };
const PLANS: Record<string, { product: string; mode: "subscription" | "payment"; add: { video_credits: number; dub_credits: number; photo_credits: number } }> = {
  starter: { product: "KolabKu Starter", mode: "subscription", add: { video_credits: 2, dub_credits: 30, photo_credits: 5 } },
  pro: { product: "KolabKu Pro", mode: "subscription", add: { video_credits: 5, dub_credits: 100, photo_credits: 15 } },
  lite: { product: "KolabKu Lite", mode: "subscription", add: { video_credits: 0, dub_credits: 20, photo_credits: 0 } },
  extra: { product: "KolabKu Extra AI Video", mode: "payment", add: { video_credits: 1, dub_credits: 0, photo_credits: 0 } },
};

function form(o: Record<string, unknown>, pre = "", out: string[] = []): string[] {
  for (const [k, v] of Object.entries(o)) {
    if (v === undefined || v === null) continue;
    const key = pre ? `${pre}[${k}]` : k;
    if (typeof v === "object") form(v as Record<string, unknown>, key, out);
    else out.push(encodeURIComponent(key) + "=" + encodeURIComponent(String(v)));
  }
  return out;
}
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
async function priceFor(plan: string): Promise<string> {
  if (!priceCache) {
    priceCache = {};
    const prods = await stripe("products?active=true&limit=100");
    for (const p of prods.data) {
      const prices = await stripe(`prices?product=${p.id}&active=true&limit=10`);
      const pr = prices.data.find((x: any) => x.currency === "myr") || prices.data[0];
      if (pr) priceCache[p.name] = pr.id;
    }
  }
  const id = priceCache[PLANS[plan].product];
  if (!id) throw new Error("Price not found for " + plan);
  return id;
}

const ADMINS = ["kaarti@rjd7.com", "karthz.restujaya@gmail.com", "kaarthigeyen.ramachandren85@gmail.com", "kaarthigeyen.ramachandren.85@gmail.com"];
// Lite: RM9.90 / Rp35.000 / ₱129 / ฿79 / 59.000₫ / R$12,90 a month (amounts in Stripe's smallest unit)
const LITE = { myr: 990, idr: 3500000, php: 12900, thb: 7900, vnd: 59000, brl: 1290 };

const admin = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

// credit once per Stripe object id (session or invoice)
async function credit(ref: string, uid: string, plan: string, amount: number, currency: string) {
  const sb = admin();
  const { error } = await sb.from("kk_payments").insert({ ref, user_id: uid, plan, amount, currency });
  if (error) return false; // already credited (unique ref)
  const add = PLANS[plan]?.add; if (!add) return false;
  let { data } = await sb.from("kk_credits").select("video_credits, dub_credits, photo_credits").eq("user_id", uid).maybeSingle();
  if (!data) { await sb.from("kk_credits").insert({ user_id: uid }); data = { video_credits: 1, dub_credits: 3, photo_credits: 0 }; }
  await sb.from("kk_credits").update({
    video_credits: data.video_credits + add.video_credits,
    dub_credits: data.dub_credits + add.dub_credits,
    photo_credits: data.photo_credits + add.photo_credits,
    updated_at: new Date().toISOString(),
  }).eq("user_id", uid);
  return true;
}

async function fromSession(s: any) {
  const uid = s.client_reference_id || s.metadata?.uid, plan = s.metadata?.plan;
  if (!uid || !plan || s.status !== "complete" || (s.payment_status !== "paid" && s.payment_status !== "no_payment_required")) return false;
  return credit(s.id, uid, plan, s.amount_total || 0, s.currency || "");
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

    if (b.action === "checkout") {
      const plan = String(b.plan || ""); if (!PLANS[plan]) return json({ ok: false, error: "Unknown plan." }, 400);
      const c = String(b.country || "MY"); const currency = CURRENCY[c] || "myr";
      const p = PLANS[plan];
      const realEmail = user.email && !/@wa\.ngambelini\.com$/.test(user.email) ? user.email : undefined;
      const body: Record<string, unknown> = {
        mode: p.mode,
        "line_items": { 0: { price: await priceFor(plan), quantity: 1 } },
        currency,
        success_url: SITE + "?paid={CHECKOUT_SESSION_ID}",
        cancel_url: SITE + "?pay=cancel",
        client_reference_id: user.id,
        metadata: { uid: user.id, plan, country: c },
        allow_promotion_codes: "true",
        locale: "auto",
        customer_email: realEmail,
      };
      if (p.mode === "subscription") body.subscription_data = { metadata: { uid: user.id, plan, country: c } };
      else body.payment_intent_data = { metadata: { uid: user.id, plan, country: c } };
      const s = await stripe("checkout/sessions", body);
      return json({ ok: true, url: s.url });
    }

    if (b.action === "confirm") {
      const id = String(b.session_id || ""); if (!/^cs_/.test(id)) return json({ ok: false, error: "Bad session." }, 400);
      const s = await stripe("checkout/sessions/" + id);
      if (s.client_reference_id !== user.id) return json({ ok: false, error: "Not your payment." }, 403);
      const added = await fromSession(s);
      return json({ ok: true, paid: s.payment_status === "paid" || s.payment_status === "no_payment_required", added });
    }

    return json({ ok: false, error: "Unknown action." }, 400);
  } catch (e) {
    return json({ ok: false, error: String((e as Error).message || e) }, 500);
  }
});
