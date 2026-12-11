// NBN Travel: "Log in with LINE" for Thai shop owners.
// Supabase has no built-in LINE provider, so this function bridges it:
//   1. GET ?start=1            -> redirect to LINE's login page
//   2. LINE redirects back here with ?code=&state=
//   3. We exchange the code, verify the LINE ID token, find or create the Supabase user,
//      and send the browser to a one-time Supabase sign-in link that lands on ngambelini.com.
// Secret needed: LINE_CHANNEL_SECRET (Supabase > Edge Functions > Secrets).
// Deploy with "Verify JWT" OFF: browsers arrive here by plain redirects, without a Supabase token.
import { createClient } from "jsr:@supabase/supabase-js@2";

const CHANNEL_ID = "2012882374";
const SITE = "https://ngambelini.com/";
const FAIL = "https://ngambelini.com/travel/merchant.html#line_error";
// KolabKu uses the same LINE channel: ?start=1&app=kk sends the shopper back to the KolabKu app instead of NBN Travel.
const SITE_KK = "https://ngambelini.com/kolabku/app/";
const FAIL_KK = "https://ngambelini.com/kolabku/app/#line_error";
const SELF = `${Deno.env.get("SUPABASE_URL")}/functions/v1/line-auth`;
const SECRET = () => Deno.env.get("LINE_CHANNEL_SECRET") || "";

const enc = new TextEncoder();
const b64url = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function sign(data: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(SECRET()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}

// State = time.nonce.signature, valid for 10 minutes. No database needed.
async function makeState(app = "") {
  const body = `${Date.now()}.${b64url(crypto.getRandomValues(new Uint8Array(12)))}${app === "kk" ? ".kk" : ""}`;
  return `${body}.${await sign(body)}`;
}
async function checkState(s: string | null) {
  if (!s) return false;
  const i = s.lastIndexOf(".");
  if (i < 0) return false;
  const body = s.slice(0, i), sig = s.slice(i + 1);
  if (sig !== (await sign(body))) return false;
  const t = Number(body.split(".")[0]);
  return Number.isFinite(t) && Date.now() - t < 10 * 60 * 1000;
}

const stateApp = (s: string | null) => (s && s.split(".").slice(0, -1).pop() === "kk" ? "kk" : "");
const go = (url: string) => new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "no-store" } });

Deno.serve(async (req) => {
  const u = new URL(req.url);
  const fail = u.searchParams.get("app") === "kk" ? FAIL_KK : FAIL;
  if (!SECRET()) return go(fail + "_setup");

  if (u.searchParams.get("start")) {
    const q = new URLSearchParams({
      response_type: "code",
      client_id: CHANNEL_ID,
      redirect_uri: SELF,
      state: await makeState(u.searchParams.get("app") || ""),
      scope: "openid profile",
      bot_prompt: "normal",
    });
    return go(`https://access.line.me/oauth2/v2.1/authorize?${q}`);
  }

  const code = u.searchParams.get("code");
  const kk = stateApp(u.searchParams.get("state")) === "kk";
  const FAILX = kk ? FAIL_KK : FAIL, SITEX = kk ? SITE_KK : SITE;
  if (!code || !(await checkState(u.searchParams.get("state")))) return go(FAILX);

  try {
    // 1. Code -> tokens
    const tok = await fetch("https://api.line.me/oauth2/v2.1/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: SELF, client_id: CHANNEL_ID, client_secret: SECRET() }),
    }).then((r) => r.json());
    if (!tok.id_token) return go(FAILX);

    // 2. Verify the ID token with LINE
    const idt = await fetch("https://api.line.me/oauth2/v2.1/verify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ id_token: tok.id_token, client_id: CHANNEL_ID }),
    }).then((r) => r.json());
    const sub: string = idt.sub || "";
    if (!/^U[0-9a-f]{32}$/i.test(sub)) return go(FAILX);
    const name = String(idt.name || "LINE user").slice(0, 60);

    // 3. Find or create the Supabase user. LINE gives no email, so each LINE account gets its own private address.
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const email = `line-${sub.toLowerCase()}@line.ngambelini.com`;
    const made = await db.auth.admin.createUser({
      email, email_confirm: true,
      user_metadata: { full_name: name, name, provider_label: "line", line_sub: sub, avatar_url: idt.picture || null },
    });
    if (made.error && !/already|registered|exists/i.test(made.error.message)) return go(FAILX);

    // 4. One-time sign-in link -> ngambelini.com, where the site returns the shop owner to /travel/merchant.html.
    const link = await db.auth.admin.generateLink({ type: "magiclink", email, options: { redirectTo: SITEX } });
    const action = link.data?.properties?.action_link;
    if (!action) return go(FAILX);
    return go(action);
  } catch (_e) {
    return go(FAILX);
  }
});
