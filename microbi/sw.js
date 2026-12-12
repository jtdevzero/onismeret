/* Offline-first app-shell cache; the version and precache list are injected at build time. */
const VERSION = '0929bff86621';
const CACHE = `microvita-${VERSION}`;
const PRECACHE = ["./","assets/Academy-C2t4mr7u.js","assets/Cards-C8D8RIQ-.js","assets/Immune-BYRI2kFO.js","assets/Journal-QHRaV06C.js","assets/Lab-CQgeYrih.js","assets/MiniQuiz-B2YBpSPE.js","assets/Quest-ChcmGIQ5.js","assets/Review-shd16a7c.js","assets/Scope-D4WZz0j1.js","assets/SearchDialog-Bg2OdNbq.js","assets/Stories-Ckd75OaC.js","assets/academy-CHIYND6Y.js","assets/index-Aa7Jp3TC.css","assets/index-BdW_q_wX.js","assets/stories-PMMYK5x-.js","assets/texts-B7rXg8bB.js","manifest.webmanifest","icon.svg"];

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
