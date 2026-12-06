// NBN Travel member emails: texts + HTML. Pure functions (unit-tested in texts_test.ts).
// Two emails only: "welcome" (right after sign-up) and one "reminder" (3 days later, only if the member has not come back).
// Languages: ms / en / zh / ta (same four as the Travel pages). Short, no tracking pixel, unsubscribe link in every email.
export type Lang = "ms" | "en" | "zh" | "ta";
export type Kind = "welcome" | "reminder";
export type Country = "TH" | "MY" | "ID";

export const SITE = "https://ngambelini.com";
export const COMPANY = "Restu Jaaya Dot Net Sdn. Bhd. (202501003440)";
export const REPLY_TO = "hello@ngambelini.com";

export const pickLang = (l: unknown): Lang => (["ms", "en", "zh", "ta"].includes(String(l)) ? String(l) as Lang : "ms");
export const pickCountry = (c: unknown): Country => (["TH", "MY", "ID"].includes(String(c)) ? String(c) as Country : "TH");
const PATH: Record<Country, string> = { TH: "/travel/", MY: "/travel/my/", ID: "/travel/id/" };
const PLACE: Record<Country, Record<Lang, string>> = {
  TH: { ms: "Thailand", en: "Thailand", zh: "泰国", ta: "தாய்லாந்து" },
  MY: { ms: "Malaysia", en: "Malaysia", zh: "马来西亚", ta: "மலேசியா" },
  ID: { ms: "Indonesia", en: "Indonesia", zh: "印尼", ta: "இந்தோனேசியா" },
};

export const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

export function appUrl(kind: Kind, cc: Country, hash = "#plan") {
  return `${SITE}${PATH[cc]}?utm_source=email&utm_medium=member&utm_campaign=${kind}${hash}`;
}

type T = { subject: string; hi: string; paras: string[]; btn: string; why: string; stop_q: string; stop: string };
export function texts(kind: Kind, lang: Lang, cc: Country): T {
  const P = PLACE[cc][lang];
  const W: Record<Lang, T> = {
    ms: { subject: `Selamat datang ke NBN Travel 🎒`, hi: "Hai!",
      paras: [`Terima kasih kerana mendaftar. Akaun anda sudah aktif untuk trip ke ${P}.`,
        "Anda dapat: 1 plan trip AI percuma (sehingga 3 hari), panduan makanan halal & surau, info sempadan dan keselamatan — semua dalam satu tempat.",
        "Plan yang anda buat disimpan dalam akaun anda."],
      btn: "Buka plan trip saya", why: "Anda terima e-mel ini kerana mendaftar di ngambelini.com/travel.", stop_q: "Tak mahu e-mel lagi?", stop: "Berhenti langganan" },
    en: { subject: `Welcome to NBN Travel 🎒`, hi: "Hi!",
      paras: [`Thanks for signing up. Your account is ready for your trip to ${P}.`,
        "You get: 1 free AI trip plan (up to 3 days), halal food & prayer-place guides, border and safety info — all in one place.",
        "Plans you make are saved in your account."],
      btn: "Open my trip plan", why: "You get this email because you signed up at ngambelini.com/travel.", stop_q: "Don't want emails?", stop: "Unsubscribe" },
    zh: { subject: `欢迎加入 NBN Travel 🎒`, hi: "您好！",
      paras: [`感谢注册。您的账户已可用于${P}之旅。`,
        "您可获得：1个免费AI行程（最多3天）、清真美食与祈祷室指南、边境与安全资讯——一站搞定。",
        "您制定的行程会保存在账户中。"],
      btn: "打开我的行程", why: "您收到此邮件是因为您在 ngambelini.com/travel 注册。", stop_q: "不想再收到邮件？", stop: "取消订阅" },
    ta: { subject: `NBN Travel-க்கு வரவேற்கிறோம் 🎒`, hi: "வணக்கம்!",
      paras: [`பதிவு செய்ததற்கு நன்றி. ${P} பயணத்திற்கு உங்கள் கணக்கு தயார்.`,
        "உங்களுக்கு: 1 இலவச AI பயணத் திட்டம் (3 நாட்கள் வரை), ஹலால் உணவு & தொழுகை இட வழிகாட்டி, எல்லை மற்றும் பாதுகாப்புத் தகவல் — ஒரே இடத்தில்.",
        "நீங்கள் உருவாக்கும் திட்டங்கள் உங்கள் கணக்கில் சேமிக்கப்படும்."],
      btn: "என் பயணத் திட்டத்தைத் திற", why: "ngambelini.com/travel-இல் பதிவு செய்ததால் இந்த மின்னஞ்சல் வருகிறது.", stop_q: "மின்னஞ்சல் வேண்டாமா?", stop: "குழுவிலகு" },
  };
  const R: Record<Lang, Pick<T, "subject" | "hi" | "paras" | "btn">> = {
    ms: { subject: `Trip ke ${P} — plan AI percuma anda menunggu`, hi: "Hai lagi!",
      paras: [`Masih rancang trip ke ${P}? Buat plan AI percuma dalam 20 saat: pilih bandar, berapa hari dan bajet — AI susun makan halal, solat dan tempat menarik ikut hari.`,
        "Ini e-mel peringatan yang terakhir. Kami tak akan hantar lagi kecuali anda minta."],
      btn: "Buat plan percuma saya" },
    en: { subject: `Your ${P} trip — your free AI plan is waiting`, hi: "Hi again!",
      paras: [`Still planning your ${P} trip? Make your free AI plan in 20 seconds: pick the town, days and budget — the AI lines up halal meals, prayer stops and sights day by day.`,
        "This is our only reminder. We won't email again unless you ask."],
      btn: "Make my free plan" },
    zh: { subject: `${P}之旅——您的免费AI行程在等您`, hi: "您好！",
      paras: [`还在计划${P}之旅吗？20秒做好免费AI行程：选城市、天数和预算——AI按天安排清真餐、祈祷点和景点。`,
        "这是唯一的一封提醒邮件。除非您要求，我们不会再发送。"],
      btn: "制定我的免费行程" },
    ta: { subject: `உங்கள் ${P} பயணம் — இலவச AI திட்டம் காத்திருக்கிறது`, hi: "மீண்டும் வணக்கம்!",
      paras: [`இன்னும் ${P} பயணத்தைத் திட்டமிடுகிறீர்களா? 20 வினாடியில் இலவச AI திட்டம்: நகரம், நாட்கள், பட்ஜெட் தேர்வு செய்யுங்கள் — AI நாள்தோறும் ஹலால் உணவு, தொழுகை, இடங்களை அமைக்கும்.`,
        "இதுவே எங்கள் ஒரே நினைவூட்டல். நீங்கள் கேட்காவிட்டால் மீண்டும் அனுப்ப மாட்டோம்."],
      btn: "என் இலவசத் திட்டத்தை உருவாக்கு" },
  };
  return kind === "welcome" ? W[lang] : { ...W[lang], ...R[lang] };
}

