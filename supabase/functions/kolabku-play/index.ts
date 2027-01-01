// KolabKu Google Play Billing verify (25 Dec 2026).
// The Android app (TWA com.restujaaya.kolabku) buys through Google Play (Digital Goods API).
// The page sends the purchase token here; we check it with the Google Play Developer API,
// acknowledge it, and add credits once per order (kk_payments.ref unique), same amounts as kolabku-pay.
// Needs secret PLAY_SA_JSON = Google Cloud service-account JSON with access to the Play Console app.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const PKG = "com.restujaaya.kolabku";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type" };
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

// Play product IDs (create these in Play Console) -> credits
export const PRODUCTS: Record<string, { plan: string; sub: boolean; add: { video_credits: number; dub_credits: number; photo_credits: number } }> = {
  kk_clips50_monthly: { plan: "clips50", sub: true, add: { video_credits: 0, dub_credits: 0, photo_credits: 0 } }, // 1 Jan 2027: 50 clips a month, counted by the kolabku function
  // Lite, Starter and Pro are no longer shown in the app; kept so an old purchase is still credited.
  kk_lite_monthly: { plan: "lite", sub: true, add: { video_credits: 0, dub_credits: 20, photo_credits: 0 } },
  kk_starter_monthly: { plan: "starter", sub: true, add: { video_credits: 2, dub_credits: 30, photo_credits: 5 } },
  kk_pro_monthly: { plan: "pro", sub: true, add: { video_credits: 5, dub_credits: 100, photo_credits: 15 } },
  kk_extra_video: { plan: "extra", sub: false, add: { video_credits: 1, dub_credits: 0, photo_credits: 0 } },
};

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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (!Deno.env.get("PLAY_SA_JSON")) return json({ ok: false, error: "Play billing not set up yet." }, 503);
  try {
    const { productId, purchaseToken } = await req.json();
    const p = PRODUCTS[productId]; if (!p || !purchaseToken) return json({ ok: false, error: "bad request" }, 400);
    const sb = admin();
    const jwt = (req.headers.get("authorization") || "").replace("Bearer ", "");
    const { data: u } = await sb.auth.getUser(jwt); const uid = u?.user?.id; if (!uid) return json({ ok: false, error: "login" }, 401);
    const tok = await googleToken(), base = "https://androidpublisher.googleapis.com/androidpublisher/v3/applications/" + PKG + "/purchases/";
    const url = base + (p.sub ? "subscriptionsv2/tokens/" + purchaseToken : "products/" + productId + "/tokens/" + purchaseToken);
    const g = await (await fetch(url, { headers: { Authorization: "Bearer " + tok } })).json();
    const ok = p.sub ? (g.subscriptionState === "SUBSCRIPTION_STATE_ACTIVE" || g.subscriptionState === "SUBSCRIPTION_STATE_IN_GRACE_PERIOD") : g.purchaseState === 0;
    if (!ok) return json({ ok: false, error: "not paid" }, 402);
    const ref = "play:" + (g.latestOrderId || g.orderId || purchaseToken.slice(0, 60));
    const { error } = await sb.from("kk_payments").insert({ ref, user_id: uid, plan: p.plan, amount: 0, currency: "play" });
    let credited = false;
    if (!error) {
      let { data } = await sb.from("kk_credits").select("video_credits, dub_credits, photo_credits").eq("user_id", uid).maybeSingle();
      if (!data) { await sb.from("kk_credits").insert({ user_id: uid }); data = { video_credits: 1, dub_credits: 3, photo_credits: 0 }; }
      await sb.from("kk_credits").update({ video_credits: data.video_credits + p.add.video_credits, dub_credits: data.dub_credits + p.add.dub_credits, photo_credits: data.photo_credits + p.add.photo_credits, updated_at: new Date().toISOString() }).eq("user_id", uid);
      credited = true;
    }
    // acknowledge (else Google refunds after 3 days); consumables also need consume on the client
    const ack = p.sub ? base + "subscriptions/" + productId + "/tokens/" + purchaseToken + ":acknowledge" : base + "products/" + productId + "/tokens/" + purchaseToken + ":acknowledge";
    await fetch(ack, { method: "POST", headers: { Authorization: "Bearer " + tok, "Content-Type": "application/json" }, body: "{}" });
    return json({ ok: true, credited, plan: p.plan });
  } catch (e) { return json({ ok: false, error: String(e) }, 500); }
});
