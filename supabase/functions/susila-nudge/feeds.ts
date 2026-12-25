// Trip tips from NBN's own travel guide data (travel/data/events.json and places.json, the same files the
// Travel pages show). Pure (tested in rules_test.ts). Nothing is invented: if the town has no upcoming
// event and no suitable place in the data, there is no tip and nothing is sent.
export type Ev = { id: string; name_ms?: string; name_en?: string; start: string; end?: string; towns?: string[] };
export type Place = { id: string; name: string; category: string; town: string; area_address?: string };

const D = 86400e3;
const KEEP = ["night_market", "halal_restaurant", "mosque", "attraction"];
const CAT_MS: Record<string, [string, string]> = {
  night_market: ["pasar malam", "night market"], halal_restaurant: ["kedai makan halal", "halal restaurant"],
  mosque: ["masjid", "mosque"], attraction: ["tempat menarik", "place to visit"],
};

export function tripTip(town: string, lang: "ms" | "en", now: number, events: Ev[], places: Place[]) {
  const t = String(town || "").trim().toLowerCase();
  if (!t) return null;
  // 1. an event in that town starting in the next 60 days
  const ev = events
    .filter((e) => (e.towns || []).some((x) => x.toLowerCase() === t))
    .map((e) => ({ e, s: Date.parse(e.start + "T00:00:00+08:00") }))
    .filter((x) => x.s >= now - D && x.s <= now + 60 * D)
    .sort((a, b) => a.s - b.s)[0];
  if (ev) {
    const name = (lang === "ms" ? ev.e.name_ms : ev.e.name_en) || ev.e.name_en || ev.e.name_ms;
    const d = new Date(ev.s + 8 * 3600e3);
    const mon = (lang === "ms" ? ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogos", "Sep", "Okt", "Nov", "Dis"] : ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"])[d.getUTCMonth()];
    return { deal: lang === "ms" ? `${name} mula ${d.getUTCDate()} ${mon}` : `${name} starts ${d.getUTCDate()} ${mon}`, key: "e:" + ev.e.id };
  }
  // 2. otherwise one real place from the guide (night market first, then halal food, mosque, attraction)
  const pl = places.filter((p) => p.town.toLowerCase() === t && KEEP.includes(p.category))
    .sort((a, b) => KEEP.indexOf(a.category) - KEEP.indexOf(b.category) || a.id.localeCompare(b.id))[0];
  if (!pl) return null;
  const cat = CAT_MS[pl.category][lang === "ms" ? 0 : 1];
  const where = pl.area_address ? ` (${pl.area_address.split(",")[0].slice(0, 40)})` : "";
  return { deal: `${cat} ${pl.name}${where}`, key: "p:" + pl.id };
}
