// SPH-0102: a képgyorsítótár korlátos marad szintetikus 2000 képes terhelés alatt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

test('a service worker képgyorsítótára legfeljebb 600 bejegyzés', async () => {
  const listeners = {}, store = new Map();
  const cache = {
    match: async (req) => store.get(req.url),
    put: async (req, res) => { store.delete(req.url); store.set(req.url, res); },
    keys: async () => [...store.keys()].map((url) => ({ url })),
    delete: async (req) => store.delete(req.url),
  };
  const sandbox = {
    self: { addEventListener: (t, fn) => { listeners[t] = fn; } },
    location: { origin: 'https://x.test' },
    caches: { open: async () => cache, keys: async () => [], match: async () => undefined },
    fetch: async () => ({ ok: true, clone() { return this; } }),
    URL, Response, Promise,
  };
  vm.runInNewContext(readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), sandbox);
  for (let i = 0; i < 2000; i++) {
    let pending;
    listeners.fetch({ request: { method: 'GET', url: `https://x.test/etrend/assets/img/k${i}.webp` }, respondWith: (p) => { pending = p; } });
    await pending;
    await new Promise((r) => setImmediate(r)); // a put/trim lánc lefut
  }
  assert.ok(store.size <= 600, `a gyorsítótár mérete ${store.size}`);
  assert.ok(store.size > 500, 'a korlát alatt nem törlünk feleslegesen');
});
