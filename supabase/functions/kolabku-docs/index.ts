// kolabku-docs: grant documents for KolabKu users (20 Dec 2026, Kaarti).
// Makes: company profile (first one free), business plan / project proposal, sales & cash-flow summary,
// cover letter (RM5 each, bought through kolabku-pay plan "doc"). Never makes official papers
// (MyKad, SSM, bank statements, licences, confirmation letters). Content only from the user's own answers.
// Secrets used: GEMINI_API_KEY (already set). Table: kk_docs (sql.sql). Deploy with Verify JWT OFF (login checked here).
import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const admin = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const KINDS = ["profile", "plan", "sales", "letter"] as const;
type Kind = typeof KINDS[number];
const MODELS = ["gemini-3.5-flash", "gemini-3.1-flash-lite", "gemini-3.8-flash"];

const FIELDS = ["owner", "business", "form", "ssm", "sells", "since", "where", "area", "sales", "costs", "staff", "amount", "use", "programme", "contact"];
function clean(a: Record<string, unknown>) {
  const o: Record<string, string> = {};
  for (const k of FIELDS) o[k] = String(a?.[k] ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 400);
  return o;
}

const WHAT: Record<Kind, string> = {
  profile: "a one-page COMPANY PROFILE. Sections: About us; What we sell; Where we sell; Our customers; Business details (form, registration no. if given, since, area, staff); Contact.",
  plan: "a BUSINESS PLAN / PROJECT PROPOSAL for a micro-financing or grant application. Sections: Business background; Products and market; Current performance (use the sales and cost figures given); What the money is for; Capital breakdown (a table of items and RM amounts that adds up exactly to the amount requested, split only from what the user wrote in 'use'; if the user did not split it, make one row with the whole amount and the user's words); Expected result (careful, no promises, no made-up numbers); Repayment / how the business will manage (only for loans, plain).",
  sales: "a SIMPLE SALES AND CASH-FLOW SUMMARY. Sections: Business; Average monthly sales; Average monthly costs; Average monthly net (sales minus costs, calculated); a 6-month table (Month 1..6) repeating the same averages, labelled clearly as 'based on the owner's average figures'; Notes. Do not invent growth.",
  letter: "a short COVER LETTER from the owner to the agency running the programme, asking to apply, 3 short paragraphs, with the owner's name and contact at the end. Address it to 'The Manager' of the agency named in 'programme' (or 'The Manager' alone if none).",
};

function prompt(kind: Kind, a: Record<string, string>, lang: string) {
  const L = lang === "en" ? "English" : "Bahasa Melayu (Malaysia, formal and simple)";
  return `You write ${WHAT[kind]}
Write in ${L}. Use ONLY the facts below. Never invent names, numbers, dates, awards, customers or registrations.
If something needed is missing, write "[isi sendiri]" (Malay) or "[fill in]" (English) in its place.
If the business form is IC only (no SSM), write "Tiada (IC sahaja)" (Malay) or "None (IC only)" (English) for the registration number, not a fill-in.
Do not mention KolabKu, AI or how this was written. Plain words, short sentences, no emoji.
Return JSON only: {"title": string, "sections": [{"h": string, "p": [string], "table": [[string]] (optional, first row = header)}]}

FACTS (from the business owner):
Owner name: ${a.owner || "-"}
Business name: ${a.business || "-"}
Business form: ${a.form || "-"}
Registration no. (SSM): ${a.ssm || "-"}
What they sell: ${a.sells || "-"}
In business since: ${a.since || "-"}
Where they sell: ${a.where || "-"}
Area / state: ${a.area || "-"}
Average monthly sales (RM): ${a.sales || "-"}
Average monthly costs (RM): ${a.costs || "-"}
Staff (besides owner): ${a.staff || "-"}
Amount needed (RM): ${a.amount || "-"}
What the money is for: ${a.use || "-"}
Programme / agency: ${a.programme || "-"}
Contact (phone/email): ${a.contact || "-"}`;
}

