// KolabKu owner dashboard numbers (8 Dec 2026). Admin-only action "stats" in index.ts.
// Read-only. Returns counts and masked contacts only: no secrets, no full customer emails, nothing logged.
// "Users" = KolabKu users (people with a kk_credits row, created on first app open). The Supabase auth
// table is shared with other ngambelini apps, so its total is returned separately as all_accounts.

export const TZ_MS = 8 * 3600_000; // Malaysia time (UTC+8) for "today" / "this month"
// Rough RM value of 1 unit of each currency (for the RM revenue tile only; estimate).
export const FX_RM: Record<string, number> = { myr: 1, idr: 0.00028, php: 0.076, thb: 0.13, vnd: 0.00017, brl: 0.78, usd: 4.3, sgd: 3.3 };
export const ZERO_DECIMAL = new Set(["vnd", "jpy", "krw"]); // Stripe smallest unit = whole unit (IDR is x100 in Stripe)
export const SUB_PLANS = new Set(["lite", "starter", "pro"]);
const WA_RE = /^wa(\d{6,15})@wa\.ngambelini\.com$/i;

export type Raw = {
  authUsers: { id: string; email?: string | null; created_at: string; last_sign_in_at?: string | null; app_metadata?: any }[];
  credits: { user_id: string; video_credits: number; dub_credits: number; photo_credits: number; lipsync_credits: number; updated_at?: string | null }[];
  usage: { user_id: string; action: string; created_at: string; meta: any }[]; // last 30 days
  payments: { ref?: string; user_id: string; plan: string; amount: number; currency: string; created_at: string }[];
  earlyBird: { enabled: boolean; cap: number; bonus_dubs?: number; bonus_lipsync?: number; lock_months?: number } | null;
  ebClaims: number;
  alerts: { at: string; kind?: string; reason?: string; detail?: any; seen?: boolean }[];
  elRemaining: number | null;
  elMin: number | null;
};

// ---------------- masking ----------------
export function maskContact(email: string | null | undefined): string {
  const e = (email || "").toLowerCase().trim();
  if (!e) return "—";
  const wa = e.match(WA_RE);
  if (wa) {
    let d = wa[1];
    if (d.startsWith("60")) d = "0" + d.slice(2); // Malaysian number -> local 01x...
    else d = "+" + d;
    return d.length > 7 ? `${d.slice(0, 3)}-****${d.slice(-4)}` : "****" + d.slice(-3);
  }
  const at = e.indexOf("@");
  if (at < 0) return e.slice(0, 3) + "***";
  return e.slice(0, Math.min(3, at)) + "***" + e.slice(at);
}
export function signInType(u: { email?: string | null; app_metadata?: any }): "whatsapp" | "google" | "email" {
  if (WA_RE.test((u.email || "").trim())) return "whatsapp";
  const am = u.app_metadata || {};
  if (am.provider === "google" || (Array.isArray(am.providers) && am.providers.includes("google"))) return "google";
  return "email";
}
export const major = (amount: number, cur: string) => (Number(amount) || 0) / (ZERO_DECIMAL.has((cur || "").toLowerCase()) ? 1 : 100);
export const toRM = (amount: number, cur: string) => { const c = (cur || "").toLowerCase(); return c in FX_RM ? major(amount, c) * FX_RM[c] : 0; };
const r2 = (n: number) => Math.round(n * 100) / 100;
// Malaysia-time day key "YYYY-MM-DD"
export const dayKey = (t: string | number) => new Date(new Date(t).getTime() + TZ_MS).toISOString().slice(0, 10);

