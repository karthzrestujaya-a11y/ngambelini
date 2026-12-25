import { decide, readReply, Member, Sent, isMyPhone } from "./rules.ts";
import { BANNED, render, variantCount, allTemplates, type Kind, type Lang } from "./texts.ts";

const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
const H = 3600e3, D = 24 * H;
// 2026-12-25 11:00 MYT = 03:00 UTC
const NOON = Date.UTC(2026, 11, 25, 3, 0);
const L = { rewards: "https://ngambelini.com/?shop=1&tab=wallet", app: "https://ngambelini.com/" };
const base = (o: Partial<Member> = {}): Member => ({ id: "u1", name: "Aisyah Rahman", phone: "60123456789", lang: "ms",
  optedIn: true, unansweredStreak: 0, joinedAt: NOON - 30 * D, lastSeen: NOON - 2 * D, ...o });
const ready = { ready: { amount: 4.2, key: "r9" } };

Deno.test("not opted in / STOP / foreign number / paused -> nothing", () => {
  ok(decide(base({ optedIn: false }), ready, [], NOON, L).act === "skip", "optin");
  ok(decide(base({ stoppedAt: NOON - D }), ready, [], NOON, L).act === "skip", "stop");
  ok(decide(base({ phone: "6591234567" }), ready, [], NOON, L).act === "skip", "SG number");
  ok(decide(base({ pausedUntil: NOON + D }), {}, [], NOON, L).act === "skip", "paused");
  const pr = decide(base({ pausedUntil: NOON + D }), ready, [], NOON, L);
  ok(pr.act === "send" && pr.kind === "reward_ready", "reward ready still goes when paused");
  ok(isMyPhone("60164413310") && !isMyPhone("919876543210"), "phone check");
});

Deno.test("quiet hours 10pm-8am MYT -> wait", () => {
  ok(decide(base(), ready, [], Date.UTC(2026, 11, 25, 15, 0), L).act === "wait", "11pm"); // 23:00 MYT
  ok(decide(base(), ready, [], Date.UTC(2026, 11, 24, 23, 30), L).act === "wait", "7:30am"); // 07:30 MYT
  ok(decide(base(), ready, [], Date.UTC(2026, 11, 25, 0, 0), L).act === "send", "8am ok");
});

Deno.test("caps: max 2 a week, max 1 a day", () => {
  const two: Sent[] = [{ kind: "trip", key: "a", variant: 0, at: NOON - 3 * D }, { kind: "trip", key: "b", variant: 0, at: NOON - 5 * D }];
  ok(decide(base(), ready, two, NOON, L).act === "skip", "week cap");
  const today: Sent[] = [{ kind: "trip", key: "a", variant: 0, at: NOON - 2 * H }];
  ok(decide(base(), ready, today, NOON, L).act === "skip", "day cap");
});

Deno.test("2 unanswered in a row -> pause 14 days", () => {
  const d = decide(base({ unansweredStreak: 2 }), { trip: { place: "Hat Yai", deal: "x", link: "y", key: "t" } }, [], NOON, L);
  ok(d.act === "pause" && d.until === NOON + 14 * D, "pause");
});

Deno.test("reward ready goes first, once per key, with name and amount", () => {
  const d = decide(base(), { ...ready, waiting: { amount: 1, item: "kasut", since: NOON - 9 * D, key: "w1" } }, [], NOON, L);
  ok(d.act === "send" && d.kind === "reward_ready" && d.text.includes("Aisyah") && d.text.includes("RM4.20"), "ready first");
  const five = decide(base(), { ready: { amount: 5, key: "r5" } }, [], NOON, L);
  ok(five.act === "send" && five.text.includes("RM5 "), "ready first");
  const again = decide(base(), ready, [{ kind: "reward_ready", key: "r9", variant: 0, at: NOON - 8 * D }], NOON, L);
  ok(again.act !== "send" || again.kind !== "reward_ready", "not twice");
});

Deno.test("nothing useful -> nothing sent", () => {
  ok(decide(base(), {}, [], NOON, L).act === "skip", "no facts");
  // come back needs a real deal
  ok(decide(base({ lastSeen: NOON - 20 * D }), {}, [], NOON, L).act === "skip", "no deal no comeback");
  // small price change is not a drop
  ok(decide(base(), { priceDrop: { item: "kipas", old: 100, now: 98, link: "x", key: "p" } }, [], NOON, L).act === "skip", "2% not a drop");
});

Deno.test("welcome day 1, then day 3 only if they did not come back", () => {
  const nu = base({ joinedAt: NOON - 3 * H, lastSeen: NOON - 3 * H });
  const d1 = decide(nu, {}, [], NOON, L); ok(d1.act === "send" && d1.kind === "welcome", "d1");
  const log: Sent[] = [{ kind: "welcome", key: "d1", variant: 0, at: NOON - 3 * D }];
  const away = base({ joinedAt: NOON - 3.5 * D, lastSeen: NOON - 3.5 * D });
  const d3 = decide(away, {}, log, NOON, L); ok(d3.act === "send" && d3.kind === "welcome", "d3");
  const back = base({ joinedAt: NOON - 3.5 * D, lastSeen: NOON - D });
  ok(decide(back, {}, log, NOON, L).act === "skip", "came back -> no d3");
});

Deno.test("wording changes: never the same version twice in a row", () => {
  const log: Sent[] = [{ kind: "reward_ready", key: "r1", variant: 0, at: NOON - 10 * D }];
  for (let i = 0; i < 20; i++) {
    const d = decide(base({ id: "u" + i }), { ready: { amount: 3, key: "r" + (i + 2) } }, log, NOON, L);
    ok(d.act === "send" && d.variant !== 0, "variant repeat " + i);
  }
});

Deno.test("every version: STOP line, signed, no banned words, max one '!', no emoji", () => {
  const f = { name: "Ali", amount: "5.00", item: "kasut", old: "80.00", new: "65.00", place: "Hat Yai", deal: "x", link: "https://ngambelini.com/" };
  for (const k of ["reward_ready", "reward_waiting", "price_drop", "trip", "comeback", "welcome"] as Kind[])
    for (const l of ["ms", "en"] as Lang[])
      for (let v = 0; v < variantCount(k, l); v++) {
        const t = render(k, l, v, f);
        ok(/Balas STOP untuk berhenti|Reply STOP to stop/.test(t) && t.endsWith("(Susila.ai)"), "stop/sign " + k);
        ok(!BANNED.test(t), "banned " + k + v);
        ok((t.match(/!/g) || []).length <= 1, "exclaim " + k);
        ok(!/\p{Extended_Pictographic}/u.test(t), "emoji " + k);
        ok(variantCount(k, l) >= 2, "variants " + k);
      }
});

Deno.test("STOP reply", () => {
  ok(readReply("STOP") === "stop" && readReply(" stop please") === "stop" && readReply("Berhenti") === "stop", "stop");
  ok(readReply("ok terima kasih") === "answered", "answered");
});

Deno.test("WhatsApp template rules: no template starts with a variable; names unique per language", () => {
  const seen = new Set<string>();
  for (const t of allTemplates()) {
    ok(!t.text.startsWith("{{"), "starts with variable " + t.name);
    ok(!seen.has(t.name + t.lang), "dup " + t.name); seen.add(t.name + t.lang);
  }
});
