// KolabKu AI engine (7 Dec 2026) — one function, many tools.
// Login required (Supabase user JWT). Gemini key stays on the server.
// Tools: upload_url, analyse (AI check + slang subtitles + edit plan), dub (slang voice),
//        photo_video + job (photo -> talking selling video), script (product link -> script),
//        trends, cover, replies, planner, me.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { makeVoicer, isPremium, creditCol, REFUND_ON_FALLBACK, elRemaining, minCredits } from "./eleven.ts"; // premium voice (ElevenLabs) + Google fallback
import { stats } from "./stats.ts"; // admin-only owner dashboard numbers
import { parseLines, speakerGenders, useAlt, altGoogleVoice, multiVoice } from "./voices.ts"; // second voice for same-gender P2

const G = "https://generativelanguage.googleapis.com";
const TEXT_MODELS = ["gemini-3.8-flash", "gemini-3.5-flash", "gemini-3-flash-preview"];
const TTS_MODELS = ["gemini-3.8-flash-tts", "gemini-3.1-flash-tts-preview"];
const IMG_MODELS = ["gemini-3.1-flash-image", "gemini-3-pro-image"];
const VIDEO_MODEL = "gemini-omni-1.2-flash";
const BUCKET = "kolabku";
const ADMINS = ["kaarti@rjd7.com", "karthz.restujaya@gmail.com", "kaarthigeyen.ramachandren85@gmail.com", "kaarthigeyen.ramachandren.85@gmail.com", "wa60124703310@wa.ngambelini.com", "wa60164413310@wa.ngambelini.com"];
const TESTERS = ["syafiqah.restujaya@gmail.com"];
const DAILY: Record<string, number> = { analyse: 6, text: 40, cover: 6, localise: 30, rawcut: 10 };
const PAID_DAILY: Record<string, number> = { analyse: 50, rawcut: 50 }; // paid plans: AI check up to 50 a day (Kaarti, 8 Dec 2026)
const ORIGINS = ["https://ngambelini.com", "https://www.ngambelini.com", "https://hub.rjd7.com", "https://rjd-hub.web.app"];


// ---------------- India pack (IN) ----------------
type InLang = "ta-IN" | "kn-IN" | "te-IN" | "hi-IN";
const IN_LANGS: InLang[] = ["ta-IN", "kn-IN", "te-IN", "hi-IN"];
// MASTER SWITCH: while false, the whole India option (ta-IN too) is admin-only. Owner says go -> true
// (or set env KK_INDIA_ENABLED=true without a redeploy of code changes).
const INDIA_ENABLED = false;
// One flag per language, used only once INDIA_ENABLED is on: true = everyone sees it, false = admins only.
const IN_OPEN: Record<InLang, boolean> = { "ta-IN": true, "kn-IN": false, "te-IN": false, "hi-IN": false };
const IN_FREE_DUBS = 1; // one-time free Tamil dub for new +91 sellers (pending owner yes); 0 = off
const isIN = (c: unknown): c is InLang => IN_LANGS.includes(c as InLang);
const inEnabled = () => INDIA_ENABLED || Deno.env.get("KK_INDIA_ENABLED") === "true";
const inOpen = (): InLang[] => {
  if (!inEnabled()) return [];
  const env = (Deno.env.get("KK_INDIA_OPEN") || "").split(",").map((x) => x.trim()).filter(isIN);
  return IN_LANGS.filter((l) => IN_OPEN[l] || env.includes(l));
};
// India packs only for accounts with an Indian +91 WhatsApp login (wa91XXXXXXXXXX@wa.ngambelini.com)
const isIndian = (email: string) => /^wa91[6-9]\d{9}@wa\.ngambelini\.com$/.test((email || "").toLowerCase());
const IN_SLANG: Record<InLang, string> = {
  "ta-IN": "Tamil Nadu street Tamil as spoken in Chennai on Instagram Reels and YouTube Shorts, written in Tamil script, with natural Tanglish: keep everyday English words (order, stock, offer, free delivery, COD, link, comment, super, tension, sorry, please) and write them in Tamil script. Use words like 'செம்ம', 'வேற லெவல்', 'கெத்து', 'மாஸ்', 'பக்கா', 'கலக்கல்', 'சூப்பரா இருக்கு', 'ரொம்ப', 'இப்போ', 'சும்மா', 'என்ன பா', 'ஐயோ', 'அக்கா/அண்ணா', 'மச்சான்' (male friends only). Spoken Chennai forms (இருக்கு, பண்ணு, சொல்லு, போ, வா, இல்ல, ஆமா); respectful '-ங்க' to customers and elders. NEVER Sri Lankan / Jaffna Tamil: no 'ஓம்' for yes, no 'கதை/கதைக்க' for talk, no 'பெடியன்', 'பெட்டை', 'வடிவு', 'எப்பிடி', 'சுகமா', no Sri Lankan rhythm. NOT formal or written Tamil (no 'இருக்கிறது', 'செய்கிறேன்', no pure-Tamil words for English loan words). Avoid crude Madras-bashai words (gaandu, bemaani, kasmaalam, goyyaala, dubaakoor) and 'loosu' said to a person. Tamil words are long: keep each line to about 4-5 words.",
  "kn-IN": "Bengaluru street Kannada as spoken on Instagram Reels and YouTube Shorts, written in Kannada script, with natural Kanglish: keep everyday English words (order, stock, offer, free delivery, COD, link, comment, super, rate, adjust) and write them in Kannada script. Use words like 'ಸಕ್ಕತ್', 'ಬೊಂಬಾಟ್', 'ಚಿಂದಿ', 'ಸೂಪರ್ ಆಗಿದೆ', 'ಬೆಜಾನ್', 'ಪಕ್ಕಾ', 'ಗುರು', 'ಸ್ವಲ್ಪ ಅಡ್ಜಸ್ಟ್ ಮಾಡಿ', 'ಏನ್ ಗುರು', 'ನೋಡಿ', 'ಅಕ್ಕ/ಅಣ್ಣ', 'ಮಗಾ' (friends only). Spoken forms (ಏನ್, ಇದೆ, ಮಾಡಿ, ಹೋಗಿ, ಬನ್ನಿ); respectful '-ಇ/-ರಿ' to customers. NOT formal written Kannada, no dated radio lines like 'just maja maadi'. Avoid insults (thukaali, KD, kirik) and 'lo/le' endings to customers. Keep each line to about 4-5 words.",
  "te-IN": "Hyderabad street Telugu as spoken on Instagram Reels and YouTube Shorts, written in Telugu script, with natural Tenglish: keep everyday English words (order, stock, offer, free delivery, COD, link, comment, super, rate, tension) and write them in Telugu script. Use words like 'అదిరిపోయింది', 'కేక', 'కిర్రాక్', 'మస్త్ ఉంది', 'సూపర్ ఉంది', 'జబర్దస్త్', 'జర చూడండి', 'పరేషాన్ అవ్వకండి', 'అన్నా/అక్కా', 'బావ' (male friends only). Spoken Telangana/Hyderabad forms (ఉంది, చెయ్యి, చూడు, ఏంటి, చెప్పు), polite '-అండి' to customers. NOT bookish Grandhika Telugu or newsreader tone, no Dakhni Urdu sentences, no 'em bey', 'orey', 'ra/re' to customers. Keep each line to about 4-5 words.",
  "hi-IN": "simple small-town Hinglish as spoken in Uttar Pradesh and Bihar on Instagram Reels, YouTube Shorts and Moj, written in ROMAN script (WhatsApp-style spelling: hai, nahi, kya, bahut, accha, ekdum), never Devanagari. Keep everyday English words (order, stock, offer, free delivery, COD, link, comment, tension, sorry). Use words like 'bhaiya', 'didi', 'bhaiya ji', 'arre', 'gazab', 'ekdam badhiya', 'dhaansu', 'zabardast', 'bhaukaal', 'chakachak', 'paisa vasool', 'kasam se', 'chalo', 'dekhiye', 'hum bata rahe hain' ('hum' for 'I' is normal). Respectful 'aap' and '-iye' to customers and elders. At most one light Bhojpuri touch ('ka ho', 'badhiya ba') per video, never full Bhojpuri or Awadhi. NO Mumbai/Bollywood slang ('jhakaas', 'rapchik', 'apun', 'bole toh'), no 'maal' for people, no abuse words at all. Keep each line to about 5-6 words.",
};
const IN_NAME: Record<InLang, string> = { "ta-IN": "Tamil Nadu (India)", "kn-IN": "Karnataka (India)", "te-IN": "Telangana / Hyderabad (India)", "hi-IN": "Uttar Pradesh and Bihar (India)" };
const IN_VOICE_LANG: Record<InLang, string> = { "ta-IN": "Tamil (Chennai)", "kn-IN": "Kannada (Bengaluru)", "te-IN": "Telugu (Hyderabad)", "hi-IN": "Hinglish (UP/Bihar)" };
const IN_PEOPLE: Record<InLang, string> = { "ta-IN": "Tamil Indian", "kn-IN": "Kannadiga Indian", "te-IN": "Telugu Indian", "hi-IN": "North Indian" };
const IN_ACCENT: Record<InLang, string> = { "ta-IN": "Chennai Tamil (Tamil Nadu)", "kn-IN": "Bengaluru Kannada", "te-IN": "Hyderabad Telugu", "hi-IN": "North Indian Hindi, Uttar Pradesh" };
const IN_BASKET = "the shop link in bio (Instagram / YouTube). TikTok is banned in India, so never mention TikTok, TikTok Shop or a yellow basket";
const IN_BASKETS: Record<InLang, string> = { "ta-IN": IN_BASKET, "kn-IN": IN_BASKET, "te-IN": IN_BASKET, "hi-IN": IN_BASKET };
const IN_COVER: Record<InLang, string> = { "ta-IN": "மிஸ் பண்ணாதீங்க!", "kn-IN": "ಮಿಸ್ ಮಾಡ್ಕೋಬೇಡಿ!", "te-IN": "మిస్ అవ్వకండి!", "hi-IN": "Zaroor dekhiye!" };
const IN_CTA = `short closing line telling viewers the shop link is in the bio (e.g. Tamil "லிங்க் பயோல இருக்கு", Kannada "ಲಿಂಕ್ ಬಯೋದಲ್ಲಿ ಇದೆ", Telugu "లింక్ బయోలో ఉంది", Hinglish "link bio mein hai"); TikTok is banned in India, so never mention TikTok, a basket or TikTok Shop; no phone numbers, no WhatsApp, no "DM me"`;
const RULES_IN = ` India extra rules (ta-IN, kn-IN, te-IN, hi-IN): TikTok is banned in India, the video goes on Instagram Reels, YouTube Shorts, Facebook Reels and Moj; never mention TikTok, TikTok Shop or a basket; the call to action is the shop link in bio. NEVER write: caste names, caste surnames or caste-pride lines; caste or religion jokes; gods, saints, temples, festivals or religious slogans used for jokes or selling; anything political (parties, leaders, elections, slogans, Bhakt/anti-Bhakt); jokes about other states, regions or languages (Hindi vs South, Telangana vs Andhra, North vs South, 'Bihari'/'dehati'/'ganwar' as insults); film-star fan wars; body shaming, skin-colour or fairness jokes; double meanings; abuse or swear words even mild or as filler. NO health or medical claims in any language (cure, treatment, heals, weight loss, fairness/gora/whitening, immunity boost, Ayurvedic or herbal cure, doctor recommended; Tamil குணமாகும்/நோய் தீரும்/எடை குறையும்/சிவப்பாகும்; Kannada ಗುಣವಾಗುತ್ತೆ/ತೂಕ ಇಳಿಯುತ್ತೆ/ಬೆಳ್ಳಗಾಗ್ತೀರ; Telugu నయం అవుతుంది/బరువు తగ్గుతారు/తెల్లగా అవుతారు; Hindi ilaaj, theek ho jayega, wazan kam, gora ho jaoge). No guarantees ('100% guarantee', 'pakka result', 'naan guarantee'), no 'first copy', 'master copy', '7A', 'replica', 'dupe' or other brand names, no fake MRP, fake discounts or fake 'only 2 left', no prices unless the seller gave them. Friend words (machan, maga, baava, bhai) only between friends on screen, never aimed at the buyer. Family-safe.`;
const IN_VOICES: Record<InLang, { f: string; m: string }> = {
  // Chosen by the voice probe on kb-india-test (8 Dec 2026): Gemini TTS voices are multilingual;
  // these gave the clearest native-sounding transcription back for each language. See INTEGRATE.md.
  "ta-IN": { f: "Kore", m: "Charon" },
  "kn-IN": { f: "Kore", m: "Charon" },
  "te-IN": { f: "Kore", m: "Charon" },
  "hi-IN": { f: "Kore", m: "Charon" },
};
// "IN" + lang -> "ta-IN"; hidden languages need admin or a flag. Call once per request.
function inRoute(b: any, u: any) {
  if (!b || typeof b !== "object") return;
  if (b.country === "IN") b.country = isIN(b.lang) ? b.lang : "ta-IN";
  if (isIN(b.country) && !u.admin && !inOpen().includes(b.country)) throw new E(403, "lang_hidden", "This language is coming soon.");
}

