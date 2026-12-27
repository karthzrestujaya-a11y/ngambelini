// KolabKu Google Play Billing verify (25 Dec 2026). Monthly renewals through Google RTDN added 27 Dec 2026.
// The Android app (TWA com.restujaaya.kolabku) buys through Google Play (Digital Goods API).
// The page sends the purchase token here; we check it with the Google Play Developer API,
// acknowledge it, and add credits once per order (kk_payments.ref unique), same amounts as kolabku-pay.
// Renewals: Google Pub/Sub pushes a notification here (body has "message"); see logic.ts handleRtdn.
// Needs secret PLAY_SA_JSON = Google Cloud service-account JSON with access to the Play Console app.
// Needs table kk_play_tokens (sql.sql). Deploy with "Verify JWT" OFF: Pub/Sub has no Supabase token
// (user calls are checked in code with auth.getUser, like kolabku-pay).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { PRODUCTS, subActive, orderRef, creditOnce, rememberToken, handleRtdn } from "./logic.ts";
export { PRODUCTS };

const PKG = "com.restujaaya.kolabku";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type" };
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

const admin = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

function b64url(b: ArrayBuffer | string) {
  const s = typeof b === "string" ? btoa(b) : btoa(String.fromCharCode(...new Uint8Array(b)));
  return s.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function googleToken(): Promise<string> {
  const sa = JSON.parse(Deno.env.get("PLAY_SA_JSON")!);
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const body = b64url(JSON.stringify({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/androidpublisher", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, "").replace(/\s/g, "");
  const key = await crypto.subtle.importKey("pkcs8", Uint8Array.from(atob(pem), (c) => c.charCodeAt(0)), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(head + "." + body));
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=" + head + "." + body + "." + b64url(sig) });
  return (await r.json()).access_token;
}
const BASE = "https://androidpublisher.googleapis.com/androidpublisher/v3/applications/" + PKG + "/purchases/";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (!Deno.env.get("PLAY_SA_JSON")) return json({ ok: false, error: "Play billing not set up yet." }, 503);
  try {
    const b = await req.json().catch(() => ({}));
    // Google RTDN (Pub/Sub push). Always answer 200 so Pub/Sub does not retry forever; errors go to the log.
    if (b && b.message && typeof b.message === "object") {
      try {
        const tok = await googleToken();
        const r = await handleRtdn(b, { sb: admin(), pkg: PKG, getSub: async (t) => (await fetch(BASE + "subscriptionsv2/tokens/" + t, { headers: { Authorization: "Bearer " + tok } })).json() });
        console.log("[kolabku-play] rtdn", JSON.stringify({ ...r, uid: undefined }));
      } catch (e) { console.error("[kolabku-play] rtdn", String(e)); }
      return json({ received: true });
    }
    const { productId, purchaseToken } = b;
    const p = PRODUCTS[productId]; if (!p || !purchaseToken) return json({ ok: false, error: "bad request" }, 400);
    const sb = admin();
    const jwt = (req.headers.get("authorization") || "").replace("Bearer ", "");
    const { data: u } = await sb.auth.getUser(jwt); const uid = u?.user?.id; if (!uid) return json({ ok: false, error: "login" }, 401);
    const tok = await googleToken();
    const url = BASE + (p.sub ? "subscriptionsv2/tokens/" + purchaseToken : "products/" + productId + "/tokens/" + purchaseToken);
    const g = await (await fetch(url, { headers: { Authorization: "Bearer " + tok } })).json();
    const ok = p.sub ? subActive(g) : g.purchaseState === 0;
    if (!ok) return json({ ok: false, error: "not paid" }, 402);
    if (p.sub) await rememberToken(sb, uid, purchaseToken, productId); // so monthly renewals (RTDN) find this user
    const credited = await creditOnce(sb, uid, p.plan, p.add, orderRef(g, purchaseToken));
    // acknowledge (else Google refunds after 3 days); consumables also need consume on the client
    const ack = p.sub ? BASE + "subscriptions/" + productId + "/tokens/" + purchaseToken + ":acknowledge" : BASE + "products/" + productId + "/tokens/" + purchaseToken + ":acknowledge";
    await fetch(ack, { method: "POST", headers: { Authorization: "Bearer " + tok, "Content-Type": "application/json" }, body: "{}" });
    return json({ ok: true, credited, plan: p.plan });
  } catch (e) { return json({ ok: false, error: String(e) }, 500); }
});
