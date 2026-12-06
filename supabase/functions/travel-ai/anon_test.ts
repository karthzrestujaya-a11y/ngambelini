// Unit tests for the free-plan limits:  deno test supabase/functions/travel-ai/anon_test.ts
import { ANON, anonCheck, cleanTag, clientIp, sha } from "./anon.ts";

function assertEq(a: unknown, b: unknown, msg = "") { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg} expected ${JSON.stringify(b)} got ${JSON.stringify(a)}`); }

// Fake events table: rows {ev, at, detail}. Supports the query chain anonCheck uses.
function fakeDb(rows: { ev: string; at: string; detail: string }[]) {
  return {
    from: (_t: string) => ({
      select: () => {
        const f: ((r: any) => boolean)[] = [];
        const q: any = {
          eq: (k: string, v: string) => (f.push((r) => r[k] === v), q),
          gte: (k: string, v: string) => (f.push((r) => r[k] >= v), q),
          like: (k: string, pat: string) => { const re = new RegExp("^" + pat.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*") + "$"); f.push((r) => re.test(r[k])); return q; },
          then: (res: any) => res({ count: rows.filter((r) => f.every((g) => g(r))).length }),
        };
        return q;
      },
    }),
  };
}
const now = (agoMs = 0) => new Date(Date.now() - agoMs).toISOString();

Deno.test("new device and IP may make a free plan", async () => {
  assertEq(await anonCheck(fakeDb([]), "aaaa", "bbbb"), "");
});
Deno.test("same device within 24h is refused", async () => {
  const db = fakeDb([{ ev: "plan_free", at: now(3600e3), detail: "travel:TH dev:aaaa ip:cccc" }]);
  assertEq(await anonCheck(db, "aaaa", "bbbb"), "device");
});
Deno.test("same device after 24h is allowed again", async () => {
  const db = fakeDb([{ ev: "plan_free", at: now(25 * 3600e3), detail: "travel:TH dev:aaaa ip:bbbb" }]);
  assertEq(await anonCheck(db, "aaaa", "bbbb"), "");
});
Deno.test("shared IP allows up to per_ip plans, then refuses", async () => {
  const rows = Array.from({ length: ANON.per_ip - 1 }, (_, i) => ({ ev: "plan_free", at: now(7200e3), detail: `travel:MY dev:d${i} ip:bbbb` }));
  assertEq(await anonCheck(fakeDb(rows), "new1", "bbbb"), "");
  rows.push({ ev: "plan_free", at: now(7200e3), detail: "travel:MY dev:zz ip:bbbb" });
  assertEq(await anonCheck(fakeDb(rows), "new1", "bbbb"), "ip");
});
Deno.test("daily cost cap and per-minute burst cap", async () => {
  const day = Array.from({ length: ANON.per_day }, (_, i) => ({ ev: "plan_free", at: now(7200e3), detail: `travel:TH dev:d${i} ip:i${i}` }));
  assertEq(await anonCheck(fakeDb(day), "new", "new"), "busy");
  const burst = Array.from({ length: ANON.per_min }, (_, i) => ({ ev: "plan_free", at: now(5e3), detail: `travel:TH dev:d${i} ip:i${i}` }));
  assertEq(await anonCheck(fakeDb(burst), "new", "new"), "busy");
});
Deno.test("other events never count", async () => {
  const db = fakeDb([{ ev: "plan_signed", at: now(60e3), detail: "travel:TH dev:aaaa" }, { ev: "visit", at: now(60e3), detail: "dev:aaaa" }]);
  assertEq(await anonCheck(db, "aaaa", ""), "");
});
Deno.test("hashes are stable, short and not the raw value", async () => {
  const a = await sha("d:abc12345"); assertEq(a, await sha("d:abc12345")); assertEq(a.length, 16); assertEq(a.includes("abc"), false);
});
Deno.test("cleanTag keeps only safe id characters (LIKE patterns use hex hashes only)", () => {
  assertEq(cleanTag("ab%c_d'e;f", 40), "abc_def"); assertEq(cleanTag("x".repeat(99), 10).length, 10);
});
Deno.test("client IP from proxy headers", () => {
  assertEq(clientIp(new Request("http://x", { headers: { "x-forwarded-for": "1.2.3.4, 10.0.0.1" } })), "1.2.3.4");
  assertEq(clientIp(new Request("http://x", { headers: { "cf-connecting-ip": "5.6.7.8" } })), "5.6.7.8");
  assertEq(clientIp(new Request("http://x")), "");
});
