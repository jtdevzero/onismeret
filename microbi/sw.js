/* Offline-first app-shell cache; the version and precache list are injected at build time. */
const VERSION = '56f404b34aad';
const CACHE = `microvita-${VERSION}`;
const PRECACHE = ["./","assets/Academy-DGtKnrnc.js","assets/Cards-CEEbqsDE.js","assets/Compare-WcVGDWTN.js","assets/Identify-BcvGqZW3.js","assets/Immune-DWUVIvkM.js","assets/Journal-D5EEFgoA.js","assets/Lab-C0UEETEY.js","assets/MiniQuiz-wzVbTBz_.js","assets/Quest-D7izKo_K.js","assets/Quiz-DvMs5vKU.js","assets/Review-D-2jT8Vz.js","assets/Scope-B2SrjTfU.js","assets/SearchDialog-D1IUPrMl.js","assets/Settings-CvM8Df8t.js","assets/Stories-ChEJpsi_.js","assets/Zoo-PGb0M07z.js","assets/Zoom-C1PfKk2G.js","assets/academy-CHIYND6Y.js","assets/datasheets-BgCDq7TD.js","assets/index-BQVgz79Q.css","assets/index-BoTLRuiO.js","assets/slides-Cu7hxQR8.js","assets/stories-PMMYK5x-.js","assets/texts-B7rXg8bB.js","assets/vendor-vOIhIfeb.js","manifest.webmanifest","icon.svg"];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)));
});
// A new version waits until the page asks for it, so an open tab never loses the files it is still using.
self.addEventListener('message', (e) => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('microvita-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return; // never touch cross-origin
  e.respondWith(
    caches.match(req, { ignoreSearch: true, ignoreVary: true }).then((hit) => hit || fetch(req).catch(() => (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))),
  );
});
