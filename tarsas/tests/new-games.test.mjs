import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {PROMPTS,shuffledIndices,normalizePlayers,nextScore,promptPool} from '../quickfive/logic.mjs';
import {scoreReaction,scoreTargets,scoreMemory,generateSequence,rankResults} from '../arcade/logic.mjs';

test('5 másodperces feladványok változatosak, nem ismétlődnek egy paklin belül',()=>{
  assert.ok(PROMPTS.length>=50);
  assert.equal(new Set(PROMPTS).size,PROMPTS.length);
  assert.ok(PROMPTS.every(p=>p.startsWith('Mondj három ')&&p.length<160));
  const ids=shuffledIndices(PROMPTS.length,()=>0.5);
  assert.equal(new Set(ids).size,PROMPTS.length);
});
test('Játékoslista: üres és duplikált nevek kiesnek, pontozás csak a soron lévőt érinti',()=>{
  assert.deepEqual(normalizePlayers('Anna, ANNA; Béla\nCsilla'),['Anna','Béla','Csilla']);
  assert.deepEqual(nextScore([1,2,3],1,true),[1,3,3]);
  assert.deepEqual(nextScore([1,2,3],1,false),[1,2,3]);
});
test('Arcade: gyorsabb reakció és célzás több pontot ad, korai rajt nulla',()=>{
  assert.equal(scoreReaction(120,true),0);
  assert.ok(scoreReaction(250)>scoreReaction(600));
  assert.ok(scoreTargets(10,1000)>scoreTargets(10,10000));
  assert.equal(scoreTargets(0,2000),0);
  assert.equal(scoreMemory(5),100);
});
test('Memória: csak a négy szín lehet a sorozatban; az eredmény stabil holtversenynél',()=>{
  assert.deepEqual(generateSequence(3,()=>0),[0,0,0]);
  assert.deepEqual(generateSequence(3,()=>0.99),[3,3,3]);
  assert.deepEqual(rankResults([{name:'Anna',scores:[10,10,10]},{name:'Béla',scores:[10,10,10]}]).map(x=>x.name),['Anna','Béla']);
});
test('Mindkét önálló játék ténylegesen linkelt és offline csomagban szerepel',()=>{
  const source=readFileSync(new URL('../enhancements.js',import.meta.url),'utf8');
  const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
  for(const route of ['quickfive/','arcade/']) {
    assert.ok(source.includes(`url:'${route}'`));
    assert.ok(sw.includes(`'${route}index.html'`));
    assert.ok(existsSync(new URL(`../${route}index.html`,import.meta.url)));
  }
  assert.ok(sw.includes("'arcade-shared.css'"));
});

test('Nehézségválasztó: nem üres, külön kulturális és hétköznapi pakli',()=>{const easy=promptPool('easy'),hard=promptPool('hard');assert.ok(easy.length>20);assert.ok(hard.length>=8);assert.equal(easy.length+hard.length,PROMPTS.length);assert.ok(hard.every(i=>!easy.includes(i)));});
