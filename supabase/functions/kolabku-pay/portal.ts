// 27 Dec 2026: "Manage plan" for card payers (website / iPhone). Finds the seller's Stripe customer from their
// subscriptions (checkout puts metadata.uid on every subscription) and opens a Stripe billing-portal session
// where they can cancel or change their card. Android (Google Play) payers cancel in Google Play instead.
// Needs a saved billing-portal configuration in the Stripe dashboard (Settings > Billing > Customer portal).
export type StripeFn = (path: string, body?: Record<string, unknown>) => Promise<any>;
const LIVE = ["active", "trialing", "past_due", "unpaid"];

export async function portalCustomer(stripe: StripeFn, uid: string): Promise<string | null> {
  if (!/^[0-9a-f-]{8,64}$/i.test(uid)) return null;
  const q = encodeURIComponent(`metadata['uid']:'${uid}'`);
  const r = await stripe(`subscriptions/search?query=${q}&limit=20`);
  const subs: any[] = (r && r.data) || [];
  if (!subs.length) return null;
  subs.sort((a, b) => (LIVE.includes(b.status) ? 1 : 0) - (LIVE.includes(a.status) ? 1 : 0) || (b.created || 0) - (a.created || 0));
  const c = subs[0].customer;
  return typeof c === "string" ? c : (c && c.id) || null;
}

export async function portalUrl(stripe: StripeFn, uid: string, returnUrl: string): Promise<string | null> {
  const customer = await portalCustomer(stripe, uid);
  if (!customer) return null;
  const s = await stripe("billing_portal/sessions", { customer, return_url: returnUrl });
  return s.url || null;
}