type Country = InLang | "MY" | "ID" | "PH" | "TH" | "VN" | "BR" | "SA";
const COUNTRIES: Country[] = [...IN_LANGS, "MY", "ID", "PH", "TH", "VN", "BR", "SA"];
const SLANG: Record<Country, string> = { ...IN_SLANG,
  MY: "Malaysian KL street slang as young Malaysians really talk on TikTok (Bahasa Melayu pasar mixed with Manglish, e.g. 'weh', 'bro', 'gila', 'power', 'confirm', 'best gila', 'korang', 'tak payah', 'mesti', 'lah', 'kan', 'je', 'kot', 'tu', 'ni', 'kau', 'aku', 'apasal', 'camne', 'takde', 'nak', 'dah', 'pun'). Pronouns: use 'aku'/'kau' (or Manglish 'I'/'you') like real friends and couples talk; NEVER textbook or drama Malay: no 'awak', 'saya', 'anda', 'kamu', 'sayang' (unless the original speaker literally says a pet name), no 'adakah', 'tidak', 'apakah', 'bagaimana'. Short, cheeky, punchy. Never use Indonesian words like 'banget', 'gak', 'kok'.",
  ID: "Jakarta-style Indonesian TikTok slang (bahasa gaul, e.g. 'guys', 'banget', 'gak', 'beneran', 'kece', 'bestie', 'sih', 'dong', 'cuy'). Never use Malaysian words like 'gila best', 'korang', 'tak'.",
  PH: "Filipino Taglish TikTok slang (Tagalog-English mix, e.g. 'grabe', 'sobrang', 'sulit', 'mga mars', 'legit', 'ang ganda', 'diba', 'naman').",
  TH: "casual Bangkok TikTok Thai, written in Thai script like a friendly แม่ค้า/live seller (e.g. 'แม่', 'ปังมาก', 'ดีย์', 'ของมันต้องมี', 'คุ้มสุดๆ', 'ตำด่วน', 'จึ้ง', 'บอกเลย', 'ตะกร้า', ending with คะ/ค่ะ/นะคะ or ครับ). Natural spoken Thai, not formal or translated-sounding.",
  VN: "casual Vietnamese TikTok slang written with full Vietnamese diacritics (e.g. 'xịn xò', 'đỉnh chóp', 'chốt đơn', 'giỏ hàng', 'mấy bà', 'nha', 'luôn', 'quá trời', 'hết nước chấm', 'mê'). Natural southern/Saigon live-seller tone, not formal or translated-sounding.",
  BR: "casual Brazilian Portuguese TikTok slang (e.g. 'gente', 'muito top', 'perfeito demais', 'vocês precisam', 'achadinho', 'tô passada', 'corre', 'link na bio', 'carrinho laranja'). Brazilian, never European Portuguese.",
  SA: "everyday Saudi Gulf Arabic as spoken on Saudi TikTok/Snapchat (Najdi/Hijazi white dialect, written in Arabic script, e.g. 'يا جماعة', 'مرة حلو', 'والله', 'يجنن', 'الحين', 'لا يفوتكم', 'وش رأيكم', 'خطير', 'بصراحة', 'كذا', 'ترى'). Warm, polite, respectful tone. NOT formal Modern Standard Arabic, NOT Egyptian (no 'أوي', 'كده', 'عايز'), NOT Levantine (no 'كتير', 'هيك', 'شو'). Use Western digits if numbers are needed.",
};
const NAME: Record<Country, string> = { ...IN_NAME, MY: "Malaysia", ID: "Indonesia", PH: "Philippines", TH: "Thailand", VN: "Vietnam", BR: "Brazil", SA: "Saudi Arabia" };
const VOICE: Record<Country, string> = { ...IN_VOICE_LANG, MY: "Malay", ID: "Indonesian", PH: "Filipino (Taglish)", TH: "Thai", VN: "Vietnamese", BR: "Brazilian Portuguese", SA: "Saudi Arabic" };
const PEOPLE: Record<Country, string> = { ...IN_PEOPLE, MY: "Malaysian", ID: "Indonesian", PH: "Filipino", TH: "Thai", VN: "Vietnamese", BR: "Brazilian", SA: "Saudi" };
const ACCENT: Record<Country, string> = { ...IN_ACCENT, MY: "Malaysian", ID: "Indonesian", PH: "Filipino", TH: "Thai", VN: "Vietnamese", BR: "Brazilian Portuguese", SA: "Saudi Arabic" };
const BASKET: Record<Country, string> = { ...IN_BASKETS,
  MY: "the yellow basket (beg kuning)", ID: "the yellow basket (keranjang kuning)", PH: "the yellow basket (yellow basket / dilaw na basket)",
  TH: "the TikTok basket (ตะกร้า / ตะกร้าเหลือง)", VN: "the TikTok basket (giỏ hàng / giỏ vàng)", BR: "the TikTok Shop basket (carrinho laranja / cestinha)",
  SA: "the link in bio (الرابط في البايو) — TikTok Shop is not open in Saudi Arabia, so never mention a basket, cart or TikTok Shop",
};
const COVER_DEF: Record<Country, string> = { ...IN_COVER, MY: "Wajib tengok!", ID: "Wajib nonton!", PH: "Panoorin mo 'to!", TH: "ต้องดู!", VN: "Phải xem nè!", BR: "Olha isso, gente!", SA: "لازم تشوفونه!" };
const RULES_BASE = `TikTok Shop content rules (MY/ID/PH/TH/VN/BR). Flag and avoid: medical or health claims (cure, sembuh, obat, slim/lose kg, whitening promises; Thai รักษา/หายขาด/ผอมลง/ขาวใส; Vietnamese chữa khỏi/trị dứt điểm/giảm cân/trắng da; Portuguese cura/emagrece/clareia), guarantees (100%, dijamin, pasti, confirm berkesan, รับประกัน/เห็นผลแน่นอน, cam kết/đảm bảo 100%, garantido/resultado garantido), unproven superlatives (termurah, paling best, No.1, ถูกที่สุด/ดีที่สุด, rẻ nhất/tốt nhất, o mais barato/o melhor do mundo), contact details or moving buyers off TikTok (WhatsApp, LINE, Zalo, DM, phone, links), counterfeit words (ori/original for unbranded, replica, 1:1, KW, dupe, ก๊อป/เกรดมิเรอร์, hàng fake/rep 1:1, réplica/primeira linha, other brand names), halal claims without certification, before/after promises, fake urgency or fake prices.`;
const RULES_SA = ` Saudi Arabia extra rules (SA): TikTok Shop is not open in Saudi, so the call to action is "link in bio" (الرابط في البايو) — never a basket/cart; still no phone numbers or WhatsApp. Flag and avoid in Arabic: medical/health claims (يعالج، علاج، شفاء، يشفي، ينحف، تنزيل الوزن، تبييض مضمون), guarantees (مضمون 100%، نتيجة مضمونة، أكيد يشتغل), counterfeit words (تقليد، كوبي، ماستر كوبي، درجة أولى، طبق الأصل, other brand names), halal claims without certification (حلال 100% unless certified). Cultural care: modest wording and imagery (no revealing clothing or suggestive language), no alcohol, pork, gambling/betting, dating or adult products, no mocking or casual use of religion, Quran verses or the Prophet, no politics or royal family, respectful language to women and elders.`;
const RULES = RULES_BASE;
const rulesFor = (c: Country) => isIN(c) ? RULES_BASE + RULES_IN : (c === "SA" ? RULES_BASE + RULES_SA : RULES_BASE);

