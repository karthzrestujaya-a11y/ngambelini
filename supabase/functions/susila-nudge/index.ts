// Susila.ai WhatsApp nudges for NBN members (edge function, run hourly by cron 8am-10pm MYT).
// DRY-RUN BY DEFAULT: nothing is sent unless the secret NUDGE_SEND is exactly "on" AND the
// WhatsApp templates in templates.md (nbn_<kind>_<n>, image header) are approved in 360dialog.
// Kaarti must approve before NUDGE_SEND is turned on.
//
// Data comes from public.nudge_candidates() (susila_nudge.sql): one row per opted-in member with
// their facts (reward ready / waiting, price drop, trip, come-back deal) and their nudge log.
// Results go to public.nudge_log. STOP replies arrive from the 016 line (lawdesk-wa) via {action:"reply"}.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { decide, readReply, type Facts, type Member, type Sent } from "./rules.ts";
import { templateOf } from "./texts.ts";

const SITE = "https://ngambelini.com";
const LINKS = { rewards: `${SITE}/?shop=1&tab=wallet&utm_source=wa&utm_medium=susila`, app: `${SITE}/?utm_source=wa&utm_medium=susila` };
// One picture per kind (page screenshot), shown as the template's image header.
const IMG: Record<string, string> = {
  reward_ready: `${SITE}/img/wa/rewards.jpg`, reward_waiting: `${SITE}/img/wa/rewards.jpg`,
  price_drop: `${SITE}/img/wa/item.jpg`, trip: `${SITE}/img/wa/travel.jpg`,
  comeback: `${SITE}/img/wa/home.jpg`, welcome: `${SITE}/img/wa/howto.jpg`,
};
const db = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });
const live = () => Deno.env.get("NUDGE_SEND") === "on" && !!Deno.env.get("D360_API_KEY");

// 360dialog Cloud API: approved template "nbn_<kind>_<n>" with an image header + its variables in order.
async function send360(phone: string, kind: string, variant: number, lang: "ms" | "en", fields: Record<string, unknown>) {
  const t = templateOf(kind as never, lang, variant);
  const body = {
    messaging_product: "whatsapp", to: phone, type: "template",
    template: { name: t.name, language: { code: lang === "en" ? "en" : "ms" }, components: [
      { type: "header", parameters: [{ type: "image", image: { link: IMG[kind] } }] },
      { type: "body", parameters: t.order.map((f) => ({ type: "text", text: String(fields[f]) })) }] },
  };
  const r = await fetch("https://waba-v2.360dialog.io/messages", {
    method: "POST", headers: { "D360-API-KEY": Deno.env.get("D360_API_KEY")!, "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error("360dialog " + r.status);
  return (await r.json())?.messages?.[0]?.id || null;
}

Deno.serve(async (req) => {
  const auth = req.headers.get("authorization") || "";
  if (auth !== `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`) return json({ error: "forbidden" }, 403);
  const body = await req.json().catch(() => ({}));
  const sb = db();

  if (body.action === "reply") { // from the 016 line: {phone, text}
    const kind = readReply(body.text);
    await sb.rpc("nudge_reply", { p_phone: String(body.phone || ""), p_stop: kind === "stop" });
    return json({ ok: true, kind });
  }

  const { data: rows, error } = await sb.rpc("nudge_candidates");
  if (error) return json({ error: "db" }, 500);
  const now = Date.now(), out: unknown[] = [];
  for (const r of rows || []) {
    const m: Member = r.member, f: Facts = r.facts, log: Sent[] = r.log || [];
    const d = decide(m, f, log, now, LINKS);
    if (d.act === "pause") await sb.rpc("nudge_pause", { p_user: m.id, p_until: new Date(d.until).toISOString() });
    if (d.act === "send") {
      let status = "dry_run", provider: string | null = null, err: string | null = null;
      if (live()) { try { provider = await send360(m.phone, d.kind, d.variant, m.lang, d.fields); status = "sent"; } catch (e) { status = "failed"; err = String(e).slice(0, 200); } }
      await sb.rpc("nudge_record", { p_user: m.id, p_kind: d.kind, p_key: d.key, p_variant: d.variant, p_text: d.text, p_status: status, p_provider: provider, p_error: err });
    }
    out.push({ user: m.id, ...d });
  }
  return json({ ok: true, live: live(), count: out.length, decisions: out });
});
