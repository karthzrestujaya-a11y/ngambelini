// 27 Dec 2026 (owner): "EN" = International (English) for the 11 extra landing-page countries.
// The app sends "EN"; older links or the landing page may send the country code itself, so these map to EN too.
// SA keeps its own Saudi Arabic server dialect (admin tests); everything unknown falls back to MY as before.
export const INTL_CODES = ["SG", "AE", "MX", "CO", "TR", "EG", "NG", "TW", "BD", "LK", "INTL"];
export function normCountry(v: unknown, known: readonly string[]): string {
  if (known.includes(v as string)) return v as string;
  return INTL_CODES.includes(String(v || "").toUpperCase()) ? "EN" : "MY";
}
