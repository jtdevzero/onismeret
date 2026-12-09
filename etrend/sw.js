/* Étrend service worker. GENERÁLT FÁJL (etrend/build.py), ne szerkeszd kézzel.
   A váz, a kód és az adatok telepítéskor a gyorsítótárba kerülnek; a receptfotók az első megtekintéskor. */
const SHELL = 'etrend-shell-f8a9bf4980';
const IMG = 'etrend-img-e7cc687a7e';
const PRECACHE = [
"./",
"index.html",
"styles.css",
"manifest.webmanifest",
"icons/apple-touch-icon.png",
"icons/icon-192.png",
"icons/icon-512.png",
"icons/icon-maskable.png",
"icons/icon.svg",
"assets/fonts/cardo-latin-400-italic.woff2",
"assets/fonts/cardo-latin-400-normal.woff2",
"assets/fonts/cardo-latin-700-normal.woff2",
"assets/fonts/cardo-latin-ext-400-italic.woff2",
"assets/fonts/cardo-latin-ext-400-normal.woff2",
"assets/fonts/cardo-latin-ext-700-normal.woff2",
"assets/fonts/fraunces-latin-ext-wght-normal.woff2",
"assets/fonts/fraunces-latin-wght-normal.woff2",
"assets/fonts/inter-latin-ext-wght-normal.woff2",
"assets/fonts/inter-latin-wght-normal.woff2",
"js/core/cloud.js",
"js/core/cuisines.js",
"js/core/drinks.js",
"js/core/experiences.js",
"js/core/filters.js",
"js/core/kitchen-workflow.js",
"js/core/log.js",
"js/core/menus.js",
"js/core/nutrition.js",
"js/core/offers.js",
"js/core/party.js",
"js/core/personal.js",
"js/core/plan.js",
"js/core/professional.js",
"js/core/recipe-quality.js",
"js/core/shopping-optimizer.js",
"js/core/shopping.js",
"js/core/social-events.js",
"js/core/voice.js",
"js/core/weekly-insights.js",
"js/ui/academy.js",
"js/ui/app.js",
"js/ui/atlas.js",
"js/ui/charts.js",
"js/ui/cloud-studio.js",
"js/ui/dom.js",
"js/ui/drink-photos.js",
"js/ui/experiences.js",
"js/ui/group-workspace.js",
"js/ui/intelligence.js",
"js/ui/personal.js",
"js/ui/professional-storage.js",
"js/ui/professional.js",
"js/ui/sauces.js",
"js/ui/shopping-optimizer.js",
"js/ui/social.js",
"js/ui/store.js",
"data/academy.json",
"data/atlas.json",
"data/backend.json",
"data/drinks-extra.json",
"data/drinks.json",
"data/ingredients.json",
"data/recipes-extra.json",
"data/recipes.json",
"data/sauces.json"
];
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
    e.respondWith(caches.open(IMG).then(c => c.match(req).then(hit => hit || fetch(req).then(async r => { if (r.ok) await c.put(req, r.clone()).catch(() => {}); return r; }))));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).catch(() => (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