class E extends Error { constructor(public status: number, public code: string, msg: string) { super(msg); } }
const db = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const key = () => { const k = Deno.env.get("GEMINI_API_KEY"); if (!k) throw new E(500, "config", "AI key missing"); return k; };
const ctry = (v: unknown): Country => (COUNTRIES.includes(v as Country) ? v as Country : "MY");
const s = (v: unknown, n: number) => (typeof v === "string" || typeof v === "number" ? String(v).trim().slice(0, n) : "");

function cors(req: Request) {
  const o = req.headers.get("origin") || "";
  const ok = ORIGINS.includes(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);
  return {
    "Access-Control-Allow-Origin": ok ? o : ORIGINS[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

// ---------------- Gemini helpers ----------------
function parseJson(t: string): any {
  t = t.trim().replace(/^```[a-z]*\s*/i, "").replace(/```\s*$/, "");
  try { return JSON.parse(t); } catch { /* fallthrough */ }
  const a = t.search(/[\[{]/), b = Math.max(t.lastIndexOf("}"), t.lastIndexOf("]"));
  if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1));
  throw new Error("no JSON");
}

async function gen(parts: any[], opts: { system?: string; json?: boolean; tools?: any[]; models?: string[]; timeout?: number; cfg?: any } = {}) {
  const fails: string[] = [];
  const ms_ = opts.models || TEXT_MODELS; let waits = 0;
  for (let mi = 0; mi < ms_.length; mi++) {
    const m = ms_[mi];
    const ctrl = new AbortController();
    const tm = setTimeout(() => ctrl.abort(), opts.timeout || 120000);
    try {
      const body: any = { contents: [{ role: "user", parts }], generationConfig: { maxOutputTokens: 16384, ...(opts.cfg || {}) } };
      if (opts.system) body.systemInstruction = { parts: [{ text: opts.system }] };
      if (opts.json && !opts.tools) body.generationConfig.responseMimeType = "application/json";
      if (opts.tools) body.tools = opts.tools;
      const r = await fetch(`${G}/v1beta/models/${m}:generateContent`, { method: "POST", headers: { "x-goog-api-key": key(), "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ctrl.signal });
      if (!r.ok) {
        const et = await r.text();
        fails.push(`${m}:${r.status} ${et.slice(0, 160)}`);
        // rate limited: wait (retryDelay from Google, else 2 s then 5 s) and retry the same model, max 2 waits
        if ((r.status === 429 || /too many requests|RESOURCE_EXHAUSTED/i.test(et)) && waits < 2) {
          const rd = +(et.match(/"retryDelay"\s*:\s*"([\d.]+)s"/)?.[1] || 0);
          const ms = Math.min(20000, rd > 0 ? rd * 1000 + 250 : (waits ? 5000 : 2000));
          waits++; clearTimeout(tm); await new Promise((res) => setTimeout(res, ms)); mi--; continue;
        }
        continue;
      }
      const d = await r.json();
      const ps = d?.candidates?.[0]?.content?.parts || [];
      const text = ps.filter((p: any) => !p.thought && p.text).map((p: any) => p.text).join("");
      const inline = ps.find((p: any) => p.inlineData)?.inlineData;
      if (inline) return { model: m, inline };
      if (!text) { fails.push(`${m}: empty ${d?.candidates?.[0]?.finishReason || ""}`); continue; }
      if (opts.json) { try { return { model: m, json: parseJson(text) }; } catch { fails.push(`${m}: bad json`); continue; } }
      return { model: m, text };
    } catch (e) { fails.push(`${m}: ${(e as Error).name}`); } finally { clearTimeout(tm); }
  }
  console.error("[kolabku] gemini failed", fails.join(" | "));
  throw new E(502, "ai_busy", "The AI is busy right now. Please try again in a minute.");
}

async function geminiUpload(bytes: Uint8Array, mime: string) {
  const start = await fetch(`${G}/upload/v1beta/files`, {
    method: "POST",
    headers: { "x-goog-api-key": key(), "X-Goog-Upload-Protocol": "resumable", "X-Goog-Upload-Command": "start", "X-Goog-Upload-Header-Content-Length": String(bytes.length), "X-Goog-Upload-Header-Content-Type": mime, "Content-Type": "application/json" },
    body: JSON.stringify({ file: { display_name: "kolabku-" + Date.now() } }),
  });
  const url = start.headers.get("x-goog-upload-url");
  if (!url) throw new E(502, "upload", "Could not send the video to the AI.");
  const up = await fetch(url, { method: "POST", headers: { "X-Goog-Upload-Offset": "0", "X-Goog-Upload-Command": "upload, finalize", "Content-Length": String(bytes.length) }, body: bytes });
  const f = (await up.json())?.file;
  if (!f?.name) throw new E(502, "upload", "Could not send the video to the AI.");
  for (let i = 0; i < 60 && f.state !== "ACTIVE"; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const g = await (await fetch(`${G}/v1beta/${f.name}`, { headers: { "x-goog-api-key": key() } })).json();
    f.state = g.state;
    if (g.state === "FAILED") throw new E(422, "video_bad", "The AI could not read this video. Try MP4 under 60 seconds.");
  }
  if (f.state !== "ACTIVE") throw new E(504, "slow", "The video took too long to prepare. Please try again.");
  return f as { name: string; uri: string; mimeType: string };
}

function wav(pcm: Uint8Array, rate = 24000) {
  const h = new DataView(new ArrayBuffer(44));
  const w = (o: number, t: string) => [...t].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); h.setUint32(4, 36 + pcm.length, true); w(8, "WAVE"); w(12, "fmt ");
  h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 1, true); h.setUint32(24, rate, true);
  h.setUint32(28, rate * 2, true); h.setUint16(32, 2, true); h.setUint16(34, 16, true); w(36, "data"); h.setUint32(40, pcm.length, true);
  const out = new Uint8Array(44 + pcm.length); out.set(new Uint8Array(h.buffer)); out.set(pcm, 44); return out;
}
const b64d = (b: string) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
function b64e(u: Uint8Array) { let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); }

// ---------------- usage & credits ----------------
async function used(sb: any, uid: string, action: string) {
  const since = new Date(Date.now() - 864e5).toISOString();
  const { count } = await sb.from("kk_usage").select("id", { count: "exact", head: true }).eq("user_id", uid).eq("action", action).gte("created_at", since);
  return count || 0;
}
async function gate(sb: any, u: any, action: string) {
  if (u.admin || TESTERS.includes(u.email)) return;
  let lim = DAILY[action];
  if (PAID_DAILY[action]) { const { count: pc } = await sb.from("kk_payments").select("ref", { count: "exact", head: true }).eq("user_id", u.id); if ((pc || 0) > 0) lim = PAID_DAILY[action]; }
  if (lim && (await used(sb, u.id, action)) >= lim) throw new E(429, "daily_limit", "You've reached today's free limit for this tool. It resets in 24 hours.");
}
const log = (sb: any, uid: string, action: string, meta: any = null) => sb.from("kk_usage").insert({ user_id: uid, action, meta });
async function credits(sb: any, uid: string) {
  let { data } = await sb.from("kk_credits").select("video_credits, dub_credits, photo_credits, lipsync_credits").eq("user_id", uid).maybeSingle();
  if (!data) { await sb.from("kk_credits").insert({ user_id: uid }); data = { video_credits: 1, dub_credits: 3, photo_credits: 0, lipsync_credits: 0 }; }
  return data as { video_credits: number; dub_credits: number; photo_credits: number; lipsync_credits: number };
}
async function spend(sb: any, u: any, col: "video_credits" | "dub_credits" | "photo_credits" | "lipsync_credits") {
  if (u.admin) return;
  const c = await credits(sb, u.id);
  if ((c as any)[col] < 1) throw new E(402, "no_credits", col === "video_credits" ? "No AI video credits left. WhatsApp 016-441 3310 to top up." : col === "photo_credits" ? "No photo edit credits. WhatsApp 016-441 3310 to get some." : col === "lipsync_credits" ? "No premium voice credits left. WhatsApp 016-441 3310 to top up." : "No voice dub credits left. WhatsApp 016-441 3310 to top up.");
  const { data } = await sb.from("kk_credits").update({ [col]: (c as any)[col] - 1, updated_at: new Date().toISOString() }).eq("user_id", u.id).eq(col, (c as any)[col]).select("user_id");
  if (!data?.length) throw new E(409, "retry", "Please try again.");
}
async function refund(sb: any, u: any, col: string) {
  if (u.admin) return;
  const c: any = await credits(sb, u.id);
  await sb.from("kk_credits").update({ [col]: c[col] + 1 }).eq("user_id", u.id);
}

// ---------------- tools ----------------
const ANALYSE_SCHEMA = `Return ONLY JSON:
{"duration_s":number,"score":0-100,"verdict":"one short English sentence",
"hook":{"score":0-100,"comment":"short English","better":{"MY":"","ID":"","PH":""}},
"good":["short English points"],"fix":["short English points, most important first"],
"ban_risks":[{"said":"exact words","why":"short English","safer":"replacement in the same language"}],
"transcript":[{"start":sec,"end":sec,"g":"m or f","sx":0-1 or -1,"text":"original words"}],
"keep":[{"start":sec,"end":sec}],
"subs":{"MY":[{"start":sec,"end":sec,"g":"m or f","sx":0-1 or -1,"text":""}],"ID":[...],"PH":[...]},
"moments":[{"start":sec,"end":sec,"score":0-100}],
"title":{"MY":"","ID":"","PH":""},"cta":{"MY":"","ID":"","PH":""},
"caption":{"MY":"","ID":"","PH":""},"hashtags":{"MY":[""],"ID":[""],"PH":[""]},
"music":"short English suggestion of mood",
"kind":"sell or entertain or info","has_top_text":true/false,"has_watermark":true/false,"outro_start":sec or -1}`;

async function analyse(sb: any, u: any, b: any) {
  const path = s(b.path, 200);
  if (!path.startsWith(u.id + "/in/")) throw new E(400, "bad_input", "Upload the video first.");
  await gate(sb, u, "analyse");
  const { data: blob, error } = await sb.storage.from(BUCKET).download(path);
  if (error || !blob) throw new E(404, "missing", "Video not found. Please upload again.");
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const mime = blob.type && blob.type.startsWith("video/") ? blob.type : "video/mp4";
  const f = await geminiUpload(bytes, mime);
  const sys = `You are KolabKu, a senior TikTok Shop video editor and copywriter for sellers and affiliate creators in Malaysia, Indonesia and the Philippines. Be honest and specific. ${RULES}`;
  const prompt = `Watch and listen to this TikTok video carefully.
1. Score it honestly for TikTok selling (0-100) and judge the first 3 seconds (hook).
2. List what works and what to fix (practical, short).
3. Flag any spoken or on-screen words that risk a TikTok Shop violation.
4. Transcribe all speech with accurate timestamps in seconds. For every transcript line and every subtitle line set "g" to the speaker's gender: "m" for a male voice, "f" for a female voice (judge by the voice and who is talking on screen). Also set "sx" to where the speaking person's face is across the frame: 0 = far left, 0.5 = middle, 1 = far right; -1 if the speaker is not on screen (voiceover).
5. "keep": the parts to keep for a tighter edit — cut dead air longer than 0.6s, stumbles, repeated takes and slow starts. Keep the speech natural. Segments in time order, not overlapping, inside the video length.
6. "subs": rewrite the speech as short punchy subtitle lines (max 7 words each) for each country, in native slang — MY: ${SLANG.MY} ID: ${SLANG.ID} PH: ${SLANG.PH}. Keep the same meaning and the original timing (lines must follow the transcript times). Only write lines where someone actually speaks: never add extra lines over parts with no speech (laughs, music, reactions, the ending). Only if the whole video has no speech at all, write voiceover lines that sell what is shown, spread across the video.
7. "kind": "sell" if the video sells or shows a product, "entertain" for comedy/skits/vlogs, "info" for tips. "has_top_text": true if the video already has its own title or big text burned in near the top. "has_watermark": true if a TikTok/CapCut/other app logo or @username watermark is burned into the video. "outro_start": the second where the creator's own ending/outro/subscribe card or unrelated end clip starts (-1 if none); "keep" and "moments" must never include it. "title": an on-screen hook title (max 6 words) per country in that slang. "cta": if kind is "sell", a short closing line pointing to the yellow basket (MY: beg kuning, ID: keranjang kuning, PH: yellow basket) on TikTok; otherwise a short follow/like line in slang that fits the video (never mention a basket, product or buying). No phone numbers, no outside links. "caption" with 1-2 emojis, and 5 hashtags per country.
8. "moments": split the video into its spoken beats (one per line or punchline, in time order, covering all speech) and score each 0-100 for how much it matters in a short cut: the hook, the punchline or payoff and the main product benefit score highest; filler, repeats and slow set-up score lowest.
All subs, titles, ctas and captions must obey the content rules.
${ANALYSE_SCHEMA}`;
  const r = await gen([{ fileData: { mimeType: f.mimeType || mime, fileUri: f.uri } }, { text: prompt }], { system: sys, json: true, timeout: 140000 });
  fetch(`${G}/v1beta/${f.name}`, { method: "DELETE", headers: { "x-goog-api-key": key() } }).catch(() => {});
  await log(sb, u.id, "analyse", { path, model: r.model });
  return { ok: true, model: r.model, result: r.json };
}

// Extra countries (TH/VN/BR/SA): a light text-only call from the analyse transcript, so analyse stays small.
async function localise(sb: any, u: any, b: any) {
  const c = ctry(b.country);
  const dur = Math.max(1, Math.min(120, +b.duration || 0)) || 60;
  const clean = (a: unknown, n: number) => (Array.isArray(a) ? a : []).slice(0, n).map((l: any) => ({ start: Math.max(0, +l?.start || 0), end: Math.max(0, +l?.end || 0), text: s(l?.text, 240), g: l?.g === "m" ? "m" : l?.g === "f" ? "f" : "" })).filter((l) => l.text && l.end > l.start);
  const tr = clean(b.transcript, 80), src = clean(b.lines, 40);
  if (!tr.length && !src.length) throw new E(400, "bad_input", "Check a video first.");
  await gate(sb, u, "localise");
  const fmt = (a: any[]) => a.map((l) => `[${l.start.toFixed(2)}-${l.end.toFixed(2)}] ${l.g ? (l.g === "m" ? "(male) " : "(female) ") : ""}${l.text}`).join("\n");
  const prompt = `A TikTok Shop selling video (${dur.toFixed(1)} s long) was checked. Rewrite its copy for ${NAME[c]} buyers.
Original speech with timestamps (seconds):
${fmt(tr) || "(no speech)"}
Subtitle lines already made for Malaysia (use their timing):
${fmt(src) || "(none)"}
${s(b.title, 80) ? "Malaysian hook title: " + s(b.title, 80) : ""}
${s(b.hook, 200) ? "Suggested better opening hook (Malay): " + s(b.hook, 200) : ""}

Write everything in ${SLANG[c]}
- "subs": short punchy subtitle lines (max 7 words each${c === "TH" ? "; in Thai about 25 Thai characters max, put a space between phrases" : c === "SA" ? "; Arabic script, no tashkeel/diacritics, no English words" : ""}) with the same meaning, start/end in seconds that follow the original timing, and "g" ("m" or "f") = gender of the person who says it (copy it from the original line). Each line is also spoken as a voice dub, so it MUST be short enough to say at a normal pace inside its own start-end time: about 3 words per second${c === "TH" ? " (about 10 Thai characters per second)" : ""}; shorter is better, in time order, not overlapping, inside 0-${dur.toFixed(1)}. Only write lines where someone actually speaks in the original speech: never add extra lines over parts with no speech (laughs, music, reactions, the ending). Only if the whole video has no speech at all, write voiceover lines that sell the product, spread across the video.
- "title": on-screen hook title (max 6 words). "cta": ${s(b.kind, 20) && s(b.kind, 20) !== "sell" ? `short follow/like line in ${NAME[c]} slang that fits this ${s(b.kind, 20)} video; never mention a basket, cart, product or buying` : isIN(c) ? IN_CTA : c === "SA" ? `short closing line telling viewers the link is in the bio (e.g. "الرابط في البايو"); TikTok Shop is not open in Saudi, so never mention a basket, cart or TikTok Shop; no phone numbers` : `short closing line telling buyers to tap ${BASKET[c]} on TikTok (no phone numbers, no outside links)`}. "caption": 1-2 emojis. "hashtags": 5 hashtags popular in ${NAME[c]}. "hook_better": a stronger first-3-seconds hook line.
It must sound like a real local creator, not a translation. All text must obey the content rules.
Return ONLY JSON: {"subs":[{"start":0,"end":0,"g":"m","text":""}],"title":"","cta":"","caption":"","hashtags":[""],"hook_better":""}`;
  const r = await gen([{ text: prompt }], { system: `You are KolabKu, a native ${NAME[c]} TikTok Shop copywriter and live seller. ${rulesFor(c)}`, json: true, timeout: 90000 });
  const j: any = (r as any).json || {};
  let subs = clean(j.subs, 60).map((l) => ({ ...l, start: Math.min(l.start, dur), end: Math.min(l.end, dur) })).filter((l) => l.end > l.start).sort((a, b2) => a.start - b2.start);
  if (!subs.length) throw new E(502, "ai_busy", "The AI is busy right now. Please try again in a minute.");
  for (let i = 1; i < subs.length; i++) if (subs[i].start < subs[i - 1].end) subs[i - 1].end = Math.max(subs[i - 1].start + 0.3, subs[i].start);
  const tags = (Array.isArray(j.hashtags) ? j.hashtags : []).map((h: any) => s(h, 40)).filter(Boolean).slice(0, 6);
  await log(sb, u.id, "localise", { country: c, model: r.model });
  return { ok: true, country: c, model: r.model, result: { subs, title: s(j.title, 80), cta: s(j.cta, 160), caption: s(j.caption, 600), hashtags: tags, hook_better: s(j.hook_better, 240) } };
}

async function dub(sb: any, u: any, b: any) {
  const c = ctry(b.country);
  const lines = parseLines(b.lines, s); // same as before + v (0 = P1, 1 = P2; old clients send none -> all P1)
  if (!lines.length) throw new E(400, "bad_input", "Nothing to dub.");
  const vFor = (m: boolean) => isIN(c) ? IN_VOICES[c][m ? "m" : "f"] : m ? "Algenib" : (c === "PH" || c === "BR" ? "Aoede" : "Kore"); const voice = vFor(b.voice === "male");
  const { sameG } = speakerGenders(lines, b.voice); // P1 and P2 same gender -> P2 gets a second voice
  const premium = isPremium(b) && !isIN(c), col = creditCol(premium); // Premium jobs spend lipsync_credits (1 per dub); standard jobs dub_credits
  const googleTts = async (text: string, g: string, plain = false, p2 = false) => { // standard voice (Gemini TTS) — also the premium fallback
    const prompt = plain ? text : `Say casually in a steady ${ACCENT[c]} voice: ${text}`;
    const base = g ? vFor(g === "m") : voice, alt = p2 && !!g, voiceName = alt ? altGoogleVoice(g, base) : base;
    const r = await gen([{ text: prompt }], { models: TTS_MODELS, cfg: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } } }, timeout: 60000 });
    const raw = (r as any).inline?.data ? b64d((r as any).inline.data) : null;
    return raw ? { raw, rate: +((r as any).inline?.mimeType?.match(/rate=(\d+)/)?.[1] || 24000), alt } : null;
  };
  const voicer = makeVoicer({ premium, country: c, sb, uid: u.id, google: (t: string, g: string, p2?: boolean) => googleTts(t, g, false, !!p2), deps: { apiKey: Deno.env.get("ELEVENLABS_API_KEY") || null } });
  await spend(sb, u, col);
  try {
    const out: (string | null)[] = new Array(lines.length).fill(null), secs: number[] = new Array(lines.length).fill(0), prov: string[] = new Array(lines.length).fill(""), altUsed: boolean[] = new Array(lines.length).fill(false);
    // expected spoken length: ~0.42s/word, or ~13 chars/s for scripts without spaces (TH/VN)
    const est = (s: string) => Math.max(0.8, (/[\u0E00-\u0E7F]/.test(s) ? s.length / 13 : s.split(/\s+/).filter(Boolean).length * 0.42));
    // force = Google only (re-voice after a premium fallback); plain = Google with the bare line (no instruction)
    const say = async (k: number, text = lines[k].text, force = false, plain = false) => {
      const p2 = useAlt(lines[k], sameG);
      const au = force || plain ? await googleTts(text, lines[k].g, plain, p2).then((x) => x && { ...x, provider: "google" as const }) : await voicer.say(text, lines[k].g, p2);
      if (!au) return;
      const rate = au.rate, raw = au.raw;
      const riff = raw[0] === 82 && raw[1] === 73 && raw[2] === 70 && raw[3] === 70;
      // trim leading/trailing silence so the voice starts on the beat
      let pcm = riff ? raw.subarray(44) : raw; const n = pcm.length >> 1, dv = new DataView(pcm.buffer, pcm.byteOffset, n * 2), q = 500;
      let a = 0, z = n - 1; while (a < n && Math.abs(dv.getInt16(a * 2, true)) < q) a++; while (z > a && Math.abs(dv.getInt16(z * 2, true)) < q) z--;
      a = Math.max(0, a - Math.round(rate * 0.03)); z = Math.min(n - 1, z + Math.round(rate * 0.08));
      if (z > a) pcm = pcm.subarray(a * 2, (z + 1) * 2);
      const sec = (pcm.length >> 1) / rate;
      // guard: the voice engine sometimes reads the instruction aloud (long English audio). Retry with the plain line once, else drop it so the retry pass redoes it.
      if (au.provider === "google" && sec > est(text) * 1.5 + 0.5) { console.error("[kolabku] tts too long", c, k, sec.toFixed(2), est(text).toFixed(2)); if (!plain) return say(k, text, force, true); return; }
      if (text !== lines[k].text) { if (!(sec < secs[k] - 0.05)) return; lines[k].text = text; texts[k] = text; } // keep the rewrite only if it really is shorter to say
      secs[k] = sec;
      out[k] = b64e(wav(pcm, rate));
      prov[k] = au.provider;
      altUsed[k] = !!au.alt;
    };
    const texts: (string | null)[] = new Array(lines.length).fill(null), alt: Record<number, string> = {};
    const pool = async (ids: number[], force = false) => { let i = 0; const w = async () => { while (i < ids.length) { const k = ids[i++]; try { await say(k, force ? lines[k].text : alt[k], force); } catch (e) { console.error("[kolabku] tts", e); } } }; await Promise.all([w(), w()]); }; // 2 workers: Gemini TTS rate-limits hard
    await pool(lines.map((_, k) => k));
    for (let r = 0; r < 2 && out.some((x) => !x); r++) await pool(lines.map((_, k) => k).filter((k) => !out[k])); // retry any line the voice engine dropped
    if (out.every((x) => !x)) throw new E(502, "ai_busy", "Voice engine is busy. Please try again.");
    // timing check: any line that can't fit its slot (even at 1.3x speed) is rewritten shorter and voiced again
    const long = lines.map((l, k) => k).filter((k) => lines[k].max > 0 && secs[k] > lines[k].max + 0.1);
    if (long.length) {
      try {
        const ask = long.map((k, i) => `${i + 1}. (${lines[k].max.toFixed(1)} s, now ${secs[k].toFixed(1)} s) ${lines[k].text}`).join("\n");
        const r = await gen([{ text: `These ${NAME[c]} slang voice-dub lines are too long for the time the actor speaks. Rewrite each one shorter so it can be said in its time (about 2.5 words per second${c === "TH" ? ", about 8 Thai characters per second" : ""}), same meaning, same slang and tone, still natural.\n${ask}\nReturn ONLY JSON: {"lines":["",...]} in the same order.` }], { system: `You are KolabKu, a native ${NAME[c]} copywriter. ${rulesFor(c)}`, json: true, timeout: 40000 });
        const nl: any[] = Array.isArray((r as any).json?.lines) ? (r as any).json.lines : [];
        long.forEach((k, i) => { const t = s(nl[i], 200); if (t && t !== lines[k].text) alt[k] = t; });
        await pool(long.filter((k) => alt[k]));
      } catch (e) { console.error("[kolabku] shorten", e); }
    }
    // premium job fell back part-way: re-voice the ElevenLabs lines with Google so the whole dub is one voice
    if (voicer.state.fellBack) { const mixed = lines.map((_, k) => k).filter((k) => prov[k] === "elevenlabs"); if (mixed.length) await pool(mixed, true); }
    const vEngine = prov.some((p) => p === "elevenlabs") ? "elevenlabs" : "google";
    const fellBack = premium && vEngine !== "elevenlabs";
    const mv = multiVoice(lines, sameG, out, altUsed); // true only if every voiced P2 line got the second voice (app then skips its pitch shift)
    if (fellBack && REFUND_ON_FALLBACK) await refund(sb, u, col); // premium voice not delivered -> lipsync credit back
    await log(sb, u.id, "dub", { country: c, n: lines.length, shortened: texts.filter(Boolean).length, premium, voice: vEngine, fallback: voicer.state.reason, el_chars: voicer.state.elChars, same_gender: sameG, multi_voice: mv });
    return { ok: true, audio: out, texts, secs: secs.map((x) => +x.toFixed(2)), voice: vEngine, premium, premium_fallback: fellBack, multi_voice: mv };
  } catch (e) { await refund(sb, u, col); throw e; }
}

