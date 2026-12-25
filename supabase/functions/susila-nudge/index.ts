// Susila.ai WhatsApp nudges for NBN members (edge function, run hourly by cron 8am-10pm MYT).
// DRY-RUN BY DEFAULT: nothing is sent unless the secret NUDGE_SEND is exactly "on" AND the
// WhatsApp templates in templates.md (nbn_<kind>_<n>, image header, 2 quick-reply buttons) are approved in 360dialog.
// Kaarti must approve before NUDGE_SEND is turned on.
//
// Actions (POST, service-role bearer):
//   {}                              -> hourly run: health check, then one decision per opted-in member
//   {action:"reply", phone, text}   -> one reply from the 016 line (STOP / KURANG / other)
//   {action:"webhook", payload}     -> a raw 360dialog webhook body; every reply in it is handled
import { createClient } from "jsr:@supabase/supabase-js@2";
import { decide, healthCheck, readReply, type Facts, type Member, type Sent } from "./rules.ts";
import { templateOf } from "./texts.ts";
import { tripTip, type Ev, type Place } from "./feeds.ts";
import { repliesFrom } from "./webhook.ts";

const SITE = "https://ngambelini.com";
const LINKS = { rewards: `${SITE}/?shop=1&tab=wallet&utm_source=wa&utm_medium=susila`, app: `${SITE}/?utm_source=wa&utm_medium=susila` };
const TRIP_LINK = `${SITE}/travel/?utm_source=wa&utm_medium=susila#explore`;
// One real page screenshot per kind (img/wa/*.jpg, 800x418), shown as the template's image header.
const IMG: Record<string, string> = {
  reward_ready: `${SITE}/img/wa/rewards.jpg`, reward_waiting: `${SITE}/img/wa/waiting.jpg`,
  price_drop: `${SITE}/img/wa/item.jpg`, trip: `${SITE}/img/wa/travel.jpg`,
  comeback: `${SITE}/img/wa/home.jpg`, welcome: `${SITE}/img/wa/howto.jpg`,
};
const ADMIN_MAIL = "kaarti@rjd7.com";
const db = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });
const live = () => Deno.env.get("NUDGE_SEND") === "on" && !!Deno.env.get("D360_API_KEY");

async function send360(phone: string, kind: string, variant: number, lang: "ms" | "en", fields: Record<string, unknown>) {
  const t = templateOf(kind as never, lang, variant);
  const body = {
    messaging_product: "whatsapp", to: phone, type: "template",
    template: { name: t.name, language: { code: lang === "en" ? "en" : "ms" }, components: [
      { type: "header", parameters: [{ type: "image", image: { link: IMG[kind] } }] },
      { type: "body", parameters: t.order.map((f) => ({ type: "text", text: String(fields[f]) })) },
      { type: "button", sub_type: "quick_reply", index: "0", parameters: [{ type: "payload", payload: "STOP" }] },
      { type: "button", sub_type: "quick_reply", index: "1", parameters: [{ type: "payload", payload: "KURANG" }] }] },
  };
  const r = await fetch("https://waba-v2.360dialog.io/messages", {
    method: "POST", headers: { "D360-API-KEY": Deno.env.get("D360_API_KEY")!, "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error("360dialog " + r.status);
  return (await r.json())?.messages?.[0]?.id || null;
}

async function alertAdmin(subject: string, text: string) {
  if (!live() || !Deno.env.get("RESEND_API_KEY")) return "logged only (dry run)";
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: Deno.env.get("MAIL_FROM") || "NBN <hello@ngambelini.com>", to: [ADMIN_MAIL], subject, text }),
  });
  return r.ok ? "emailed" : "email failed " + r.status;
}

async function handleReply(sb: ReturnType<typeof db>, phone: string, text: string) {
  const action = readReply(text);
  await sb.rpc("nudge_reply", { p_phone: phone, p_action: action });
  return action;
}

let GUIDE: { ev: Ev[]; pl: Place[] } | null = null;
async function guide() {
  if (GUIDE) return GUIDE;
  const [e, p] = await Promise.all([fetch(`${SITE}/travel/data/events.json`).then((r) => r.json()), fetch(`${SITE}/travel/data/places.json`).then((r) => r.json())]);
  GUIDE = { ev: e.events || [], pl: Array.isArray(p) ? p : [] };
  return GUIDE;
}

Deno.serve(async (req) => {
  const auth = req.headers.get("authorization") || "";
  if (auth !== `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`) return json({ error: "forbidden" }, 403);
  const body = await req.json().catch(() => ({}));
  const sb = db();

  if (body.action === "reply") return json({ ok: true, action: await handleReply(sb, String(body.phone || ""), String(body.text || "")) });
  if (body.action === "webhook") {
    const done = [];
    for (const r of repliesFrom(body.payload)) done.push({ phone: r.phone.slice(0, 4) + "…", action: await handleReply(sb, r.phone, r.text) });
    return json({ ok: true, replies: done });
  }

  // 1. early warning first: >2% STOP today -> everything paused, admin flagged
  const { data: h } = await sb.rpc("nudge_health");
  if (h && healthCheck(h.sent, h.stops).pauseAll) {
    const how = await alertAdmin("NBN Susila.ai nudges PAUSED (STOP rate)", `Today ${h.stops} of ${h.sent} sends replied STOP (${(h.rate * 100).toFixed(1)}%). All nudges are paused. Unpause in nudge_control after checking the wording.`);
    return json({ ok: true, paused: true, health: h, admin: how });
  }
  const { data: ctl } = await sb.from("nudge_control").select("paused, reason").eq("id", 1).maybeSingle();
  if (ctl?.paused) return json({ ok: true, paused: true, reason: ctl.reason });

  // 2. one decision per member
  const { data: rows, error } = await sb.rpc("nudge_candidates");
  if (error) return json({ error: "db" }, 500);
  const g = await guide().catch(() => ({ ev: [], pl: [] }));
  const now = Date.now(), out: unknown[] = [];
  for (const r of rows || []) {
    const m: Member = r.member, raw = r.facts || {}, log: Sent[] = r.log || [];
    const tip = raw.tripTown ? tripTip(raw.tripTown, m.lang, now, g.ev, g.pl) : null;
    const f: Facts = { ready: raw.ready, waiting: raw.waiting, priceDrop: raw.priceDrop, comebackDeal: raw.comebackDeal,
      trip: tip ? { place: raw.tripTown, deal: tip.deal, link: TRIP_LINK, key: raw.tripTown + ":" + tip.key } : null };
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
