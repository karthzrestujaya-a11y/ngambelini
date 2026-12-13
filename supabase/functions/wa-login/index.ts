// NBN: log in with WhatsApp (6 Dec 2026). No SMS provider, no cost.
//   1. Page calls {action:"start"}        -> gets a 6-digit code + a secret nonce (only the hash is stored).
//   2. Member taps the button: WhatsApp opens to 016-441 3310 with "LOGIN 123456 NBN" ready to send.
//   3. lawdesk-wa (the 016 line) sees the code, writes the sender's WhatsApp number on that row (status ok).
//   4. Page polls {action:"check", nonce} -> once ok: one-time magic-link token for the account
//      wa<number>@wa.ngambelini.com (created on first login). Page signs in with verifyOtp(token_hash).
// The nonce never leaves the browser that asked for the code, so only that browser gets the session.
// Codes live 10 minutes and work once. Deploy with "Verify JWT" OFF (visitors have no token yet).
import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const OWN_LINE = "60164413310"; // KolabKu login line = owner's own number
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const db = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const WA_NUMBER = "60164413310";

async function sha(s: string) {
  const b = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}
function rand(n: number) { const a = new Uint8Array(n); crypto.getRandomValues(a); return a; }
function sixDigits() { const a = new Uint32Array(1); crypto.getRandomValues(a); return String(100000 + (a[0] % 900000)); }

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const body = await req.json().catch(() => ({}));
  const sb = db();
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim().slice(0, 64) || null;

  if (body.action === "start") {
    if (ip) {
      const since = new Date(Date.now() - 10 * 60e3).toISOString();
      const { count } = await sb.from("wa_login").select("id", { count: "exact", head: true }).eq("ip", ip).gte("created_at", since);
      if ((count || 0) >= 12) return json({ error: "too_many" }, 429);
    }
    const nonce = Array.from(rand(24), (x) => x.toString(16).padStart(2, "0")).join("");
    const nonce_hash = await sha(nonce);
    for (let i = 0; i < 5; i++) {
      const code = sixDigits();
      const { data: clash } = await sb.from("wa_login").select("id").eq("code", code).eq("status", "pending").gt("expires_at", new Date().toISOString()).limit(1);
      if (clash?.length) continue;
      const { error } = await sb.from("wa_login").insert({ code, nonce_hash, ip });
      if (error) return json({ error: "db" }, 500);
      return json({ code, nonce, wa: WA_NUMBER, expires_in: 600 });
    }
    return json({ error: "busy" }, 503);
  }

  // NestLearn.One (13 Dec 2026): same code flow, but the NestLearn server makes its own account.
  // "claim" hands back the sender's number once (no NBN account is created).
  if (body.action === "claim") {
    const nonce = String(body.nonce || "");
    if (!/^[0-9a-f]{48}$/.test(nonce)) return json({ error: "bad_input" }, 400);
    const nonce_hash = await sha(nonce);
    const { data: row } = await sb.from("wa_login").select("id, code, phone, wa_name, status, expires_at, created_at").eq("nonce_hash", nonce_hash).maybeSingle();
    if (!row || row.status === "used") return json({ status: "gone" });
    if (row.status === "pending" && Date.parse(row.expires_at) >= Date.now()) {
      const { data: echo } = await sb.from("core_wa_log").select("id").eq("direction", "echo").eq("phone", OWN_LINE)
        .ilike("body", `%${row.code}%`).gte("at", row.created_at).limit(1);
      if (echo?.length) {
        await sb.from("wa_login").update({ phone: OWN_LINE, wa_name: null, status: "ok" }).eq("id", row.id).eq("status", "pending");
        row.status = "ok"; row.phone = OWN_LINE; row.wa_name = null;
      }
    }
    if (row.status === "pending") return json({ status: Date.parse(row.expires_at) < Date.now() ? "expired" : "pending" });
    if (row.status !== "ok" || !row.phone) return json({ status: "gone" });
    const { data: claimed } = await sb.from("wa_login").update({ status: "used" }).eq("id", row.id).eq("status", "ok").select("id");
    if (!claimed?.length) return json({ status: "gone" });
    return json({ status: "ok", phone: String(row.phone).replace(/\D/g, ""), name: row.wa_name ? String(row.wa_name).slice(0, 80) : "" });
  }

  if (body.action === "check") {
    const nonce = String(body.nonce || "");
    if (!/^[0-9a-f]{48}$/.test(nonce)) return json({ error: "bad_input" }, 400);
    const nonce_hash = await sha(nonce);
    const { data: row } = await sb.from("wa_login").select("id, code, phone, wa_name, status, expires_at, created_at").eq("nonce_hash", nonce_hash).maybeSingle();
    if (!row || row.status === "used") return json({ status: "gone" });
    if (row.status === "pending" && Date.parse(row.expires_at) >= Date.now()) {
      // The owner's own line (016) can't message itself: WhatsApp logs it as an "echo" TO 016.
      // Only someone holding the 016 WhatsApp Business app can create that echo, so accept it as 016 logging in.
      const { data: echo } = await sb.from("core_wa_log").select("id").eq("direction", "echo").eq("phone", OWN_LINE)
        .ilike("body", `%${row.code}%`).gte("at", row.created_at).limit(1);
      if (echo?.length) {
        await sb.from("wa_login").update({ phone: OWN_LINE, wa_name: "KolabKu owner", status: "ok" }).eq("id", row.id).eq("status", "pending");
        row.status = "ok"; row.phone = OWN_LINE; row.wa_name = "KolabKu owner";
      }
    }
    if (row.status === "pending") return json({ status: Date.parse(row.expires_at) < Date.now() ? "expired" : "pending" });
    if (row.status !== "ok" || !row.phone) return json({ status: "gone" });
    // claim it once (two polls at the same moment must not both get a token)
    const { data: claimed } = await sb.from("wa_login").update({ status: "used" }).eq("id", row.id).eq("status", "ok").select("id");
    if (!claimed?.length) return json({ status: "gone" });
    const phone = String(row.phone).replace(/\D/g, "");
    const email = `wa${phone}@wa.ngambelini.com`;
    const meta = { phone: "+" + phone, whatsapp: true, ...(row.wa_name ? { full_name: String(row.wa_name).slice(0, 80) } : {}) };
    const cr = await sb.auth.admin.createUser({ email, email_confirm: true, user_metadata: meta });
    if (cr.error && !/already|registered|exists/i.test(cr.error.message)) return json({ error: "account", detail: cr.error.message }, 500);
    const gl = await sb.auth.admin.generateLink({ type: "magiclink", email });
    const token_hash = (gl.data as any)?.properties?.hashed_token;
    if (gl.error || !token_hash) return json({ error: "link", detail: gl.error?.message || "no token" }, 500);
    return json({ status: "ok", token_hash, email, isNew: !cr.error });
  }

  return json({ error: "bad_action" }, 400);
});
