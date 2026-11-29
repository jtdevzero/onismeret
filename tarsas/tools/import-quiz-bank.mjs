import {applyCorrections} from './apply-quiz-corrections.mjs';
// Import an authorized checkout of the original Site; never copy its credentials/configuration.
import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';import {writeFileSync} from 'node:fs';import {createHash} from 'node:crypto';
const root=process.argv[2];if(!root)throw Error('Add meg az eredeti kvíz checkout könyvtárát.');
const {GAME_QUESTIONS}=await import(pathToFileURL(resolve(root,'worker/questions.js')));
const records=GAME_QUESTIONS.map(q=>({id:'q-'+createHash('sha256').update(q.q.normalize('NFKC').trim()).digest('hex').slice(0,20),text:q.q,answers:q.a,correct:Number.isInteger(q.correct)?q.correct:null,category:q.category,kind:q.adult?'poll':'quiz',audience:q.adult?'adult':'family',difficulty:[1,2,3].includes(q.difficulty)?q.difficulty:null,scenario:q.scenario??null}));
if(records.length!==5000||new Set(records.map(q=>q.id)).size!==5000)throw Error('Az 5000 elemű, egyedi bank ellenőrzése sikertelen.');
writeFileSync(new URL('../kozos-kviz/bank/questions.mjs',import.meta.url),'export const BANK='+JSON.stringify(applyCorrections(records))+';\n');
console.log(`Átvéve: ${records.length} elem. A teljes tényellenőrzés még nem történt meg.`);