async function photoVideo(sb: any, u: any, b: any) {
  const c = ctry(b.country);
  const path = s(b.path, 200);
  if (!path.startsWith(u.id + "/in/")) throw new E(400, "bad_input", "Upload a product photo first.");
  const product = s(b.product, 200) || "this product";
  const style = s(b.style, 40) || "presenter";
  const { data: blob } = await sb.storage.from(BUCKET).download(path);
  if (!blob) throw new E(404, "missing", "Photo not found. Please upload again.");
  const img = new Uint8Array(await blob.arrayBuffer());
  if (img.length > 7e6) throw new E(413, "too_big", "Photo is too big. Use one under 7 MB.");
  // 1) write the spoken line in slang
  const line = await gen([{ text: `Write ONE spoken TikTok selling line (12-18 words) in ${SLANG[c]} for: ${product}. Extra notes from seller: ${s(b.notes, 300) || "none"}. Exciting, natural, no prices unless given, no health claims, no phone numbers or links, end by pointing to ${BASKET[c]}. Return only the line.` }], { system: rulesFor(c) });
  const said = (line as any).text.replace(/["\n]/g, " ").trim().slice(0, 220);
  const scene = style === "product"
    ? `Cinematic product showcase of the exact product in the photo: slow camera push-in, soft studio light, the product rotates gently, clean modern background. A ${VOICE[c]} voiceover (natural ${NAME[c]} accent, excited) says: "${said}"`
    : c === "SA"
    ? `A friendly young Saudi TikTok creator in modest traditional clothing (a woman in a black abaya and neat hijab, or a man in a white thobe), filmed vertically on a phone in a bright, elegant Saudi home with a majlis-style seating area, holds and shows the exact product from the photo to the camera, then looks into the lens and says with natural lip movement in a Saudi Arabic accent: "${said}"`
    : `A friendly, attractive young ${PEOPLE[c]} TikTok creator, filmed vertically on a phone in a bright home setting, holds and shows the exact product from the photo to the camera, then looks into the lens and says with natural lip movement in a ${NAME[c]} accent: "${said}"`;
  await spend(sb, u, "video_credits");
  try {
    const r = await fetch(`${G}/v1beta/interactions`, {
      method: "POST", headers: { "x-goog-api-key": key(), "Content-Type": "application/json" },
      body: JSON.stringify({ model: VIDEO_MODEL, background: true, input: [{ type: "image", data: b64e(img), mime_type: blob.type || "image/jpeg" }, { type: "text", text: `Make an 8 second vertical 9:16 TikTok selling video. Keep the product exactly as in the photo (same shape, colour, label). ${scene}. Realistic, sharp, well lit, no on-screen text, no logos of other brands.` }] }),
    });
    const j = await r.json();
    if (!r.ok || !j.id) throw new E(502, "ai_busy", "The video engine is busy. Please try again in a minute.");
    const { data: job } = await sb.from("kk_jobs").insert({ user_id: u.id, kind: "photo_video", interaction_id: j.id, meta: { country: c, said } }).select("id").single();
    await log(sb, u.id, "photo_video", { country: c });
    return { ok: true, job: job.id, said };
  } catch (e) { await refund(sb, u, "video_credits"); throw e; }
}

async function job(sb: any, u: any, b: any) {
  const { data: jb } = await sb.from("kk_jobs").select("*").eq("id", s(b.id, 40)).eq("user_id", u.id).maybeSingle();
  if (!jb) throw new E(404, "missing", "Job not found.");
  const sign = async (p: string) => (await sb.storage.from(BUCKET).createSignedUrl(p, 5 * 3600, { download: "KolabKu.mp4" })).data?.signedUrl;
  if (jb.status === "done") return { ok: true, status: "done", url: await sign(jb.result_path), said: jb.meta?.said };
  if (jb.status === "failed") return { ok: true, status: "failed" };
  const r = await fetch(`${G}/v1beta/interactions/${jb.interaction_id}`, { headers: { "x-goog-api-key": key() } });
  const j = await r.json();
  if (j.status === "in_progress" || j.status === "queued") return { ok: true, status: "running" };
  const vid = (j.steps || []).flatMap((x: any) => x.content || []).find((x: any) => x.type === "video" && x.data);
  if (j.status !== "completed" || !vid) {
    await sb.from("kk_jobs").update({ status: "failed", meta: { ...jb.meta, err: j.status } }).eq("id", jb.id);
    await refund(sb, u, "video_credits");
    return { ok: true, status: "failed" };
  }
  const p = `${u.id}/out/${jb.id}.mp4`;
  await sb.storage.from(BUCKET).upload(p, b64d(vid.data), { contentType: vid.mime_type || "video/mp4", upsert: true });
  await sb.from("kk_jobs").update({ status: "done", result_path: p }).eq("id", jb.id);
  return { ok: true, status: "done", url: await sign(p), said: jb.meta?.said };
}

async function textTool(sb: any, u: any, b: any, kind: string) {
  await gate(sb, u, "text");
  const c = ctry(b.country);
  const lang = `Write all creator-facing content in ${SLANG[c]} Short English labels only where the schema says English.`;
  let prompt = "", tools: any[] | undefined;
  if (kind === "script") {
    const link = s(b.link, 500), info = s(b.info, 800);
    if (!link && !info) throw new E(400, "bad_input", "Paste a product link or describe the product.");
    tools = link ? [{ url_context: {} }, { google_search: {} }] : undefined;
    prompt = `Product: ${link ? "read this product page: " + link : ""} ${info}
Create 3 different 15-second short-video selling scripts for ${NAME[c]} that work on TikTok, Instagram Reels, Facebook Reels and YouTube Shorts (styles: 1 problem-solution, 2 honest review / unboxing, 3 trend/funny). ${lang}
Return ONLY JSON: {"product":"name in English","key_points":["English"],"scripts":[{"style":"English","hook":"first 3 seconds line","lines":[{"t":"0-3s","say":"","show":"English shot idea"}],"cta":"","caption":"","hashtags":[""]}]}`;
  } else if (kind === "trends") {
    tools = [{ google_search: {} }];
    prompt = `Search the web for what is trending on TikTok in ${NAME[c]} right now (this week, ${new Date().toISOString().slice(0, 10)}): trending sounds/songs, hashtags, content formats and TikTok Shop product categories${s(b.niche, 100) ? ", especially for the niche: " + s(b.niche, 100) : ""}. Only include things you found evidence for.
Return ONLY JSON: {"as_of":"date","sounds":[{"name":"","why":"English"}],"hashtags":[{"tag":"#","why":"English"}],"formats":[{"name":"English","how":"English, one line"}],"products":[{"name":"English","why":"English"}],"idea":{"hook":"in slang","plan":"English 2 lines"}}`;
    prompt += "\n" + lang;
  } else if (kind === "replies") {
    const comments = s(b.comments, 3000);
    if (!comments) throw new E(400, "bad_input", "Paste some comments.");
    prompt = `These are comments on a TikTok Shop video${s(b.product, 200) ? " for " + s(b.product, 200) : ""}:\n${comments}\nWrite a friendly reply to each that keeps engagement up and guides buyers to ${BASKET[c]}. Handle complaints politely. No phone numbers, no outside links, no promises you can't keep. ${lang}
Return ONLY JSON: {"replies":[{"comment":"","reply":"","type":"question|praise|complaint|other"}],"pin":"one comment idea to pin, in slang"}`;
  } else if (kind === "planner") {
    prompt = `Make a 7-day short-video posting plan across TikTok, Instagram Reels, Facebook Reels and YouTube Shorts (say which platform each post goes to first, and reuse good videos across platforms) for a ${s(b.niche, 120) || "TikTok Shop"} seller/affiliate in ${NAME[c]}, ${Math.min(3, Math.max(1, +b.per_day || 1))} post(s) per day, using best posting times for ${NAME[c]} audiences (local time). Mix formats (demo, review, trend, live teaser, FAQ, behind the scenes). ${lang}
Return ONLY JSON: {"days":[{"day":"Mon","posts":[{"time":"HH:MM","platform":"TikTok|IG Reels|FB Reels|YT Shorts","format":"English","hook":"slang","idea":"English one line"}]}],"tips":["English"]}`;
  }
  const r = await gen([{ text: prompt }], { system: `You are KolabKu, a TikTok Shop growth expert for Malaysia, Indonesia, the Philippines, Thailand, Vietnam${c === "SA" ? ", Brazil and Saudi Arabia (in Saudi, TikTok Shop is not open: send buyers to the link in bio)" : " and Brazil"}. ${rulesFor(c)}`, json: true, tools });
  await log(sb, u.id, kind);
  return { ok: true, result: (r as any).json };
}

async function cover(sb: any, u: any, b: any) {
  await gate(sb, u, "cover");
  const c = ctry(b.country);
  const frame = s(b.frame, 6e6);
  if (!frame) throw new E(400, "bad_input", "No picture to work from.");
  const title = s(b.title, 60);
  const r = await gen([{ inlineData: { mimeType: "image/jpeg", data: frame.replace(/^data:[^,]+,/, "") } }, { text: `Turn this video frame into a scroll-stopping TikTok cover, vertical 9:16. Keep the real person/product from the frame recognisable. Brighten, add punchy colour and depth. Add big bold readable title text "${title || COVER_DEF[c]}" (${VOICE[c]} slang, spelled exactly), thick outline, high contrast, placed where it doesn't cover the face or product. No other text, no watermarks, no other brand logos.` }], { models: IMG_MODELS, cfg: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "9:16" } }, timeout: 90000 });
  if (!(r as any).inline?.data) throw new E(502, "ai_busy", "Cover maker is busy. Try again.");
  await log(sb, u.id, "cover");
  return { ok: true, image: "data:" + ((r as any).inline.mimeType || "image/png") + ";base64," + (r as any).inline.data };
}

