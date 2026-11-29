import test from 'node:test';import assert from 'node:assert/strict';
import {BANK} from './bank/questions.mjs';import {arithmeticAnswer} from './arithmetic-review.mjs';
test('felismert számtani kérdések: helyes eredmény és pontosan egy megfelelő opció',()=>{
 let checked=0;
 for(const q of BANK){if(q.kind!=='quiz')continue;const expected=arithmeticAnswer(q.text);if(expected===null)continue;checked++;
 const values=q.answers.map(a=>Number(a.replace(',','.')));
 assert.ok(Math.abs(values[q.correct]-expected)<1e-9,q.id+': '+q.text);
 assert.equal(values.filter(v=>Math.abs(v-expected)<1e-9).length,1,q.id);
 }
 assert.ok(checked>=600,'A számtani ellenőrzés lefedettsége váratlanul csökkent: '+checked);
 console.log('Újraszámolt kérdések: '+checked);
});
