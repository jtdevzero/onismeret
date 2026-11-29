import test from 'node:test';import assert from 'node:assert/strict';
import {QUESTIONS} from './questions.js';import {createGame,restore,begin,answer,advance,ranking} from './local-logic.mjs';
test('Helyi forduló: 12 fő, 96 ismétlésmentes kérdés, helyes pontozás és holtverseny',()=>{
 const g=createGame(Array.from({length:12},(_,i)=>'Játékos '+i));assert.equal(new Set(g.order).size,96);
 for(let i=0;i<96;i++){assert.equal(g.phase,'ready');begin(g,1000);const correct=QUESTIONS[g.order[g.turn]].correct;assert.ok(answer(g,correct,2000));assert.equal(answer(g,correct,2001),false);advance(g);}
 assert.equal(g.phase,'finished');assert.ok(g.scores.every(s=>s===800));assert.ok(ranking(g).every(r=>r.rank===1));assert.equal(begin(g),false);
});
test('Lejárt válasz, háttérből visszatérés, újratöltés és hibás tároló',()=>{
 const g=createGame(['Anna']);assert.equal(begin(g,1000),true);const loaded=restore(JSON.parse(JSON.stringify(g)));assert.equal(loaded.deadline,26000);answer(loaded,QUESTIONS[loaded.order[0]].correct,26000);assert.equal(loaded.scores[0],0);assert.equal(loaded.choice,null);assert.equal(restore({...g,order:[999]}),null);assert.equal(restore({...g,phase:'akarmi'}),null);assert.equal(restore({...g,turn:-1}),null);assert.throws(()=>createGame([]));
});
