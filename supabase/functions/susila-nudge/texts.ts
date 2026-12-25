// Susila.ai WhatsApp nudges for NBN members: message texts. Pure (unit-tested in rules_test.ts).
// Tone (Kaarti, 25 Dec 2026): a friendly person, casual KL Malay, short, one idea per message.
// No hard selling, no "Jangan lepaskan!", no emoji piles, at most one "!" per message.
// Always personal: their name and their real item / place / amount. Several versions per kind,
// so a member never gets the same wording twice in a row.
// Banned words (checked in tests): murah, cheap, cashback, cash back, duit balik.
export type Kind = "reward_ready" | "reward_waiting" | "price_drop" | "trip" | "comeback" | "welcome";
export type Lang = "ms" | "en";

export const SIGN = "(Susila.ai)";
// Make stopping easier than blocking (a block hurts the 016 number's Meta quality rating; STOP / KURANG do not).
export const STOP_LINE: Record<Lang, string> = {
  ms: "Balas STOP untuk berhenti · KURANG untuk 1 mesej sebulan",
  en: "Reply STOP to stop · LESS for 1 message a month",
};
// Quick-reply buttons on every template (allowed on Marketing and Utility templates).
export const BUTTONS: Record<Lang, [string, string]> = { ms: ["Berhenti", "Kurangkan"], en: ["Stop", "Less"] };

// {name} {amount} {item} {old} {new} {place} {deal} {link}
const V: Record<Kind, Record<Lang, string[]>> = {
  reward_ready: {
    ms: [
      "Hai {name}, ganjaran RM{amount} awak dah sedia. Boleh keluarkan terus ke DuitNow: {link}",
      "Salam {name}, Shopee dah sahkan. RM{amount} dah masuk, tinggal tekan keluarkan je: {link}",
      "Hai {name}, berita baik. RM{amount} ganjaran awak sedia untuk dikeluarkan ke DuitNow: {link}",
    ],
    en: [
      "Hi {name}, your RM{amount} reward is ready. You can withdraw it to DuitNow here: {link}",
      "Hello {name}, Shopee has confirmed it. RM{amount} is ready for you to withdraw: {link}",
      "Hi {name}, good news. Your RM{amount} reward is ready to go to DuitNow: {link}",
    ],
  },
  reward_waiting: {
    ms: [
      "Hai {name}, cuma nak update. Ganjaran RM{amount} untuk {item} masih tunggu Shopee sahkan. Saya bagitahu bila dah sedia.",
      "Salam {name}, order {item} awak dah direkod. RM{amount} sedang menunggu pengesahan Shopee, biasanya lepas barang sampai.",
    ],
    en: [
      "Hi {name}, just an update. Your RM{amount} reward for {item} is still waiting for Shopee to confirm. I'll tell you when it's ready.",
      "Hello {name}, your {item} order is recorded. RM{amount} is waiting for Shopee to confirm, usually after the item arrives.",
    ],
  },
  price_drop: {
    ms: [
      "Hai {name}, {item} yang awak tengok hari tu dah turun dari RM{old} ke RM{new}. Kalau masih nak: {link}",
      "Salam {name}, harga {item} sekarang RM{new} (sebelum ni RM{old}). Saya ingat awak ada tengok: {link}",
    ],
    en: [
      "Hi {name}, the {item} you looked at dropped from RM{old} to RM{new}. If you still want it: {link}",
      "Hello {name}, {item} is now RM{new} (was RM{old}). I remembered you were looking at it: {link}",
    ],
  },
  trip: {
    ms: [
      "Hai {name}, untuk trip {place} awak: {deal}. Butiran sini: {link}",
      "Salam {name}, tengah rancang {place}? Satu tip: {deal}. {link}",
    ],
    en: [
      "Hi {name}, for your {place} trip: {deal}. Details here: {link}",
      "Hello {name}, still planning {place}? One tip: {deal}. {link}",
    ],
  },
  comeback: {
    ms: [
      "Hai {name}, lama tak nampak. Satu yang mungkin berguna: {deal}. {link}",
      "Salam {name}, ada satu benda saya rasa awak suka: {deal}. {link}",
    ],
    en: [
      "Hi {name}, haven't seen you in a while. One thing that might help: {deal}. {link}",
      "Hello {name}, there's one thing I think you'd like: {deal}. {link}",
    ],
  },
  welcome: {
    ms: [
      "Hai {name}, terima kasih daftar NBN. Caranya senang: tampal link Shopee dalam NBN, beli macam biasa, ganjaran masuk akaun awak. {link}",
      "Salam {name}, selamat datang. Sebelum beli di Shopee, tampal link dalam NBN dulu, lepas tu ganjaran dikira untuk awak. {link}",
    ],
    en: [
      "Hi {name}, thanks for joining NBN. It's simple: paste a Shopee link in NBN, buy as usual, and the reward goes to your account. {link}",
      "Hello {name}, welcome. Before you buy on Shopee, paste the link in NBN first, then the reward is counted for you. {link}",
    ],
  },
};

export const variantCount = (k: Kind, l: Lang) => V[k][l].length;

export function fill(tpl: string, f: Record<string, unknown>) {
  return tpl.replace(/\{(\w+)\}/g, (_, k) => {
    const v = f[k];
    if (v === undefined || v === null || v === "") throw new Error("missing field " + k);
    return String(v);
  });
}

// Pick a version different from the last one this member got for this kind.
export function pickVariant(k: Kind, l: Lang, lastVariant: number | null, seed: number) {
  const n = V[k][l].length;
  let i = Math.abs(seed) % n;
  if (n > 1 && i === lastVariant) i = (i + 1) % n;
  return i;
}

export function render(k: Kind, l: Lang, variant: number, f: Record<string, unknown>) {
  const body = fill(V[k][l][variant], f);
  return `${body}\n\n${STOP_LINE[l]}\n${SIGN}`;
}

// For the WhatsApp templates: each version is its own approved template "nbn_<kind>_<n>" (n from 1).
// The {fields} become {{1}}, {{2}}… in order; the STOP line and "(Susila.ai)" are fixed template text.
export function templateOf(k: Kind, l: Lang, variant: number) {
  const tpl = V[k][l][variant], order: string[] = [];
  const text = tpl.replace(/\{(\w+)\}/g, (_, f) => { order.push(f); return `{{${order.length}}}`; });
  return { name: `nbn_${k}_${variant + 1}`, lang: l, text: `${text}\n\n${STOP_LINE[l]}\n${SIGN}`, order, buttons: BUTTONS[l] };
}
export const allTemplates = () => (Object.keys(V) as Kind[]).flatMap((k) => (["ms", "en"] as Lang[]).flatMap((l) => V[k][l].map((_, i) => templateOf(k, l, i))));

export const BANNED = /murah|cheap|cash ?back|duit balik|jangan lepaskan/i;
