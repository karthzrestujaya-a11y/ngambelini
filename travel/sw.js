// Offline mode: cache the app shell and guide data; API calls always go to the network.
const C = "nbn-travel-v18";
const FILES = ["./", "index.html", "static.js", "styles.css", "app.js", "shared/myhotel.js", "shared/talk.js", "shared/extras.js", "shared/social.js", "shared/community.js", "shared/group.js", "shared/seasonal.js", "shared/map.js", "shared/planedit.js", "shared/nav.js", "shared/wire.js", "shared/explore.js", "manifest.webmanifest", "img/explore/bandung.jpg", "img/explore/bangkok.jpg", "img/explore/hatyai.jpg", "img/explore/ipoh.jpg", "img/explore/jakarta.jpg", "img/explore/kl.jpg", "img/explore/padang.jpg", "img/explore/penang.jpg", "img/explore/phuket.jpg", "img/explore/sabah.jpg", "img/explore/sarawak.jpg", "data/places.json", "data/towns.json", "data/content.json", "data/phrases.json", "data/safe.json", "data/i18n.json",
  "data/shopping.json", "data/hotels.json", "data/transport.json", "data/help.json", "data/events.json", "data/seasons_templates.json", "data/faith_family.json", "data/scams_safety.json", "data/practical.json"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(C).then((c) => Promise.all(FILES.map((f) => c.add(f).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("nbn-travel") && k !== C).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.pathname.includes("/api/") || u.pathname.includes("/auth/") || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { const cp = r.clone(); caches.open(C).then((c) => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request)));
});
