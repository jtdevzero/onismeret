import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import quizWorker, { handle } from './worker.js';

function db() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys=ON');
  sqlite.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
  sqlite.exec(readFileSync(new URL('./0001_avatars.sql', import.meta.url), 'utf8'));
  return {
    prepare(sql) {
      const stmt = sqlite.prepare(sql);
      return { bind(...values) { return { run: async () => stmt.run(...values), first: async () => stmt.get(...values) || null, all: async () => ({ results: stmt.all(...values) }) }; } };
    },
    async batch(statements) {
      sqlite.exec('BEGIN');
      try { const results=[]; for (const statement of statements) results.push(await statement.run()); sqlite.exec('COMMIT'); return results; }
      catch(e) { sqlite.exec('ROLLBACK'); throw e; }
    }
  };
}
function req(path, { method='GET', token='', hostToken='', body }={}) {
  return new Request('https://example.test/api/'+path, { method, headers: { ...(token ? {authorization:'Bearer '+token} : {}), ...(hostToken ? {'x-host-token':hostToken} : {}), ...(method==='POST' ? {'content-type':'application/json'} : {}) }, ...(method==='POST' ? {body:JSON.stringify(body||{})} : {}) });
}
async function call(database, path, options, now=1000000) {
  const response=await handle(req(path,options), {DB:database},now);
  return {...await response.json(),httpStatus:response.status};
}

for (const mode of ['stage','phones']) test(`${mode}: két telefon, élő pontozás és ranglista`, async () => {
  const database=db();
  const host=await call(database,'rooms',{method:'POST',body:{mode,name:'Dani',avatar:'🐉',pack:13}});
  assert.equal(host.httpStatus,200);
  assert.match(host.code,/^[A-Z2-9]{6}$/);
  const guest=await call(database,'join',{method:'POST',body:{code:host.code,name:'Anna',avatar:'🦄'}});
  assert.equal(guest.httpStatus,200);
  const path='rooms/'+host.code;
  const h={token:host.token,hostToken:host.hostToken};
  const g={token:guest.token};
  assert.equal((await call(database,path,g)).players.length,2);
  assert.equal((await call(database,path,g)).players.find(p=>p.name==='Anna').avatar,'🦄');
  assert.match((await call(database,path,h)).pack,/Állatvilág/);
  assert.equal((await call(database,path+'/start',{method:'POST',...g})).httpStatus,403);
  const started=await call(database,path+'/start',{method:'POST',...h});
  assert.equal(started.httpStatus,200);
  assert.equal(started.question.correct,undefined,'Ne szivárogjon ki a helyes válasz a kör alatt');
  assert.equal(started.mode,mode);
  const correctIndex = (await import('./questions.js')).QUESTIONS.find(q=>q.q===started.question.text).correct;
  await call(database,path+'/answer',{method:'POST',...g,body:{choice:correctIndex}},1001000);
  await call(database,path+'/answer',{method:'POST',...h,body:{choice:(correctIndex+1)%4}},1002000);
  const replay=await call(database,path+'/answer',{method:'POST',...g,body:{choice:(correctIndex+1)%4}},1003000);
  assert.equal(replay.countAnswered,2,'Egy játékos csak egyszer válaszolhat');
  assert.equal(replay.players.find(p=>p.name==='Anna').score,0,'A válaszok a felfedés előtt nem járnak ponttal');
  const reveal=await call(database,path+'/reveal',{method:'POST',...h},1005000);
  assert.equal(reveal.question.correct,correctIndex);
  assert.equal(reveal.players[0].name,'Anna');
  assert.ok(reveal.players[0].score>=100);
  const second=await call(database,path+'/next',{method:'POST',...h},1006000);
  assert.equal(second.round,1);
  assert.ok(second.players[0].score>=100,'Az előző kör eredménye megmarad');
  assert.equal((await call(database,'join',{method:'POST',body:{code:host.code,name:'Késő'}})).httpStatus,409);
  assert.equal((await call(database,path+'/answer',{method:'POST',...g,body:{choice:0}},1032000)).httpStatus,409,'Lejárt idő után nincs válasz');
});

