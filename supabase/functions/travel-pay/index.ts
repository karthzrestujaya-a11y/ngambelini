// NBN Travel Thailand: toyyibPay checkout for the 7-day Trip Pass and the 10-photo pack.
// Secret needed: TOYYIBPAY_SECRET_KEY (Supabase > Edge Functions > Secrets).
// Prices already include the RM1 toyyibPay fee (agreed 30 Nov 2026), so fees are charged to the bill owner.
// Google Play app (25 Dec 2026): action "play" checks a Play purchase token with the Google Play Developer API.
//   Secrets: PLAY_SA_JSON (service account key JSON with "View financial data" + "Manage orders" in Play Console),
//   PLAY_PACKAGE (default com.ngambelini.app). Products: nbn_trip_pass_week (pass), nbn_photo_pack_10 (photo_pack).
// Deploy with "Verify JWT" OFF: toyyibPay's callback has no Supabase token. User calls are checked in code.
import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });

const TP = "https://toyyibpay.com/index.php/api";
const SECRET = () => Deno.env.get("TOYYIBPAY_SECRET_KEY") || "";
const FN_URL = `${Deno.env.get("SUPABASE_URL")}/functions/v1/travel-pay`;
const RETURN_URL = "https://ngambelini.com/travel/#paid";
const PRODUCTS: Record<string, { amount: number; name: string; desc: string }> = {
  pass: { amount: 5.92, name: "NBN Travel Trip Pass 7 Hari", desc: "Pas Trip 7 hari NBN Travel (Malaysia, Thailand, Indonesia)" },
  photo_pack: { amount: 3.94, name: "NBN Travel Pek 10 Foto", desc: "Pek 10 post foto NBN Travel Thailand" },
};
// Until the owner opens sales (travel_settings.pay_open = 'all'), only these test accounts can pay.
const TESTERS = ["kaarti@rjd7.com", "karthz.restujaya@gmail.com", "kaarthigeyen.ramachandren.85@gmail.com", "kaarthigeyen.ramachandren85@gmail.com"];

const admin = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

async function setting(db: ReturnType<typeof admin>, k: string) {
  const { data } = await db.from("travel_settings").select("v").eq("k", k).maybeSingle();
  return data?.v ?? null;
}

async function categoryCode(db: ReturnType<typeof admin>) {
  const have = await setting(db, "tp_category");
  if (have) return have;
  const r = await fetch(`${TP}/createCategory`, {
    method: "POST",
    body: new URLSearchParams({ catname: "NBN Travel Thailand", catdescription: "Trip Pass and photo packs", userSecretKey: SECRET() }),
  });
  const t = await r.text();
  let code = "";
  try { code = JSON.parse(t)?.[0]?.CategoryCode || ""; } catch (_) { /* plain-text error */ }
  if (!code) throw new Error("createCategory: " + t.slice(0, 120));
  await db.from("travel_settings").upsert({ k: "tp_category", v: code });
  return code;
}

