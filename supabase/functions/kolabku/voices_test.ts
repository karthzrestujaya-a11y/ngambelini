// deno test supabase/functions/kolabku/voices_test.ts  (offline: no network, ElevenLabs fetch mocked)
import { parseLines, speakerGenders, useAlt, altGoogleVoice, multiVoice } from "./voices.ts";
import { makeVoicer, EL_ALT_VOICES, _reset } from "./eleven.ts";

const s = (v: unknown, n: number) => (typeof v === "string" || typeof v === "number" ? String(v).trim().slice(0, n) : "");
const eq = (a: unknown, b: unknown, m = "") => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m} got ${JSON.stringify(a)} want ${JSON.stringify(b)}`); };

Deno.test("old client (no v) -> all P1, no second voice", () => {
  const L = parseLines([{ start: 0, end: 1, text: "hai", g: "m" }, { start: 1, end: 2, text: "best", g: "m" }], s);
  eq(L.map((l) => l.v), [0, 0]);
  eq(speakerGenders(L, "male").sameG, false);
});

Deno.test("parse keeps old fields exactly", () => {
  const L = parseLines([{ start: "1.5", end: 3, text: "  x ", g: "z", max: 99, v: "1" }, { text: "" }], s);
  eq(L, [{ start: 1.5, end: 3, text: "x", g: "", v: 0, max: 30 }]);
});

Deno.test("same gender -> P2 lines use alt; mixed gender -> none", () => {
  const L = parseLines([{ text: "a", g: "f", v: 0 }, { text: "b", g: "f", v: 1 }, { text: "c", g: "f", v: 0 }], s);
  const { sameG } = speakerGenders(L, "female");
  eq(sameG, true); eq(L.map((l) => useAlt(l, sameG)), [false, true, false]);
  const M = parseLines([{ text: "a", g: "m", v: 0 }, { text: "b", g: "f", v: 1 }], s);
  eq(speakerGenders(M, "male").sameG, false);
});

Deno.test("retry call with only P2 lines still knows P1 gender from body.voice", () => {
  const L = parseLines([{ text: "b", g: "m", v: 1 }], s);
  eq(speakerGenders(L, "male").sameG, true);
  eq(speakerGenders(L, "female").sameG, false);
  eq(speakerGenders(L, undefined).sameG, false); // no P1 info -> safe default (base voice)
});

Deno.test("alt Google voice is same gender and never the base", () => {
  for (const base of ["Algenib", "Charon", "Puck"]) { const a = altGoogleVoice("m", base); if (a === base) throw new Error(base); }
  for (const base of ["Kore", "Aoede"]) { const a = altGoogleVoice("f", base); if (a === base) throw new Error(base); }
  eq(altGoogleVoice("m", "Algenib"), "Puck"); eq(altGoogleVoice("f", "Kore"), "Aoede"); eq(altGoogleVoice("f", "Aoede"), "Kore");
});

Deno.test("multi_voice only when every voiced P2 line got the alt", () => {
  const L = parseLines([{ text: "a", g: "m", v: 0 }, { text: "b", g: "m", v: 1 }, { text: "c", g: "m", v: 1 }], s);
  eq(multiVoice(L, true, ["x", "y", "z"], [false, true, true]), true);
  eq(multiVoice(L, true, ["x", "y", "z"], [false, true, false]), false);
  eq(multiVoice(L, true, ["x", "y", null], [false, true, false]), true); // dropped line ignored
  eq(multiVoice(L, false, ["x", "y", "z"], [false, true, true]), false);
});

// ---- voicer (mocked fetch + mocked Google) ----
const sb = { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }), insert: async () => ({ error: null }) }) };
const pcm = () => new Uint8Array(400).fill(1);

function mockFetch(seen: string[]) {
  const orig = globalThis.fetch;
  globalThis.fetch = (async (u: string) => {
    seen.push(String(u));
    if (String(u).includes("/subscription")) return new Response(JSON.stringify({ character_count: 0, character_limit: 100000 }));
    return new Response(pcm());
  }) as typeof fetch;
  return () => { globalThis.fetch = orig; };
}

Deno.test("standard job: voicer passes p2 to Google and reports alt", async () => {
  _reset();
  const calls: any[] = [];
  const v = makeVoicer({ premium: false, country: "MY", sb, google: async (t, g, p2) => { calls.push([t, g, p2]); return { raw: pcm(), rate: 24000, alt: !!p2 }; } });
  const a = await v.say("x", "m"); const b = await v.say("y", "m", true);
  eq(calls, [["x", "m", false], ["y", "m", true]]); eq([a?.alt, b?.alt], [false, true]); eq(a?.provider, "google");
});

Deno.test("premium job, no EL alt configured: base EL voice, alt=false (app keeps pitch shift)", async () => {
  _reset(); for (const k of Object.keys(EL_ALT_VOICES)) delete EL_ALT_VOICES[k];
  const seen: string[] = []; const undo = mockFetch(seen);
  try {
    const v = makeVoicer({ premium: true, country: "MY", sb, deps: { apiKey: "k" }, google: async () => null });
    const r = await v.say("y", "m", true);
    eq(r?.provider, "elevenlabs"); eq(r?.alt, false);
    if (!seen.some((u) => u.includes("NHFTLozDZneDWyQjRGAO"))) throw new Error("base male voice not used: " + seen.join(","));
  } finally { undo(); }
});

Deno.test("premium job with EL alt configured: alt voice used for P2 only", async () => {
  _reset(); EL_ALT_VOICES.MY = { m: "ALTMALEID" };
  const seen: string[] = []; const undo = mockFetch(seen);
  try {
    const v = makeVoicer({ premium: true, country: "MY", sb, deps: { apiKey: "k" }, google: async () => null });
    const p1 = await v.say("a", "m"); const p2 = await v.say("b", "m", true);
    eq([p1?.alt, p2?.alt], [false, true]);
    const tts = seen.filter((u) => u.includes("text-to-speech"));
    if (!tts[0].includes("NHFTLozDZneDWyQjRGAO") || !tts[1].includes("ALTMALEID")) throw new Error(tts.join(","));
  } finally { undo(); delete EL_ALT_VOICES.MY; }
});

Deno.test("premium fallback to Google keeps p2 (alt Google voice)", async () => {
  _reset();
  const calls: any[] = [];
  const v = makeVoicer({ premium: true, country: "SA", sb, deps: { apiKey: "k" }, google: async (t, g, p2) => { calls.push(p2); return { raw: pcm(), rate: 24000, alt: !!p2 }; } });
  const r = await v.say("b", "f", true);
  eq(r?.provider, "google"); eq(r?.alt, true); eq(calls, [true]); eq(v.state.reason, "voice_not_set");
});