// ---------------- pure compute (unit-tested) ----------------
export function compute(raw: Raw, now: number, admins: string[]) {
  const adminSet = new Set(admins.map((a) => a.toLowerCase()));
  const today = dayKey(now);
  const monthKey = today.slice(0, 7);
  const ago = (d: number) => now - d * 864e5;
  const byId = new Map(raw.authUsers.map((u) => [u.id, u]));

  // KolabKu users = credit rows that map to a real auth user
  const kkIds = raw.credits.map((c) => c.user_id).filter((id) => byId.has(id));
  const kkUsers = kkIds.map((id) => byId.get(id)!);
  const isAdmin = (id: string) => adminSet.has((byId.get(id)?.email || "").toLowerCase());

  const types = { google: 0, whatsapp: 0, email: 0 };
  let today_ = 0, d7 = 0, d30 = 0;
  const daily = new Map<string, number>();
  for (let i = 29; i >= 0; i--) daily.set(dayKey(now - i * 864e5), 0);
  for (const u of kkUsers) {
    types[signInType(u)]++;
    const t = new Date(u.created_at).getTime();
    const k = dayKey(t);
    if (k === today) today_++;
    if (t >= ago(7)) d7++;
    if (t >= ago(30)) d30++;
    if (daily.has(k)) daily.set(k, daily.get(k)! + 1);
  }

  // last country per user from usage meta (newest first)
  const usageNewest = [...raw.usage].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const country = new Map<string, string>();
  for (const x of usageNewest) { const c = x.meta && typeof x.meta === "object" ? x.meta.country : null; if (c && !country.has(x.user_id)) country.set(x.user_id, String(c).slice(0, 3)); }
  const byCountry: Record<string, number> = {};
  for (const id of kkIds) { const c = country.get(id) || "?"; byCountry[c] = (byCountry[c] || 0) + 1; }

  // payments
  const pays = [...raw.payments].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const perCur: Record<string, { count: number; total: number }> = {};
  let monthRM = 0, totalRM = 0;
  const lastPlan = new Map<string, { plan: string; at: string }>();
  const payers = new Set<string>();
  for (const p of pays) {
    const c = (p.currency || "?").toLowerCase();
    perCur[c] ??= { count: 0, total: 0 };
    perCur[c].count++; perCur[c].total = r2(perCur[c].total + major(p.amount, c));
    const rm = toRM(p.amount, c); totalRM += rm;
    if (dayKey(p.created_at).slice(0, 7) === monthKey) monthRM += rm;
    payers.add(p.user_id);
    if (SUB_PLANS.has(p.plan) && !lastPlan.has(p.user_id)) lastPlan.set(p.user_id, { plan: p.plan, at: p.created_at });
  }
  // MRR estimate: each user's latest subscription payment in the last 35 days counts once
  const mrrByPlan: Record<string, { subs: number; rm: number }> = {};
  let mrr = 0;
  const seen = new Set<string>();
  for (const p of pays) {
    if (!SUB_PLANS.has(p.plan) || seen.has(p.user_id)) continue;
    seen.add(p.user_id);
    if (new Date(p.created_at).getTime() < ago(35)) continue;
    const rm = toRM(p.amount, p.currency);
    mrrByPlan[p.plan] ??= { subs: 0, rm: 0 };
    mrrByPlan[p.plan].subs++; mrrByPlan[p.plan].rm = r2(mrrByPlan[p.plan].rm + rm); mrr += rm;
  }

  // customers table (latest 200 by sign-up)
  const credit = new Map(raw.credits.map((c) => [c.user_id, c]));
  const lastActive = new Map<string, string>();
  for (const x of usageNewest) if (!lastActive.has(x.user_id)) lastActive.set(x.user_id, x.created_at);
  const customers = kkUsers
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 200)
    .map((u) => {
      const c = credit.get(u.id)!;
      return {
        id: u.id.slice(0, 8), contact: maskContact(u.email), via: signInType(u), admin: isAdmin(u.id),
        created: u.created_at, last_sign_in: u.last_sign_in_at || null, last_active: lastActive.get(u.id) || null,
        country: country.get(u.id) || null,
        credits: { dub: c.dub_credits ?? 0, video: c.video_credits ?? 0, photo: c.photo_credits ?? 0, lipsync: c.lipsync_credits ?? 0 },
        plan: lastPlan.get(u.id)?.plan || (payers.has(u.id) ? "extra" : null),
      };
    });

  // outstanding credits (customers only, admins excluded — they don't spend credits)
  const outstanding = { dub: 0, video: 0, photo: 0, lipsync: 0 };
  for (const c of raw.credits) {
    if (!byId.has(c.user_id) || isAdmin(c.user_id)) continue;
    outstanding.dub += c.dub_credits || 0; outstanding.video += c.video_credits || 0;
    outstanding.photo += c.photo_credits || 0; outstanding.lipsync += c.lipsync_credits || 0;
  }

  // usage today / 7 days
  const W = ["dub", "dub_premium", "dub_el_fallback", "localise", "analyse", "photo_video", "photo_edit", "script", "cover", "render_saved", "downloaded"] as const;
  const usage: Record<string, { today: number; d7: number }> = {};
  for (const k of W) usage[k] = { today: 0, d7: 0 };
  const act7 = new Set<string>(), actToday = new Set<string>();
  for (const x of raw.usage) {
    const t = new Date(x.created_at).getTime();
    if (t < ago(7)) continue;
    const isToday = dayKey(t) === today;
    const bump = (k: string) => { if (!usage[k]) usage[k] = { today: 0, d7: 0 }; usage[k].d7++; if (isToday) usage[k].today++; };
    if (x.action !== "client") { act7.add(x.user_id); if (isToday) actToday.add(x.user_id); }
    if (x.action === "client") continue;
    if (["script", "trends", "replies", "planner", "script_styles", "voice_brief"].includes(x.action)) { bump("script"); continue; }
    if (x.action === "dub_sample") continue;
    bump(x.action);
    if (x.action === "dub" && x.meta?.premium) { bump("dub_premium"); if (x.meta?.fallback) bump("dub_el_fallback"); }
  }

  const alerts = [...raw.alerts].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 10).map((a) => ({
    at: a.at, kind: a.kind || null, reason: a.reason || null, seen: !!a.seen,
    country: a.detail?.country ?? null, err: a.detail?.err ? String(a.detail.err).slice(0, 120) : null,
    remaining: a.detail?.remaining ?? null,
  }));

  const eb = raw.earlyBird;
  return {
    ok: true,
    generated_at: new Date(now).toISOString(),
    tz: "Asia/Kuala_Lumpur",
    users: {
      total: kkUsers.length, new_today: today_, new_7d: d7, new_30d: d30, by_type: types,
      by_country: byCountry, daily_30d: [...daily].map(([day, n]) => ({ day, n })),
      all_accounts: raw.authUsers.length, active_today: actToday.size, active_7d: act7.size,
    },
    customers,
    payments: {
      count: pays.length, payers: payers.size, per_currency: perCur,
      revenue_month_rm: r2(monthRM), revenue_total_rm: r2(totalRM),
      mrr_rm: r2(mrr), mrr_by_plan: mrrByPlan, fx_note: "Non-MYR converted at rough fixed rates (estimate).",
      last: pays.slice(0, 20).map((p) => ({ plan: p.plan, amount: r2(major(p.amount, p.currency)), currency: (p.currency || "").toUpperCase(), at: p.created_at })),
    },
    early_bird: eb ? { enabled: !!eb.enabled, cap: eb.cap ?? 0, claimed: raw.ebClaims, bonus_dubs: eb.bonus_dubs ?? null, bonus_lipsync: eb.bonus_lipsync ?? null, lock_months: eb.lock_months ?? null } : null,
    credits_outstanding: outstanding,
    usage,
    alerts,
    elevenlabs: { remaining: raw.elRemaining, min: raw.elMin },
  };
}