async function gemini(text: string) {
  const key = Deno.env.get("GEMINI_API_KEY") || "";
  if (!key) throw new Error("AI not set up.");
  let doc: any = null;
  for (const model of MODELS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        signal: AbortSignal.timeout(40000),
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ text }] }], generationConfig: { temperature: 0.3, responseMimeType: "application/json" } }),
      });
      if (!r.ok) { console.warn("gemini", model, r.status); continue; }
      const j: any = await r.json();
      const out = (j?.candidates?.[0]?.content?.parts ?? []).map((p: any) => (p.thought ? "" : p.text || "")).join("");
      try { doc = JSON.parse(out); } catch { const m = out.match(/\{[\s\S]*\}/); if (m) try { doc = JSON.parse(m[0]); } catch { /* next */ } }
      if (doc && Array.isArray(doc.sections)) break;
      doc = null;
    } catch (e) { console.warn("gemini", model, String(e).slice(0, 100)); }
  }
  if (!doc) throw new Error("Could not make the document. Please try again.");
  doc.title = String(doc.title || "").slice(0, 160);
  doc.sections = doc.sections.slice(0, 12).map((s: any) => ({
    h: String(s.h || "").slice(0, 160),
    p: (Array.isArray(s.p) ? s.p : []).slice(0, 12).map((x: any) => String(x).slice(0, 1200)),
    table: Array.isArray(s.table) ? s.table.slice(0, 20).map((row: any) => (Array.isArray(row) ? row : []).slice(0, 8).map((c: any) => String(c).slice(0, 200))) : undefined,
  }));
  return doc;
}

async function rights(sb: any, uid: string) {
  const [{ count: bought }, { count: usedPaid }, { count: freeUsed }] = await Promise.all([
    sb.from("kk_payments").select("ref", { count: "exact", head: true }).eq("user_id", uid).eq("plan", "doc"),
    sb.from("kk_docs").select("id", { count: "exact", head: true }).eq("user_id", uid).eq("paid", true),
    sb.from("kk_docs").select("id", { count: "exact", head: true }).eq("user_id", uid).eq("kind", "profile").eq("paid", false),
  ]);
  return { paidLeft: Math.max(0, (bought || 0) - (usedPaid || 0)), freeProfile: (freeUsed || 0) === 0 };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const token = (req.headers.get("authorization") || "").replace(/^Bearer /i, "");
    const sb = admin();
    const { data: ud } = await sb.auth.getUser(token);
    const user = ud?.user;
    if (!user) return json({ ok: false, error: "Please log in first." }, 401);
    const b = await req.json().catch(() => ({}));

    if (b.action === "status") {
      const r = await rights(sb, user.id);
      const { data } = await sb.from("kk_docs").select("id, kind, title, content, lang, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20);
      return json({ ok: true, ...r, docs: data || [] });
    }

    if (b.action === "make") {
      const kind = String(b.kind || "") as Kind;
      if (!KINDS.includes(kind)) return json({ ok: false, error: "Unknown document." }, 400);
      const lang = b.lang === "en" ? "en" : "ms";
      const a = clean(b.answers || {});
      if (!a.owner || !a.business || !a.sells) return json({ ok: false, error: "Please fill in your name, business name and what you sell." }, 400);
      const since = new Date(Date.now() - 86400000).toISOString();
      const { count: today } = await sb.from("kk_docs").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", since);
      if ((today || 0) >= 10) return json({ ok: false, error: "Daily limit reached. Please try tomorrow." }, 429);
      const r = await rights(sb, user.id);
      const free = kind === "profile" && r.freeProfile;
      if (!free && r.paidLeft < 1) return json({ ok: false, need_pay: true, error: "This document costs RM5." }, 402);
      const doc = await gemini(prompt(kind, a, lang));
      const { data, error } = await sb.from("kk_docs").insert({ user_id: user.id, kind, title: doc.title, content: doc, paid: !free, lang }).select("id, created_at").single();
      if (error) throw new Error("Could not save the document.");
      return json({ ok: true, id: data.id, free, doc });
    }

    return json({ ok: false, error: "Unknown action." }, 400);
  } catch (e) {
    return json({ ok: false, error: String((e as Error).message || e) }, 500);
  }
});
