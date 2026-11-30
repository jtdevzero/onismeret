import {timeLimitMs} from './scoring.mjs';
import {BANK,BY_ID,CATEGORIES,categoryLabel,filterBank} from './bank.mjs?v=73';
import {questionKey} from './question-copy.mjs?v=73';
const sample=max=>{const n=crypto.getRandomValues(new Uint32Array(1))[0];return n%max;};
export function bankQuestion(id){const q=BY_ID.get(id);if(!q)return null;return {q:q.text,a:q.answers,correct:q.correct,category:categoryLabel(q.category),adult:q.kind==='poll',image:q.image};}
export function bankRound(payload){
 const kind=payload.kind||'quiz';
 if(!['quiz','poll','picture'].includes(kind))throw Error('Válassz érvényes játéktípust.');
 if(kind==='poll'&&payload.adultConfirmed!==true)throw Error('A 18+ szavazáshoz önkéntes nagykorú részvételt kell megerősíteni.');
 const category=kind==='picture'?'':String(payload.category||'');
 const difficulty=payload.difficulty===undefined||payload.difficulty===''?'':Number(payload.difficulty);
 if(category&&!CATEGORIES.includes(category))throw Error('Nincs ilyen kategória.');
 if(difficulty!==''&&![1,2,3].includes(difficulty))throw Error('Válassz érvényes nehézséget.');
 const seen=new Set(),pool=filterBank({kind,category,difficulty,adult:kind==='poll'}).filter(q=>{const k=questionKey(q);if(seen.has(k))return false;seen.add(k);return true;});
 if(pool.length<8)throw Error('Ehhez a szűréshez nincs nyolc különböző kérdés.');
 for(let i=pool.length-1;i>0;i--){const j=sample(i+1);[pool[i],pool[j]]=[pool[j],pool[i]];}
 return {version:2,...(payload.timeLimit!==undefined?{scoring:'time1000',durationMs:timeLimitMs(payload.timeLimit)}:{}),source:'bank',kind,refs:pool.slice(0,8).map(q=>q.id),title:category||(kind==='poll'?'Társasági szavazás · 18+':kind==='picture'?'Képes: ki kicsoda?':'Vegyes tudáskvíz')};
}
export function bankCatalog(){return {records:BANK.length,quizRecords:BANK.filter(q=>q.kind==='quiz').length,distinctQuiz:new Set(BANK.filter(q=>q.kind==='quiz').map(questionKey)).size,pollRecords:BANK.filter(q=>q.kind==='poll').length,pictures:filterBank({kind:'picture'}).length,categories:CATEGORIES,difficulties:[1,2,3]};}
