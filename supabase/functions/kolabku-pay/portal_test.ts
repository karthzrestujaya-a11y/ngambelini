import { assertEquals } from "jsr:@std/assert@1";
import { portalCustomer, portalUrl } from "./portal.ts";

const fake = (subs: any[], calls: any[] = []) => async (path: string, body?: Record<string, unknown>) => {
  calls.push([path, body]);
  if (path.startsWith("subscriptions/search")) return { data: subs };
  if (path === "billing_portal/sessions") return { url: "https://billing.stripe.com/p/session/x" };
  throw new Error("unexpected " + path);
};
const U = "0b9a2c1e-1111-2222-3333-444455556666";

Deno.test("no subscription -> null", async () => {
  assertEquals(await portalUrl(fake([]), U, "https://x/"), null);
});
Deno.test("prefers a live subscription over a newer cancelled one", async () => {
  const c = await portalCustomer(fake([{ status: "canceled", created: 20, customer: "cus_old" }, { status: "active", created: 10, customer: "cus_live" }]), U);
  assertEquals(c, "cus_live");
});
Deno.test("only cancelled subs -> newest customer (they can still see invoices)", async () => {
  assertEquals(await portalCustomer(fake([{ status: "canceled", created: 1, customer: "cus_a" }, { status: "canceled", created: 5, customer: { id: "cus_b" } }]), U), "cus_b");
});
Deno.test("creates a portal session with the return url", async () => {
  const calls: any[] = [];
  const url = await portalUrl(fake([{ status: "active", created: 1, customer: "cus_1" }], calls), U, "https://ngambelini.com/kolabku/app/");
  assertEquals(url, "https://billing.stripe.com/p/session/x");
  assertEquals(calls[1], ["billing_portal/sessions", { customer: "cus_1", return_url: "https://ngambelini.com/kolabku/app/" }]);
  assertEquals(decodeURIComponent(calls[0][0]).includes(`metadata['uid']:'${U}'`), true);
});
Deno.test("bad uid never reaches Stripe search", async () => {
  const calls: any[] = [];
  assertEquals(await portalCustomer(fake([], calls), "x' OR 1"), null);
  assertEquals(calls.length, 0);
});