test('100 tematikus kvízforduló, 100 különböző feladat, 8 ismétlés nélküli kérdés',async()=>{
  const {QUESTIONS,PACKS,questionsForPack}=await import('./questions.js');
  assert.equal(QUESTIONS.length,100);
  const normalized = QUESTIONS.map(q => q.q.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('hu').trim());
  assert.equal(new Set(normalized).size, QUESTIONS.length, 'A kérdésbank ne ismételje ugyanazt a kérdést');
  assert.equal(PACKS.length,100);
  for(const p of PACKS){const ids=questionsForPack(p.id);assert.equal(ids.length,8);assert.equal(new Set(ids).size,8);}
  for(const q of QUESTIONS){assert.equal(q.a.length,4);assert.equal(new Set(q.a).size,4);assert.ok(q.correct>=0&&q.correct<4);}
});

test('Hibás kód és jogosulatlan szobavezérlés elutasítása', async () => {
  const database=db();
  assert.equal((await call(database,'join',{method:'POST',body:{code:'XXXXXX',name:'Évi'}})).httpStatus,404);
  assert.equal((await call(database,'rooms',{method:'POST',body:{mode:'invalid',name:'Évi'}})).httpStatus,400);
  const host=await call(database,'rooms',{method:'POST',body:{mode:'stage',name:'Évi'}});
  assert.equal((await call(database,'rooms/'+host.code,{})).httpStatus,401);
  assert.equal((await call(database,'join',{method:'POST',body:{code:host.code,name:'Évi'}})).httpStatus,409);
});

test('Játékos nem szerezhet host jogot, és a körváltás csak a megfelelő állapotból engedett', async () => {
  const database=db();
  const host=await call(database,'rooms',{method:'POST',body:{mode:'stage',name:'Házigazda'}});
  const guest=await call(database,'join',{method:'POST',body:{code:host.code,name:'Vendég'}});
  const path='rooms/'+host.code;
  const h={token:host.token,hostToken:host.hostToken};
  const g={token:guest.token};
  assert.equal((await call(database,path,g)).host,false);
  assert.equal((await call(database,path,{...g,hostToken:'bad-host-token'})).host,false);
  for(const action of ['start','reveal','next']) {
    assert.equal((await call(database,path+'/'+action,{method:'POST',...g})).httpStatus,403);
    assert.equal((await call(database,path+'/'+action,{method:'POST',...g,hostToken:'bad-host-token'})).httpStatus,403);
  }
  assert.equal((await call(database,path+'/reveal',{method:'POST',...h})).httpStatus,409);
  assert.equal((await call(database,path+'/next',{method:'POST',...h})).httpStatus,409);
  assert.equal((await call(database,path+'/start',{method:'POST',...h})).httpStatus,200);
  assert.equal((await call(database,path+'/start',{method:'POST',...h})).httpStatus,409);
  assert.equal((await call(database,path+'/next',{method:'POST',...h})).httpStatus,409);
  const state=await call(database,path,g);
  assert.equal(state.question.correct,undefined);
  assert.equal((await call(database,path+'/reveal',{method:'POST',...h})).httpStatus,200);
  assert.equal((await call(database,path+'/reveal',{method:'POST',...h})).httpStatus,409);
  assert.equal((await call(database,path+'/next',{method:'POST',...h})).round,1);
  assert.equal((await call(database,path+'/next',{method:'POST',...h})).httpStatus,409);
});

