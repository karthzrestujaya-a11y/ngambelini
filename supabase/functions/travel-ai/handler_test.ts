// End-to-end test of the travel-ai handler with fake Supabase + fake Gemini (no network, no cost):
//   deno test -A supabase/functions/travel-ai/handler_test.ts
// Captures the Deno.serve handler, then fakes fetch for: Supabase auth + REST (in-memory tables), Gemini, places.json.
const SB = "http://sb.local";
Deno.env.set("SUPABASE_URL", SB); Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "service"); Deno.env.set("GEMINI_API_KEY", "x");

type Row = Record<string, any>;
const T: Record<string, Row[]> = { events: [], travel_plans: [], travel_usage: [], travel_profiles: [] };
let nextId = 1, geminiCalls = 0, geminiFail = false;
const USERS: Record<string, any> = { "member-token": { id: "11111111-1111-1111-1111-111111111111", email: "m@x.com" } };

function filt(url: URL) {
  const fs: ((r: Row) => boolean)[] = [];
  url.searchParams.forEach((v, k) => {
    if (["select", "order", "limit", "columns"].includes(k)) return;
    const [op, ...rest] = v.split("."); const val = rest.join(".");
    if (op === "eq") fs.push((r) => String(r[k]) === val);
    else if (op === "gte") fs.push((r) => String(r[k]) >= val);
    else if (op === "like") { const re = new RegExp("^" + val.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/[%*]/g, ".*") + "$"); fs.push((r) => re.test(String(r[k] ?? ""))); }
  });
  return (r: Row) => fs.every((f) => f(r));
}
const realFetch = globalThis.fetch;
globalThis.fetch = async (input: any, init?: any) => {
  const req = new Request(input, init); const url = new URL(req.url);
  if (url.hostname === "generativelanguage.googleapis.com") {
    geminiCalls++;
    if (geminiFail) return new Response("{}", { status: 500 });
    const plan = { title: "Hat Yai 2 hari", budget_note: "", days: [{ day: 1, title: "Hari 1", items: [{ time: "09:00", place_id: null, title: "Pasar", kind: "see", note: "", transport: "" }] }], tips: [] };
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(plan) }] } }] });
  }
  if (url.hostname === "ngambelini.com") return Response.json([{ id: "p1", name: "Masjid", town: "Hat Yai", category: "mosque" }]);
  if (url.origin === SB) {
    if (url.pathname === "/auth/v1/user") {
      const tok = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      return USERS[tok] ? Response.json(USERS[tok]) : Response.json({ code: 401, msg: "invalid JWT" }, { status: 401 });
    }
    const m = url.pathname.match(/^\/rest\/v1\/(\w+)/); if (!m) return new Response("?", { status: 404 });
    const tbl = (T[m[1]] ||= []); const f = filt(url); const one = (req.headers.get("accept") || "").includes("vnd.pgrst.object");
    if (req.method === "HEAD" || req.method === "GET") {
      const rows = tbl.filter(f);
      const h = { "content-range": `0-${Math.max(0, rows.length - 1)}/${rows.length}`, "content-type": "application/json" };
      if (req.method === "HEAD") return new Response(null, { status: 200, headers: h });
      if (one) return rows.length ? new Response(JSON.stringify(rows[0]), { headers: h }) : Response.json({ code: "PGRST116" }, { status: 406 });
      return new Response(JSON.stringify(rows), { headers: h });
    }
    if (req.method === "POST") {
      const b = await req.json(); const arr = (Array.isArray(b) ? b : [b]).map((r: Row) => ({ id: nextId++, at: new Date().toISOString(), created_at: new Date().toISOString(), ...r }));
      tbl.push(...arr); return new Response(JSON.stringify(one ? arr[0] : arr), { status: 201, headers: { "content-type": "application/json" } });
    }
    if (req.method === "DELETE") { T[m[1]] = tbl.filter((r) => !f(r)); return new Response(null, { status: 204 }); }
  }
  return realFetch(input, init);
};
let handler: (r: Request) => Promise<Response> = null as any;
(Deno as any).serve = (h: any) => { handler = h; return {} as any; };
await import("./index.ts");

