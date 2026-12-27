// Early-bird helpers (8 Dec 2026). Pure logic, injectable for tests.
export type Rpc = (fn: string, args: Record<string, unknown>) => Promise<{ data: any; error: any }>;
export const SUB_PLANS = ["lite", "starter", "pro"];

// Called only after credit() returned true (first time this Stripe object was credited).
export async function claimEarlyBird(rpc: Rpc, uid: string, ref: string, plan: string, priceId: string | null, currency: string) {
  if (!SUB_PLANS.includes(plan)) return { claimed: false, reason: "not_subscription" };
  const { data, error } = await rpc("kk_claim_early_bird", { p_uid: uid, p_ref: ref, p_plan: plan, p_price: priceId, p_currency: currency });
  if (error) return { claimed: false, reason: "error", error: String(error.message || error) };
  return data as { claimed: boolean; slot?: number; reason: string };
}

// Future price changes: run this per active subscription before moving it to a new price.
// Locked early-bird customers keep their original price until price_lock_until.
export function shouldMovePrice(lockedUntil: string | null, now = new Date()) {
  return !(lockedUntil && new Date(lockedUntil) > now);
}