test('A szobakorlát és az ismételt név íráskor is érvényesül', async () => {
  const database = db();
  const host = await call(database, 'rooms', {method:'POST', body:{mode:'phones',name:'Házigazda'}});
  for (let i = 1; i < 24; i++) {
    const joined = await call(database,'join',{method:'POST',body:{code:host.code,name:`Játékos ${i}`}});
    assert.equal(joined.httpStatus,200,`A(z) ${i}. vendég beléphet`);
  }
  const overflow = await call(database,'join',{method:'POST',body:{code:host.code,name:'Huszonötödik'}});
  assert.equal(overflow.httpStatus,409);
  const duplicate = await call(database,'join',{method:'POST',body:{code:host.code,name:'JÁTÉKOS 1'}});
  assert.equal(duplicate.httpStatus,409);
  assert.equal((await call(database,'rooms/'+host.code,{token:host.token})).players.length,24);
});

test('Egészségellenőrzés csak elérhető D1 adatbázissal sikeres', async () => {
  const response = await call(db(), 'health', {});
  assert.deepEqual(response, {status:'ok',storage:'ready',httpStatus:200});
  const noDb = await handle(req('health'), {}, 1000000);
  assert.equal(noDb.status,503);
});

test('Túlméretes, hibás és tömb típusú kérések elutasítása', async () => {
  const database=db();
  assert.equal((await call(database,'rooms',{method:'POST',body:{name:'X'.repeat(5000),mode:'phones'}})).httpStatus,413);
  const arrayPayload=await handle(new Request('https://example.test/api/rooms',{method:'POST',body:'[]'}),{DB:database});
  assert.equal(arrayPayload.status,400);
  const nullPayload=await handle(new Request('https://example.test/api/rooms',{method:'POST',body:'null'}),{DB:database});
  assert.equal(nullPayload.status,400);
  const invalid = await handle(new Request('https://example.test/api/rooms',{method:'POST',body:'not-json'}),{DB:database});
  assert.equal(invalid.status,400);
});

test('Nem támogatott HTTP metódus visszautasítása', async () => {
  const response=await handle(new Request('https://example.test/api/health',{method:'PUT'}),{DB:db()});
  assert.equal(response.status,405);
});

test('Telepíthető D1 séma összhangban van a futó modell oszlopaival', () => {
  const sql=readFileSync(new URL('./schema-deploy.sql',import.meta.url),'utf8');
  const database=new DatabaseSync(':memory:');
  database.exec(sql);
  database.exec(sql);
  const rooms=database.prepare('PRAGMA table_info(rooms)').all().map(r=>r.name);
  const players=database.prepare('PRAGMA table_info(players)').all().map(r=>r.name);
  assert.ok(rooms.includes('pack'));
  assert.ok(players.includes('avatar'));
});

test('Az idegen weboldalakat tiltja a CORS, a Társasestet engedi',async()=>{
  const environment={DB:db()};
  const hostile=await quizWorker.fetch(new Request('https://example.workers.dev/api/health',{headers:{origin:'https://evil.example'}}),environment);
  assert.equal(hostile.status,403);
  const allowed=await quizWorker.fetch(new Request('https://example.workers.dev/api/health',{headers:{origin:'https://jtdevzero.github.io'}}),environment);
  assert.equal(allowed.status,200);
  assert.equal(allowed.headers.get('access-control-allow-origin'),'https://jtdevzero.github.io');
});

test('A félreolvasható karakterek nem érvényes szobakódok',async()=>{
  const database=db();
  for(const code of ['OOOOOO','IIIIII','000000','111111']){
    assert.equal((await call(database,'join',{method:'POST',body:{code,name:'Teszt'}})).httpStatus,400);
  }
});

test('A 24 óránál régebbi szoba nem fogad új játékost vagy új fordulót',async()=>{
  const database=db();
  const time=2000000;
  const host=await call(database,'rooms',{method:'POST',body:{mode:'phones',name:'Házigazda'}},time);
  const later=time+24*60*60*1000;
  assert.equal((await call(database,'join',{method:'POST',body:{code:host.code,name:'Későn érkező'}},later)).httpStatus,410);
  assert.equal((await call(database,'rooms/'+host.code,{token:host.token,hostToken:host.hostToken},later)).httpStatus,410);
});