async function md5(s: string) {
  const { crypto } = await import("jsr:@std/crypto@1");
  const h = await crypto.subtle.digest("MD5", new TextEncoder().encode(s));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Asks toyyibPay directly whether a bill was paid (never trusts the browser).
async function verifyPaid(billCode: string) {
  const r = await fetch(`${TP}/getBillTransactions`, {
    method: "POST",
    body: new URLSearchParams({ billCode, userSecretKey: SECRET() }),
  });
  const t = await r.text();
  let rows: any[] = [];
  try { rows = JSON.parse(t); } catch (_) { return null; }
  return (rows || []).find((x) => String(x.billpaymentStatus) === "1") || null;
}

async function settle(db: ReturnType<typeof admin>, orderId: string) {
  const { data: o } = await db.from("travel_orders").select("*").eq("id", orderId).maybeSingle();
  if (!o || !o.bill_code) return { status: "unknown" };
  if (o.status === "paid") return { status: "paid", product: o.product };
  const tx = await verifyPaid(o.bill_code);
  if (!tx) return { status: "pending" };
  if (Number(tx.billpaymentAmount) + 0.001 < Number(o.amount)) return { status: "amount_mismatch" };
  await db.rpc("travel_fulfil", { p_order: o.id, p_refno: tx.billpaymentInvoiceNo || "", p_channel: tx.billpaymentChannel || "" });
  return { status: "paid", product: o.product };
}

// ---- Google Play purchase check (server side; the app's word is never trusted) ----
const PLAY_SKU: Record<string, "pass" | "photo_pack"> = { nbn_trip_pass_week: "pass", nbn_photo_pack_10: "photo_pack" };
// PLAY_PACKAGE may list several apps, comma-separated (30 Dec 2026: NBN com.ngambelini.app + NBN Travel com.ngambelini.travel).
// A purchase token belongs to one app, so each listed app is tried in turn.
const PLAY_PKGS = () => (Deno.env.get("PLAY_PACKAGE") || "com.ngambelini.app,com.ngambelini.travel").split(",").map((x) => x.trim()).filter(Boolean);
const b64u = (b: ArrayBuffer | Uint8Array | string) => {
  const bytes = typeof b === "string" ? new TextEncoder().encode(b) : new Uint8Array(b as ArrayBuffer);
  let s = ""; bytes.forEach((x) => (s += String.fromCharCode(x)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
let playTok: { t: string; exp: number } | null = null;
async function playToken() {
  if (playTok && playTok.exp > Date.now() + 60000) return playTok.t;
  const sa = JSON.parse(Deno.env.get("PLAY_SA_JSON") || "{}");
  if (!sa.client_email || !sa.private_key) throw new Error("play_not_configured");
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64u(JSON.stringify({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/androidpublisher", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }));
  const pem = String(sa.private_key).replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(head + "." + claim));
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST",
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: head + "." + claim + "." + b64u(sig) }) });
  const j = await r.json();
  if (!j.access_token) throw new Error("play_auth");
  playTok = { t: j.access_token, exp: Date.now() + (Number(j.expires_in) || 3000) * 1000 };
  return playTok.t;
}
async function playCheck(productId: string, token: string) {
  const at = await playToken();
  let base = "", p: any = null;
  for (const pkg of PLAY_PKGS()) {
    base = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${pkg}/purchases/products/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(token)}`;
    const r = await fetch(base, { headers: { Authorization: "Bearer " + at } });
    if (r.ok) { p = await r.json(); break; }
  }
  if (!p) return null;
  if (Number(p.purchaseState) !== 0) return null; // 0 = purchased (1 cancelled, 2 pending)
  if (Number(p.acknowledgementState) === 0) {
    await fetch(base + ":acknowledge", { method: "POST", headers: { Authorization: "Bearer " + at, "Content-Type": "application/json" }, body: "{}" }).catch(() => {});
  }
  return p;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const db = admin();
  const ct = req.headers.get("content-type") || "";

  // toyyibPay server callback (form post).
  if (!ct.includes("application/json")) {
    const f = await req.formData().catch(() => null);
    if (!f) return new Response("bad", { status: 400 });
    const status = String(f.get("status") || ""), orderId = String(f.get("order_id") || ""), refno = String(f.get("refno") || "");
    const hash = String(f.get("hash") || "");
    const ok = hash && (await md5(SECRET() + status + orderId + refno + "ok")) === hash.toLowerCase();
    if (!ok) { console.error("callback hash mismatch", orderId); return new Response("hash", { status: 400 }); }
    if (status === "1") await settle(db, orderId); // re-checked against getBillTransactions
    else if (status === "3") await db.from("travel_orders").update({ status: "failed" }).eq("id", orderId).eq("status", "pending");
    return new Response("OK");
  }

  const body = await req.json().catch(() => ({}));
  const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: u } = await db.auth.getUser(jwt);
  const user = u?.user;
  if (!user) return json({ error: "login_required" }, 401);

  if (body.action === "me") {
    const { data: p } = await db.from("travel_profiles").select("pass_until, photo_credits").eq("user_id", user.id).maybeSingle();
    return json({ pass_until: p?.pass_until || null, photo_credits: p?.photo_credits || 0 });
  }

  if (body.action === "status") {
    const { data: o } = await db.from("travel_orders").select("id").eq("user_id", user.id).eq("bill_code", String(body.billcode || "")).maybeSingle();
    if (!o) return json({ status: "unknown" });
    return json(await settle(db, o.id));
  }


  if (body.action === "play") {
    const productId = String(body.productId || ""), token = String(body.purchaseToken || "");
    const product = PLAY_SKU[productId];
    if (!product || !token || token.length > 1000) return json({ error: "bad_purchase" }, 400);
    let p: any = null;
    try { p = await playCheck(productId, token); } catch (e) { return json({ error: String((e as Error).message || "play") }, 503); }
    if (!p) return json({ error: "not_paid" }, 402);
    const ref = "play:" + String(p.orderId || token.slice(0, 40));
    const { data: had } = await db.from("travel_orders").select("id, user_id, status").eq("bill_code", ref).maybeSingle();
    if (had) {
      if (had.user_id !== user.id) return json({ error: "used" }, 409);
      if (had.status !== "paid") await db.rpc("travel_fulfil", { p_order: had.id, p_refno: String(p.orderId || ""), p_channel: "google_play" });
      return json({ ok: true, product, again: true });
    }
    const { data: o, error } = await db.from("travel_orders")
      .insert({ user_id: user.id, product, amount: PRODUCTS[product].amount, bill_code: ref }).select().single();
    if (error) return json({ error: "db" }, 500);
    await db.rpc("travel_fulfil", { p_order: o.id, p_refno: String(p.orderId || ""), p_channel: "google_play" });
    return json({ ok: true, product });
  }

  if (body.action === "create") {
    const prod = PRODUCTS[body.product === "photo_pack" ? "photo_pack" : "pass"];
    const open = (await setting(db, "pay_open")) === "all";
    if (!open && !TESTERS.includes((user.email || "").toLowerCase())) return json({ error: "coming_soon" }, 403);
    if (!SECRET()) return json({ error: "not_configured" }, 503);
    const { data: o, error } = await db.from("travel_orders")
      .insert({ user_id: user.id, product: body.product === "photo_pack" ? "photo_pack" : "pass", amount: prod.amount })
      .select().single();
    if (error) return json({ error: "db" }, 500);
    const cat = await categoryCode(db);
    const r = await fetch(`${TP}/createBill`, {
      method: "POST",
      body: new URLSearchParams({
        userSecretKey: SECRET(), categoryCode: cat, billName: prod.name, billDescription: prod.desc,
        billPriceSetting: "1", billPayorInfo: "1", billAmount: String(Math.round(prod.amount * 100)),
        billTo: String(user.user_metadata?.full_name || user.user_metadata?.name || (user.email || "NBN user").split("@")[0]).slice(0, 60),
        billEmail: user.email || "", billPhone: /^0\d{8,10}$/.test(String(body.phone || "")) ? String(body.phone) : "",
        billReturnUrl: body.country === "MY" ? "https://ngambelini.com/travel/my/#paid" : body.country === "ID" ? "https://ngambelini.com/travel/id/#paid" : RETURN_URL, billCallbackUrl: FN_URL, billExternalReferenceNo: o.id,
        billPaymentChannel: "0", billExpiryDays: "1", enableDuitNowQR: "1", chargeDuitNowQR: "0",
      }),
    });
    const t = await r.text();
    let code = "";
    try { code = JSON.parse(t)?.[0]?.BillCode || ""; } catch (_) { /* error text */ }
    if (!code) { console.error("createBill", t.slice(0, 200)); return json({ error: "gateway", detail: t.slice(0, 80) }, 502); }
    await db.from("travel_orders").update({ bill_code: code }).eq("id", o.id);
    return json({ url: `https://toyyibpay.com/${code}`, billcode: code, amount: prod.amount });
  }

  return json({ error: "bad_action" }, 400);
});
