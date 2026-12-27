// KolabKu Google Play billing logic (pure parts, tested in logic_test.ts). 27 Dec 2026.
// Monthly renewals: Google sends a Real-time Developer Notification (RTDN) through Pub/Sub to this function.
// We trust only the purchase token from it: the subscription is fetched back from the Google Play Developer API,
// the user is found from our own kk_play_tokens table (saved when the app first verified the purchase),
// and credits are added once per Google order id (kk_payments.ref "play:<orderId>", the same ref the app path uses).

export type Add = { video_credits: number; dub_credits: number; photo_credits: number; lipsync_credits?: number };
// Play product IDs -> credits (same amounts as kolabku-pay). 27 Dec 2026: Pro gets 12 premium (ElevenLabs) dubs a month.
export const PRODUCTS: Record<string, { plan: string; sub: boolean; add: Add }> = {
  kk_lite_monthly: { plan: "lite", sub: true, add: { video_credits: 0, dub_credits: 20, photo_credits: 0 } },
  kk_starter_monthly: { plan: "starter", sub: true, add: { video_credits: 2, dub_credits: 30, photo_credits: 5 } },
  kk_pro_monthly: { plan: "pro", sub: true, add: { video_credits: 5, dub_credits: 100, photo_credits: 15, lipsync_credits: 12 } },
  kk_extra_video: { plan: "extra", sub: false, add: { video_credits: 1, dub_credits: 0, photo_credits: 0 } },
};

// SubscriptionNotification types that mean "money came in for a new period":
// 1 RECOVERED (from account hold), 2 RENEWED, 4 PURCHASED, 7 RESTARTED. Others (cancel, hold, expire...) add nothing.
export const PAID_TYPES = [1, 2, 4, 7];

/** Pub/Sub push body -> the parts we need, or null (test notifications, one-time products, junk). */
export function decodeRtdn(body: any): { token: string; productId: string; type: number; pkg: string } | null {
  try {
    const data = body?.message?.data; if (typeof data !== "string") return null;
    const n = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(data), (c) => c.charCodeAt(0))));
    const s = n?.subscriptionNotification; if (!s || typeof s.purchaseToken !== "string") return null;
    return { token: s.purchaseToken, productId: String(s.subscriptionId || ""), type: Number(s.notificationType), pkg: String(n.packageName || "") };
  } catch { return null; }
}

/** subscriptionsv2 response -> paid & active? */
export const subActive = (g: any) => g?.subscriptionState === "SUBSCRIPTION_STATE_ACTIVE" || g?.subscriptionState === "SUBSCRIPTION_STATE_IN_GRACE_PERIOD";
/** product id of a subscriptionsv2 response (first line item). */
export const subProduct = (g: any): string => String(g?.lineItems?.[0]?.productId || "");
export const orderRef = (g: any, token: string) => "play:" + (g?.latestOrderId || g?.orderId || token.slice(0, 60));

/** Add credits once per ref (kk_payments.ref is unique). Returns true when credits were added now. */
export async function creditOnce(sb: any, uid: string, plan: string, add: Add, ref: string): Promise<boolean> {
  const { error } = await sb.from("kk_payments").insert({ ref, user_id: uid, plan, amount: 0, currency: "play" });
  if (error) return false; // already credited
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

/** Remember which user owns a subscription token (needed for renewals: RTDN has no user id). Never throws. */
export async function rememberToken(sb: any, uid: string, token: string, productId: string) {
  try { await sb.from("kk_play_tokens").upsert({ purchase_token: token, user_id: uid, product_id: productId, updated_at: new Date().toISOString() }, { onConflict: "purchase_token" }); } catch (_) { /* table missing -> renewals only credit when the app is opened */ }
}
async function ownerOf(sb: any, token: string): Promise<string | null> {
  try { const { data } = await sb.from("kk_play_tokens").select("user_id").eq("purchase_token", token).maybeSingle(); return data?.user_id || null; } catch (_) { return null; }
}

/** Handle one RTDN. getSub(token) fetches subscriptionsv2 from Google. */
export async function handleRtdn(body: any, deps: { sb: any; pkg: string; getSub: (token: string) => Promise<any> }) {
  const n = decodeRtdn(body);
  if (!n) return { done: false, why: "not_a_subscription_notification" };
  if (n.pkg && n.pkg !== deps.pkg) return { done: false, why: "other_package" };
  if (!PAID_TYPES.includes(n.type)) return { done: false, why: "type_" + n.type };
  const g = await deps.getSub(n.token);
  if (!subActive(g)) return { done: false, why: "not_active" };
  const productId = subProduct(g) || n.productId, p = PRODUCTS[productId];
  if (!p || !p.sub) return { done: false, why: "unknown_product" };
  // upgrade/downgrade/resubscribe gives a new token linked to the old one
  let uid = await ownerOf(deps.sb, n.token);
  if (!uid && g.linkedPurchaseToken) { uid = await ownerOf(deps.sb, g.linkedPurchaseToken); if (uid) await rememberToken(deps.sb, uid, n.token, productId); }
  if (!uid) return { done: false, why: "unknown_user" }; // first purchase not verified by the app yet: the app's verify call credits it
  const credited = await creditOnce(deps.sb, uid, p.plan, p.add, orderRef(g, n.token));
  return { done: true, credited, plan: p.plan, uid };
}
