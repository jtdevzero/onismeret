import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BANK} from './bank/questions.mjs';
import {applyCorrections} from '../tools/apply-quiz-corrections.mjs';
const edits=JSON.parse(readFileSync(new URL('../../docs/content-audit/quiz-corrections.json',import.meta.url),'utf8'));
test('a szerkesztői javítások újraimportálhatók, és megőrzik a rekordok jelentését',()=>{
 assert.equal(edits.length,612);
 const replacements=edits.filter(e=>e.batch==='264-template-replacements');
 assert.equal(replacements.length,264);
 assert.equal(new Set(replacements.map(e=>e.after.answers.map(a=>a.toLocaleLowerCase('hu')).sort().join('|'))).size,264);
 for(const prefix of ['Mi lenne a legjobb első reakció','Melyik szerepet választanád','Mivel mentenéd meg a helyzetet','Mi lenne a legviccesebb másnapi sztori','Melyik díjat adnád ki','Hogyan zárnád le az estét'])assert.ok(!BANK.some(q=>q.text.startsWith(prefix+', ha ')));
 const original=BANK.map(q=>{const e=edits.find(e=>e.id===q.id);return e?{...q,...e.before}:q;});
 assert.deepEqual(applyCorrections(original),BANK);
 assert.deepEqual(applyCorrections(BANK),BANK);
 assert.throws(()=>applyCorrections([]),/Hiányzó/);
 for(const q of BANK){
  assert.ok(!/partijátékos megoldás|10%-os akciós/.test(q.text));
  if(edits.some(e=>e.id===q.id)&&q.kind==='quiz'&&/kedvezménnyel kapható/.test(q.text)){
   const rate=Number(q.text.match(/(\d+)%/)[1]);
   const price=Number(q.text.match(/Egy (\d+) Ft-os/)[1]);
   assert.equal(Number(q.answers[q.correct]),price*rate/100);
  }
 }
});

test('a külső forrással ellenőrzött válaszok továbbra is a kijelölt opción szerepelnek',()=>{
 const checked=JSON.parse(readFileSync(new URL('../../docs/content-audit/factual-checks.json',import.meta.url),'utf8'));
 assert.equal(checked.length,130);
 assert.equal(new Set(checked.map(q=>q.id)).size,checked.length);
 const ids=new Set(checked.map(q=>q.id));
 const chemistry=BANK.filter(q=>q.category==='erettsegi-kemia');assert.equal(chemistry.length,35);assert.ok(chemistry.every(q=>ids.has(q.id)));
 for(const entry of checked){const q=BANK.find(q=>q.id===entry.id);assert.ok(q,entry.id);assert.equal(q.text,entry.question,entry.id+': a forrásellenőrzés a rögzített kérdésszövegre vonatkozik');assert.equal(q.answers[q.correct],entry.answer);assert.ok(entry.source.startsWith('https://'));}
});
