// Susila.ai nudge rules for NBN members. Pure functions (unit-tested in rules_test.ts).
// Kaarti 25 Dec 2026: keep in touch after sign-up, but never annoying, never "an AI chasing people".
//   * only members who ticked the WhatsApp opt-in at sign-up, with a Malaysian number
//   * max 2 messages a week, max 1 a day; quiet hours 10pm-8am Malaysia time
//   * after 2 unanswered messages in a row -> pause 14 days
//   * STOP -> never message again
//   * nothing useful to say -> send nothing
import { type Kind, type Lang, pickVariant, render, variantCount } from "./texts.ts";

export const COUNTS_AS_NUDGE = (k: Kind) => k !== "reward_ready";
export const WEEK_CAP = 2;
export const DAY_CAP = 1;
export const PAUSE_DAYS = 14;
export const MIN_WITHDRAW = 5;          // DuitNow payout minimum (same as the rewards page)
export const STOP_ALARM = 0.02;         // >2% of a day's sends replied STOP -> pause everything, tell admin
export const PAUSE_AFTER_UNANSWERED = 2;
const H = 3600e3, D = 24 * H;

export type Member = {
  id: string; name: string; phone: string; lang: Lang;
  optedIn: boolean; stoppedAt?: number | null; pausedUntil?: number | null;
  lessAt?: number | null;               // replied KURANG: 1 message a month, reward-ready only
  unansweredStreak: number; joinedAt: number; lastSeen?: number | null;
};
export type Facts = {
  ready?: { amount: number; key: string } | null;            // reward confirmed, member share in RM; key = what is ready (e.g. click ids)
  waiting?: { amount: number; item: string; since: number; key: string } | null;
  priceDrop?: { item: string; old: number; now: number; link: string; key: string } | null;
  trip?: { place: string; deal: string; link: string; key: string } | null;
  comebackDeal?: { deal: string; link: string; key: string } | null;
};
export type Sent = { kind: Kind; key: string; variant: number; at: number };
export type Decision =
  | { act: "send"; kind: Kind; key: string; variant: number; text: string; fields: Record<string, unknown> }
  | { act: "pause"; until: number; why: string }
  | { act: "wait"; why: string }
  | { act: "skip"; why: string };

export const isMyPhone = (p: string) => /^601\d{8,9}$/.test(String(p || "").replace(/\D/g, ""));
export const mytHour = (t: number) => new Date(t + 8 * H).getUTCHours();
const rm = (n: number) => (Math.round(n * 100) % 100 === 0 ? String(Math.round(n)) : n.toFixed(2));
const firstName = (n: string) => (String(n || "").trim().split(/\s+/)[0] || "kawan").slice(0, 20);

