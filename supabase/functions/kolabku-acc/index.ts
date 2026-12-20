// kolabku-acc (20 Dec 2026). Also company registration orders (kind sole_new / sole_renew / sdn_new).
// Kaarti: "we provide the services. sivanes can do the accounting part."
// Applicant uploads bank statements and orders management accounts; the partner accounting firm prepares them.
// No payment up front: the firm confirms the price before starting. Files are private (bucket kk-acc).
// Table: kk_acc_orders. Deploy with Verify JWT OFF (login checked here).
import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const admin = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const BUCKET = "kk-acc";
// People who can see orders: Kaarti and the partner accounting firm (Mr. Sivanes).
const STAFF = ["kaarti@rjd7.com", "shiva.sivasunco@gmail.com"];
const STATUSES = ["new", "quoted", "accepted", "in_progress", "done", "cancelled"];
const OK_EXT = ["pdf", "jpg", "jpeg", "png", "webp", "heic"];
const MAX_FILES = 12;
// New-order alert (20 Dec 2026, Kaarti: "I want the notification comes to me" + "Both email and WhatsApp"). Email now; WhatsApp once a template is approved.
const ALERT_TO = "kaarti@rjd7.com";
const FROM = Deno.env.get("MAIL_FROM") || "KolabKu <hello@ngambelini.com>";
const htm = (v: unknown) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
// "Ask Susila.ai" (20 Dec 2026, Kaarti: "compile that automation they need. Then we can set an appointment and quote them").
const MODELS = ["gemini-3.5-flash", "gemini-3.1-flash-lite", "gemini-3.8-flash"];
async function gemini(text: string): Promise<any> {
  const key = Deno.env.get("GEMINI_API_KEY") || "";
  if (!key) throw new Error("AI not set up.");
  for (const model of MODELS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, signal: AbortSignal.timeout(40000),
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ text }] }], generationConfig: { temperature: 0.3, responseMimeType: "application/json" } }),
      });
      if (!r.ok) continue;
      const j: any = await r.json();
      const out = (j?.candidates?.[0]?.content?.parts ?? []).map((p: any) => (p.thought ? "" : p.text || "")).join("");
      let d: any = null;
      try { d = JSON.parse(out); } catch { const m = out.match(/\{[\s\S]*\}/); if (m) try { d = JSON.parse(m[0]); } catch { /* next */ } }
      if (d && typeof d === "object" && !Array.isArray(d)) return d;
    } catch (_) { /* try next model */ }
  }
  throw new Error("AI busy");
}
const arr = (v: any, n: number) => (Array.isArray(v) ? v : v ? [v] : []).map((x: any) => s(x, 240)).filter(Boolean).slice(0, n);
function briefPrompt(need: string, biz: string, lang: string) {
  const L = lang === "en" ? "English" : "Bahasa Melayu (simple, Malaysian)";
  return `You are Susila.ai, assistant at KolabKu (Malaysia). A small business owner described what they want built or done for their business. Turn it into a short, clear requirement brief so our team can prepare a quote.
Write in ${L}. Use only what the customer said; do not invent facts, numbers, prices, deadlines or promises. Keep each point short and plain.
Return JSON only: {"title": "short name of the job", "type": one of "automation","app","website","document","registration","accounts","marketing","other", "goal": "1-2 sentences: what problem it solves", "features": ["what to build or do", ...max 8], "users": "who will use it", "questions": ["things we must ask them at the appointment", ...max 5]}
Business: ${biz || "(not given)"}
Customer's words: """${need}"""`;
}
async function alertNewOrder(o: Record<string, any>) {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) return;
  const wa = String(o.contact || "").replace(/\D/g, "").replace(/^0/, "60");
  const det = Object.entries(o.details || {}).map(([k, v]) => `<tr><td style="padding:4px 10px 4px 0;color:#666;vertical-align:top">${htm(k.replace(/_/g, " "))}</td><td style="padding:4px 0">${htm(v).replace(/\n/g, "<br>")}</td></tr>`).join("");
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#1f1b24">
<p style="font-size:18px;font-weight:700;margin:0 0 8px">New order: ${htm(KIND_NAME[o.kind] || o.kind)}</p>
<table style="border-collapse:collapse">
<tr><td style="padding:4px 10px 4px 0;color:#666">Business</td><td>${htm(o.business)}</td></tr>
<tr><td style="padding:4px 10px 4px 0;color:#666">Name</td><td>${htm(o.owner)}</td></tr>
<tr><td style="padding:4px 10px 4px 0;color:#666">WhatsApp</td><td><a href="https://wa.me/${htm(wa)}">${htm(o.contact)}</a></td></tr>
<tr><td style="padding:4px 10px 4px 0;color:#666">Email</td><td>${htm(o.email)}</td></tr>
${o.kind === "accounts" ? `<tr><td style="padding:4px 10px 4px 0;color:#666">Wants</td><td>${htm(o.wants)}</td></tr><tr><td style="padding:4px 10px 4px 0;color:#666">Period</td><td>${htm(o.period || "N/A")}</td></tr>` : det}
<tr><td style="padding:4px 10px 4px 0;color:#666">Files</td><td>${(o.files || []).length}</td></tr>
${o.notes ? `<tr><td style="padding:4px 10px 4px 0;color:#666">Note</td><td>${htm(o.notes)}</td></tr>` : ""}
</table>
<p style="margin:16px 0"><a href="https://ngambelini.com/kolabku/grants/acc-admin.html" style="background:#E0335F;color:#fff;padding:10px 16px;border-radius:10px;text-decoration:none;font-weight:700">Open staff page</a></p>
<p style="color:#888;font-size:12px">Files are not attached for privacy. Open them on the staff page.</p></div>`;
  try {
    await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [ALERT_TO], subject: `KolabKu new order: ${KIND_NAME[o.kind] || o.kind} · ${o.business}`, html }) });
  } catch (_) { /* alert must never block the order */ }
}
// Order kinds: management accounts, and company registration help (20 Dec 2026, Kaarti: "All 3 in one order page").
const KINDS = ["accounts", "sole_new", "sole_renew", "sdn_new", "ask"];
const KIND_NAME: Record<string, string> = { accounts: "Management accounts", sole_new: "Open sole proprietorship", sole_renew: "Renew sole proprietorship", sdn_new: "Open Sdn Bhd", ask: "Ask Susila.ai (custom build)" };
const DKEYS = ["names", "name_type", "activity", "address", "years", "ssm_no", "expiry", "directors", "shareholders", "capital", "reg_office", "state", "need", "brief", "slot_date", "slot_time", "meet"];
const NEED: Record<string, string[]> = { sole_new: ["names", "activity", "address"], sole_renew: ["ssm_no"], sdn_new: ["names", "activity", "address", "directors", "shareholders"], ask: ["need", "brief", "slot_date", "slot_time"] };
const sm = (v: unknown, n = 600) => String(v ?? "").replace(/[\u0000-\u0009\u000b-\u001f]/g, " ").trim().slice(0, n);
const s = (v: unknown, n = 300) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const token = (req.headers.get("authorization") || "").replace(/^Bearer /i, "");
    const sb = admin();
    const { data: ud } = await sb.auth.getUser(token);
    const user = ud?.user;
    if (!user) return json({ ok: false, error: "Please log in first." }, 401);
    const email = String(user.email || "").toLowerCase();
    const isStaff = STAFF.includes(email);
    const b = await req.json().catch(() => ({}));
    const lang = b.lang === "en" ? "en" : "ms";
    const E = (ms: string, en: string) => (lang === "en" ? en : ms);

    if (b.action === "upload_url") {
      const ext = s(b.name, 120).toLowerCase().split(".").pop() || "";
      if (!OK_EXT.includes(ext)) return json({ ok: false, error: E("Hanya PDF atau gambar.", "PDF or photos only.") }, 400);
      const path = `${user.id}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
      const { data, error } = await sb.storage.from(BUCKET).createSignedUploadUrl(path);
      if (error) return json({ ok: false, error: E("Gagal sediakan muat naik.", "Could not prepare upload.") }, 500);
      return json({ ok: true, path, token: data.token });
    }

    if (b.action === "brief") {
      const need = sm(b.need, 1500);
      if (need.length < 10) return json({ ok: false, error: E("Sila terangkan sedikit lagi apa yang anda perlukan.", "Please describe a bit more what you need.") }, 400);
      try {
        const d = await gemini(briefPrompt(need, s(b.business, 120), lang));
        return json({ ok: true, brief: { title: s(d.title, 120), type: s(d.type, 30), goal: s(d.goal, 400), features: arr(d.features, 8), users: s(d.users, 200), questions: arr(d.questions, 5) } });
      } catch (_) { return json({ ok: false, error: E("Susila.ai sibuk. Cuba lagi sebentar.", "Susila.ai is busy. Please try again shortly.") }, 503); }
    }

    if (b.action === "submit") {
      if (b.consent !== true) return json({ ok: false, error: E("Sila tanda persetujuan.", "Please tick to agree.") }, 400);
      const files = (Array.isArray(b.files) ? b.files : []).slice(0, MAX_FILES)
        .map((f: any) => ({ path: s(f?.path, 200), name: s(f?.name, 120) }))
        .filter((f: any) => f.path.startsWith(user.id + "/"));
      const kind = KINDS.includes(b.kind) ? b.kind : "accounts";
      if (kind === "accounts" && !files.length) return json({ ok: false, error: E("Sila muat naik sekurang-kurangnya satu penyata bank.", "Please upload at least one bank statement.") }, 400);
      const din = (b.details && typeof b.details === "object") ? b.details : {};
      const details: Record<string, string> = {};
      for (const k of DKEYS) { const v = sm(din[k], k === "brief" || k === "need" ? 3000 : 600); if (v) details[k] = v; }
      if ((NEED[kind] || []).some((k) => !details[k])) return json({ ok: false, error: E("Sila isi semua ruangan bertanda.", "Please fill in all required fields.") }, 400);
      const business = s(b.business, 120), owner = s(b.owner, 120), contact = s(b.contact, 120);
      if (!business || !owner || !contact) return json({ ok: false, error: E("Sila isi nama perniagaan, nama anda dan telefon.", "Please fill in business name, your name and phone.") }, 400);
      const since = new Date(Date.now() - 86400000).toISOString();
      const { count } = await sb.from("kk_acc_orders").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", since);
      if ((count || 0) >= 3) return json({ ok: false, error: E("Had 3 permintaan sehari.", "Limit of 3 requests a day.") }, 429);
      const { data, error } = await sb.from("kk_acc_orders").insert({
        user_id: user.id, email, business, owner, contact, period: s(b.period, 80), cash_sales: s(b.cash_sales, 200),
        notes: s(b.notes, 600), wants: kind === "accounts" ? s(b.wants, 200) : KIND_NAME[kind], files, kind, details,
      }).select("id, created_at").single();
      if (error) return json({ ok: false, error: E("Gagal hantar. Cuba lagi.", "Could not send. Please try again.") }, 500);
      await alertNewOrder({ kind, business, owner, contact, email, wants: s(b.wants, 200), period: s(b.period, 80), notes: s(b.notes, 600), files, details });
      return json({ ok: true, id: data.id });
    }

    if (b.action === "mine") {
      const { data } = await sb.from("kk_acc_orders").select("id, kind, business, period, status, quote, created_at, files").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20);
      return json({ ok: true, orders: (data || []).map((o: any) => ({ ...o, files: (o.files || []).length })) });
    }

    // Staff only below.
    if (!isStaff) return json({ ok: false, error: "Not allowed." }, 403);

    if (b.action === "admin_list") {
      const { data } = await sb.from("kk_acc_orders").select("*").order("created_at", { ascending: false }).limit(200);
      return json({ ok: true, orders: data || [] });
    }
    if (b.action === "admin_file") {
      const path = s(b.path, 200);
      const { data: o } = await sb.from("kk_acc_orders").select("files").eq("id", s(b.id, 60)).maybeSingle();
      if (!o || !(o.files || []).some((f: any) => f.path === path)) return json({ ok: false, error: "File not found." }, 404);
      const { data, error } = await sb.storage.from(BUCKET).createSignedUrl(path, 300);
      if (error) return json({ ok: false, error: "Could not open file." }, 500);
      return json({ ok: true, url: data.signedUrl });
    }
    if (b.action === "admin_update") {
      const upd: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (b.status != null) { if (!STATUSES.includes(b.status)) return json({ ok: false, error: "Bad status." }, 400); upd.status = b.status; }
      if (b.quote != null) upd.quote = s(b.quote, 80);
      if (b.admin_note != null) upd.admin_note = s(b.admin_note, 600);
      const { error } = await sb.from("kk_acc_orders").update(upd).eq("id", s(b.id, 60));
      if (error) return json({ ok: false, error: "Could not save." }, 500);
      return json({ ok: true });
    }
    return json({ ok: false, error: "Unknown action." }, 400);
  } catch (_e) {
    return json({ ok: false, error: "Server error." }, 500);
  }
});
