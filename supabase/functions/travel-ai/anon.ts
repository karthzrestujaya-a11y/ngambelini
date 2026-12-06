// NBN Travel: limits for the ONE free AI trip plan that visitors may make without an account (6 Dec 2026).
// Pure helpers, kept apart from index.ts so they can be unit-tested (anon_test.ts).
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
export const ANON = { on: true, max_days: 3, per_device: 1, per_ip: 3, per_day: 300, per_min: 10 };
export async function sha(s: string) {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("nbn-anon:" + s)));
  return Array.from(d.slice(0, 8)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
export const cleanTag = (s: unknown, n: number) => String(s ?? "").replace(/[^\w.:-]/g, "").slice(0, n);
export function clientIp(req: Request) {
  return (req.headers.get("cf-connecting-ip") || (req.headers.get("x-forwarded-for") || "").split(",")[0] || req.headers.get("x-real-ip") || "").trim();
}
// Counts recent free plans. Exported for the unit test (db is a tiny query-builder interface).
export async function anonCheck(db: any, dev: string, ip: string) {
  const since = ago(864e5);
  const base = () => db.from("events").select("id", { count: "exact", head: true }).eq("ev", "plan_free").gte("at", since);
  const [a, b, c, d] = await Promise.all([
    base().like("detail", `%dev:${dev}%`),
    ip ? base().like("detail", `%ip:${ip}%`) : Promise.resolve({ count: 0 }),
    base(),
    db.from("events").select("id", { count: "exact", head: true }).eq("ev", "plan_free").gte("at", ago(60e3)),
  ]);
  if ((a.count || 0) >= ANON.per_device) return "device";
  if ((b.count || 0) >= ANON.per_ip) return "ip";
  if ((c.count || 0) >= ANON.per_day || (d.count || 0) >= ANON.per_min) return "busy";
  return "";
}
