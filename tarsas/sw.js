/* Verziózott, teljes offline csomag. Az új változat megvárja a régi játéklapok bezárását. */
const CACHE = 'tarsas-v73';
const HP = ['index.html', 'app.js', 'style.css', 'questions.js', 'images/castle-night-photo.webp', ...['owl', 'diary', 'map', 'goblet', 'quill', 'potion', 'locket', 'hallows'].map(name => 'images/' + name + '.webp')].map(file => 'harry-potter/' + file);
const SHELL = ['kozos-kviz/scoring.mjs','kozos-kviz/room-screen.css?v=73','kozos-kviz/question-copy.mjs?v=73','kozos-kviz/bank.mjs?v=73','kozos-kviz/bank-browser.mjs?v=73','kozos-kviz/quiz-theme.css?v=73','kozos-kviz/local-sessions.mjs?v=73','kozos-kviz/play-screen.css?v=73','theme.js?v=66','theme.css?v=66','signals.js?v=66','kozos-kviz/style.css?v=73','kozos-kviz/app.js?v=73','kozos-kviz/local-app.mjs?v=73','kozos-kviz/local-logic.mjs?v=73','kozos-kviz/images/category-atlas.webp','kozos-kviz/pictures.mjs',...['einstein','curie','tesla','darwin','lovelace','beethoven','mozart','newton'].map(name=>'kozos-kviz/images/person-'+name+'.webp'), 'signals.js?v=73', 'theme.js?v=73', 'theme.css?v=73', 'quickfive/', 'quickfive/index.html', 'quickfive/app.mjs', 'quickfive/logic.mjs', 'arcade/', 'arcade/index.html', 'arcade/app.mjs', 'arcade/logic.mjs', 'arcade-shared.css', ...HP, './', 'index.html', 'style.css?v=73', 'data.js?v=73', 'app.js?v=73',
  'games-party.js?v=73', 'games-social.js?v=73', 'games-bluff.js?v=73', 'games-quiz.js?v=73', 'enhancements.js?v=73', 'games-dreams.js?v=73', 'images/dreams-atlas.webp', 'images/studio-hero.webp', 'images/friends-night-hero.webp', 'images/pair-night.webp', ...Array.from({length:16},(_,i)=>'images/covers/cover-'+String(i).padStart(2,'0')+'.webp'), 'images/studio-covers.webp', 'images/studio-avatars.webp', 'images/together-photo.webp', 'images/game-covers.webp',
  'atkozott/', 'atkozott/index.html', 'premium.css?v=73', 'nightfall.css?v=73', 'launcher.css?v=73', 'launcher.js?v=73', 'profiles.css?v=73', 'profiles.js?v=73', 'studio.css?v=73', 'gameplay.css?v=73', 'updates.js?v=73', 'family-theme.css?v=1', 'shared-session.js?v=1', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
  'homlok/', 'homlok/index.html', 'homlok/styles.css?v=7', 'homlok/app.js?v=4', 'homlok/data.js?v=4',
  'homlok/party-history.js?v=4', 'homlok/round-recorder.js?v=4', 'homlok/game-core.js', 'homlok/favicon.svg',
  'homlok/manifest.webmanifest?v=4', 'homlok/service-worker.js',
  'kozos-kviz/bank.mjs', 'kozos-kviz/bank/questions.mjs', 'kozos-kviz/bank-browser.mjs', 'kozos-kviz/kerdesek.html', 'kozos-kviz/helyi.html', 'kozos-kviz/local-app.mjs', 'kozos-kviz/local-logic.mjs', 'kozos-kviz/questions.js', 'kozos-kviz/', 'kozos-kviz/index.html', 'kozos-kviz/app.js', 'kozos-kviz/style.css',
  'images/club-hero-v2.webp', 'images/club-pairs-v2.webp', 'images/club-avatars-v2.webp', ...Array.from({length:20},(_,i)=>'images/club-covers/cover-'+String(i).padStart(2,'0')+'.svg'),
  'activity18/', 'activity18/index.html', 'activity18/styles.css', 'activity18/app.js', 'activity18/game.js',
  'activity18/prompts.js', 'activity18/prompt-metadata.js', 'activity18/difficulty.js', 'activity18/custom-pack.js',
  'activity18/offline.js', 'activity18/sw.js', 'activity18/favicon.svg', 'activity18/manifest.webmanifest', 'activity18/icon.svg'];
const scope = new URL(self.registration.scope);
const childRoots = ['activity18/', 'homlok/', 'harry-potter/', 'atkozott/', 'kozos-kviz/'].map(path => new URL(path, scope));
const indexURL = new URL('index.html', scope).href;
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    try {
      const cache = await caches.open(CACHE);
      await cache.addAll(SHELL.map(url => new Request(new URL(url, scope), { cache: 'reload' })));
    } catch (error) {
      await caches.delete(CACHE);
      throw error;
    }
    // Nincs skipWaiting: a futó játékokat a korábbi, teljes csomag szolgálja ki.
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('tarsas-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => {
  if (e.data?.type === 'TARSAS_ACTIVATE_UPDATE') self.skipWaiting();
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const childRoot = childRoots.find(root => url.pathname.startsWith(root.pathname));
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (childRoot) {
      const childIndexURL = new URL('index.html', childRoot).href;
      // Minden külön játék a saját workerének első aktiválódásáig is megnyitható offline.
      // Online a saját új változatát kapja, a portál teljes tartalékcsomagját nem keverjük át.
      try {
        const response = await fetch(req);
        if (!response.ok) throw new Error('activity-navigation');
        return response;
      } catch {
        const isChildIndex = url.pathname === childRoot.pathname || url.pathname === new URL(childIndexURL).pathname;
        const key = req.mode === 'navigate' && isChildIndex ? childIndexURL : url.origin + url.pathname;
        return await cache.match(key) || await cache.match(req) || Response.error();
      }
    }
    // A portál HTML-je és verziózott moduljai egyetlen teljes csomagból származnak.
    const isIndex = req.mode === 'navigate' && (url.pathname === scope.pathname || url.pathname === new URL(indexURL).pathname);
    const hit = await cache.match(isIndex ? indexURL : req);
    if (hit) return hit;
    try { return await fetch(req); }
    catch { return req.mode === 'navigate' ? await cache.match(indexURL) || Response.error() : Response.error(); }
  })());
});