test('Belépés közben lejáró szobába az adatbázis sem enged új játékost',async()=>{
  const base=db();
  const now=2000000;
  const host=await call(base,'rooms',{method:'POST',body:{mode:'phones',name:'Házigazda'}},now);
  let moved=false;
  const database={
    batch: (...args)=>base.batch(...args),
    prepare(sql){
      const statement=base.prepare(sql);
      if (!sql.includes('INSERT INTO players(id,room_code,name,token,joined_at,avatar)\n')) return statement;
      return {bind(...values){
        const bound=statement.bind(...values);
        return {run:async()=>{
          moved=true;
          await base.prepare('UPDATE rooms SET created_at=? WHERE code=?').bind(now-24*60*60*1000,host.code).run();
          return bound.run();
        }};
      }};
    }
  };
  const result=await call(database,'join',{method:'POST',body:{code:host.code,name:'Késő vendég'}},now);
  assert.equal(moved,true,'A tesztnek a belépés ellenőrzése és írása közti állapotváltozást kell szimulálnia');
  assert.equal(result.httpStatus,409);
  assert.equal((await base.prepare('SELECT COUNT(*) AS n FROM players WHERE room_code=?').bind(host.code).first()).n,1);
});

test('Nyolc egyidejű játékos külön pontozódik és körváltásra konzisztens marad',async()=>{
  const database=db();
  const host=await call(database,'rooms',{method:'POST',body:{mode:'phones',name:'Házigazda'}},1000000);
  const players=await Promise.all(Array.from({length:7},(_,i)=>call(database,'join',{method:'POST',body:{code:host.code,name:`Vendég ${i+1}`}},1000000)));
  assert.ok(players.every(p=>p.httpStatus===200));
  const path='rooms/'+host.code;
  const h={token:host.token,hostToken:host.hostToken};
  const started=await call(database,path+'/start',{method:'POST',...h},1001000);
  const question=(await import('./questions.js')).QUESTIONS.find(q=>q.q===started.question.text);
  await Promise.all(players.map((p,i)=>call(database,path+'/answer',{method:'POST',token:p.token,body:{choice:i%2?question.correct:(question.correct+1)%4}},1002000+i)));
  const revealed=await call(database,path+'/reveal',{method:'POST',...h},1004000);
  assert.equal(revealed.players.length,8);
  assert.equal(revealed.countAnswered,7);
  assert.equal(revealed.players.filter(p=>p.score>0).length,3);
  const after=await call(database,path+'/next',{method:'POST',...h},1005000);
  assert.equal(after.round,1);
  assert.equal(after.players.filter(p=>p.score>0).length,3);
});

test('Késleltetett felfedés nem zárhatja le a következő kérdést', async () => {
  const database = db();
  const host = await call(database, 'rooms', {method:'POST',body:{mode:'phones',name:'Házigazda'}});
  const path = 'rooms/' + host.code;
  const auth = {token:host.token,hostToken:host.hostToken,method:'POST'};
  await call(database,path+'/start',auth,1001000);
  let intercepted = false;
  const racingDb = {
    ...database,
    prepare(sql) {
      const statement = database.prepare(sql);
      return {bind(...values) {
        const bound = statement.bind(...values);
        if (!sql.startsWith("UPDATE rooms SET status='reveal'")) return bound;
        return {...bound,run:async () => {
          intercepted = true;
          // Another host request revealed and advanced while this request
          // was between its SELECT and UPDATE.
          await database.prepare("UPDATE rooms SET round=1,status='question',round_started=? WHERE code=?")
            .bind(1003000,host.code).run();
          return bound.run();
        }};
      }};
    }
  };
  const stale = await call(racingDb,path+'/reveal',auth,1002000);
  assert.ok(intercepted);
  assert.equal(stale.httpStatus,409);
  const state = await call(database,path,{token:host.token},1004000);
  assert.equal(state.round,1);
  assert.equal(state.status,'question');
  assert.equal(state.question.correct,undefined);
  const reveal = await call(database,path+'/reveal',auth,1005000);
  assert.equal(reveal.httpStatus,200);
  assert.equal(reveal.status,'reveal');
});
