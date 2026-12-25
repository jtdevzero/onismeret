/* SPARHELT service worker. GENERÁLT FÁJL (etrend/build.py), ne szerkeszd kézzel.
   A váz, a kód és az adatok telepítéskor a gyorsítótárba kerülnek; a receptfotók az első megtekintéskor. */
const SHELL = 'etrend-shell-a130b646f5';
const IMG = 'etrend-img-e4e31e7180';
const PRECACHE = [
"./",
"index.html",
"styles.css",
"manifest.webmanifest",
"icons/apple-touch-icon.png",
"icons/favicon-32.png",
"icons/icon-192.png",
"icons/icon-512.png",
"icons/icon-maskable-512.png",
"icons/icon-maskable.svg",
"icons/icon.svg",
"icons/logo-mark-dark.svg",
"icons/logo-mark-light.svg",
"icons/logo-mark.svg",
"icons/logo-wordmark-dark.svg",
"icons/logo-wordmark-light.svg",
"assets/fonts/fraunces-latin-ext-wght-normal.woff2",
"assets/fonts/fraunces-latin-wght-normal.woff2",
"assets/fonts/manrope-latin-ext-wght-normal.woff2",
"assets/fonts/manrope-latin-wght-normal.woff2",
"assets/tex/marble-1.webp",
"assets/tex/marble-2.webp",
"js/core/catalog.js",
"js/core/cloud.js",
"js/core/credit.js",
"js/core/cuisines.js",
"js/core/drinks.js",
"js/core/filters.js",
"js/core/log.js",
"js/core/menus.js",
"js/core/nutrition.js",
"js/core/offers.js",
"js/core/party.js",
"js/core/plan.js",
"js/core/recipe-text.js",
"js/core/shopping.js",
"js/core/text.js",
"js/ui/app.js",
"js/ui/cards.js",
"js/ui/charts.js",
"js/ui/cloud-studio.js",
"js/ui/dom.js",
"js/ui/drink-photos.js",
"js/ui/experiences.js",
"js/ui/icons.js",
"js/ui/img-fallback.js",
"js/ui/nav.js",
"js/ui/store.js",
"js/ui/views/ai.js",
"js/ui/views/bar.js",
"js/ui/views/home.js",
"js/ui/views/household.js",
"js/ui/views/insights.js",
"js/ui/views/kitchen.js",
"js/ui/views/legacy.js",
"js/ui/views/legal.js",
"js/ui/views/planlog.js",
"js/ui/views/recipes.js",
"js/ui/views/studios.js",
"data/backend.json",
"data/drinks-extra.json",
"data/drinks.json",
"data/hidden-recipes.json",
"data/ingredient-notes.json",
"data/ingredients.json",
"data/recipes-extra.json",
"data/recipes.json",
"data/seasons.json"
];
/* Képgyorsítótár korlát (SPH-0102): legfeljebb MAX_IMG bejegyzés, a legrégebbiek törlődnek. */
const MAX_IMG = 600;
const trim = c => c.keys().then(ks => Promise.all(ks.slice(0, Math.max(0, ks.length - MAX_IMG)).map(k => c.delete(k))));
self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('etrend-') && k !== SHELL && k !== IMG).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.includes('/assets/img/')) {
    e.respondWith(caches.open(IMG).then(c => c.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok) c.put(req, r.clone()).then(() => trim(c)); return r; }))));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).catch(() => (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
