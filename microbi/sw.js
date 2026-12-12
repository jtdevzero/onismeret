/* Offline-first app-shell cache; the version and precache list are injected at build time. */
const VERSION = '88df41511c11';
const CACHE = `microvita-${VERSION}`;
const PRECACHE = ["./","assets/Academy-86Sb-ZlT.js","assets/Cards-D7vWfRTy.js","assets/Compare-Cc4_wPip.js","assets/Identify-BCEGXgTu.js","assets/Immune-aQ6NutXL.js","assets/Journal-CT-BexQh.js","assets/Lab-8WjoiTUq.js","assets/MiniQuiz-DbfVY6fc.js","assets/Quest-CAtiQ-ch.js","assets/Quiz-CbeiD1YD.js","assets/Review-CpxvU8ld.js","assets/Scope-n5Q3mh8K.js","assets/SearchDialog-BZ2sEoxI.js","assets/Settings-CMclsF6j.js","assets/Stories-g0cZE6iB.js","assets/Zoo-BsDAhJoX.js","assets/Zoom-Bmo3as-C.js","assets/academy-CHIYND6Y.js","assets/index-BrVdjRyS.css","assets/index-DwitVKEP.js","assets/slides-C5US2j0l.js","assets/stories-PMMYK5x-.js","assets/texts-B7rXg8bB.js","manifest.webmanifest","icon.svg"];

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
