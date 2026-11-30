// Checks the actual packaged Worker, not only its unbundled source modules.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {bankQuestion} from '../room-bank.mjs';
const file=process.argv[2];if(!file)throw Error('A csomagolt Worker abszolút útvonala kell.');
const {default:worker}=await import(pathToFileURL(file));
const sql=new DatabaseSync(':memory:');sql.exec(readFileSync(new URL('../schema-deploy.sql',import.meta.url),'utf8'));
const DB={prepare(q){const s=sql.prepare(q);return{bind(...v){return{first:async()=>s.get(...v)||null,all:async()=>({results:s.all(...v)}),run:async()=>s.run(...v)}}}},async batch(rows){sql.exec('BEGIN');try{const out=[];for(const row of rows)out.push(await row.run());sql.exec('COMMIT');return out}catch(e){sql.exec('ROLLBACK');throw e}}};
async function call(route,session={},body){const r=await worker.fetch(new Request('https://quiz.test/api/'+route,{method:body?'POST':'GET',headers:{...(session.token?{authorization:'Bearer '+session.token}:{}),...(session.hostToken?{'x-host-token':session.hostToken}:{})},...(body?{body:JSON.stringify(body)}:{})}),{DB});return{statusCode:r.status,...await r.json()}}
try{
 assert.equal((await call('health')).storage,'ready');assert.equal((await call('catalog')).legacyPacks.length,368);
 const h=await call('rooms',{}, {mode:'phones',name:'Gazda',source:'bank',timeLimit:30,category:'Filmek'}),g=await call('join',{}, {code:h.code,name:'Vendég'}),r='rooms/'+h.code;
 assert.equal(g.statusCode,200);assert.equal((await call(r+'/start',g,{})).statusCode,403);await call(r+'/start',h,{});
 const refs=JSON.parse(sql.prepare('SELECT question_order FROM rooms WHERE code=?').get(h.code).question_order).refs;
 for(let round=0;round<8;round++){const current=await call(r,h);assert.equal(current.question.correct,undefined);const choice=bankQuestion(refs[round]).correct;await Promise.all([call(r+'/answer',h,{choice,round}),call(r+'/answer',g,{choice,round})]);await call(r+'/answer',g,{choice:(choice+1)%4,round});const reveal=await call(r+'/reveal',h,{round});assert.equal(reveal.question.correct,choice);assert.equal(reveal.countAnswered,2);await call(r+'/next',h,{round})}
 const finished=await call(r,h);assert.equal(finished.status,'finished');assert.ok(finished.players.every(p=>p.score>=0&&p.score<=8000));
 const picture=await call('rooms',{}, {mode:'phones',name:'Kép',source:'bank',kind:'picture'});const ps=await call('rooms/'+picture.code+'/start',picture,{});const image=await worker.fetch(new Request(new URL(ps.question.image,'https://quiz.test/')),{DB});assert.equal(image.status,200);assert.match(image.headers.get('content-type'),/image\/webp/);
 const html=await worker.fetch(new Request('https://quiz.test/'),{DB});assert.equal(html.status,200);assert.match(await html.text(),/room-screen.css\?v=73/);
 const css=await worker.fetch(new Request('https://quiz.test/room-screen.css'),{DB});assert.match(css.headers.get('content-type'),/text\/css/);
 console.log('PASS packaged Worker: assets, DB, catalog, full 8-round game, duplicate/authorization protection, picture asset.');
}finally{sql.close()}
