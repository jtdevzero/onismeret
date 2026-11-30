import test from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync}from'node:sqlite';import{readFileSync}from'node:fs';
import{handle,createQuizWorker}from'./worker.js';import{managedCatalog}from'./managed/catalog.mjs';import{bankQuestion}from'./room-bank.mjs';
function setup(limits=false){const sql=new DatabaseSync(':memory:');sql.exec(readFileSync(new URL('./schema-deploy.sql',import.meta.url),'utf8'));const DB={prepare(query){const s=sql.prepare(query);return{bind(...v){return{run:async()=>s.run(...v),first:async()=>s.get(...v)||null,all:async()=>({results:s.all(...v)})}}}},async batch(rows){sql.exec('BEGIN');try{const out=[];for(const r of rows)out.push(await r.run());sql.exec('COMMIT');return out;}catch(e){sql.exec('ROLLBACK');throw e}}};return{sql,env:{DB,REQUIRE_ROUND_MATCH:true,ENABLE_API_LIMITS:limits}}}
function request(path,session={},body,method=body===undefined?'GET':'POST'){return new Request('https://quiz.test/api/'+path,{method,headers:{...(session.token?{authorization:'Bearer '+session.token}:{}),...(session.hostToken?{'x-host-token':session.hostToken}:{}),'cf-connecting-ip':'203.0.113.2'},...(method==='POST'?{body:JSON.stringify(body)}:{})})}
async function call(ctx,path,session={},body,now=1000000){const r=await handle(request(path,session,body),ctx.env,now,managedCatalog);return{...await r.json(),statusCode:r.status}}
for(const mode of ['stage','phones'])for(const count of [2,5,8])test(`${mode}: ${count} külön játékos, teljes bankos forduló és közös ranglista`,async()=>{
 const c=setup(),host=await call(c,'rooms',{}, {mode,name:'Gazda',source:'bank',timeLimit:30,kind:'quiz',category:'Filmek',avatar:'🐉'});assert.equal(host.statusCode,200);const room='rooms/'+host.code,all=[host];
 for(let i=1;i<count;i++)all.push(await call(c,'join',{}, {code:host.code,name:'Játékos '+i,avatar:'🦊'}));
 let state=await call(c,room,host);assert.equal(state.players.length,count);assert.equal(state.pack,'Filmek');assert.equal((await call(c,room+'/start',all[1],{})).statusCode,403);
 state=await call(c,room+'/start',host,{});
 for(let round=0;round<8;round++){
  assert.equal(state.round,round);assert.equal(state.question.correct,undefined);assert.equal(state.question.category,'Filmek');
  const stored=JSON.parse(c.sql.prepare('SELECT question_order FROM rooms WHERE code=?').get(host.code).question_order),correct=bankQuestion(stored.refs[round]).correct;
  const replies=await Promise.all(all.map(s=>call(c,room+'/answer',s,{choice:correct,round},state.serverTime+1000)));assert.ok(replies.every(s=>s.statusCode===200));
  const duplicate=await call(c,room+'/answer',all[1],{choice:(correct+1)%4,round},state.serverTime+2000);assert.equal(duplicate.countAnswered,count);assert.ok(duplicate.players.every(p=>p.score===round*967));
  state=await call(c,room+'/reveal',host,{round},state.serverTime+3000);assert.equal(state.question.correct,correct);assert.ok(state.players.every(p=>p.score===(round+1)*967));
  state=await call(c,room+'/next',host,{round},state.serverTime+4000);
 }
 assert.equal(state.status,'finished');assert.ok(state.players.every(p=>p.score===7736));
 const reconnect=await call(c,room,all[1]);assert.deepEqual(reconnect.players.map(({isYou,...p})=>p),state.players.map(({isYou,...p})=>p));
});
test('Késői csatlakozás, hiányzó/stale kör, lejárt válasz, idegen játékostoken, host kiesés/visszatérés',async()=>{
 const c=setup(),h=await call(c,'rooms',{}, {mode:'phones',name:'Gazda',source:'bank',timeLimit:15}),g=await call(c,'join',{}, {code:h.code,name:'Vendég'}),r='rooms/'+h.code;
 await call(c,r+'/start',h,{});assert.equal((await call(c,'join',{}, {code:h.code,name:'Késő'})).statusCode,409);
 assert.equal((await call(c,r+'/answer',g,{choice:0})).statusCode,409);assert.equal((await call(c,r+'/answer',g,{choice:0,round:0},1025000)).statusCode,409);
 assert.equal((await call(c,r,{token:'0'.repeat(48)})).statusCode,401);assert.equal((await call(c,r+'/next',g,{round:0})).statusCode,403);
 assert.equal((await call(c,r,g)).status,'question');await call(c,r+'/reveal',h,{round:0},1026000);await call(c,r+'/next',h,{round:0},1027000);
 assert.equal((await call(c,r+'/answer',g,{choice:0,round:0},1028000)).statusCode,409);assert.equal((await call(c,r+'/reveal',h,{round:0},1028000)).statusCode,409);
 assert.equal((await call(c,r,h)).round,1);
});
test('18+ beleegyezés minden játékosnál; időkorlát nélküli névtelen szavazás és passz, pont nélkül',async()=>{
 const c=setup();assert.equal((await call(c,'rooms',{}, {mode:'phones',name:'G',source:'bank',kind:'poll'})).statusCode,400);
 const h=await call(c,'rooms',{}, {mode:'phones',name:'G',source:'bank',kind:'poll',adultConfirmed:true}),r='rooms/'+h.code;
 assert.equal((await call(c,'join',{}, {code:h.code,name:'V'})).statusCode,400);const g=await call(c,'join',{}, {code:h.code,name:'V',adultConfirmed:true});
 const started=await call(c,r+'/start',h,{});assert.equal(started.deadline,0);assert.equal(started.vote,true);assert.equal(started.votes,undefined);
 await call(c,r+'/answer',h,{choice:1,round:0},2000000);const before=await call(c,r+'/answer',g,{choice:null,round:0},2000000);assert.equal(before.votes,undefined);
 const after=await call(c,r+'/reveal',h,{round:0},2000001);assert.deepEqual(after.votes,[0,1,0,0]);assert.equal(after.passCount,1);assert.equal(after.question.correct,undefined);assert.ok(after.players.every(p=>p.score===0));
});
test('Képes bank, 368 régi csomag és régi numerikus kérdéssorrend megmarad',async()=>{
 const c=setup(),catalog=await call(c,'catalog');assert.equal(catalog.distinctQuiz,4106);assert.equal(catalog.legacyPacks.length,368);assert.equal(catalog.pictures,8);assert.equal(catalog.questions,undefined);
 const h=await call(c,'rooms',{}, {mode:'phones',name:'Kép',source:'bank',kind:'picture'});const s=await call(c,'rooms/'+h.code+'/start',h,{});assert.match(s.question.image,/images\/person-/);assert.equal(s.question.correct,undefined);
 const old=await call(c,'rooms',{}, {mode:'stage',name:'Régi',pack:110});assert.ok(Array.isArray(JSON.parse(c.sql.prepare('SELECT question_order FROM rooms WHERE code=?').get(old.code).question_order)));const live=await call(c,'rooms/'+old.code+'/start',old,{});assert.ok(live.question.text);assert.equal(live.total,8);
});
test('D1-ben tárolt kérésszámkorlát és szűk CORS; nincs nyers IP-adat tárolva',async()=>{
 const c=setup(true);for(let i=0;i<30;i++)assert.equal((await call(c,'rooms',{}, {mode:'phones',name:'G'+i,source:'bank'})).statusCode,200);
 assert.equal((await call(c,'rooms',{}, {mode:'phones',name:'Limit',source:'bank'})).statusCode,429);assert.ok(c.sql.prepare('SELECT bucket FROM quiz_api_limits').all().every(r=>!r.bucket.includes('203.0.113.2')));
 const worker=createQuizWorker(managedCatalog);assert.equal((await worker.fetch(new Request('https://quiz.test/api/health',{headers:{origin:'https://evil.test'}}),c.env)).status,403);const response=await worker.fetch(new Request('https://quiz.test/api/catalog',{headers:{origin:'https://jtdevzero.github.io'}}),c.env);assert.equal(response.status,200);assert.equal(response.headers.get('access-control-allow-origin'),'https://jtdevzero.github.io');
});
for(const seconds of [15,30])test(`Szerver: ${seconds} mp, 1000→500→0 pont, nem módosítható kliensről`,async()=>{
 const c=setup(),h=await call(c,'rooms',{}, {mode:'phones',name:'G',source:'bank',timeLimit:seconds}),g=await call(c,'join',{}, {code:h.code,name:'V'}),r='rooms/'+h.code;
 let s=await call(c,r+'/start',h,{});assert.equal(s.durationMs,seconds*1000);assert.equal(s.deadline-s.serverTime,seconds*1000);assert.equal(s.maxPoints,1000);
 const spec=JSON.parse(c.sql.prepare('SELECT question_order FROM rooms WHERE code=?').get(h.code).question_order),correct=bankQuestion(spec.refs[0]).correct;
 await call(c,r+'/answer',h,{choice:correct,round:0,score:999999,timeLimit:999},1000000+seconds*500);
 await call(c,r+'/answer',g,{choice:(correct+1)%4,round:0,score:999999},1000001);
 s=await call(c,r+'/reveal',h,{round:0},1000000+seconds*1000);assert.equal(s.players.find(p=>p.isYou).score,500);assert.equal(s.players.find(p=>!p.isYou).score,0);
 assert.equal((await call(c,r+'/answer',g,{choice:correct,round:0},1000000+seconds*1000)).statusCode,409);
 const legacy=await call(c,'rooms',{}, {mode:'phones',name:'Régi csomag',pack:0,timeLimit:seconds});s=await call(c,'rooms/'+legacy.code+'/start',legacy,{});assert.equal(s.maxPoints,1000);assert.equal(s.durationMs,seconds*1000);
});
test('Hibás válaszidő elutasítva; v2 szobák régi szabálya megmarad',async()=>{
 const c=setup();assert.equal((await call(c,'rooms',{}, {mode:'phones',name:'G',source:'bank',timeLimit:25})).statusCode,400);
 const h=await call(c,'rooms',{}, {mode:'phones',name:'Régi',source:'bank'}),r='rooms/'+h.code;const spec=JSON.parse(c.sql.prepare('SELECT question_order FROM rooms WHERE code=?').get(h.code).question_order);delete spec.scoring;delete spec.durationMs;c.sql.prepare('UPDATE rooms SET question_order=? WHERE code=?').run(JSON.stringify(spec),h.code);
 const s=await call(c,r+'/start',h,{});assert.equal(s.durationMs,25000);assert.equal(s.maxPoints,150);
 await call(c,r+'/answer',h,{choice:bankQuestion(spec.refs[0]).correct,round:0},1001000);const after=await call(c,r+'/reveal',h,{round:0},1002000);assert.equal(after.players[0].score,140);
});
