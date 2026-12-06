import test from 'node:test';
import assert from 'node:assert/strict';
import { sourceEntries } from '../src/game/source-pack.js';
import { extractEntry } from '../src/game/zip.js';
import helpers from './testmodel.cjs';
import { readZipIndex } from '../src/game/zip.js';

test('egy jelölt figuránként, DAE-részek együtt és OBJ alternatíva', () => {
  const index = ['A/head.dae', 'A/body.DAE', 'A/body.obj', 'B/model.obj', 'big.dae']
    .map(name => ({name, size:name === 'big.dae' ? 100 : 1}));
  const result = sourceEntries(index, 64);
  assert.deepEqual(result.map(it => [it.label, it.parts.length]), [['A',2],['B',1]]);
});
test('a tárolt ZIP-rész tényleges mérete is a korlát alá esik', async () => {
  const blob = new Blob([helpers.makeZip([{name:'body.obj',data:Buffer.alloc(100)}])]);
  const [entry] = await readZipIndex(blob);
  await assert.rejects(extractEntry(blob,{...entry,size:1},10), /méret/);
});
