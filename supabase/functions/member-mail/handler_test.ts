// Handler test with fake Supabase + fake Resend (no network):  deno test -A supabase/functions/member-mail/handler_test.ts
import { sign } from "./texts.ts";
const SB = "http://sb.local";
Deno.env.set("SUPABASE_URL", SB); Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "service"); Deno.env.set("RESEND_API_KEY", "re_test");
const KEY = "mailkey123";
const NEW = { id: "aaaaaaaa-0000-0000-0000-000000000001", email: "new@x.com", created_at: new Date().toISOString() };
const OLD = { id: "aaaaaaaa-0000-0000-0000-000000000002", email: "old@x.com", created_at: new Date(Date.now() - 30 * 864e5).toISOString() };
const rpc: { fn: string; args: any }[] = [], sent: any[] = []; let claimed = false;
globalThis.fetch = async (input: any, init?: any) => {
  const req = new Request(input, init); const u = new URL(req.url);
  if (u.hostname === "api.resend.com") { sent.push(await req.json()); return Response.json({ id: "re_1" }); }
  if (u.pathname === "/auth/v1/user") { const t = (req.headers.get("authorization") || "").slice(7); return t === "new" ? Response.json(NEW) : t === "old" ? Response.json(OLD) : Response.json({}, { status: 401 }); }
  if (u.pathname === "/rest/v1/travel_mail_config") return Response.json({ v: KEY });
  const m = u.pathname.match(/^\/rest\/v1\/rpc\/(\w+)/);
  if (m) {
    const args = await req.json(); rpc.push({ fn: m[1], args });
    if (m[1] === "member_mail_claim") { if (claimed) return Response.json(null); claimed = true; return Response.json({ log_id: 7, email: "new@x.com", lang: args.p_lang, country: args.p_country }); }
    if (m[1] === "member_mail_due") return Response.json([{ user_id: OLD.id, kind: "reminder" }]);
    return Response.json(null);
  }
  return new Response("?", { status: 404 });
};
let handler: (r: Request) => Promise<Response> = null as any;
(Deno as any).serve = (h: any) => { handler = h; return {} as any; };
await import("./index.ts");
const post = (body: any, h: Record<string, string> = {}) => handler(new Request("http://fn/member-mail", { method: "POST", headers: { "content-type": "application/json", ...h }, body: JSON.stringify(body) }));
function ok(c: unknown, m: string) { if (!c) throw new Error(m); }

Deno.test("welcome: new member's own token, page language used, sent once", async () => {
  const j = await (await post({ action: "welcome", lang: "ta", country: "MY" }, { authorization: "Bearer new" })).json();
  ok(j.result === "sent" && j.lang === "ta", JSON.stringify(j));
  ok(sent.length === 1 && sent[0].to[0] === "new@x.com" && sent[0].headers["List-Unsubscribe"].includes("action=unsub"), "email + one-click unsubscribe header");
  ok(rpc.some((r) => r.fn === "member_mail_done" && r.args.p_ok === true), "result recorded");
  const j2 = await (await post({ action: "welcome", lang: "ta" }, { authorization: "Bearer new" })).json();
  ok(j2.result === "skipped" && sent.length === 1, "second call sends nothing");
});
Deno.test("welcome refused without login, and not sent to old accounts", async () => {
  ok((await post({ action: "welcome" })).status === 401, "no token");
  ok((await (await post({ action: "welcome" }, { authorization: "Bearer old" })).json()).result === "not_new", "old account");
});
Deno.test("seen ping records the visit", async () => {
  await post({ action: "seen" }, { authorization: "Bearer old" });
  ok(rpc.some((r) => r.fn === "member_mail_seen" && r.args.p_user === OLD.id), "seen");
});
Deno.test("unsubscribe needs a valid signature; GET never acts", async () => {
  ok((await post({ action: "unsub", u: NEW.id, s: "bad" })).status === 400, "bad sig");
  const s = await sign(KEY, "member-stop:" + NEW.id);
  ok((await (await post({ action: "unsub", u: NEW.id, s })).json()).ok, "good sig");
  ok((await handler(new Request(`http://fn/member-mail?action=unsub&u=${NEW.id}&s=${s}`))).status === 405, "GET refused");
  const oneClick = await handler(new Request(`http://fn/member-mail?action=unsub&u=${NEW.id}&s=${s}`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "List-Unsubscribe=One-Click" }));
  ok((await oneClick.json()).ok, "one-click POST from mail apps works");
});
Deno.test("daily and test need the mail key", async () => {
  ok((await post({ action: "daily" })).status === 403, "daily forbidden");
  const j = await (await post({ action: "daily" }, { "x-mail-key": KEY })).json();
  ok(j.ok && j.due === 1, JSON.stringify(j));
  const d = await (await post({ action: "test", to: "k@x.com", kind: "reminder", lang: "zh", country: "ID", dry: true }, { "x-mail-key": KEY })).json();
  ok(d.subject.includes("印尼"), "dry test returns the zh reminder");
});
