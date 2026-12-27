// KolabKu premium voice (ElevenLabs) + low-credit fallback to Google (Gemini TTS). 8 Dec 2026. NOT DEPLOYED.
// Used only by Premium dub jobs. Standard jobs never touch ElevenLabs.
// The API key is read from the Supabase secret ELEVENLABS_API_KEY by index.ts and passed in here.

export const EL_API = "https://api.elevenlabs.io";
export const EL_RATE = 24000; // output_format=pcm_24000 -> raw 16-bit mono PCM, same as the Google path
export const EL_MIN_DEFAULT = 5000; // kk_settings key 'el_min_credits' overrides
export const CACHE_MS = 5 * 60_000; // subscription + setting cache
export const ALERT_EVERY_MS = 5 * 60_000; // at most one alert row per reason per 5 min per instance
export const REFUND_ON_FALLBACK = true; // premium job fully voiced by Google -> give the lipsync credit back

// Voice per country. Real ElevenLabs Voice Library voice_ids, picked 8 Dec 2026 (Premium dubs):
// young/middle-aged, casual, friendly, native accent, social-media style; previews checked by STT for language.
// Library voices do not use custom voice slots; add them to My Voices so the notice period protects us.
// A country whose voice or model is not set falls back to Google automatically (and logs an alert).
// model: eleven_v4 for all 6 countries (Kaarti chose 8 Dec 2026) — supports Thai and Vietnamese, 1 credit per character.
export const EL_VOICES: Record<string, { m: string; f: string; model: string | null }> = {
  MY: { m: "NHFTLozDZneDWyQjRGAO" /* Ashraf */, f: "INmScOFtmeMGA4p0XRr1" /* Nurin */, model: "eleven_v4" },
  ID: { m: "plgKUYgnlZ1DCNh54DwJ" /* Dakocan */, f: "8gyW5JRM2tmNZd69QqSq" /* Citra */, model: "eleven_v4" },
  PH: { m: "iWyfYyRejPZ24HwI8ySp" /* Jon Salvador */, f: "au7LhxsXo88gJ2TuF2wp" /* Pinay UGC Voice */, model: "eleven_v4" },
  TH: { m: "CX4GZyM0eZ1jqiA0aVDD" /* Mhee Pooh */, f: "0DvLL27RgqOF54UAnhGx" /* Mira */, model: "eleven_v4" },
  VN: { m: "aN7cv9yXNrfIR87bDmyD" /* Ninh Don */, f: "qByVAGjXwGlkcRDJoiHg" /* Kieu Linh */, model: "eleven_v4" },
  BR: { m: "36rVQA1AOIPwpA3Hg1tC" /* Matheus */, f: "r2fkFV8WAqXq2AqBpgJT" /* Amandoca */, model: "eleven_v4" },
  // SA not in the premium list -> always Google
};

// Second ElevenLabs voice per country, used for P2 only when P1 and P2 are the same gender (27 Dec 2026).
// EMPTY on purpose: no second voices have been picked and listened to yet. While a slot is empty, P2 keeps the
// base voice (say() reports alt: false), so the app keeps its own pitch shift for P2. Fill in real Voice Library
// ids after a listening test, e.g. MY: { m: "<id>", f: "<id>" }.
export const EL_ALT_VOICES: Record<string, { m?: string; f?: string }> = {};

export type Audio = { raw: Uint8Array; rate: number };
export type Said = Audio & { provider: "elevenlabs" | "google"; alt?: boolean };
export type Deps = { apiKey?: string | null; now?: () => number };

/** Premium = request says so. Premium jobs spend lipsync_credits, standard jobs spend dub_credits. */
export const isPremium = (b: any) => b?.premium === true || b?.tier === "premium";
export const creditCol = (premium: boolean) => (premium ? "lipsync_credits" : "dub_credits") as "lipsync_credits" | "dub_credits";

// ---------------- caches (per edge-function instance) ----------------
let sub: { at: number; remaining: number } | null = null;
let subInflight: Promise<number> | null = null;
let minC: { at: number; v: number } | null = null;
const alertAt: Record<string, number> = {};
export function _reset() { sub = null; subInflight = null; minC = null; for (const k of Object.keys(alertAt)) delete alertAt[k]; }

async function timed(url: string, init: RequestInit, ms: number) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try { return await fetch(url, { ...init, signal: ctrl.signal }); } finally { clearTimeout(t); }
}

/** Remaining ElevenLabs credits (character_limit - character_count), cached ~5 min. Throws on error. */
export async function elRemaining(apiKey: string, now = Date.now()): Promise<number> {
  if (sub && now - sub.at < CACHE_MS) return sub.remaining;
  if (subInflight) return subInflight;
  subInflight = (async () => {
    const r = await timed(`${EL_API}/v1/user/subscription`, { headers: { "xi-api-key": apiKey } }, 8000);
    if (!r.ok) { await r.body?.cancel(); throw new Error("subscription " + r.status); }
    const j = await r.json();
    const used = Number(j?.character_count), lim = Number(j?.character_limit);
    if (!Number.isFinite(used) || !Number.isFinite(lim)) throw new Error("subscription bad body");
    sub = { at: now, remaining: lim - used };
    return sub.remaining;
  })();
  try { return await subInflight; } finally { subInflight = null; }
}

