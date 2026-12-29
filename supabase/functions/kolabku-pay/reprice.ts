// KolabKu price switch (8 Dec 2026, agreed go-live prices). Admin action "reprice" in index.ts.
// For each product (exact name): keep ONE active price with exactly these amounts; create it if missing,
// then archive every other active price of that product. dry=true only reads and reports.
// Amounts are Stripe smallest units: MYR/IDR/PHP/THB/BRL/INR x100, VND has no decimals.
// 17 Dec 2026: India (INR) added. Owner-locked: Lite ₹77, Starter ₹149, Pro ₹599, Extra AI Video ₹239. Other currencies unchanged.
// Existing subscriptions are never moved by archiving (Stripe keeps them on their old price).
export type Amounts = { myr: number; idr: number; php: number; thb: number; vnd: number; brl: number; inr: number };
export type Target = { product: string; recurring: boolean; nick: string; amounts: Amounts };
export const TARGETS: Target[] = [
  { product: "KolabKu Lite", recurring: true, nick: "Lite monthly 9.95", amounts: { myr: 995, idr: 3200000, php: 13100, thb: 7700, vnd: 59000, brl: 1310, inr: 7700 } },
  { product: "KolabKu Starter", recurring: true, nick: "Starter monthly 18.95", amounts: { myr: 1895, idr: 6800000, php: 24800, thb: 14900, vnd: 122000, brl: 2480, inr: 14900 } },
  { product: "KolabKu Pro", recurring: true, nick: "Pro monthly 39.20", amounts: { myr: 3920, idr: 16700000, php: 65300, thb: 34700, vnd: 248000, brl: 5990, inr: 59900 } },
  { product: "KolabKu Extra AI Video", recurring: false, nick: "Extra AI Video 13.91", amounts: { myr: 1391, idr: 4100000, php: 15800, thb: 9500, vnd: 68000, brl: 1670, inr: 23900 } },
];
// Stripe form encoding (moved here from index.ts so tests can check the exact request bodies)
export function form(o: Record<string, unknown>, pre = "", out: string[] = []): string[] {
  for (const [k, v] of Object.entries(o)) {
    if (v === undefined || v === null) continue;
    const key = pre ? `${pre}[${k}]` : k;
    if (typeof v === "object") form(v as Record<string, unknown>, key, out);
    else out.push(encodeURIComponent(key) + "=" + encodeURIComponent(String(v)));
  }
  return out;
}

const OTHER = ["idr", "php", "thb", "vnd", "brl", "inr"] as const;

// Rough floor check: every currency must be worth at least Stripe's MYR minimum charge (RM2.00) after conversion.
// Conservative rates (MYR per 1 major unit, rounded down); only used to warn, never to block.
const MYR_PER = { myr: 1, idr: 0.00025, php: 0.07, thb: 0.12, vnd: 0.00016, brl: 0.7, inr: 0.045 };
const DECIMALS = { myr: 2, idr: 2, php: 2, thb: 2, vnd: 0, brl: 2, inr: 2 };
export function belowMinimum(a: Amounts, minMyr = 2) {
  const out: string[] = [];
  for (const [cur, v] of Object.entries(a) as [keyof Amounts, number][]) {
    const myr = (v / 10 ** DECIMALS[cur]) * MYR_PER[cur];
    if (myr < minMyr) out.push(`${cur} ${v} ≈ RM${myr.toFixed(2)} < RM${minMyr}`);
  }
  return out;
}

export function matches(p: any, t: Target) {
  if (!p || p.currency !== "myr" || p.unit_amount !== t.amounts.myr) return false;
  if (t.recurring ? p.recurring?.interval !== "month" : !!p.recurring) return false;
  for (const c of OTHER) if (p.currency_options?.[c]?.unit_amount !== t.amounts[c]) return false;
  return true;
}
export function priceBody(productId: string, t: Target) {
  const co: Record<string, unknown> = {};
  for (const c of OTHER) co[c] = { unit_amount: t.amounts[c] };
  const body: Record<string, unknown> = { product: productId, currency: "myr", unit_amount: t.amounts.myr, currency_options: co, nickname: t.nick };
  if (t.recurring) body.recurring = { interval: "month" };
  return body;
}

type Stripe = (path: string, body?: Record<string, unknown>) => Promise<any>;
export async function reprice(stripe: Stripe, dry: boolean, targets = TARGETS) {
  const out: any[] = [];
  for (const t of targets) {
    const r: any = { product: t.product, dry, warn: belowMinimum(t.amounts) };
    try {
      const prods = await stripe("products/search?query=" + encodeURIComponent(`name:'${t.product}' AND active:'true'`));
      const exact = (prods.data || []).filter((p: any) => p.name === t.product);
      if (exact.length !== 1) { r.action = exact.length ? "error_many_products" : "error_no_product"; out.push(r); continue; }
      const prod = exact[0]; r.product_id = prod.id;
      const list = await stripe(`prices?product=${prod.id}&active=true&limit=100&expand[]=data.currency_options`);
      const active: any[] = list.data || [];
      const keep = active.find((p) => matches(p, t));
      const archive = active.filter((p) => p !== keep).map((p) => p.id);
      r.old = active.filter((p) => p !== keep).map((p) => ({ id: p.id, myr: p.unit_amount, nickname: p.nickname || null }));
      if (keep && !archive.length) { r.action = "skip_already_set"; r.price = keep.id; out.push(r); continue; }
      r.action = keep ? "archive_only" : "create_and_archive";
      r.archive = archive;
      if (dry) { r.would_create = keep ? null : priceBody(prod.id, t); r.price = keep?.id || null; out.push(r); continue; }
      const price = keep || await stripe("prices", priceBody(prod.id, t));
      r.price = price.id; r.created = !keep;
      r.archived = [];
      // Stripe refuses to archive a product's default price: point the default at the new price first.
      const dp = typeof prod.default_price === "string" ? prod.default_price : prod.default_price?.id;
      if (dp && dp !== price.id && archive.includes(dp)) { await stripe("products/" + prod.id, { default_price: price.id }); r.default_set = price.id; }
      for (const id of archive) { await stripe("prices/" + id, { active: "false" }); r.archived.push(id); }
    } catch (e) { r.action = r.action || "error"; r.error = String((e as Error).message || e); }
    out.push(r);
  }
  return out;
}