async function redeem(sb: any, u: any, b: any) {
  const code = s(b.code, 40).toUpperCase();
  const { data: p } = await sb.from("kk_promo").select("*").eq("code", code).maybeSingle();
  if (!p) throw new E(404, "bad_code", "This pilot code is not valid.");
  const { data: had } = await sb.from("kk_redeem").select("code").eq("code", code).eq("user_id", u.id).maybeSingle();
  if (had) return { ok: true, already: true };
  if (p.used >= p.max_uses) throw new E(410, "code_used", "This pilot code has already been used.");
  const { data: bump } = await sb.from("kk_promo").update({ used: p.used + 1 }).eq("code", code).eq("used", p.used).select("code");
  if (!bump?.length) throw new E(409, "retry", "Please try again.");
  await sb.from("kk_redeem").insert({ code, user_id: u.id });
  const c: any = await credits(sb, u.id);
  await sb.from("kk_credits").update({ video_credits: c.video_credits + p.video, photo_credits: c.photo_credits + p.photo, dub_credits: c.dub_credits + p.dub, updated_at: new Date().toISOString() }).eq("user_id", u.id);
  await log(sb, u.id, "redeem", { code });
  return { ok: true, added: { video: p.video, photo: p.photo, dub: p.dub } };
}

const PHOTO_STYLES: Record<string, string> = {
  studio: "Professional e-commerce studio product shot: pure clean white background, soft even studio lighting, gentle realistic shadow under the product, sharp focus, product centred and filling about 70% of the frame.",
  scene: "Lifestyle product photo: place the product naturally in a beautiful, realistic setting that suits it (e.g. a bright modern home, cafe table or bathroom shelf, whichever fits the product), warm natural light, shallow depth of field, premium Instagram look.",
  bg: "Same product on a bold, eye-catching gradient colour background with soft studio light and a subtle reflection, modern TikTok Shop thumbnail look.",
};
async function photoEdit(sb: any, u: any, b: any) {
  const path = s(b.path, 200);
  if (!path.startsWith(u.id + "/in/")) throw new E(400, "bad_input", "Add a product photo first.");
  const style = PHOTO_STYLES[s(b.style, 20)] ? s(b.style, 20) : "studio";
  const { data: blob } = await sb.storage.from(BUCKET).download(path);
  if (!blob) throw new E(404, "missing", "Photo not found. Please add it again.");
  const img = new Uint8Array(await blob.arrayBuffer());
  await spend(sb, u, "photo_credits");
  try {
    const r = await gen([{ inlineData: { mimeType: blob.type || "image/jpeg", data: b64e(img) } }, { text: `Edit this product photo. Keep the product EXACTLY the same: same shape, colours, label, text and logo, no changes to the product itself. ${PHOTO_STYLES[style]} ${s(b.notes, 200) ? "Extra request: " + s(b.notes, 200) + "." : ""} No added text, no watermark, no other brands. Square 1:1, high resolution, photorealistic.` }], { models: IMG_MODELS, cfg: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "1:1" } }, timeout: 90000 });
    if (!(r as any).inline?.data) throw new E(502, "ai_busy", "Photo editor is busy. Try again.");
    await log(sb, u.id, "photo_edit", { style });
    return { ok: true, image: "data:" + ((r as any).inline.mimeType || "image/png") + ";base64," + (r as any).inline.data };
  } catch (e) { await refund(sb, u, "photo_credits"); throw e; }
}

