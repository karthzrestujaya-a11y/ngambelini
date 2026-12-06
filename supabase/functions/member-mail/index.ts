// NBN Travel: follow-up emails to MEMBERS (people who sign up on /travel/, /travel/my/, /travel/id/). Added 6 Dec 2026.
//   action "welcome" {lang,country}  - called by the Travel page right after sign-up, with the member's own login token.
//                                      Only for accounts created in the last 2 days; at most once per member.
//   action "seen"                    - called by the Travel page (member's token) at most once a day when a member comes back.
//   action "daily"                   - pg_cron once a day (x-mail-key): missed welcomes + ONE reminder 3 days after the
//                                      welcome, only if the member has not come back (no "seen", no AI use, no new sign-in).
//   action "unsub" {u,s}             - unsubscribe (POST from /travel/member-stop.html or one-click List-Unsubscribe).
//   action "test" {to,kind,lang,country,dry} - sample email (x-mail-key), e.g. from SQL: select member_mail_test('you@x.com','welcome','en','TH');
// Log + reservations: public.member_mail_log (one row per member and kind). Unsubscribed members get nothing more.
// Sender: same Resend setup as travel-mail (RESEND_API_KEY, MAIL_FROM default "NBN Travel <hello@ngambelini.com>").
// Key: travel_mail_config.key (created by travel_mail.sql) — used for x-mail-key and to sign unsubscribe links.
// Deploy with "Verify JWT" OFF (pg_net and unsubscribe links carry no Supabase token; access is checked in code).
// No WhatsApp messages are ever sent to members.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { type Country, type Kind, type Lang, pickCountry, pickLang, render, sign, stopLinks } from "./texts.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-mail-key",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const SB_URL = Deno.env.get("SUPABASE_URL")!;
const FN_URL = `${SB_URL}/functions/v1/member-mail`;
const FROM = Deno.env.get("MAIL_FROM") || "NBN Travel <hello@ngambelini.com>";
const REPLY_TO = "hello@ngambelini.com";
const MAX_PER_RUN = 60; // Resend free plan: 100 emails/day, shared with travel-mail (shops)
const db = () => createClient(SB_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
type DB = ReturnType<typeof db>;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function mailKey(sb: DB) {
  const { data } = await sb.from("travel_mail_config").select("v").eq("k", "key").maybeSingle();
  return (data?.v as string) || "";
}

async function sendMail(to: string, subject: string, html: string, text: string, oneClick: string) {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) return { ok: false, id: null, error: "no RESEND_API_KEY" };
  if (/@wa\.ngambelini\.com$/i.test(to)) return { ok: false, id: null, error: "whatsapp member (no email)" }; // WhatsApp-login accounts have no real inbox
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [to], reply_to: REPLY_TO, subject, html, text,
      headers: { "List-Unsubscribe": `<${oneClick}>, <mailto:${REPLY_TO}?subject=unsubscribe>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } }),
  });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, id: (j as any).id ?? null, error: r.ok ? null : String((j as any).message || r.status) };
}

// Reserve (member_mail_claim), write, send, record (member_mail_done).
async function sendOne(sb: DB, key: string, uid: string, kind: Kind, lang?: string, country?: string) {
  const { data: c, error } = await sb.rpc("member_mail_claim", { p_user: uid, p_kind: kind, p_lang: lang ?? null, p_country: country ?? null });
  if (error) return { user_id: uid, kind, result: "error", error: error.message };
  if (!c) return { user_id: uid, kind, result: "skipped" };
  const L: Lang = pickLang(c.lang), C: Country = pickCountry(c.country);
  const links = await stopLinks(key, FN_URL, uid, L);
  const m = render(kind, L, C, links.page);
  let res;
  try { res = await sendMail(c.email, m.subject, m.html, m.text, links.oneClick); }
  catch (e) { res = { ok: false, id: null, error: String((e as Error).message || e) }; }
  await sb.rpc("member_mail_done", { p_id: c.log_id, p_ok: res.ok, p_provider: res.id, p_error: res.error });
  return { user_id: uid, kind, lang: L, result: res.ok ? "sent" : "failed", error: res.error };
}

async function userFrom(sb: DB, req: Request) {
  const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt) return null;
  const { data } = await sb.auth.getUser(jwt);
  return data?.user ?? null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "use POST" }, 405); // link scanners (GET) never unsubscribe or send anything
  const sb = db();
  const url = new URL(req.url);
  let body: Record<string, any> = {};
  if ((req.headers.get("content-type") || "").includes("application/json")) body = await req.json().catch(() => ({}));
  const q = (k: string) => String(body[k] ?? url.searchParams.get(k) ?? "");
  const action = q("action");
  const key = await mailKey(sb);
  if (!key) return json({ error: "run travel_mail.sql first" }, 500);

  if (action === "unsub") {
    const uid = q("u");
    if (!UUID.test(uid) || q("s") !== (await sign(key, "member-stop:" + uid))) return json({ error: "bad_link" }, 400);
    const { error } = await sb.rpc("member_mail_unsub", { p_user: uid });
    return json(error ? { error: "error" } : { ok: true });
  }

  if (action === "welcome" || action === "seen") {
    const user = await userFrom(sb, req);
    if (!user) return json({ error: "login_required" }, 401);
    if (action === "seen") { await sb.rpc("member_mail_seen", { p_user: user.id }); return json({ ok: true }); }
    if (!user.created_at || Date.now() - Date.parse(user.created_at) > 2 * 864e5) return json({ ok: true, result: "not_new" });
    if (!Deno.env.get("RESEND_API_KEY")) return json({ ok: false, error: "no RESEND_API_KEY" });
    return json(await sendOne(sb, key, user.id, "welcome", pickLang(body.lang), pickCountry(body.country)));
  }

  if (req.headers.get("x-mail-key") !== key) return json({ error: "forbidden" }, 403);

  if (action === "daily") {
    if (!Deno.env.get("RESEND_API_KEY")) return json({ ok: false, error: "no RESEND_API_KEY" });
    const { data: due, error } = await sb.rpc("member_mail_due");
    if (error) return json({ error: error.message }, 500);
    const out = [];
    for (const d of (due ?? []).slice(0, MAX_PER_RUN)) {
      out.push(await sendOne(sb, key, d.user_id, d.kind as Kind));
      await sleep(600); // Resend: max 2 requests/second
    }
    return json({ ok: true, due: (due ?? []).length, done: out });
  }

  if (action === "test") {
    const to = q("to").trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return json({ error: "to" }, 400);
    const kind: Kind = q("kind") === "reminder" ? "reminder" : "welcome";
    const L = pickLang(q("lang")), C = pickCountry(q("country"));
    const links = await stopLinks(key, FN_URL, "00000000-0000-0000-0000-000000000000", L);
    const m = render(kind, L, C, links.page);
    if (body.dry) return json(m);
    return json({ lang: L, ...(await sendMail(to, "[TEST] " + m.subject, m.html, m.text, links.oneClick)) });
  }

  return json({ error: "unknown_action" }, 400);
});