// ---------------- data loading (service-role client) ----------------
async function all(sb: any, table: string, cols: string, mod: (q: any) => any = (q) => q, max = 20000) {
  const out: any[] = [];
  for (let from = 0; from < max; from += 1000) {
    const { data, error } = await mod(sb.from(table).select(cols)).range(from, from + 999);
    if (error) throw new Error(`${table}: ${error.message || error}`);
    out.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  return out;
}
async function authUsers(sb: any) {
  const out: any[] = [];
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error("auth: " + (error.message || error));
    const us = data?.users || [];
    for (const u of us) out.push({ id: u.id, email: u.email, created_at: u.created_at, last_sign_in_at: u.last_sign_in_at, app_metadata: { provider: u.app_metadata?.provider, providers: u.app_metadata?.providers } });
    if (us.length < 1000) break;
  }
  return out;
}

export async function loadRaw(sb: any, now: number, deps: { elRemaining?: () => Promise<number>; elMin?: () => Promise<number> } = {}): Promise<Raw> {
  const since30 = new Date(now - 31 * 864e5).toISOString();
  const safe = async <T>(p: Promise<T>, d: T) => { try { return await p; } catch { return d; } };
  const [au, credits, usage, payments, ebRow, ebCount, alerts, elRemaining, elMin] = await Promise.all([
    authUsers(sb),
    all(sb, "kk_credits", "user_id, video_credits, dub_credits, photo_credits, lipsync_credits, updated_at"),
    all(sb, "kk_usage", "user_id, action, created_at, country:meta->>country, premium:meta->premium, fallback:meta->>fallback", (q) => q.gte("created_at", since30).order("created_at", { ascending: false })),
    safe(all(sb, "kk_payments", "ref, user_id, plan, amount, currency, created_at", (q) => q.order("created_at", { ascending: false })), []),
    safe(sb.from("kk_early_bird").select("enabled, cap, bonus_dubs, bonus_lipsync, lock_months").maybeSingle().then((r: any) => r.data || null), null),
    safe(sb.from("kk_early_bird_claims").select("user_id", { count: "exact", head: true }).then((r: any) => r.count || 0), 0),
    safe(sb.from("kk_alerts").select("at, kind, reason, detail, seen").order("at", { ascending: false }).limit(10).then((r: any) => r.data || []), []),
    deps.elRemaining ? safe(deps.elRemaining(), null) : Promise.resolve(null),
    deps.elMin ? safe(deps.elMin(), null) : Promise.resolve(null),
  ]);
  // only three meta fields are read from the DB (client logs carry user agents/messages; never fetched)
  const slim = usage.map((x: any) => ({ user_id: x.user_id, action: x.action, created_at: x.created_at, meta: { country: x.country ?? null, premium: x.premium === true || x.premium === "true", fallback: x.fallback ?? null } }));
  return { authUsers: au, credits, usage: slim, payments, earlyBird: ebRow, ebClaims: ebCount, alerts, elRemaining, elMin };
}

