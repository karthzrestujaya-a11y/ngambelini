// KolabKu two-voice dubs (27 Dec 2026). Pure helpers, no network, unit-tested in voices_test.ts.
// The app sends per line: g = gender of the person ("m"/"f"), v = who says it (0 = P1, 1 = P2),
// and body.voice = P1's gender ("male"/"female"). When P1 and P2 have the SAME gender, P2 gets a
// second voice of that gender so the two people sound different. Different genders already get
// different voices (g picks the voice), so nothing changes there.

export type DubLine = { start: number; end: number; text: string; g: string; v: 0 | 1; max: number };

/** Gender of P1 and P2 for this request. P1 prefers body.voice (always sent by the app, also on
 *  retry calls that carry only some lines); falls back to the first v=0 line with a gender. */
export function speakerGenders(lines: DubLine[], bodyVoice: unknown) {
  const gOfV = (v: 0 | 1) => lines.find((l) => l.v === v && l.g)?.g || "";
  const g0 = bodyVoice === "male" ? "m" : bodyVoice === "female" ? "f" : gOfV(0);
  const g1 = gOfV(1);
  return { g0, g1, sameG: !!g0 && !!g1 && g0 === g1 };
}

/** A line gets the second voice only when both people share a gender and this line is P2's. */
export const useAlt = (l: DubLine, sameG: boolean) => sameG && l.v === 1 && !!l.g;

/** Second Google (Gemini TTS) voice of the same gender, always different from the base voice. */
export function altGoogleVoice(g: string, base: string) {
  if (g === "m") return base === "Puck" ? "Charon" : "Puck";
  return base === "Aoede" ? "Kore" : "Aoede";
}

/** Parse body.lines exactly like before, plus v (anything but 1 -> 0, so old clients = all P1). */
export function parseLines(raw: unknown, s: (x: unknown, n: number) => string): DubLine[] {
  return (Array.isArray(raw) ? raw : []).slice(0, 30).map((l: any) => ({
    start: +l?.start || 0, end: +l?.end || 0, text: s(l?.text, 200),
    g: l?.g === "m" || l?.g === "f" ? l.g : "", v: (l?.v === 1 ? 1 : 0) as 0 | 1,
    max: Math.max(0, Math.min(30, +l?.max || 0)),
  })).filter((l) => l.text);
}

/** true only if every voiced P2 line really got the second voice (so the app can skip its pitch shift). */
export function multiVoice(lines: DubLine[], sameG: boolean, out: (string | null)[], alt: boolean[]) {
  if (!sameG) return false;
  const p2 = lines.map((_, k) => k).filter((k) => lines[k].v === 1 && out[k]);
  return p2.length > 0 && p2.every((k) => alt[k]);
}
