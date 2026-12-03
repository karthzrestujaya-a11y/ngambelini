// NBN Travel Thailand: toyyibPay checkout for the 7-day Trip Pass and the 10-photo pack.
// Secret needed: TOYYIBPAY_SECRET_KEY (Supabase > Edge Functions > Secrets).
// Prices already include the RM1 toyyibPay fee (agreed 30 Nov 2026), so fees are charged to the bill owner.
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