/** kk_settings 'el_min_credits' (text), default 5000, cached ~5 min. Never throws. */
export async function minCredits(sb: any, now = Date.now()): Promise<number> {
  if (minC && now - minC.at < CACHE_MS) return minC.v;
  let v = EL_MIN_DEFAULT;
  try {
    const { data } = await sb.from("kk_settings").select("value").eq("key", "el_min_credits").maybeSingle();
    const n = parseInt(data?.value, 10);
    if (Number.isFinite(n) && n >= 0) v = n;
  } catch { /* table missing -> default */ }
  minC = { at: now, v };
  return v;
}

/** One row in kk_alerts. Throttled per reason. Never throws, never fails the job. */
export async function alert(sb: any, reason: string, detail: Record<string, unknown>, now = Date.now()) {
  if (alertAt[reason] && now - alertAt[reason] < ALERT_EVERY_MS) return false;
  alertAt[reason] = now;
  try {
    const { error } = await sb.from("kk_alerts").insert({ source: "kolabku", kind: "elevenlabs_fallback", reason, detail });
    if (error) console.error("[kolabku] alert insert", error.message || error);
  } catch (e) { console.error("[kolabku] alert insert", e); }
  console.warn("[kolabku] ElevenLabs -> Google fallback:", reason, JSON.stringify(detail));
  return true;
}

/** ElevenLabs text-to-speech -> raw PCM 24 kHz. Throws on error. */
export async function elSpeak(apiKey: string, voiceId: string, model: string, text: string): Promise<Audio> {
  const r = await timed(`${EL_API}/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=pcm_24000`, {
    method: "POST",
    headers: { "xi-api-key": apiKey, "Content-Type": "application/json", "Accept": "audio/pcm" },
    body: JSON.stringify({ text, model_id: model, voice_settings: { stability: 0.5, similarity_boost: 0.75 } }),
  }, 45000);
  if (!r.ok) { const t = (await r.text().catch(() => "")).slice(0, 200); throw Object.assign(new Error("tts " + r.status), { status: r.status, body: t }); }
  const raw = new Uint8Array(await r.arrayBuffer());
  if (raw.length < 200) throw new Error("tts empty audio");
  return { raw, rate: EL_RATE };
}

/**
 * One voicer per dub job. say() picks ElevenLabs for premium jobs and falls back to Google
 * (sticky for the rest of the job) on: voice/model not set, no key, subscription check error,
 * remaining credits below el_min_credits, or a TTS error. It never fails the job because of ElevenLabs.
 */
export function makeVoicer(o: {
  premium: boolean; country: string; sb: any; deps?: Deps; uid?: string;
  google: (text: string, g: string, p2?: boolean) => Promise<(Audio & { alt?: boolean }) | null>;
}) {
  const now = o.deps?.now || Date.now;
  const state = { fellBack: false, reason: null as string | null, elChars: 0, elLines: 0 };
  const fallBack = async (reason: string, detail: Record<string, unknown> = {}) => {
    if (!state.fellBack) { state.fellBack = true; state.reason = reason; }
    await alert(o.sb, reason, { country: o.country, user_id: o.uid ?? null, ...detail }, now());
  };
  const google = async (text: string, g: string, p2 = false): Promise<Said | null> => {
    const a = await o.google(text, g, p2);
    return a ? { ...a, provider: "google", alt: !!a.alt } : null;
  };
  // p2 = this line should use the second voice (same-gender P2). Old callers omit it -> unchanged behaviour.
  async function say(text: string, g: string, p2 = false): Promise<Said | null> {
    const google_ = (t: string, gg: string) => google(t, gg, p2);
    if (!o.premium || state.fellBack) return google_(text, g);
    const cfg = EL_VOICES[o.country];
    const altId = p2 ? EL_ALT_VOICES[o.country]?.[g === "m" ? "m" : "f"] || "" : "";
    const voice = altId || (cfg ? (g === "m" ? cfg.m : cfg.f) : "");
    if (!cfg || !cfg.model || !voice || voice.startsWith("TODO")) { await fallBack("voice_not_set", { g }); return google_(text, g); }
    const apiKey = o.deps?.apiKey;
    if (!apiKey) { await fallBack("no_key"); return google_(text, g); }
    let remaining: number;
    try { remaining = await elRemaining(apiKey, now()); } catch (e) { await fallBack("subscription_check_failed", { err: String((e as Error).message) }); return google_(text, g); }
    const min = await minCredits(o.sb, now());
    if (remaining < min) { await fallBack("low_credits", { remaining, min }); return google_(text, g); }
    try {
      const a = await elSpeak(apiKey, voice, cfg.model, text);
      if (sub) sub.remaining -= text.length; // keep the cached figure roughly honest between checks (1 credit / char)
      state.elChars += text.length; state.elLines++;
      return { ...a, provider: "elevenlabs", alt: !!altId };
    } catch (e) {
      await fallBack("tts_error", { err: String((e as Error).message), status: (e as any).status ?? null, body: (e as any).body ?? null });
      return google_(text, g);
    }
  }
  return { say, state };
}
