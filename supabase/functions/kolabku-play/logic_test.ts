// deno test supabase/functions/kolabku-play/logic_test.ts (offline: Supabase and Google are mocked)
import { decodeRtdn, handleRtdn, PRODUCTS, creditOnce } from "./logic.ts";
const eq = (a: unknown, b: unknown) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(JSON.stringify(a) + " !== " + JSON.stringify(b)); };
const PKG = "com.restujaaya.kolabku";

// tiny in-memory stand-in for the supabase client (only the calls logic.ts makes)
function fakeSb() {
  const t: Record<string, any[]> = { kk_payments: [], kk_credits: [], kk_play_tokens: [] };
  const sb = {
    t,
    from(name: string) {
      const rows = t[name]; let f: [string, any] | null = null;
      const q: any = {
        insert(r: any) { if (name === "kk_payments" && rows.some((x) => x.ref === r.ref)) return Promise.resolve({ error: { code: "23505" } }); rows.push({ video_credits: 1, dub_credits: 3, photo_credits: 0, lipsync_credits: 0, ...r }); return Promise.resolve({ error: null }); },
        upsert(r: any) { const i = rows.findIndex((x) => x.purchase_token === r.purchase_token); if (i >= 0) rows[i] = { ...rows[i], ...r }; else rows.push(r); return Promise.resolve({ error: null }); },
        select() { return q; },
        update(v: any) { return { eq(k: string, val: any) { rows.filter((x) => x[k] === val).forEach((x) => Object.assign(x, v)); return Promise.resolve({ error: null }); } }; },
        eq(k: string, v: any) { f = [k, v]; return q; },
        maybeSingle() { return Promise.resolve({ data: rows.find((x) => f && x[f[0]] === f[1]) || null }); },
      };
      return q;
    },
  };
  return sb;
}
const push = (n: any) => ({ message: { data: btoa(JSON.stringify(n)), messageId: "1" }, subscription: "projects/x/subscriptions/y" });
const note = (type: number, token = "tok1", sub = "kk_pro_monthly", pkg = PKG) => push({ version: "1.0", packageName: pkg, eventTimeMillis: "1", subscriptionNotification: { version: "1.0", notificationType: type, purchaseToken: token, subscriptionId: sub } });
const active = (order: string, product = "kk_pro_monthly", extra: any = {}) => async () => ({ subscriptionState: "SUBSCRIPTION_STATE_ACTIVE", latestOrderId: order, lineItems: [{ productId: product }], ...extra });

Deno.test("decode RTDN; test notification and one-time products are ignored", () => {
  eq(decodeRtdn(note(2)), { token: "tok1", productId: "kk_pro_monthly", type: 2, pkg: PKG });
  eq(decodeRtdn(push({ packageName: PKG, testNotification: { version: "1.0" } })), null);
  eq(decodeRtdn(push({ packageName: PKG, oneTimeProductNotification: { purchaseToken: "x" } })), null);
  eq(decodeRtdn({ message: { data: "@@not base64" } }), null);
});

Deno.test("Pro on Play gives 12 premium dubs", () => eq(PRODUCTS.kk_pro_monthly.add.lipsync_credits, 12));

Deno.test("monthly renewal adds the plan credits once per order", async () => {
  const sb = fakeSb();
  sb.t.kk_play_tokens.push({ purchase_token: "tok1", user_id: "u1", product_id: "kk_pro_monthly" });
  // first month was credited by the app's verify call with the same ref scheme
  await creditOnce(sb, "u1", "pro", PRODUCTS.kk_pro_monthly.add, "play:GPA.1");
  eq(sb.t.kk_credits[0].dub_credits, 103);
  // the PURCHASED notification for the same order adds nothing
  eq((await handleRtdn(note(4), { sb, pkg: PKG, getSub: active("GPA.1") })).credited, false);
  // month 2 renewal
  const r = await handleRtdn(note(2), { sb, pkg: PKG, getSub: active("GPA.1..0") });
  eq([r.done, r.credited, r.plan], [true, true, "pro"]);
  const c = sb.t.kk_credits[0];
  eq([c.video_credits, c.dub_credits, c.photo_credits, c.lipsync_credits], [1 + 10, 3 + 200, 30, 24]);
  // Pub/Sub retries the same message: no double credit
  eq((await handleRtdn(note(2), { sb, pkg: PKG, getSub: active("GPA.1..0") })).credited, false);
  eq(sb.t.kk_payments.length, 2);
});

Deno.test("cancel / hold / expire / not active / other package / unknown user add nothing", async () => {
  const sb = fakeSb(); sb.t.kk_play_tokens.push({ purchase_token: "tok1", user_id: "u1", product_id: "kk_lite_monthly" });
  for (const type of [3, 5, 6, 10, 12, 13]) eq((await handleRtdn(note(type, "tok1", "kk_lite_monthly"), { sb, pkg: PKG, getSub: active("GPA.9", "kk_lite_monthly") })).done, false);
  eq((await handleRtdn(note(2, "tok1", "kk_lite_monthly"), { sb, pkg: PKG, getSub: async () => ({ subscriptionState: "SUBSCRIPTION_STATE_EXPIRED", latestOrderId: "GPA.9" }) })).why, "not_active");
  eq((await handleRtdn(note(2, "tok1", "kk_lite_monthly", "com.other.app"), { sb, pkg: PKG, getSub: active("GPA.9", "kk_lite_monthly") })).why, "other_package");
  eq((await handleRtdn(note(2, "nobody"), { sb, pkg: PKG, getSub: active("GPA.8") })).why, "unknown_user");
  eq(sb.t.kk_payments.length, 0);
});

Deno.test("upgrade: new token linked to the old one finds the user and credits the new plan", async () => {
  const sb = fakeSb(); sb.t.kk_play_tokens.push({ purchase_token: "old", user_id: "u7", product_id: "kk_lite_monthly" });
  const r = await handleRtdn(note(4, "new", "kk_starter_monthly"), { sb, pkg: PKG, getSub: active("GPA.5", "kk_starter_monthly", { linkedPurchaseToken: "old" }) });
  eq([r.done, r.credited, r.plan, r.uid], [true, true, "starter", "u7"]);
  eq(sb.t.kk_play_tokens.find((x: any) => x.purchase_token === "new")?.user_id, "u7");
  eq(sb.t.kk_credits[0].dub_credits, 33);
});
