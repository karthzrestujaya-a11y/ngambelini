// NBN Travel: emails to shops that list on /travel/merchant.html (table public.travel_merchants).
//   action "welcome" {shop_id}  - sent by the DB trigger travel_mail_welcome (pg_net) right after sign-up
//   action "daily"              - sent by pg_cron once a day: welcome retries + pilot-ending reminders (14 and 3 days before)
//   action "test" {to,kind,lang,country} - sample email to any address (from SQL: select travel_mail_test(...))
//   action "stop" {e,s}         - unsubscribe (from the stop page /travel/stop.html, or one-click List-Unsubscribe)
// "welcome", "daily" and "test" need header x-mail-key = travel_mail_config.key (set by travel_mail.sql).
// Every email is reserved in travel_mail_log first (travel_mail_claim), so it goes at most once per shop and kind.
// Language: shop's chosen lang (th / ms / en / id); Indonesian shops that chose BM get Bahasa Indonesia;
// no choice saved -> by country of the town (TH Thai, ID Indonesian, MY Malay), else English.
// Secrets: RESEND_API_KEY (Resend, domain ngambelini.com). Optional MAIL_FROM (default "NBN Travel <hello@ngambelini.com>").
// Deploy with "Verify JWT" OFF (supabase functions deploy travel-mail --no-verify-jwt): pg_net and the stop link
// carry no Supabase token; access is checked in code.
import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-mail-key",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const FN_URL = `${SB_URL}/functions/v1/travel-mail`;
const SITE = "https://ngambelini.com/travel";
const FROM = Deno.env.get("MAIL_FROM") || "NBN Travel <hello@ngambelini.com>";
const REPLY_TO = "hello@ngambelini.com";
const COMPANY = "Restu Jaaya Dot Net Sdn. Bhd. (202501003440)";
const MAX_PER_RUN = 80; // Resend free plan: 100 emails/day
// Matches app/config.json "merchant" (500 baht ≈ RM65 ≈ Rp290,000)
const PRICE: Record<string, { th: string; ms: string; id: string; en: string }> = {
  TH: { th: "500 บาท", ms: "500 baht", id: "500 baht", en: "500 baht" },
  ID: { th: "Rp290.000", ms: "Rp290,000", id: "Rp290.000", en: "Rp290,000" },
  MY: { th: "RM65", ms: "RM65", id: "RM65", en: "RM65" },
};
const TZ: Record<string, string> = { TH: "Asia/Bangkok", ID: "Asia/Jakarta", MY: "Asia/Kuala_Lumpur" };
const LOCALE: Record<string, string> = { th: "th-TH", ms: "ms-MY", id: "id-ID", en: "en-GB" };