const call = (body: Row, token = "sb_publishable_x", ip = "1.1.1.1") => handler(new Request("http://fn/travel-ai", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + token, "x-forwarded-for": ip }, body: JSON.stringify(body) }));
function ok(c: unknown, m: string) { if (!c) throw new Error(m); }

Deno.test("visitor without account gets ONE free plan, logged as plan_free with the ad source", async () => {
  const r = await call({ action: "plan", town: "Hat Yai", days: 2, lang: "zh", device: "dev-aaaa-1111", sid: "sid12345abc", src: "ai_tiktok" });
  const j = await r.json(); ok(r.status === 200, "status " + r.status + JSON.stringify(j)); ok(j.anon && j.plan.anon && j.plan.days.length === 1, "plan");
  const ev = T.events.filter((e) => e.ev === "plan_free"); ok(ev.length === 1 && ev[0].src === "ai_tiktok" && ev[0].sid === "sid12345abc", JSON.stringify(ev));
  ok(!/dev-aaaa|1\.1\.1\.1/.test(ev[0].detail), "raw device / IP must not be stored");
  ok(T.travel_plans.length === 0 && T.travel_usage.length === 0, "nothing saved for visitors");
});
Deno.test("same device again is asked to sign up (no AI call)", async () => {
  const before = geminiCalls;
  const r = await call({ action: "plan", town: "Hat Yai", days: 2, device: "dev-aaaa-1111", sid: "sid12345abc" }, "sb_publishable_x", "9.9.9.9");
  const j = await r.json(); ok(r.status === 401 && j.reason === "free_used", JSON.stringify(j)); ok(geminiCalls === before, "no AI call");
});
Deno.test("more than 3 days or an edit needs an account", async () => {
  ok((await (await call({ action: "plan", days: 5, device: "dev-bbbb-2222" })).json()).reason === "days", "days");
  ok((await call({ action: "plan", days: 2, device: "dev-bbbb-2222", plan_id: "x" })).status === 401, "edit");
  ok((await call({ action: "plan", days: 2 })).status === 401, "no device");
  ok((await call({ action: "scan" })).status === 401, "other AI tools still need login");
});
Deno.test("shared IP: 3 different phones ok, 4th refused", async () => {
  for (const d of ["dev-c1-xxxxx", "dev-c2-xxxxx", "dev-c3-xxxxx"]) ok((await call({ action: "plan", days: 1, device: d }, "sb_publishable_x", "2.2.2.2")).status === 200, d);
  const j = await (await call({ action: "plan", days: 1, device: "dev-c4-xxxxx" }, "sb_publishable_x", "2.2.2.2")).json(); ok(j.reason === "free_used", JSON.stringify(j));
});
Deno.test("AI failure releases the free plan so the visitor can retry", async () => {
  geminiFail = true; const n = T.events.length;
  const r = await call({ action: "plan", days: 1, device: "dev-dddd-4444" }, "sb_publishable_x", "3.3.3.3"); geminiFail = false;
  ok(r.status === 503, "503"); ok(T.events.length === n, "reservation removed");
  ok((await call({ action: "plan", days: 1, device: "dev-dddd-4444" }, "sb_publishable_x", "3.3.3.3")).status === 200, "retry works");
});
Deno.test("member plan is logged as plan_signed; free plan can be saved to the new account", async () => {
  const r = await call({ action: "plan", town: "Hat Yai", days: 2, sid: "sidmember1", src: "ai_meta" }, "member-token");
  const j = await r.json(); ok(r.status === 200 && j.plan.id, JSON.stringify(j));
  const ev = T.events.filter((e) => e.ev === "plan_signed"); ok(ev.length === 1 && ev[0].src === "ai_meta" && ev[0].user_id, JSON.stringify(ev));
  const s = await call({ action: "save_plan", plan: { title: "t", days: [{ day: 1, items: [] }], anon: true, id: "free-1" } }, "member-token");
  const sj = await s.json(); ok(s.status === 200 && sj.plan.id && !sj.plan.anon && sj.plan.saved_from_free, JSON.stringify(sj));
  ok(T.travel_usage.length === 1, "saving the free plan does not use the member's own free plan");
  ok((await call({ action: "save_plan", plan: { title: "bad" } }, "member-token")).status === 400, "bad plan refused");
});
