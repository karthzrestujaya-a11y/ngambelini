import { decide, readReply, healthCheck, type Member, type Sent, isMyPhone } from "./rules.ts";
import { repliesFrom } from "./webhook.ts";
import { tripTip } from "./feeds.ts";
import { BANNED, render, variantCount, allTemplates, type Kind, type Lang } from "./texts.ts";

const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
const H = 3600e3, D = 24 * H;
// 2026-12-25 11:00 MYT = 03:00 UTC
const NOON = Date.UTC(2026, 11, 25, 3, 0);
const L = { rewards: "https://ngambelini.com/?shop=1&tab=wallet", app: "https://ngambelini.com/" };
const base = (o: Partial<Member> = {}): Member => ({ id: "u1", name: "Aisyah Rahman", phone: "60123456789", lang: "ms",
  optedIn: true, unansweredStreak: 0, joinedAt: NOON - 30 * D, lastSeen: NOON - 2 * D, ...o });
const ready = { ready: { amount: 6.4, key: "r9" } };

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
  ok(d.act === "send" && d.kind === "reward_ready" && d.text.includes("Aisyah") && d.text.includes("RM6.40"), "ready first");
  ok(decide(base(), { ready: { amount: 4.2, key: "r4" } }, [], NOON, L).act === "skip", "below RM5 minimum: not withdrawable yet, no message");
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
    const d = decide(base({ id: "u" + i }), { ready: { amount: 6, key: "r" + (i + 2) } }, log, NOON, L);
    ok(d.act === "send" && d.variant !== 0, "variant repeat " + i);
  }
});

Deno.test("every version: STOP line, signed, no banned words, max one '!', no emoji", () => {
  const f = { name: "Ali", amount: "5.00", item: "kasut", old: "80.00", new: "65.00", place: "Hat Yai", deal: "x", link: "https://ngambelini.com/" };
  for (const k of ["reward_ready", "reward_waiting", "price_drop", "trip", "comeback", "welcome"] as Kind[])
    for (const l of ["ms", "en"] as Lang[])
      for (let v = 0; v < variantCount(k, l); v++) {
        const t = render(k, l, v, f);
        ok(/Balas STOP untuk berhenti · KURANG untuk 1 mesej sebulan|Reply STOP to stop · LESS for 1 message a month/.test(t) && t.endsWith("(Susila.ai)"), "stop/sign " + k);
        ok(!BANNED.test(t), "banned " + k + v);
        ok((t.match(/!/g) || []).length <= 1, "exclaim " + k);
        ok(!/\p{Extended_Pictographic}/u.test(t), "emoji " + k);
        ok(variantCount(k, l) >= 2, "variants " + k);
      }
});

Deno.test("STOP / KURANG replies, any case, typed or button", () => {
  for (const t of ["STOP", " stop please", "Berhenti", "UNSUBSCRIBE", "jangan hantar lagi", "Jangan Hantar", "tak nak mesej", "stop dan kurang"])
    ok(readReply(t) === "stop", "stop: " + t);
  for (const t of ["KURANG", "kurangkan", "Less", "less please"]) ok(readReply(t) === "less", "less: " + t);
  for (const t of ["ok terima kasih", "berapa harga?", "Hentikan"]) ok(readReply(t) !== "less", "not less: " + t);
  ok(readReply("ok terima kasih") === "answered", "answered");
});

Deno.test("KURANG: only reward-ready, at most 1 a month", () => {
  const m = base({ lessAt: NOON - 40 * D });
  ok(decide(m, { trip: { place: "Hat Yai", deal: "x", link: "y", key: "t" } }, [], NOON, L).act === "skip", "no trip tip");
  const d = decide(m, ready, [], NOON, L); ok(d.act === "send" && d.kind === "reward_ready", "reward still");
  ok(decide(m, ready, [{ kind: "reward_ready", key: "old", variant: 0, at: NOON - 20 * D }], NOON, L).act === "skip", "1 a month");
});

Deno.test("early warning: >2% STOP today pauses everything", () => {
  ok(!healthCheck(100, 2).pauseAll && healthCheck(100, 3).pauseAll, "2% ok, 3% pauses");
  ok(!healthCheck(0, 0).pauseAll, "no sends");
  ok(healthCheck(10, 1).pauseAll, "1 of 10");
});

Deno.test("webhook: typed text, template button, interactive button", () => {
  const p = { entry: [{ changes: [{ value: { messages: [
    { from: "60123456789", type: "text", text: { body: "stop" } },
    { from: "60198765432", type: "button", button: { text: "Kurangkan", payload: "KURANG" } },
    { from: "60111111111", type: "interactive", interactive: { button_reply: { id: "x", title: "Berhenti" } } }] } }] }] };
  const r = repliesFrom(p);
  ok(r.length === 3 && readReply(r[0].text) === "stop" && readReply(r[1].text) === "less" && readReply(r[2].text) === "stop", JSON.stringify(r));
  ok(repliesFrom({}).length === 0 && repliesFrom(null).length === 0, "empty");
});

Deno.test("trip tip from guide data only; nothing when the town has no data", () => {
  const ev = [{ id: "e1", name_ms: "Pesta Air", start: "2027-01-10", towns: ["Hat Yai"] }];
  const pl = [{ id: "P2", name: "Pasar Kim Yong", category: "night_market", town: "Hat Yai" }];
  const now = Date.UTC(2026, 11, 25);
  ok(tripTip("Hat Yai", "ms", now, ev, pl)?.deal === "Pesta Air mula 10 Jan", "event first");
  ok(tripTip("Hat Yai", "ms", now, [], pl)?.deal === "pasar malam Pasar Kim Yong", "place next");
  ok(tripTip("Ipoh", "ms", now, ev, pl) === null, "no data -> null");
});

Deno.test("WhatsApp template rules: no template starts with a variable; names unique per language", () => {
  const seen = new Set<string>();
  for (const t of allTemplates()) {
    ok(!t.text.startsWith("{{"), "starts with variable " + t.name);
    ok(t.buttons.length === 2 && t.buttons[0].length <= 20 && t.buttons[1].length <= 20, "2 quick replies " + t.name);
    ok(!seen.has(t.name + t.lang), "dup " + t.name); seen.add(t.name + t.lang);
  }
});
