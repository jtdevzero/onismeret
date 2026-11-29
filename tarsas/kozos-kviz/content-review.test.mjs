import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BANK} from './bank/questions.mjs';
import {applyCorrections} from '../tools/apply-quiz-corrections.mjs';
const edits=JSON.parse(readFileSync(new URL('../../docs/content-audit/quiz-corrections.json',import.meta.url),'utf8'));
test('a szerkesztői javítások újraimportálhatók, és megőrzik a rekordok jelentését',()=>{
 assert.equal(edits.length,43);
 const original=BANK.map(q=>{const e=edits.find(e=>e.id===q.id);return e?{...q,...e.before}:q;});
 assert.deepEqual(applyCorrections(original),BANK);
 assert.deepEqual(applyCorrections(BANK),BANK);
 assert.throws(()=>applyCorrections([]),/Hiányzó/);
 for(const q of BANK){
  assert.ok(!/partijátékos megoldás|10%-os akciós/.test(q.text));
  if(edits.some(e=>e.id===q.id)&&q.kind==='quiz'){
   const price=Number(q.text.match(/Egy (\d+) Ft-os/)[1]);
   assert.equal(Number(q.answers[q.correct]),price/10);
  }
 }
});
