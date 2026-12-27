// deno test supabase/functions/kolabku/countries_test.ts
import { normCountry, INTL_CODES } from "./countries.ts";
const K = ["ta-IN", "MY", "ID", "PH", "TH", "VN", "BR", "SA", "EN"];
const eq = (a: unknown, b: unknown) => { if (a !== b) throw new Error(`${a} !== ${b}`); };
Deno.test("known countries pass through", () => { for (const c of K) eq(normCountry(c, K), c); });
Deno.test("10 international codes + INTL map to EN", () => { for (const c of INTL_CODES) { eq(normCountry(c, K), "EN"); eq(normCountry(c.toLowerCase(), K), "EN"); } eq(INTL_CODES.length, 11); });
Deno.test("SA keeps Saudi Arabic, unknown falls back to MY", () => { eq(normCountry("SA", K), "SA"); eq(normCountry("XX", K), "MY"); eq(normCountry(undefined, K), "MY"); });
