// Dry run: 6 sample members over 14 days, hourly ticks. Shows who would get what and when. Sends nothing.
// deno run dryrun.ts
import { decide, COUNTS_AS_NUDGE, Member, Sent, Facts } from "./rules.ts";
const H = 3600e3, D = 24 * H;
const T0 = Date.UTC(2026, 11, 25, 0, 0); // 25 Dec 08:00 MYT
const L = { rewards: "https://ngambelini.com/?shop=1&tab=wallet", app: "https://ngambelini.com/" };
type S = { m: Member; facts: (t: number) => Facts; log: Sent[]; replies?: number[]; stopAt?: number };
const mk = (o: Partial<Member>): Member => ({ id: "x", name: "x", phone: "60123456789", lang: "ms", optedIn: true, unansweredStreak: 0, joinedAt: T0 - 60 * D, lastSeen: T0, ...o });
const users: S[] = [
  { m: mk({ id: "aisyah", name: "Aisyah", joinedAt: T0 - 2 * H, lastSeen: T0 - 2 * H }), facts: () => ({}), log: [] },
  { m: mk({ id: "ravi", name: "Ravi", lang: "en", lastSeen: T0 - D }), facts: (t) => ({
      waiting: { amount: 1.8, item: "rice cooker", since: T0 - 6 * D, key: "w11" },
      ready: t > T0 + 4 * D ? { amount: 1.8, key: "r11" } : null }), log: [] },
  { m: mk({ id: "mei", name: "Mei Ling", lastSeen: T0 - 9 * D }), facts: () => ({ comebackDeal: { deal: "baucar Shopee RM5 hujung minggu ni", link: L.app, key: "cb1" } }), log: [] },
  { m: mk({ id: "hafiz", name: "Hafiz" }), facts: () => ({ priceDrop: { item: "kipas berdiri", old: 129, now: 99, link: L.app, key: "p3" },
      trip: { place: "Hat Yai", deal: "pasar terapung Khlong Hae buka petang Sabtu", link: L.app, key: "t5" } }), log: [], replies: [] },
  { m: mk({ id: "kumar", name: "Kumar", lastSeen: T0 - 10 * D }), facts: () => ({ priceDrop: { item: "kasut sukan", old: 150, now: 110, link: L.app, key: "p8" },
      trip: { place: "Penang", deal: "feri pagi kurang sesak", link: L.app, key: "t9" }, comebackDeal: { deal: "x", link: L.app, key: "cb9" } }), log: [], stopAt: T0 + 2 * D },
  { m: mk({ id: "sg_user", name: "Tan", phone: "6591234567" }), facts: () => ({ ready: { amount: 3, key: "r1" } }), log: [] },
];
const rows: string[] = [];
for (let t = T0; t < T0 + 14 * D; t += H) {
  for (const u of users) {
    if (u.stopAt && t >= u.stopAt && !u.m.stoppedAt) { u.m.stoppedAt = t; rows.push(`${fmt(t)}  ${u.m.id.padEnd(8)} replied STOP -> opted out`); }
    const d = decide(u.m, u.facts(t), u.log, t, L);
    if (d.act === "send") {
      u.log.push({ kind: d.kind, key: d.key, variant: d.variant, at: t });
      if (COUNTS_AS_NUDGE(d.kind)) u.m.unansweredStreak += 1;
      if (u.replies) u.m.unansweredStreak = 0; // Hafiz always replies
      rows.push(`${fmt(t)}  ${u.m.id.padEnd(8)} ${d.kind.padEnd(14)} v${d.variant}  ${d.text.split("\n")[0]}`);
    } else if (d.act === "pause") { u.m.pausedUntil = d.until; u.m.unansweredStreak = 0; rows.push(`${fmt(t)}  ${u.m.id.padEnd(8)} PAUSED 14 days (2 unanswered)`); }
  }
}
const sum = users.map((u) => `${u.m.id}: ${u.log.length} message(s)`).join(" | ");
console.log(rows.join("\n") + "\n\n" + sum);
function fmt(t: number) { const d = new Date(t + 8 * H); return `${String(d.getUTCDate()).padStart(2, "0")} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getUTCMonth()]} ${String(d.getUTCHours()).padStart(2, "0")}:00`; }
