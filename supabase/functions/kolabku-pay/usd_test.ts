// deno test supabase/functions/kolabku-pay/usd_test.ts (offline)
import { USD, USD_COUNTRIES, usdLineItem } from "./usd.ts";
import { form } from "./reprice.ts";
const eq = (a: unknown, b: unknown) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(JSON.stringify(a) + " !== " + JSON.stringify(b)); };
Deno.test("owner prices in cents", () => eq(USD, { lite: 293, starter: 491, pro: 1193, extra: 392 }));
Deno.test("all 11 countries + EN/INTL pay in usd, nothing else", () => {
  for (const c of ["SG", "SA", "AE", "MX", "CO", "TR", "EG", "NG", "TW", "BD", "LK", "EN", "INTL"]) eq(USD_COUNTRIES[c], "usd");
  for (const c of ["MY", "ID", "PH", "TH", "VN", "BR", "IN", "ta-IN"]) eq(USD_COUNTRIES[c], undefined);
});
Deno.test("plans are monthly, extra is one-off", () => {
  eq(usdLineItem("pro", "prod_X"), { price_data: { currency: "usd", unit_amount: 1193, product: "prod_X", recurring: { interval: "month" } }, quantity: 1 });
  eq(usdLineItem("extra", "prod_Y"), { price_data: { currency: "usd", unit_amount: 392, product: "prod_Y" }, quantity: 1 });
});
Deno.test("Stripe form body for the checkout line", () => {
  const body = form({ line_items: { 0: usdLineItem("lite", "prod_L") }, currency: "usd" }).join("&");
  eq(decodeURIComponent(body), "line_items[0][price_data][currency]=usd&line_items[0][price_data][unit_amount]=293&line_items[0][price_data][product]=prod_L&line_items[0][price_data][recurring][interval]=month&line_items[0][quantity]=1&currency=usd");
});
Deno.test("doc plan has no usd price", () => { let t = false; try { usdLineItem("doc", "p"); } catch { t = true; } eq(t, true); });
