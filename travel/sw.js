// Offline mode: cache the app shell and guide data; API calls always go to the network.
const C = "nbn-travel-v86";
const FILES = ["./", "index.html", "/playapp.js", "static.js", "styles.css", "app.js", "shared/ui.js", "shared/myhotel.js", "shared/talk.js", "shared/extras.js", "shared/social.js", "shared/community.js", "shared/group.js", "shared/seasonal.js", "shared/wxcache.js", "shared/map.js", "shared/planedit.js", "shared/nav.js", "shared/wire.js", "shared/explore.js", "shared/plandate.js", "shared/gate.js", "shared/pager.js", "shared/simple.js", "shared/convert.js", "/offline.js", "manifest.webmanifest", "img/explore/bandung.jpg", "img/explore/bangkok.jpg", "img/explore/hatyai.jpg", "img/explore/ipoh.jpg", "img/explore/jakarta.jpg", "img/explore/kl.jpg", "img/explore/padang.jpg", "img/explore/penang.jpg", "img/explore/phuket.jpg", "img/explore/sabah.jpg", "img/explore/sarawak.jpg", "img/hub/plan.jpg", "img/hub/eat.jpg", "img/hub/road.jpg", "img/hub/community.jpg", "img/hub/t/plan.jpg", "img/hub/t/eat.jpg", "img/hub/t/road.jpg", "img/hub/t/guide.jpg", "img/hub/t/community.jpg", "img/hub/t/trip.jpg", "data/places.json", "data/towns.json", "data/content.json", "data/phrases.json", "data/safe.json", "data/i18n.json",
  "data/shopping.json", "data/hotels.json", "data/transport.json", "data/help.json", "data/events.json", "data/seasons_templates.json", "data/faith_family.json", "data/scams_safety.json", "data/practical.json"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(C).then((c) => Promise.all(FILES.map((f) => c.add(f).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("nbn-travel") && k !== C).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.pathname.includes("/api/") || u.pathname.includes("/auth/") || u.origin !== location.origin) return;
  // photos rarely change: serve them from the cache first (no wait), refresh in the background
  if (u.pathname.includes("/img/")) { e.respondWith(caches.match(e.request).then((hit) => { const net = fetch(e.request).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(C).then((c) => c.put(e.request, cp)); } return r; }); return hit || net; })); return; }
  e.respondWith(fetch(e.request).then((r) => { const cp = r.clone(); caches.open(C).then((c) => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request)));
});
