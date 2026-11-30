import test from 'node:test';import assert from 'node:assert/strict';import {BANK} from './bank/questions.mjs';import {mathematicsReview} from './mathematics-review.mjs';import {numericOption} from './arithmetic-review.mjs';
test('mind a 45 matematikaérettségi-kérdés ellenőrzött, és pontosan egy opció illik a modellhez',()=>{
 const questions=BANK.filter(q=>q.category==='erettsegi-matematika');assert.equal(questions.length,45);
 for(const q of questions){const review=mathematicsReview(q.text);assert.ok(review,q.id+': '+q.text);const matches=q.answers.map(a=>typeof review.value==='number'?Math.abs(numericOption(a)-review.value)<1e-9:a===review.value);assert.equal(matches.filter(Boolean).length,1,q.id);assert.ok(matches[q.correct],q.id);}
});
