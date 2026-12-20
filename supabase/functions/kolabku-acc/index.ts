// kolabku-acc (20 Dec 2026). Kaarti: "we provide the services. sivanes can do the accounting part."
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

    if (b.action === "submit") {
      if (b.consent !== true) return json({ ok: false, error: E("Sila tanda persetujuan.", "Please tick to agree.") }, 400);
      const files = (Array.isArray(b.files) ? b.files : []).slice(0, MAX_FILES)
        .map((f: any) => ({ path: s(f?.path, 200), name: s(f?.name, 120) }))
        .filter((f: any) => f.path.startsWith(user.id + "/"));
      if (!files.length) return json({ ok: false, error: E("Sila muat naik sekurang-kurangnya satu penyata bank.", "Please upload at least one bank statement.") }, 400);
      const business = s(b.business, 120), owner = s(b.owner, 120), contact = s(b.contact, 120);
      if (!business || !owner || !contact) return json({ ok: false, error: E("Sila isi nama perniagaan, nama anda dan telefon.", "Please fill in business name, your name and phone.") }, 400);
      const since = new Date(Date.now() - 86400000).toISOString();
      const { count } = await sb.from("kk_acc_orders").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", since);
      if ((count || 0) >= 3) return json({ ok: false, error: E("Had 3 permintaan sehari.", "Limit of 3 requests a day.") }, 429);
      const { data, error } = await sb.from("kk_acc_orders").insert({
        user_id: user.id, email, business, owner, contact, period: s(b.period, 80), cash_sales: s(b.cash_sales, 200),
        notes: s(b.notes, 600), wants: s(b.wants, 200), files,
      }).select("id, created_at").single();
      if (error) return json({ ok: false, error: E("Gagal hantar. Cuba lagi.", "Could not send. Please try again.") }, 500);
      return json({ ok: true, id: data.id });
    }

    if (b.action === "mine") {
      const { data } = await sb.from("kk_acc_orders").select("id, business, period, status, quote, created_at, files").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20);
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
