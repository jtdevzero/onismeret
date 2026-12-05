/* Kart Racer service worker.
   Szándékosan nincs fetch-kezelője: minden kérés a hálózatról jön.
   Arra kell, hogy a kart-racer/ mappát ez a szűkebb hatókörű worker kezelje, ne a főoldal
   gyorsítótárazó workere, amely a nem verziózott JS-fájlokat örökre a gyorsítótárból adná. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