export function render(kind: Kind, lang: Lang, cc: Country, stopUrl: string) {
  const t = texts(kind, lang, cc); const url = appUrl(kind, cc);
  const html = `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(t.subject)}</title></head>
<body style="margin:0;background:#F4F5F8;font-family:Arial,Helvetica,sans-serif;color:#142549;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4F5F8;"><tr><td align="center" style="padding:20px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;border-top:4px solid #FFC934;">
<tr><td style="padding:22px 22px 8px;font-size:20px;font-weight:bold;">NBN <span style="color:#C9A227;">Travel</span></td></tr>
<tr><td style="padding:4px 22px 0;font-size:15px;line-height:1.55;">
<p style="margin:0 0 12px;">${esc(t.hi)}</p>
${t.paras.map((p) => `<p style="margin:0 0 12px;">${esc(p)}</p>`).join("\n")}
<p style="margin:18px 0 22px;"><a href="${esc(url)}" style="display:inline-block;background:#142549;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px;">${esc(t.btn)}</a></p>
</td></tr>
<tr><td style="padding:12px 22px 20px;border-top:1px solid #E3E6EE;font-size:12px;line-height:1.5;color:#6B7280;">
${esc(t.why)}<br>NBN Travel · ${esc(COMPANY)} · <a href="mailto:${REPLY_TO}" style="color:#6B7280;">${REPLY_TO}</a><br>
${esc(t.stop_q)} <a href="${esc(stopUrl)}" style="color:#142549;">${esc(t.stop)}</a>
</td></tr></table></td></tr></table></body></html>`;
  const text = [t.hi, "", ...t.paras.flatMap((p) => [p, ""]), `${t.btn}: ${url}`, "", "--", t.why, `NBN Travel · ${COMPANY} · ${REPLY_TO}`, `${t.stop}: ${stopUrl}`].join("\n");
  return { subject: t.subject, html, text };
}

export async function sign(key: string, msg: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg)));
  return Array.from(sig.slice(0, 16)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
export async function stopLinks(key: string, fnUrl: string, uid: string, lang: Lang) {
  const s = await sign(key, "member-stop:" + uid);
  return { page: `${SITE}/travel/member-stop.html?u=${uid}&s=${s}&l=${lang}`, oneClick: `${fnUrl}?action=unsub&u=${uid}&s=${s}` };
}