export async function stats(sb: any, admins: string[], deps: { now?: number; elRemaining?: () => Promise<number>; elMin?: () => Promise<number> } = {}) {
  const now = deps.now ?? Date.now();
  const raw = await loadRaw(sb, now, deps);
  const out: any = compute(raw, now, admins);
  // KolabKu ads monitor (17 Dec 2026): per-country traffic; errors never break stats
  out.traffic = await traffic(sb, now, raw).catch((e: any) => ({ error: String(e?.message || e) }));
  return out;
}

// ---------------- KolabKu ads & traffic monitor (17 Dec 2026) ----------------
const KK_ROWS = ["MY", "ID", "PH", "TH", "VN", "BR", "IN"] as const;
const KK_TZ_OFFSET_MS = 8 * 3600e3; // Malaysia time, same as the rest of the dashboard

function kkCC(raw: string | null | undefined): string {
  const c = String(raw || "").trim();
  if (/^ta-?IN$|^ta-$|^IN$/i.test(c)) return "IN"; // Tamil Nadu / India
  const u = c.toUpperCase();
  return (KK_ROWS as readonly string[]).includes(u) ? u : "OTHER";
}
function kkSrc(s: string | null | undefined): string {
  const v = String(s || "").toLowerCase();
  if (!v || v === "kolabku" || v === "direct") return "direct";
  if (/^(fb|facebook|ai_meta|meta)/.test(v)) return "facebook";
  if (/^(ig|instagram)/.test(v)) return "instagram";
  if (/^(tt|tiktok|ai_tiktok)/.test(v)) return "tiktok";
  if (/^(google|ai_google)/.test(v)) return "google";
  if (/^(wa|whatsapp)/.test(v)) return "whatsapp";
  return "other";
}

type W = { d1: number; d7: number; d30: number };
const w0 = (): W => ({ d1: 0, d7: 0, d30: 0 });

