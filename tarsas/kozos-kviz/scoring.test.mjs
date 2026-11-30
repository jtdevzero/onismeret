import test from 'node:test';import assert from 'node:assert/strict';
import{timeLimitMs,timePoints}from'./scoring.mjs';import{createGame,begin,answer,questionFor,restore}from'./local-logic.mjs';
for(const seconds of [15,30])test(`${seconds} másodperc: folyamatos 1000 pontos arány, határidő és mentés`,()=>{
 const d=timeLimitMs(seconds);assert.equal(timePoints(0,d),1000);assert.equal(timePoints(d/2,d),500);assert.equal(timePoints(d/3,d),667);assert.equal(timePoints(d,d),0);assert.equal(timePoints(d+1,d),0);assert.equal(timePoints(-1,d),1000);
 let previous=1000;for(let ms=0;ms<=d;ms++){const value=timePoints(ms,d);assert.ok(value<=previous&&value>=0&&value<=1000);previous=value;}
 const g=createGame(['Anna'],Math.random,{timeLimit:seconds});begin(g,1000);assert.equal(g.deadline,1000+d);const loaded=restore(JSON.parse(JSON.stringify(g)));assert.ok(loaded);answer(loaded,questionFor(loaded).correct,1000+d/2);assert.equal(loaded.lastPoints,500);assert.equal(loaded.scores[0],500);assert.equal(answer(loaded,0,1001+d/2),false);assert.equal(restore({...loaded,scores:[8001]}),null);
 const late=createGame(['Anna'],Math.random,{timeLimit:seconds});begin(late,1000);answer(late,questionFor(late).correct,1000+d);assert.equal(late.scores[0],0);
 const wrong=createGame(['Anna'],Math.random,{timeLimit:seconds});begin(wrong,1000);answer(wrong,(questionFor(wrong).correct+1)%4,1001);assert.equal(wrong.scores[0],0);
});
test('Csak 15/30 másodperc fogadható el, a régi v2 mentés +100 ponton marad',()=>{
 for(const value of [0,25,60,'akarmi',null])assert.throws(()=>timeLimitMs(value));
 const old=createGame(['Régi']);old.version=2;begin(old,1000);assert.equal(old.deadline,26000);answer(old,questionFor(old).correct,2000);assert.equal(old.scores[0],100);assert.ok(restore(old));
});
