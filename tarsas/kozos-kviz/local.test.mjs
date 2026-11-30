import test from 'node:test';import assert from 'node:assert/strict';
import {QUESTIONS} from './questions.js';import {createGame,restore,begin,answer,advance,ranking,questionFor} from './local-logic.mjs';
test('Helyi forduló: 12 fő, 96 ismétlésmentes kérdés, helyes pontozás és holtverseny',()=>{
 const g=createGame(Array.from({length:12},(_,i)=>'Játékos '+i));assert.equal(new Set(g.order).size,96);
 for(let i=0;i<96;i++){assert.equal(g.phase,'ready');begin(g,1000);const correct=questionFor(g).correct;assert.ok(answer(g,correct,2000));assert.equal(answer(g,correct,2001),false);advance(g);}
 assert.equal(g.phase,'finished');assert.ok(g.scores.every(s=>s===7736));assert.ok(ranking(g).every(r=>r.rank===1));assert.equal(begin(g),false);
});
test('Lejárt válasz, háttérből visszatérés, újratöltés és hibás tároló',()=>{
 const g=createGame(['Anna']);assert.equal(begin(g,1000),true);const loaded=restore(JSON.parse(JSON.stringify(g)));assert.equal(loaded.deadline,31000);answer(loaded,questionFor(loaded).correct,31000);assert.equal(loaded.scores[0],0);assert.equal(loaded.choice,null);assert.equal(restore({...g,order:[999]}),null);assert.equal(restore({...g,phase:'akarmi'}),null);assert.equal(restore({...g,turn:-1}),null);assert.throws(()=>createGame([]));
});

test('Régi mentés visszatölthető; felnőtt szavazás és pontozás szétválik',()=>{const legacy={version:1,players:['Régi'],scores:[0],order:[0,1,2,3,4,5,6,7],turn:0,phase:'ready',deadline:0,choice:null};assert.ok(restore(legacy));begin(legacy,1);answer(legacy,QUESTIONS[0].correct,2);assert.equal(legacy.scores[0],100);assert.throws(()=>createGame(['Anna'],Math.random,{kind:'poll'}));const poll=createGame(['Anna','Dani'],Math.random,{kind:'poll',adult:true});assert.ok(restore(poll));assert.equal(restore({...poll,adultConfirmed:false}),null);for(let i=0;i<16;i++){begin(poll,1);answer(poll,0,2);advance(poll);}assert.deepEqual(poll.scores,[0,0]);assert.equal(poll.votes.length,16);});

test('A szavazás nem jár le, újratöltés után is válaszolható, egyszer rögzít',()=>{
 const poll=createGame(['Anna'],Math.random,{kind:'poll',adult:true});begin(poll,1000);assert.equal(poll.deadline,0);
 const loaded=restore(JSON.parse(JSON.stringify(poll)));assert.ok(answer(loaded,2,1000000));assert.equal(loaded.choice,2);assert.equal(loaded.votes[0],2);assert.equal(answer(loaded,1,1000001),false);assert.equal(loaded.votes[0],2);assert.deepEqual(loaded.scores,[0]);
 const older={...poll,deadline:26000};assert.ok(restore(older));assert.ok(answer(older,1,9999999));assert.equal(older.choice,1);
});