export async function traffic(sb: any, now: number, raw: { authUsers: any[]; credits: any[]; usage: any[] }) {
  const since30 = new Date(now - 31 * 864e5).toISOString();
  const dayStart = (() => { const m = now + KK_TZ_OFFSET_MS; return m - (m % 864e5) - KK_TZ_OFFSET_MS; })(); // today 00:00 MYT
  // owner asked 20 Dec 2026: count only from the landing/app fix (7:30pm MYT), older rows ignored
  const RESET_AT = Date.parse("2026-12-20T11:30:00Z");
  const win = (t: number) => ({ d1: t >= dayStart && t >= RESET_AT, d7: t >= now - 7 * 864e5 && t >= RESET_AT, d30: t >= now - 30 * 864e5 && t >= RESET_AT });

  // events: only KolabKu rows, only the 4 columns needed
  const ev: any[] = await all(sb, "events", "sid, at, src, detail",
    (q: any) => q.gte("at", since30).or("src.eq.kolabku,detail.like.kk1*").order("at", { ascending: true }));

  const metrics = ["landing", "app", "grants", "signups", "videos", "susila", "official"] as const;
  const countries: Record<string, Record<string, W>> = {};
  for (const c of [...KK_ROWS, "OTHER"]) { countries[c] = {}; for (const m of metrics) countries[c][m] = w0(); }

  // distinct browsers per (country, metric, window)
  const seen = new Map<string, Set<string>>();
  const addDistinct = (cc: string, m: string, sid: string, t: number) => {
    const ww = win(t);
    for (const k of ["d1", "d7", "d30"] as const) {
      if (!ww[k]) continue;
      const key = cc + "|" + m + "|" + k;
      let s = seen.get(key); if (!s) seen.set(key, (s = new Set()));
      if (!s.has(sid)) { s.add(sid); (countries[cc][m] as any)[k]++; }
    }
  };
  const addCount = (cc: string, m: string, t: number) => {
    const ww = win(t); for (const k of ["d1", "d7", "d30"] as const) if (ww[k]) (countries[cc][m] as any)[k]++;
  };

  const referrers: Record<string, W> = {};
  const refSeen = new Map<string, Set<string>>();
  const funnel: Record<string, Record<string, W>> = {}; const fSeen = new Set<string>();
  const camps = new Map<string, { camp: string; src: string; medium: string; cc: string; visits: Set<string>; app: Set<string>; clicks: number }>();

  for (const e of ev) {
    const t = new Date(e.at).getTime(), d = String(e.detail || ""), sid = String(e.sid || "");
    if (!sid) continue;
    if (e.src === "kolabku" && d.startsWith("kk_view:")) { addDistinct(kkCC(d.slice(8)), "app", sid, t); continue; }
    if (!d.startsWith("kk1")) continue;
    const [kind, page, ccRaw, medOrClick, camp] = d.split("|");
    const cc = kkCC(ccRaw);
    if (kind === "kk1") {
      if (page === "landing" || page === "grants") addDistinct(cc, page, sid, t);
      // (app page views are counted from kk_view above; kk1|app rows only feed referrers/campaigns)
      const src = kkSrc(e.src);
      const ww = win(t);
      for (const k of ["d1", "d7", "d30"] as const) {
        if (!ww[k]) continue;
        const key = src + "|" + k; let s = refSeen.get(key); if (!s) refSeen.set(key, (s = new Set()));
        if (!s.has(sid)) { s.add(sid); (referrers[src] ??= w0())[k]++; }
      }
      if (camp) {
        const key = camp + "|" + String(e.src || "").toLowerCase() + "|" + (medOrClick || "");
        let c = camps.get(key);
        if (!c) camps.set(key, (c = { camp, src: String(e.src || "").toLowerCase().slice(0, 30), medium: medOrClick || "", cc, visits: new Set(), app: new Set(), clicks: 0 }));
        if (t >= now - 30 * 864e5 && t >= RESET_AT) { c.visits.add(sid); if (page === "app") c.app.add(sid); }
      }
    } else if (kind === "kk1c") {
      if (medOrClick === "susila" || medOrClick === "official") addCount(cc, medOrClick, t);
      if (camp && (medOrClick === "susila" || medOrClick === "official")) { for (const c of camps.values()) if (c.camp === camp) { c.clicks++; break; } }
      // landing funnel (20 Dec 2026): distinct browsers per country per step
      if (page === "landing" && /^(v_play|v_8s|v_sound|t5|t15|t30|t60|s50|s90|cta)$/.test(medOrClick || "")) {
        const ww = win(t);
        for (const k of ["d1", "d7", "d30"] as const) {
          if (!ww[k]) continue;
          const key = cc + "|" + medOrClick + "|" + k + "|" + sid; if (fSeen.has(key)) continue; fSeen.add(key);
          const row = (funnel[cc] ||= {}); ((row[medOrClick] ||= w0()) as any)[k]++;
        }
      }
    }
  }

  // sign-ups: KolabKu accounts created in the window; country = first country they used (kk_usage meta)
  const firstCountry = new Map<string, string>();
  for (const x of [...raw.usage].sort((a, b) => a.created_at.localeCompare(b.created_at))) {
    const c = x.meta?.country; if (c && !firstCountry.has(x.user_id)) firstCountry.set(x.user_id, String(c));
  }
  const byId = new Map(raw.authUsers.map((u: any) => [u.id, u]));
  for (const cr of raw.credits) {
    const u = byId.get(cr.user_id); if (!u) continue;
    addCount(kkCC(firstCountry.get(u.id) || ""), "signups", new Date(u.created_at).getTime());
  }
  // videos made: dubs + photo videos, country from kk_usage meta
  for (const x of raw.usage) {
    if (x.action !== "dub" && x.action !== "photo_video") continue;
    addCount(kkCC(x.meta?.country), "videos", new Date(x.created_at).getTime());
  }

  return {
    since: since30,
    countries,
    referrers,
    funnel, campaigns: [...camps.values()]
      .map((c) => ({ camp: c.camp, src: c.src, medium: c.medium, cc: c.cc, visits30: c.visits.size, app30: c.app.size, clicks30: c.clicks }))
      .sort((a, b) => b.visits30 - a.visits30).slice(0, 40),
    notes: {
      signups: "country = first country the user picked in the app; accounts with no use yet count as OTHER",
      app: "distinct browsers that opened the app (kk_view)",
    },
  };
}
