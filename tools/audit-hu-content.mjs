import {mathematicsReview} from '../tarsas/kozos-kviz/mathematics-review.mjs';
// Szerkezeti és ismétlődési leltár; nem helyettesíti a szerkesztői/ténybeli ellenőrzést.
import {BANK} from '../tarsas/kozos-kviz/bank/questions.mjs';
import {arithmeticAnswer} from '../tarsas/kozos-kviz/arithmetic-review.mjs';
import {readdirSync,writeFileSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const norm=s=>s.normalize('NFKC').toLocaleLowerCase('hu').replace(/[^\p{L}\p{N}+×÷−=]+/gu,' ').trim();
const groups=key=>{const m=new Map();for(const q of BANK){const k=key(q);m.set(k,[...(m.get(k)||[]),q.id]);}return [...m].filter(([,ids])=>ids.length>1).map(([text,ids])=>({text,ids}));};
assert.equal(BANK.length,5000);assert.equal(new Set(BANK.map(q=>q.id)).size,5000);
for(const q of BANK){assert.ok(q.text.trim());assert.equal(q.answers.length,4);assert.equal(new Set(q.answers.map(a=>a.normalize("NFKC").trim().toLocaleLowerCase("hu"))).size,4);assert.ok(q.answers.every(a=>a.trim()));assert.ok(q.category);assert.ok(['quiz','poll'].includes(q.kind));assert.ok(q.difficulty===null||[1,2,3].includes(q.difficulty));if(q.kind==='quiz')assert.ok(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4);else assert.equal(q.correct,null);}
const prefixes=['Mi lenne a legjobb első reakció','Melyik szerepet választanád','Mivel mentenéd meg a helyzetet','Mi lenne a legviccesebb másnapi sztori','Melyik díjat adnád ki','Hogyan zárnád le az estét'];
function walk(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?(/vendor|images|tests|test$/.test(e.name)?[]:walk(dir+'/'+e.name)):[dir+'/'+e.name]);}
const corrections=new Set(JSON.parse(readFileSync(new URL('../docs/content-audit/quiz-corrections.json',import.meta.url),'utf8')).map(e=>e.id));
const inventory=['paros','tarsas'].flatMap(walk).filter(p=>/\.(?:[cm]?js|html|json|webmanifest)$/.test(p)).map(path=>({path,bytes:Buffer.byteLength(readFileSync(path)),review:path==='paros/app.js'?'célzott szabály- és titkosválasz-szövegek ellenőrzése':path==='paros/data.js'?'teljes forrás átolvasva; jelölők és csomagszerkezet tesztelve':path==='tarsas/activity18/prompts.js'?'840 feladvány átolvasva; öt célzott javítás':path==='tarsas/kozos-kviz/bank/questions.mjs'?`${BANK.length} szerkezeti; ${corrections.size} célzott szerkesztői; ${BANK.filter(q=>arithmeticAnswer(q.text)!==null).length} számítási ellenőrzés`:'leltározva, teljes szerkesztői ellenőrzés nyitott'}));
const semanticKey=q=>norm(q.text.replace(/^Furcsa, de igaz! /,'').replace(/^Melyik állítás illik ehhez a villámkvízhez: „(.*)”$/,'$1'));
const semanticCandidates=groups(semanticKey);
const candidates=new Set(semanticCandidates.flatMap(g=>g.ids));
const sourced=new Set(JSON.parse(readFileSync(new URL('../docs/content-audit/factual-checks.json',import.meta.url),'utf8')).map(q=>q.id));
const ledger=BANK.map(q=>({id:q.id,structure:'pass',editorial:mathematicsReview(q.text)?'school-mathematics-reviewed':corrections.has(q.id)?'targeted-revision':'pending-full-reading',answer:q.kind==='poll'?'opinion-no-key':arithmeticAnswer(q.text)!==null?'recalculated':sourced.has(q.id)?'source-checked':mathematicsReview(q.text)?.method==='mathematical-proof'?'mathematical-proof':'pending-fact-check',semanticDuplicateCandidate:candidates.has(q.id),timeSensitiveCandidate:/jelenleg|mostani|napjaink|legtöbb|legújabb|rekord|elnök|világbajnok|népesség/i.test(q.text)}));
writeFileSync(new URL('../docs/content-audit/question-review-ledger.jsonl',import.meta.url),ledger.map(q=>JSON.stringify(q)).join('\n')+'\n');
const report={semanticCandidates,arithmeticChecked:ledger.filter(q=>q.answer==='recalculated').length,mathematicalProofs:ledger.filter(q=>q.answer==='mathematical-proof').length,schoolMathematicsReviewed:ledger.filter(q=>q.editorial==='school-mathematics-reviewed').length,scope:'Automatikus teljesbank-ellenőrzés; részleges szerkesztői audit',records:BANK.length,quiz:BANK.filter(q=>q.kind==='quiz').length,poll:BANK.filter(q=>q.kind==='poll').length,normalizedDuplicates:groups(q=>norm(q.text)),repeatedAnswerSets:groups(q=>q.answers.map(norm).sort().join('|')),templateGroups:prefixes.map(prefix=>({prefix,ids:BANK.filter(q=>q.text.startsWith(prefix+', ha ')).map(q=>q.id)})),inventory};
writeFileSync(new URL('../docs/content-audit/automated-inventory.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({records:5000,normalizedDuplicateGroups:report.normalizedDuplicates.length,templateRecords:report.templateGroups.reduce((n,g)=>n+g.ids.length,0),inventory:inventory.length}));
