// Saját skinek: fájlellenőrzés, névtisztítás, tároló nélküli működés. A tesztek a játék saját CC0 modelljét használják.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { skinName, skinFileProblem, looksLikeGlb, createSkinStore, SKIN_LIMITS } from '../src/game/skins.js';

const glb = (() => { const b = fs.readFileSync(new URL('../assets/models/kenney/kart-oobi.glb', import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); })();
const file = (name, data) => ({ name, size: data.byteLength, arrayBuffer: async () => data });

test('skin: a név a fájlnévből jön, veszélyes jelek és kiterjesztés nélkül', () => {
  assert.equal(skinName('C:\\modellek\\sajat_hos-01.glb'), 'sajat hos 01');
  assert.equal(skinName('<img src=x onerror=1>.glb'), 'img src=x onerror=1');
  assert.equal(skinName(''), 'Saját skin');
  assert.ok(skinName('a'.repeat(80) + '.glb').length <= 24);
});

test('skin: csak ép, nem túl nagy .glb fájl megy át', () => {
  assert.equal(skinFileProblem({ name: 'a.glb', size: 1000 }), '');
  assert.match(skinFileProblem({ name: 'a.zip', size: 1000 }), /\.glb/);
  assert.match(skinFileProblem({ name: 'a.glb', size: 0 }), /üres/);
  assert.match(skinFileProblem({ name: 'a.glb', size: SKIN_LIMITS.maxBytes + 1 }), /nagy/);
  assert.match(skinFileProblem({ name: 'a.glb', size: 10 }, SKIN_LIMITS.maxFiles), /Legfeljebb/);
  assert.equal(looksLikeGlb(glb), true);
  assert.equal(looksLikeGlb(new TextEncoder().encode('ez nem modell, csak szöveg….').buffer), false);
  assert.equal(looksLikeGlb(glb.slice(0, 200)), false, 'csonka fájl');
  assert.equal(looksLikeGlb(null), false);
});

test('skin: betöltés, hibás fájlok elutasítása, törlés – tároló nélkül is működik', async () => {
  const reg = new Map();
  const store = createSkinStore({ register: async (k, d) => { reg.set(k, d); return { triangles: 1234 }; }, unregister: k => reg.delete(k), idb: null });
  assert.deepEqual(await store.loadAll(), []);
  const res = await store.addFiles([file('elso.glb', glb), file('szoveg.glb', new TextEncoder().encode('nem modell '.repeat(5)).buffer), file('kep.png', glb)]);
  assert.equal(res.added.length, 1);
  assert.equal(res.added[0].name, 'elso');
  assert.equal(store.list.length, 1);
  assert.equal(res.problems.length, 3, 'két elutasított fájl + jelzés, hogy a böngésző nem tudta eltárolni');
  assert.ok(reg.has(store.key(res.added[0].id)));
  await store.setYaw(res.added[0].id, 180);
  assert.equal(store.list[0].yaw, 180);
  await store.setYaw(res.added[0].id, 33);
  assert.equal(store.list[0].yaw, 0, 'csak a négy megengedett forgatás');
  await store.remove(res.added[0].id);
  assert.equal(store.list.length, 0);
  assert.equal(reg.size, 0);
});

test('skin: a betöltő hibája nem akasztja meg a többi fájlt', async () => {
  let n = 0;
  const store = createSkinStore({ register: async () => { if (n++ === 0) throw new Error('rossz modell'); return { triangles: 1 }; }, unregister: () => {}, idb: null });
  const res = await store.addFiles([file('rossz.glb', glb), file('jo.glb', glb)]);
  assert.deepEqual(res.added.map(s => s.name), ['jo']);
});