const db = () => createClient(SB_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
type DB = ReturnType<typeof db>;
type Lang = "th" | "ms" | "id" | "en";
type Kind = "welcome" | "trial_14" | "trial_3";
type Shop = { id: string; name: string; town: string; lang?: string | null; country?: string | null; halal?: boolean; category?: string;
  created_at: string; trial_until: string; has_photo?: boolean; has_cert?: boolean; has_deal?: boolean };

// ---------- helpers ----------
async function mailKey(sb: DB) {
  const { data } = await sb.from("travel_mail_config").select("v").eq("k", "key").maybeSingle();
  return (data?.v as string) || "";
}
async function hmac(key: string, msg: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg)));
  return Array.from(sig.slice(0, 16)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
const b64u = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

let townCache: Record<string, string> | null = null;
async function townCountry(town: string): Promise<string | null> {
  if (!townCache) {
    townCache = {};
    for (const [cc, path] of [["MY", "/my/data/towns.json"], ["ID", "/id/data/towns.json"], ["TH", "/data/towns.json"]]) {
      try {
        const r = await fetch(SITE + path);
        const list = await r.json();
        for (const t of Array.isArray(list) ? list : []) {
          const n = String(t.name || t.town || "").toLowerCase().trim();
          if (n) townCache[n] = cc;
          // "Alor Setar & Perlis" style names: also index each part
          for (const part of n.split(/\s*[&,/]\s*/)) if (part && !townCache[part]) townCache[part] = cc;
        }
      } catch (_) { /* country unknown -> language fallback */ }
    }
  }
  return townCache[String(town || "").toLowerCase().trim()] ?? null;
}
function pickLang(chosen: string | null | undefined, country: string | null): Lang {
  const c = String(chosen || "").toLowerCase();
  if (country === "ID" && (c === "" || c === "ms" || c === "id")) return "id"; // Indonesian shops: Bahasa Indonesia
  if (c === "th" || c === "ms" || c === "id" || c === "en") return c as Lang;
  if (country === "TH") return "th";
  if (country === "MY") return "ms";
  return "en";
}

// ---------- templates ----------
type Txt = { subject: string; hi: string; paras: string[]; btn: string; reply: string; stop_q: string; stop: string };
function texts(kind: Kind, lang: Lang, s: Shop, cc: string): Txt {
  const tz = TZ[cc] || "Asia/Kuala_Lumpur";
  const end = new Date(s.trial_until).toLocaleDateString(LOCALE[lang], { day: "numeric", month: "long", year: "numeric", timeZone: tz });
  const months = Math.max(1, Math.round((new Date(s.trial_until).getTime() - new Date(s.created_at).getTime()) / (30 * 86400000)));
  const days = Math.max(1, Math.ceil((new Date(s.trial_until).getTime() - Date.now()) / 86400000));
  const p = (PRICE[cc] || PRICE.TH)[lang];
  const n = s.name, town = s.town;
  const food = ["restaurant", "halal_restaurant", "cafe", "food", "stall"].includes(String(s.category || "")) || s.halal;
  const T = {
    th: {
      welcome: {
        subject: `ยินดีต้อนรับสู่ NBN Travel – ${n}`,
        paras: [
          `ขอบคุณที่ลงทะเบียนร้านกับ NBN Travel ร้านของท่านจะแสดงให้นักท่องเที่ยวชาวมาเลเซียที่ใช้แอปของเราใน ${town} เห็น`,
          `ใช้ฟรี ${months} เดือน (ช่วงทดลอง) ถึงวันที่ ${end} ไม่มีค่าใช้จ่าย ไม่ต้องใช้บัตร`,
          `เคล็ดลับ: เพิ่มรูปร้าน ข้อเสนอพิเศษสำหรับนักท่องเที่ยว${food ? " และใบรับรองฮาลาล (ถ้ามี)" : ""} เพื่อให้ลูกค้ามั่นใจมากขึ้น`],
      },
      remind: {
        subject: `ช่วงใช้ฟรีของ ${n} จะหมดใน ${days} วัน`,
        paras: [
          `ช่วงทดลองใช้ฟรี ${months} เดือนของร้าน ${n} จะสิ้นสุดวันที่ ${end}`,
          `หากต้องการใช้ต่อ: Verified ${p}/ปี · Featured (ไม่บังคับ) ${p}/เดือน`,
          `ตอบกลับอีเมลนี้เพื่อใช้ต่อ แล้วเราจะส่งรายละเอียดการชำระเงินให้`],
      },
      hi: `เรียน เจ้าของร้าน ${n}`, btn: "จัดการร้านของฉัน", reply: "มีคำถาม? ตอบกลับอีเมลนี้ได้เลย",
      stop_q: "ไม่ต้องการรับอีเมลแบบนี้?", stop: "หยุดรับอีเมล",
    },
    ms: {
      welcome: {
        subject: `Selamat datang ke NBN Travel – ${n}`,
        paras: [
          `Terima kasih kerana mendaftar kedai anda dengan NBN Travel. Kedai anda akan dipaparkan kepada pelancong Malaysia yang guna app kami di ${town}.`,
          `Percuma ${months} bulan (tempoh pilot) hingga ${end}. Tiada bayaran, tiada kad diperlukan.`,
          `Tip: tambah gambar kedai, tawaran istimewa untuk pelancong${food ? " dan sijil halal (jika ada)" : ""} supaya pelanggan lebih yakin.`],
      },
      remind: {
        subject: `Tempoh percuma ${n} tamat dalam ${days} hari`,
        paras: [
          `Tempoh percuma ${months} bulan untuk ${n} tamat pada ${end}.`,
          `Untuk teruskan selepas itu: Verified ${p}/tahun · Featured (pilihan) ${p}/bulan.`,
          `Balas e-mel ini untuk teruskan, dan kami akan hantar butiran bayaran.`],
      },
      hi: `Salam pemilik ${n},`, btn: "Urus kedai saya", reply: "Ada soalan? Balas sahaja e-mel ini.",
      stop_q: "Tidak mahu terima e-mel ini?", stop: "Berhenti langganan",
    },
    id: {
      welcome: {
        subject: `Selamat datang di NBN Travel – ${n}`,
        paras: [
          `Terima kasih telah mendaftarkan toko Anda di NBN Travel. Toko Anda akan ditampilkan kepada wisatawan Malaysia yang memakai aplikasi kami di ${town}.`,
          `Gratis ${months} bulan (masa uji coba) sampai ${end}. Tanpa biaya, tanpa kartu.`,
          `Tips: tambahkan foto toko, penawaran khusus untuk wisatawan${food ? " dan sertifikat halal (jika ada)" : ""} agar pelanggan lebih yakin.`],
      },
      remind: {
        subject: `Masa gratis ${n} berakhir dalam ${days} hari`,
        paras: [
          `Masa gratis ${months} bulan untuk ${n} berakhir pada ${end}.`,
          `Untuk lanjut setelah itu: Verified ${p}/tahun · Featured (opsional) ${p}/bulan.`,
          `Balas email ini untuk melanjutkan, dan kami akan mengirim detail pembayaran.`],
      },
      hi: `Halo pemilik ${n},`, btn: "Kelola toko saya", reply: "Ada pertanyaan? Cukup balas email ini.",
      stop_q: "Tidak ingin menerima email ini?", stop: "Berhenti berlangganan",
    },
    en: {
      welcome: {
        subject: `Welcome to NBN Travel – ${n}`,
        paras: [
          `Thank you for listing your shop with NBN Travel. Your shop will be shown to Malaysian travellers using our app in ${town}.`,
          `Free for ${months} months (pilot) until ${end}. No payment, no card needed.`,
          `Tip: add a shop photo, a traveller deal${food ? " and your halal certificate (if you have one)" : ""} so customers trust you more.`],
      },
      remind: {
        subject: `Free period for ${n} ends in ${days} days`,
        paras: [
          `The free ${months}-month pilot for ${n} ends on ${end}.`,
          `To continue after that: Verified ${p}/year · Featured (optional) ${p}/month.`,
          `Reply to this email to continue and we will send you the payment details.`],
      },
      hi: `Dear owner of ${n},`, btn: "Manage my shop", reply: "Questions? Just reply to this email.",
      stop_q: "Don't want these emails?", stop: "Unsubscribe",
    },
  }[lang];
  const body = kind === "welcome" ? T.welcome : T.remind;
  return { subject: body.subject, hi: T.hi, paras: body.paras, btn: T.btn, reply: T.reply, stop_q: T.stop_q, stop: T.stop };
}

function render(t: Txt, lang: Lang, stopUrl: string) {
  const manage = `${SITE}/merchant.html`;
  const html = `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(t.subject)}</title></head>
<body style="margin:0;padding:0;background:#FFF8E7;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFF8E7;"><tr><td align="center" style="padding:16px 10px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:12px;border-top:4px solid #8B1E1E;font-family:Arial,Helvetica,sans-serif;color:#222;">
<tr><td style="padding:18px 22px 4px;font-size:24px;font-weight:800;letter-spacing:.3px;">
<a href="${SITE}/" style="text-decoration:none;color:#8B1E1E;">NBN <span style="color:#C9A227;">Travel</span></a></td></tr>
<tr><td style="padding:8px 22px 4px;font-size:16px;line-height:1.5;">
<p style="margin:0 0 12px;font-weight:bold;">${esc(t.hi)}</p>
${t.paras.map((x) => `<p style="margin:0 0 12px;">${esc(x)}</p>`).join("\n")}
</td></tr>
<tr><td style="padding:4px 22px 18px;">
<a href="${manage}" style="display:inline-block;background:#8B1E1E;color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px;padding:12px 22px;border-radius:8px;">${esc(t.btn)}</a>
<p style="margin:14px 0 0;font-size:14px;color:#555;">${esc(t.reply)}</p>
</td></tr>
<tr><td style="padding:12px 22px 18px;border-top:2px solid #C9A227;font-size:12px;line-height:1.5;color:#777;">
NBN Travel · ${esc(COMPANY)} · <a href="mailto:${REPLY_TO}" style="color:#777;">${REPLY_TO}</a><br>
${esc(t.stop_q)} <a href="${esc(stopUrl)}" style="color:#8B1E1E;">${esc(t.stop)}</a>
</td></tr></table></td></tr></table></body></html>`;
  const text = [t.hi, "", ...t.paras.flatMap((x) => [x, ""]), `${t.btn}: ${manage}`, t.reply, "", "--",
    `NBN Travel · ${COMPANY} · ${REPLY_TO}`, `${t.stop}: ${stopUrl}`].join("\n");
  return { html, text };
}

async function sendMail(to: string, subject: string, html: string, text: string, stopUrl: string, oneClick: string) {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) return { ok: false, id: null, error: "no RESEND_API_KEY" };
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: FROM, to: [to], reply_to: REPLY_TO, subject, html, text,
      headers: { "List-Unsubscribe": `<${oneClick}>, <mailto:${REPLY_TO}?subject=unsubscribe>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    }),
  });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, id: (j as any).id ?? null, error: r.ok ? null : String((j as any).message || r.status) };
}

async function links(key: string, email: string, lang: Lang) {
  const e = b64u(email.toLowerCase()), s = await hmac(key, "stop:" + email.toLowerCase());
  return {
    page: `${SITE}/stop.html?e=${e}&s=${s}&l=${lang}`,
    oneClick: `${FN_URL}?action=stop&e=${e}&s=${s}`,
  };
}

// Reserve, write and send one email; record the result.
async function sendOne(sb: DB, key: string, shopId: string, kind: Kind) {
  const { data: c, error } = await sb.rpc("travel_mail_claim", { p_shop: shopId, p_kind: kind });
  if (error) return { shop_id: shopId, kind, result: "error", error: error.message };
  if (!c) return { shop_id: shopId, kind, result: "skipped" };
  const shop = c.shop as Shop, to = c.email as string;
  // Town list first (the merchant page may not send a country, so the column can default to TH), then the column.
  const known = (await townCountry(shop.town)) || (["TH", "ID", "MY"].includes(String(shop.country)) ? String(shop.country) : null);
  const cc = known || "TH";
  const lang = pickLang(shop.lang, known);
  const t = texts(kind, lang, shop, cc);
  const l = await links(key, to, lang);
  const { html, text } = render(t, lang, l.page);
  let res;
  try { res = await sendMail(to, t.subject, html, text, l.page, l.oneClick); }
  catch (e) { res = { ok: false, id: null, error: String((e as Error).message || e) }; }
  await sb.rpc("travel_mail_done", { p_id: c.log_id, p_ok: res.ok, p_provider: res.id, p_error: res.error, p_lang: lang });
  return { shop_id: shopId, kind, lang, result: res.ok ? "sent" : "failed", error: res.error };
}

// ---------- handler ----------
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const sb = db();
  const url = new URL(req.url);
  let body: Record<string, any> = {};
  if (req.method === "POST" && (req.headers.get("content-type") || "").includes("application/json")) body = await req.json().catch(() => ({}));
  const q = (k: string) => (body[k] ?? url.searchParams.get(k) ?? "") as string;
  const action = q("action");
  const key = await mailKey(sb);
  if (!key) return json({ error: "run travel_mail.sql first" }, 500);

  // Unsubscribe: POST only (GET from link scanners must not unsubscribe anyone).
  if (action === "stop") {
    if (req.method !== "POST") return json({ error: "use POST" }, 405);
    let email = "";
    try { email = unb64u(q("e")).toLowerCase().trim(); } catch (_) { /* bad link */ }
    if (!email || q("s") !== (await hmac(key, "stop:" + email))) return json({ error: "bad_link" }, 400);
    const { error } = await sb.rpc("travel_mail_stop", { p_email: email });
    return json(error ? { error: "error" } : { ok: true });
  }

  if (req.headers.get("x-mail-key") !== key) return json({ error: "forbidden" }, 403);

  if (action === "welcome") {
    if (!body.shop_id) return json({ error: "shop_id" }, 400);
    if (!Deno.env.get("RESEND_API_KEY")) return json({ ok: false, error: "no RESEND_API_KEY" }); // daily run retries within 3 days
    return json(await sendOne(sb, key, String(body.shop_id), "welcome"));
  }

  if (action === "daily") {
    if (!Deno.env.get("RESEND_API_KEY")) return json({ ok: false, error: "no RESEND_API_KEY" });
    const { data: due, error } = await sb.rpc("travel_mail_due");
    if (error) return json({ error: error.message }, 500);
    const out = [];
    for (const d of (due ?? []).slice(0, MAX_PER_RUN)) {
      out.push(await sendOne(sb, key, d.shop_id, d.kind as Kind));
      await sleep(600); // Resend: max 2 requests/second
    }
    return json({ ok: true, due: (due ?? []).length, done: out });
  }

  if (action === "test") {
    const to = String(body.to || "").trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return json({ error: "to" }, 400);
    const kind = (["welcome", "trial_14", "trial_3"].includes(body.kind) ? body.kind : "welcome") as Kind;
    const cc = ["TH", "ID", "MY"].includes(body.country) ? body.country : "TH";
    const lang = pickLang(body.lang, cc);
    const now = Date.now(), daysLeft = kind === "trial_3" ? 3 : kind === "trial_14" ? 14 : 90;
    const shop: Shop = { id: "test", name: cc === "ID" ? "Warung Contoh" : cc === "MY" ? "Kedai Contoh" : "ร้านตัวอย่าง (Sample Shop)",
      town: cc === "ID" ? "Batam" : cc === "MY" ? "Langkawi" : "Hat Yai", category: "restaurant", halal: true,
      created_at: new Date(now - (90 - daysLeft) * 86400000).toISOString(), trial_until: new Date(now + daysLeft * 86400000 - 3600000).toISOString() };
    const t = texts(kind, lang, shop, cc);
    const l = await links(key, to, lang);
    const { html, text } = render(t, lang, l.page);
    if (body.dry) return json({ subject: t.subject, html, text });
    return json({ lang, ...(await sendMail(to, "[TEST] " + t.subject, html, text, l.page, l.oneClick)) });
  }

  return json({ error: "unknown_action" }, 400);
});
