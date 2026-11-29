// Szerkezeti és ismétlődési leltár; nem helyettesíti a szerkesztői/ténybeli ellenőrzést.
import {BANK} from '../tarsas/kozos-kviz/bank/questions.mjs';
import {readdirSync,writeFileSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const norm=s=>s.normalize('NFKC').toLocaleLowerCase('hu').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const groups=key=>{const m=new Map();for(const q of BANK){const k=key(q);m.set(k,[...(m.get(k)||[]),q.id]);}return [...m].filter(([,ids])=>ids.length>1).map(([text,ids])=>({text,ids}));};
assert.equal(BANK.length,5000);assert.equal(new Set(BANK.map(q=>q.id)).size,5000);
for(const q of BANK){assert.ok(q.text.trim());assert.equal(q.answers.length,4);assert.equal(new Set(q.answers.map(a=>a.normalize("NFKC").trim().toLocaleLowerCase("hu"))).size,4);assert.ok(q.answers.every(a=>a.trim()));assert.ok(q.category);assert.ok(['quiz','poll'].includes(q.kind));assert.ok(q.difficulty===null||[1,2,3].includes(q.difficulty));if(q.kind==='quiz')assert.ok(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4);else assert.equal(q.correct,null);}
const prefixes=['Mi lenne a legjobb első reakció','Melyik szerepet választanád','Mivel mentenéd meg a helyzetet','Mi lenne a legviccesebb másnapi sztori','Melyik díjat adnád ki','Hogyan zárnád le az estét'];
function walk(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?(/vendor|images|tests|test$/.test(e.name)?[]:walk(dir+'/'+e.name)):[dir+'/'+e.name]);}
const inventory=['paros','tarsas'].flatMap(walk).filter(p=>/\.(?:[cm]?js|html|json|webmanifest)$/.test(p)).map(path=>({path,bytes:Buffer.byteLength(readFileSync(path)),review:path==='paros/app.js'?'két szöveg célzott ellenőrzése':path==='tarsas/kozos-kviz/bank/questions.mjs'?'5000 szerkezeti; 43 szerkesztői; 13 számítási ellenőrzés':'leltározva, teljes szerkesztői ellenőrzés nyitott'}));
const report={scope:'Automatikus teljesbank-ellenőrzés; részleges szerkesztői audit',records:BANK.length,quiz:BANK.filter(q=>q.kind==='quiz').length,poll:BANK.filter(q=>q.kind==='poll').length,normalizedDuplicates:groups(q=>norm(q.text)),repeatedAnswerSets:groups(q=>q.answers.map(norm).sort().join('|')),templateGroups:prefixes.map(prefix=>({prefix,ids:BANK.filter(q=>q.text.startsWith(prefix+', ha ')).map(q=>q.id)})),inventory};
writeFileSync(new URL('../docs/content-audit/automated-inventory.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({records:5000,normalizedDuplicateGroups:report.normalizedDuplicates.length,templateRecords:report.templateGroups.reduce((n,g)=>n+g.ids.length,0),inventory:inventory.length}));