export function decide(m: Member, f: Facts, log: Sent[], now: number, links: { rewards: string; app: string }): Decision {
  if (!m.optedIn) return { act: "skip", why: "not opted in" };
  if (m.stoppedAt) return { act: "skip", why: "said STOP" };
  if (!isMyPhone(m.phone)) return { act: "skip", why: "not a Malaysian number" };
  const lastWeek = log.filter((s) => now - s.at < 7 * D).length;
  const lastDay = log.filter((s) => now - s.at < D).length;
  if (m.lessAt) {
    const lastMonth = log.filter((s) => now - s.at < 30 * D).length;
    if (lastMonth >= 1) return { act: "skip", why: "KURANG: 1 a month" };
  }
  if (lastWeek >= WEEK_CAP) return { act: "skip", why: "weekly cap" };
  if (lastDay >= DAY_CAP) return { act: "skip", why: "daily cap" };
  const h = mytHour(now);
  if (h < 8 || h >= 22) return { act: "wait", why: "quiet hours" };

  const sentKey = (k: Kind, key: string) => log.some((s) => s.kind === k && s.key === key);
  const lastOf = (k: Kind) => log.filter((s) => s.kind === k).sort((a, b) => b.at - a.at)[0];
  const name = firstName(m.name);
  const go = (kind: Kind, key: string, fields: Record<string, unknown>): Decision => {
    const last = lastOf(kind);
    const variant = pickVariant(kind, m.lang, last ? last.variant : null, hash(m.id + key));
    const all = { name, ...fields };
    return { act: "send", kind, key, variant, text: render(kind, m.lang, variant, all), fields: all };
  };

  // 1. reward ready: their own money, so it goes first and still goes during a pause (caps and quiet hours apply).
  //    It does not count as an unanswered nudge.
  if (f.ready && f.ready.amount >= MIN_WITHDRAW && !sentKey("reward_ready", f.ready.key))
    return go("reward_ready", f.ready.key, { amount: rm(f.ready.amount), link: links.rewards });
  if (m.lessAt) return { act: "skip", why: "KURANG: reward-ready only" };
  if (m.pausedUntil && now < m.pausedUntil) return { act: "skip", why: "paused" };
  if (m.unansweredStreak >= PAUSE_AFTER_UNANSWERED) return { act: "pause", until: now + PAUSE_DAYS * D, why: "2 unanswered in a row" };
  // 2. welcome: day 1, then one more on day 3 only if they have not come back
  const age = now - m.joinedAt;
  if (age < 2 * D && !sentKey("welcome", "d1")) return go("welcome", "d1", { link: links.app });
  const cameBack = m.lastSeen && m.lastSeen > m.joinedAt + 12 * H;
  if (age >= 3 * D && age < 6 * D && !cameBack && sentKey("welcome", "d1") && !sentKey("welcome", "d3"))
    return go("welcome", "d3", { link: links.app });
  // 3. a real price drop on an item they looked at (at least 5% down)
  if (f.priceDrop && f.priceDrop.now < f.priceDrop.old * 0.95 && !sentKey("price_drop", f.priceDrop.key))
    return go("price_drop", f.priceDrop.key, { item: f.priceDrop.item, old: rm(f.priceDrop.old), new: rm(f.priceDrop.now), link: f.priceDrop.link });
  // 4. a trip they planned
  if (f.trip && !sentKey("trip", f.trip.key)) return go("trip", f.trip.key, { place: f.trip.place, deal: f.trip.deal, link: f.trip.link });
  // 5. reward still waiting: one update per order, 5+ days after buying
  if (f.waiting && f.waiting.amount > 0 && now - f.waiting.since >= 5 * D && !sentKey("reward_waiting", f.waiting.key))
    return go("reward_waiting", f.waiting.key, { amount: rm(f.waiting.amount), item: f.waiting.item });
  // 6. come back: inactive 7+ days, only with a real deal, at most once a month
  const idle = now - (m.lastSeen || m.joinedAt);
  const lastCb = lastOf("comeback");
  if (idle >= 7 * D && f.comebackDeal && (!lastCb || now - lastCb.at >= 30 * D))
    return go("comeback", f.comebackDeal.key, { deal: f.comebackDeal.deal, link: f.comebackDeal.link });

  return { act: "skip", why: "nothing useful to say" };
}

// Member's reply on WhatsApp (typed text or a quick-reply button). Any case, anywhere in the message.
// STOP wins over KURANG when both appear (safer for the member and for our number).
const STOP_RE = /\b(stop|berhenti|henti|unsubscribe|unsub)\b|jangan\s+hantar|tak\s*nak\s+(mesej|terima)|don'?t\s+(send|message)/i;
const LESS_RE = /\b(kurang|kurangkan|less|fewer)\b/i;
export function readReply(text: string): "stop" | "less" | "answered" {
  const t = String(text || "").trim();
  if (STOP_RE.test(t)) return "stop";
  if (LESS_RE.test(t)) return "less";
  return "answered";
}

// Early warning: if more than 2% of today's sends got a STOP, pause ALL nudges and flag admin.
export function healthCheck(sentToday: number, stopsToday: number): { pauseAll: boolean; rate: number } {
  const rate = sentToday > 0 ? stopsToday / sentToday : 0;
  return { pauseAll: sentToday > 0 && rate > STOP_ALARM, rate };
}

function hash(s: string) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }
export { variantCount };
