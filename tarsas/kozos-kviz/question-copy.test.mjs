import test from 'node:test';import assert from 'node:assert/strict';
import {BANK,SOURCE_BANK,BY_ID} from './bank.mjs';import {cleanQuestion,questionKey} from './question-copy.mjs';import{createGame,questionFor,begin,answer,advance,restore}from'./local-logic.mjs';
test('Csak az ismert fölösleges körítés és válaszelőtag tűnik el, ID és helyes index megmarad',()=>{
 const original=SOURCE_BANK.find(q=>q.text.includes('Melyik állítás illik')&&q.text.includes('sűrűsége kisebb a vízénél'));
 assert.ok(original);const cleaned=BY_ID.get(original.id);
 assert.equal(cleaned.text,'Melyik bolygó átlagos sűrűsége kisebb a vízénél?');assert.ok(cleaned.answers.every(a=>!a.startsWith('A válasz:')));assert.equal(cleaned.answers[cleaned.correct],'Szaturnusz');assert.equal(cleaned.id,original.id);assert.equal(cleaned.correct,original.correct);
 assert.match(original.text,/Melyik állítás illik/);assert.match(original.answers[0],/^A válasz:/);
 const quote={kind:'quiz',text:'Melyik filmben hangzik el a mondat: „Legyen veled az Erő!”',answers:['Egy','Kettő'],correct:0};assert.equal(cleanQuestion(quote),quote);
 const poll={kind:'poll',text:'Melyik állítás illik ehhez a villámkvízhez: „Kérdés?”',answers:['A válasz: igen']};assert.equal(cleanQuestion(poll),poll);
});
test('A tisztított bank 5000 stabil ID, 80 szövegismétlés feltárva; a nyers forrás megmarad',()=>{
 assert.equal(SOURCE_BANK.length,5000);assert.equal(BANK.length,5000);assert.equal(new Set(SOURCE_BANK.map(q=>q.text)).size,5000);
 assert.equal(new Set(BANK.filter(q=>q.kind==='quiz').map(questionKey)).size,4106);
 assert.equal(new Set(BANK.map(q=>q.id)).size,5000);
 assert.deepEqual(BANK.map(q=>[q.id,q.correct,q.category]),SOURCE_BANK.map(q=>[q.id,q.correct,q.category]));
});
test('Új partijáték nem sorsolja kétszer ugyanazt a tisztított kérdést; régi ID-s mentés is olvasható',()=>{
 const g=createGame(['Anna','Dani','Miri','Feri','Évi','Béla']);assert.equal(new Set(g.order.map(id=>questionKey(BY_ID.get(id)))).size,g.order.length);
 const wrapped=SOURCE_BANK.find(q=>q.text.startsWith('Melyik állítás illik'));const at=g.order.indexOf(wrapped.id);if(at>=0)[g.order[0],g.order[at]]=[g.order[at],g.order[0]];else g.order[0]=wrapped.id;assert.ok(restore(g));begin(g,1000);assert.doesNotMatch(questionFor(g).q,/Melyik állítás illik/);answer(g,questionFor(g).correct,1001);assert.equal(g.scores[0],1000);advance(g);
 const picture=createGame(['Anna'],Math.random,{kind:'picture'});assert.equal(picture.order.length,8);
});
