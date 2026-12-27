// 27 Dec 2026 (owner): International (English) = the 11 extra landing-page countries pay in US dollars,
// same price for all of them. Stripe smallest unit (cents). Monthly for the plans, one-off for Extra AI Video.
// Sent as Checkout price_data on the existing product, so no Stripe price needs creating or changing,
// and MY/ID/PH/TH/VN/BR/IN prices are untouched. Stripe renews a price_data subscription at the same amount.
export const USD = { lite: 293, starter: 491, pro: 1193, extra: 392 } as const; // US$2.93 / 4.91 / 11.93 / 3.92
// "EN" is what the app stores for International (English); "INTL" is what pay.js sends; the 11 codes come from older links.
export const USD_COUNTRIES: Record<string, string> = Object.fromEntries(
  ["EN", "INTL", "SG", "SA", "AE", "MX", "CO", "TR", "EG", "NG", "TW", "BD", "LK"].map((c) => [c, "usd"]),
);
export function usdLineItem(plan: string, productId: string) {
  const amt = (USD as Record<string, number>)[plan];
  if (!amt) throw new Error("No US dollar price for " + plan);
  const price_data: Record<string, unknown> = { currency: "usd", unit_amount: amt, product: productId };
  if (plan !== "extra") price_data.recurring = { interval: "month" };
  return { price_data, quantity: 1 };
}
