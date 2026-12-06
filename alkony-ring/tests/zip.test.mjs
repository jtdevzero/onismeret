// Helyi skincsomag (ZIP) olvasása: tartalomjegyzék, kicsomagolás, hibás és túl nagy csomagok. Saját tesztmodellel.
import test from 'node:test';
import assert from 'node:assert/strict';
import tm from './testmodel.cjs';
import { readZipIndex, extractEntry } from '../src/game/zip.js';
import { looksLikeGlb, packEntries } from '../src/game/skins.js';

const { makeTestGlb, makeZip } = tm;
const glb = makeTestGlb();
const pack = () => new Blob([makeZip([
  { name: 'figurak/', data: Buffer.alloc(0) },
  { name: 'figurak/piros hasab.glb', data: glb, deflate: true },
  { name: 'figurak/kek_hasab.GLB', data: makeTestGlb([0.1, 0.3, 1, 1]) },
  { name: 'olvass.txt', data: Buffer.from('ez nem modell') },
  { name: 'figurak/régi.fbx', data: Buffer.from('nem támogatott formátum') },
])]);

test('tesztmodell: a kódból előállított GLB érvényes fejlécű', () => {
  assert.equal(looksLikeGlb(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength)), true);
});

test('zip: a tartalomjegyzék a fájlokat adja vissza, mappák nélkül', async () => {
  const idx = await readZipIndex(pack());
  assert.deepEqual(idx.map(e => e.name), ['figurak/piros hasab.glb', 'figurak/kek_hasab.GLB', 'olvass.txt', 'figurak/régi.fbx']);
  assert.equal(idx[0].method, 8);
  assert.equal(idx[0].size, glb.length);
});

test('zip: tömörített és tárolt fájl is bájtra pontosan visszajön', async () => {
  const blob = pack(), idx = await readZipIndex(blob);
  for (const e of idx.slice(0, 2)) {
    const data = await extractEntry(blob, e);
    assert.equal(data.byteLength, e.size);
    assert.equal(looksLikeGlb(data), true);
  }
  assert.deepEqual(Buffer.from(await extractEntry(blob, idx[0])), glb);
});

test('zip: a csomagból csak a .glb fájlok választhatók, név szerint rendezve', async () => {
  const list = packEntries(await readZipIndex(pack()));
  assert.deepEqual(list.map(e => e.label), ['kek hasab', 'piros hasab']);
});

test('zip: nem ZIP, csonka csomag és túl nagy fájl hibát ad, nem akad meg', async () => {
  await assert.rejects(readZipIndex(new Blob([Buffer.from('ez csak szöveg, nem csomag, de elég hosszú hozzá')])), /nem ZIP/);
  await assert.rejects(readZipIndex(new Blob([new Uint8Array(5)])), /nem ZIP/);
  const blob = pack(), idx = await readZipIndex(blob);
  await assert.rejects(extractEntry(blob, idx[0], 100), /túl nagy/);
  // hamisan kicsinek jelzett méret: a kicsomagolás a tényleges adat alapján áll meg
  await assert.rejects(extractEntry(blob, { ...idx[0], size: 10 }, 100), /túl nagy/);
});