// ---------------- server ----------------

// ---- Storage auto-delete (privacy): delete after download, else after keep_hours ----
async function delPaths(sb: any, paths: string[]) {
  const ok = paths.filter(Boolean);
  if (!ok.length) return 0;
  const { error } = await sb.storage.from(BUCKET).remove(ok);
  if (error) console.error("[kolabku] remove", error.message);
  return error ? 0 : ok.length;
}
export async function cleanupDue(sb: any, maxRows = 500) {
  const { data, error } = await sb.rpc("kk_cleanup_candidates", { max_rows: maxRows });
  if (error) throw new E(500, "cleanup", error.message);
  const names = (data || []).map((r: any) => r.name);
  let n = 0;
  for (let i = 0; i < names.length; i += 100) n += await delPaths(sb, names.slice(i, i + 100));
  return n;
}
async function downloaded(sb: any, u: any, b: any) {
  const out = s(b.path, 200), src = s(b.src, 200);
  if (!out.startsWith(u.id + "/out/")) throw new E(400, "bad_input", "Not your file.");
  const paths = [out];
  if (src && src.startsWith(u.id + "/in/")) paths.push(src);
  // small grace so the browser finishes saving the file before it is removed
  await new Promise((r) => setTimeout(r, 1500));
  const n = await delPaths(sb, paths);
  await log(sb, u.id, "deleted_after_download", { n });
  return { ok: true, deleted: n };
}

