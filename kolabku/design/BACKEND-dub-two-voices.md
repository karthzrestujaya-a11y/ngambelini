# Backend change (DONE, live 27 Dec 2026): a real second voice for P2 (kolabku edge function, `dub` action)

Status: DONE, live 27 Dec 2026 (kolabku function deployment 36, owner's OK). Live source is now in this repo under `supabase/functions/kolabku/` (`voices.ts` holds the second-voice logic, tests in `voices_test.ts`). The text below is the original plan.

## Why
The app (branch `kolabku-e2e`) now sends, for every voice line:
- `g`: the gender picked for that person (P1/P2 Female/Male), taken from the AI's speaker check
- `v`: who says it, `0` = P1 (first person who talks), `1` = P2 (the other person)
- `max: 0` for a line the seller edited, so the server never rewrites the seller's text shorter

The server already uses `g` per line (Algenib for male, Kore/Aoede for female), so a man + a woman already get
different voices with no backend change. Only when P1 and P2 are the SAME gender do both get the same voice.
Until this change is live, the app makes P2 sound different by shifting the pitch of P2's lines on the phone.
When the server answers `multi_voice: true`, the app skips that shift.

## Change (TypeScript, inside `dub()`)
```ts
// 1) keep v
const lines = (Array.isArray(b.lines) ? b.lines : []).slice(0, 30).map((l: any) => ({
  start: +l.start || 0, end: +l.end || 0, text: s(l.text, 200),
  g: l.g === "m" || l.g === "f" ? l.g : "", v: l.v === 1 ? 1 : 0,
  max: Math.max(0, Math.min(30, +l.max || 0)) })).filter((l: any) => l.text);

// 2) second voice per gender, only used when P1 and P2 have the same gender
const ALT = { m: "Puck", f: c === "PH" || c === "BR" ? "Kore" : "Aoede" };
const gOfV = (v: number) => (lines.find((l) => l.v === v && l.g) || {}).g;
const sameG = !!gOfV(0) && gOfV(0) === gOfV(1);
const nameFor = (l: any) => {
  const base = l.g ? vFor(l.g === "m") : voice;
  return sameG && l.v === 1 && l.g ? ALT[l.g as "m" | "f"] : base;
};
// in the gen() call: prebuiltVoiceConfig: { voiceName: nameFor(lines[k]) }

// 3) tell the app a real second voice was used
return { ok: true, audio: out, texts, secs: secs.map((x) => +x.toFixed(2)), multi_voice: sameG };
```
Check the ALT names are not the same as `vFor()` for that country (Kore/Aoede/Algenib today), and listen to one
male+male and one female+female test before going live. No credit, database or price change.
