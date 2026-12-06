// deno test supabase/functions/member-mail/texts_test.ts
import { appUrl, pickCountry, pickLang, render, sign, stopLinks } from "./texts.ts";

function ok(c: unknown, m: string) { if (!c) throw new Error(m); }
const LANGS = ["ms", "en", "zh", "ta"] as const, KINDS = ["welcome", "reminder"] as const, CCS = ["TH", "MY", "ID"] as const;

Deno.test("every kind x language x country renders: subject, button link, unsubscribe link, company, no tracking pixel", () => {
  for (const k of KINDS) for (const l of LANGS) for (const c of CCS) {
    const m = render(k, l, c, "https://ngambelini.com/travel/member-stop.html?u=x&s=y&l=" + l);
    ok(m.subject.length > 5 && m.subject.length < 90, `${k}/${l}/${c} subject`);
    ok(m.html.includes(`lang="${l}"`), "html lang");
    ok(m.html.includes("member-stop.html") && m.text.includes("member-stop.html"), "unsubscribe link in html + text");
    ok(m.html.includes("Restu Jaaya Dot Net") && m.html.includes("hello@ngambelini.com"), "sender identity (PDPA)");
    ok(!/<img/i.test(m.html), "no images / tracking pixels");
    ok(m.html.includes(appUrl(k, c).replace(/&/g, "&amp;")), "button goes to the right country page");
    ok(m.text.split("\n").length < 25, "short");
  }
});
Deno.test("texts differ per language and the reminder says it is the only one", () => {
  const s = new Set(LANGS.map((l) => render("welcome", l, "TH", "u").subject)); ok(s.size === 4, "4 different subjects");
  ok(render("reminder", "en", "MY", "u").text.includes("only reminder"), "en reminder promise");
  ok(render("reminder", "ms", "MY", "u").text.includes("terakhir"), "ms reminder promise");
  ok(render("welcome", "zh", "ID", "u").text.includes("印尼"), "zh country name");
  ok(render("welcome", "ta", "MY", "u").text.includes("மலேசியா"), "ta country name");
});
Deno.test("links: country pages and utm tags", () => {
  ok(appUrl("welcome", "MY").startsWith("https://ngambelini.com/travel/my/?utm_source=email"), "MY");
  ok(appUrl("reminder", "ID").includes("/travel/id/") && appUrl("reminder", "ID").includes("utm_campaign=reminder"), "ID");
  ok(appUrl("welcome", "TH").startsWith("https://ngambelini.com/travel/?"), "TH");
});
Deno.test("fallbacks for unknown language / country", () => {
  ok(pickLang("xx") === "ms" && pickLang("ta") === "ta", "lang"); ok(pickCountry("SG") === "TH" && pickCountry("ID") === "ID", "country");
});
Deno.test("unsubscribe links are signed per member and cannot be forged", async () => {
  const a = await stopLinks("key1", "https://fn/member-mail", "aaaaaaaa-0000-0000-0000-000000000001", "en");
  const b = await stopLinks("key1", "https://fn/member-mail", "aaaaaaaa-0000-0000-0000-000000000002", "en");
  const s = (u: string) => new URL(u).searchParams.get("s");
  ok(s(a.page) !== s(b.page), "different per member"); ok(s(a.page) === s(a.oneClick), "page + one-click share the signature");
  ok(s(a.page) === (await sign("key1", "member-stop:aaaaaaaa-0000-0000-0000-000000000001")), "verifiable");
  ok(s(a.page) !== (await sign("key2", "member-stop:aaaaaaaa-0000-0000-0000-000000000001")), "needs the secret key");
});