// Raw clip -> short video (31 Dec 2026, branch kolabku-raw-to-short-31dec): the render server makes a contact
// sheet of the seller's raw phone clip (tiles labelled with their second). One Gemini call looks at the sheet
// and returns the edit plan: a hook moment, 3-6 work steps (sped up later) and the finished shot, each with a
// short slang caption. No credits are spent; it counts against a daily limit like the AI check.
const RAW_CC = ["MY", "ID", "PH", "TH", "VN", "BR", "TA", "TR"] as const;
type RawCC = typeof RAW_CC[number];
const RAW_SLANG: Record<RawCC, string> = {
  MY: SLANG.MY, ID: SLANG.ID, PH: SLANG.PH, TH: SLANG.TH, VN: SLANG.VN, BR: SLANG.BR,
  TA: IN_SLANG["ta-IN"] + " Never mention TikTok, TikTok Shop or a basket (TikTok is banned in India).",
  TR: "casual Turkish (Istanbul) social-media slang written in Turkish with correct Turkish letters (ç, ğ, ı, İ, ö, ş, ü), e.g. 'kanka', 'efsane', 'bayıldım', 'çok kolay', 'kaçırmayın', 'harika'. Never Azerbaijani.",
};
const RAW_NAME: Record<RawCC, string> = { MY: "Malaysia", ID: "Indonesia", PH: "Philippines", TH: "Thailand", VN: "Vietnam", BR: "Brazil", TA: "Tamil Nadu (India)", TR: "Turkey" };
async function rawcutPlan(sb: any, u: any, b: any) {
  const img = s(b.sheet, 1_400_000).replace(/^data:image\/jpeg;base64,/, "");
  if (img.length < 1000) throw new E(400, "bad_input", "Upload the video first.");
  const dur = Math.max(8, Math.min(360, +b.duration || 0));
  const tiles = (Array.isArray(b.tiles) ? b.tiles : []).slice(0, 48).map((t: any) => Math.round(+t || 0));
  let ccs = (Array.isArray(b.countries) ? b.countries : [b.country]).filter((c: any) => RAW_CC.includes(c)) as RawCC[];
  if (!ccs.length) ccs = ["MY"];
  const main = ccs[0];
  await gate(sb, u, "rawcut");
  const product = s(b.product, 60), brand = s(b.brand, 40), notes = s(b.notes, 200);
  const langs = ccs.map((c) => `- "${c}" (${RAW_NAME[c]}): ${RAW_SLANG[c]}`).join("\n");
  const prompt = `This picture is a contact sheet of a raw phone video (${dur.toFixed(1)} s long). Each tile is one frame; the white label in its top-left corner is the second in the video where the frame comes from (tiles at: ${tiles.join(", ")} s).
The seller wants a short vertical selling video (15 s and/or 30 s) cut from it. The product: "${product || "the product shown"}"${brand ? `, brand "${brand}"` : ""}.${notes ? ` Seller's note: ${notes}.` : ""}
Pick the parts:
- "hook": 2-4 s that grab attention as the opening shot (best: a person talking to the camera or showing the result; else the most interesting moment).
- "steps": 3 to 6 stretches of the work, in time order, not overlapping, that together show how it is done. They will be sped up (x2-x16), so they can be long. "keep" 0-100 = how much this step matters if the video has to be very short (main action of the product highest).
- "finish": 2-5 s of the finished result, best a close-up.
Then write the on-screen captions for EACH of these countries, in that country's own language and slang, sounding like a real local creator (not a translation):
${langs}
Per country: "hook" = a hook question a buyer would ask (max 8 words, may name the product); "steps" = one fun step caption per step, same order and count as "steps" (max 5 words each, like "Masuk body... klik!", "Ketat sikit je"); "finish" = a short happy ending line (like "SIAP! Senang gila bro"). Keep product names and model numbers as they are.
Use the tile labels for the times; start/end are seconds inside 0-${dur.toFixed(1)}. No prices, no phone numbers, no health claims, no other brands' names, never mention TikTok for India.
Return ONLY JSON: {"what":"one short English sentence about the video","hook":{"start":0,"end":0},"steps":[{"start":0,"end":0,"keep":0}],"finish":{"start":0,"end":0},"tr":{"${main}":{"hook":"","steps":[""],"finish":""}}}`;
  const r = await gen([{ inlineData: { mimeType: "image/jpeg", data: img } }, { text: prompt }], { system: `You are KolabKu, a TikTok Shop and Reels video editor and native copywriter for sellers in Southeast Asia, Brazil, India and Turkey. ${RULES_BASE}`, json: true, timeout: 75000 });
  const j: any = (r as any).json || {};
  const rg = (x: any) => ({ start: Math.max(0, Math.min(dur, +x?.start || 0)), end: Math.max(0, Math.min(dur, +x?.end || 0)) });
  const raw = (Array.isArray(j.steps) ? j.steps : []).slice(0, 6).map((x: any, i: number) => ({ ...rg(x), keep: Math.max(0, Math.min(100, Math.round(+x?.keep || 50))), i }));
  const keepIdx = raw.filter((x: any) => x.end - x.start >= 1).sort((a: any, b2: any) => a.start - b2.start);
  const tr: any = {};
  for (const c of ccs) {
    const t = j.tr?.[c] || {};
    const st = Array.isArray(t.steps) ? t.steps : [];
    tr[c] = { hook: s(t.hook, 60), finish: s(t.finish, 40), steps: keepIdx.map((x: any) => s(st[x.i], 40)) };
    if (c === "TA") for (const k of ["hook", "finish"]) if (/tiktok/i.test(tr[c][k])) tr[c][k] = "";
  }
  const m = tr[main];
  const steps = keepIdx.map((x: any, k: number) => ({ start: x.start, end: x.end, keep: x.keep, text: m.steps[k] || "" }));
  const plan = { hook: { ...rg(j.hook), text: m.hook }, steps, finish: { ...rg(j.finish), text: m.finish }, tr, what: s(j.what, 160), source: "ai" };
  if (!steps.length || !m.hook || plan.hook.end <= plan.hook.start || plan.finish.end <= plan.finish.start) throw new E(502, "ai_busy", "The AI is busy right now. Please try again in a minute.");
  await log(sb, u.id, "rawcut", { dur, countries: ccs, model: r.model });
  return { ok: true, model: r.model, plan };
}

Deno.serve(async (req) => {
  const h = cors(req);
  const json = (b: unknown, st = 200) => new Response(JSON.stringify(b), { status: st, headers: { ...h, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    const sb = db();
    const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    // cron cleanup (no user; protected by CLEANUP_TOKEN)
    if (req.headers.get("x-cleanup-token")) {
      const tok = Deno.env.get("CLEANUP_TOKEN") || "";
      if (!tok || req.headers.get("x-cleanup-token") !== tok) return json({ error: "forbidden" }, 403);
      return json({ ok: true, deleted: await cleanupDue(sb) });
    }
    const { data: ud } = jwt ? await sb.auth.getUser(jwt) : { data: null } as any;
    if (!ud?.user) throw new E(401, "login", "Please log in first.");
    const u: any = { id: ud.user.id, email: (ud.user.email || "").toLowerCase() };
    u.admin = ADMINS.includes(u.email);
    const b = await req.json().catch(() => ({})); inRoute(b, u);
    switch (b.action) {
      case "me": { const c = await credits(sb, u.id); const { count: pc } = await sb.from("kk_payments").select("ref", { count: "exact", head: true }).eq("user_id", u.id); const paid = u.admin || TESTERS.includes(u.email) || (pc || 0) > 0; return json({ ok: true, credits: c, admin: u.admin, paid, limits: DAILY, india: { enabled: inEnabled(), langs: u.admin ? IN_LANGS : inOpen(), open: inOpen() } }); }
      case "upload_url": {
        const ext = ({ "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as any)[s(b.mime, 40)];
        if (!ext) throw new E(400, "bad_type", "Use an MP4/MOV video or a JPG/PNG photo.");
        const p = `${u.id}/${b.kind === "out" ? "out/render-" : "in/"}${crypto.randomUUID()}.${ext}`;
        const { data, error } = await sb.storage.from(BUCKET).createSignedUploadUrl(p);
        if (error) throw new E(500, "storage", "Upload not ready. Try again.");
        return json({ ok: true, path: p, token: data.token, url: data.signedUrl });
      }
      case "analyse": return json(await analyse(sb, u, b));
      case "rawcut_plan": return json(await rawcutPlan(sb, u, b));
      case "dub": return json(await dub(sb, u, b));
      case "localise": return json(await localise(sb, u, b));
      case "photo_video": return json(await photoVideo(sb, u, b));
      case "job": return json(await job(sb, u, b));
      case "script": case "trends": case "replies": case "planner": return json(await textTool(sb, u, b, b.action));
      case "cover": return json(await cover(sb, u, b));
      case "redeem": return json(await redeem(sb, u, b));
      case "sign": {
        const p = s(b.path, 200);
        if (!p.startsWith(u.id + "/out/")) throw new E(400, "bad_input", "Not your file.");
        const { data } = await sb.storage.from(BUCKET).createSignedUrl(p, 5 * 3600, { download: s(b.name, 80) || "KolabKu.mp4" });
        if (!data?.signedUrl) throw new E(404, "missing", "File not found.");
        await log(sb, u.id, "render_saved", { path: p });
        return json({ ok: true, url: data.signedUrl });
      }
      case "client_log": { await log(sb, u.id, "client", { msg: s(b.msg, 600), ua: s(req.headers.get("user-agent"), 200) }); return json({ ok: true }); }
      case "photo_edit": return json(await photoEdit(sb, u, b));
      case "downloaded": return json(await downloaded(sb, u, b));
      case "stats": {
        if (!u.admin) throw new E(403, "forbidden", "Admins only.");
        const elKey = Deno.env.get("ELEVENLABS_API_KEY");
        return json(await stats(sb, ADMINS, { elRemaining: elKey ? () => elRemaining(elKey) : undefined, elMin: () => minCredits(sb) }));
      }
    }
    return json({ error: "bad_action" }, 400);
  } catch (e) {
    if (e instanceof E) return json({ error: e.code, message: e.message }, e.status);
    console.error("[kolabku]", e);
    return json({ error: "server", message: "Something went wrong. Please try again." }, 500);
  }
});
