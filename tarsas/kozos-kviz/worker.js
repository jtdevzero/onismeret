import {timeLimitMs,timePoints} from './scoring.mjs';
import { QUESTIONS, PACKS, questionsForPack } from './questions.js';
import {bankQuestion,bankRound,bankCatalog} from './room-bank.mjs';
const DEFAULT_CATALOG={questions:QUESTIONS,packs:PACKS,questionsForPack};

const ORIGINS = new Set(['https://jtdevzero.github.io', 'http://localhost:3000', 'http://127.0.0.1:3000']);
const CLOCK = 25000;
const ROOM_LIFETIME = 24 * 60 * 60 * 1000;
const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
const fail = (message, status = 400) => json({ error: message }, status);
const token = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), n => n.toString(16).padStart(2, '0')).join('');
const code = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), n => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n % 32]).join('');
const normalize = name => String(name ?? '').trim().replace(/\s+/g, ' ').slice(0, 24);
const AVATARS = ['🦊','🐻','🐼','🐸','🐰','🦄','🐉','🧙','🧚','🦁','🐙','🐧'];
const avatar = value => AVATARS.includes(value) ? value : AVATARS[0];
const headerToken = req => (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');

export async function handle(request, env, now = Date.now(), catalog = DEFAULT_CATALOG) {
  const {questions:QUESTIONS,packs:PACKS,questionsForPack}=catalog;
  if (!env?.DB) return fail('Az adatbázis nincs beállítva.', 503);
  const u = new URL(request.url);
  const path = u.pathname.replace(/^\/api/, '').replace(/\/$/, '') || '/';
  const method = request.method;
  if (path === '/health' && method === 'GET') {
    try {
      await env.DB.prepare('SELECT 1 AS ok').bind().first();
      return json({ status: 'ok', storage: 'ready' });
    } catch { return fail('Az adatbázis nem érhető el.', 503); }
  }
  if(path==='/catalog'&&method==='GET')return json({apiVersion:2,...bankCatalog(),legacyPacks:PACKS.map((p,id)=>({id,title:p.title,adult:!!p.adult}))});
  if (!['GET', 'POST'].includes(method)) return fail('Nem támogatott kérés.', 405);
  if (method === 'POST' && Number(request.headers.get('content-length') || 0) > 4096)
    return fail('A kérés túl nagy.', 413);
  let payload = {};
  if (method === 'POST') {
    try {
      const raw = await request.text();
      if (raw.length > 4096) return fail('A kérés túl nagy.', 413);
      payload = JSON.parse(raw);
      if (!payload || Array.isArray(payload) || typeof payload !== 'object') return fail('Érvénytelen kérés.');
    } catch { return fail('Érvénytelen kérés.'); }
  }
  try {
    if(env.ENABLE_API_LIMITS){const limited=await limitRequest(request,env,now,path,method);if(limited)return limited;}
    if (path === '/rooms' && method === 'POST') {
      if (!['stage', 'phones'].includes(payload.mode)) return fail('Válassz játékmódot.');
      const name = normalize(payload.name);
      if (!name) return fail('Add meg a neved.');
      const hostToken = token(), playerToken = token(), playerId = token();
      const pack = Number.isInteger(payload.pack) && PACKS[payload.pack] ? payload.pack : 0;
      let order;try{order=payload.source==='bank'?bankRound(payload):questionsForPack(pack);}catch(error){return fail(error.message);}
      if(payload.source!=='bank'&&payload.timeLimit!==undefined){try{order={version:2,source:'legacy',scoring:'time1000',durationMs:timeLimitMs(payload.timeLimit),kind:PACKS[pack]?.adult?'poll':'quiz',refs:order,title:PACKS[pack].title};}catch(error){return fail(error.message);}}
      if(payload.source!=='bank'&&PACKS[pack]?.adult&&payload.adultConfirmed!==true)return fail('A 18+ módhoz önkéntes nagykorú részvétel szükséges.');
      for (let attempts = 0; attempts < 4; attempts++) {
        const roomCode = code();
        try {
          await env.DB.batch([
            env.DB.prepare('INSERT INTO rooms(code,host_token,mode,question_order,created_at,pack) VALUES(?,?,?,?,?,?)').bind(roomCode, hostToken, payload.mode, JSON.stringify(order), now, pack),
            env.DB.prepare('INSERT INTO players(id,room_code,name,token,joined_at,avatar) VALUES(?,?,?,?,?,?)').bind(playerId, roomCode, name, playerToken, now, avatar(payload.avatar))
          ]);
          return json({ code: roomCode, token: playerToken, hostToken });
        } catch (err) { if (!String(err).includes('UNIQUE')) throw err; }
      }
      return fail('Nem sikerült szobát létrehozni.', 503);
    }
    if (path === '/join' && method === 'POST') {
      const roomCode = String(payload.code || '').trim().toUpperCase();
      const name = normalize(payload.name);
      if (!/^[A-HJ-NP-Z2-9]{6}$/.test(roomCode) || !name) return fail('Hatkarakteres szobakód és név szükséges.');
      const room = await env.DB.prepare('SELECT status,created_at,pack,question_order FROM rooms WHERE code=?').bind(roomCode).first();
      if (!room) return fail('Nincs ilyen szoba.', 404);
      if (now - room.created_at >= ROOM_LIFETIME) return fail('Ez a szoba lejárt. Indítsatok újat!', 410);
      const spec=JSON.parse(room.question_order);
      if((spec.kind==='poll'||Array.isArray(spec)&&PACKS[room.pack]?.adult)&&payload.adultConfirmed!==true)return fail('A 18+ szobához minden játékos önkéntes nagykorú részvétele szükséges.');
      if (room.status !== 'lobby') return fail('A játék már elkezdődött.', 409);
      const count = await env.DB.prepare('SELECT COUNT(*) AS n FROM players WHERE room_code=?').bind(roomCode).first();
      if (count.n >= 24) return fail('A szoba megtelt.', 409);
      const existing = await env.DB.prepare('SELECT id FROM players WHERE room_code=? AND name=? COLLATE NOCASE').bind(roomCode, name).first();
      if (existing) return fail('Ez a név már foglalt ebben a szobában.', 409);
      const playerToken = token();
      // Recheck capacity and duplicate names inside the write itself: two joins may
      // have passed the optimistic checks above at the same time.
      const inserted = await env.DB.prepare(`INSERT INTO players(id,room_code,name,token,joined_at,avatar)
        SELECT ?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM rooms WHERE code=? AND status='lobby' AND created_at > ?)
        AND (SELECT COUNT(*) FROM players WHERE room_code=?) < 24
        AND NOT EXISTS (SELECT 1 FROM players WHERE room_code=? AND name=? COLLATE NOCASE)`)
        .bind(token(), roomCode, name, playerToken, now, avatar(payload.avatar), roomCode, now - ROOM_LIFETIME, roomCode, roomCode, name).run();
      if (inserted.meta?.changes === 0 || inserted.changes === 0) return fail('A szoba megtelt, a név foglalt, vagy a játék már elkezdődött.', 409);
      return json({ code: roomCode, token: playerToken });
    }
    const match = path.match(/^\/rooms\/([A-HJ-NP-Z2-9]{6})(?:\/(start|answer|reveal|next))?$/);
    if (!match) return fail('Ismeretlen végpont.', 404);
    const [, roomCode, action] = match;
    const room = await env.DB.prepare('SELECT * FROM rooms WHERE code=?').bind(roomCode).first();
    if (!room) return fail('A szoba nem található.', 404);
    if (now - room.created_at >= ROOM_LIFETIME) return fail('Ez a szoba lejárt. Indítsatok újat!', 410);
    const bearer = headerToken(request);
    const player = await env.DB.prepare('SELECT id,name FROM players WHERE room_code=? AND token=?').bind(roomCode, bearer).first();
    if (!player) return fail('Érvénytelen játékosazonosító.', 401);
    const host = request.headers.get('x-host-token') === room.host_token;
    const spec=JSON.parse(room.question_order),modern=!Array.isArray(spec)&&spec.version===2;
    const order=modern?spec.refs:spec;
    if(!Array.isArray(order)||!order.length)return fail('A szoba kérdéssorrendje sérült.',503);
    const resolve=ref=>typeof ref==='string'?bankQuestion(ref):QUESTIONS[ref];
    const q=resolve(order[Math.min(room.round,order.length-1)]);
    const isAdult=modern?spec.kind==='poll':!!PACKS[room.pack]?.adult;
    const isVote=!!q?.adult;
    const timed=modern&&spec.scoring==='time1000';
    const roundDuration=timed&&[15000,30000].includes(spec.durationMs)?spec.durationMs:CLOCK;
    const duration=modern&&isVote?0:roundDuration;
    const expired = room.status === 'question' && duration>0 && now >= room.round_started + duration;
    if (action) {
      if (method !== 'POST') return fail('A művelethez POST szükséges.', 405);
      if (action === 'answer') {
        if (room.status !== 'question' || expired) return fail('Ez a kör már lezárult.', 409);
        if((modern||env.REQUIRE_ROUND_MATCH||payload.round!==undefined)&&payload.round!==room.round)return fail('Ez már egy másik kérdés. Frissítsd a kört!',409);
        const choice=isVote&&payload.choice===null?-1:payload.choice;
        if (!Number.isInteger(choice) || choice < (isVote?-1:0) || choice >= q.a.length) return fail('Érvénytelen válasz.');
        // Validate the round again at insertion time, not only against the
        // earlier read. This closes a race with a host reveal/round transition.
        const inserted = await env.DB.prepare(`INSERT OR IGNORE INTO answers(room_code,player_id,round,choice,answered_at,round_started)
          SELECT ?,?,?,?,?,? WHERE EXISTS (
            SELECT 1 FROM rooms WHERE code=? AND status='question' AND round=?
            AND round_started=? AND (?=0 OR ? < round_started + ?))`)
          .bind(roomCode, player.id, room.round, choice, now, room.round_started,
            roomCode, room.round, room.round_started, duration, now, duration).run();
        if (inserted.meta?.changes === 0 || inserted.changes === 0) {
          // Duplicate replies intentionally stay idempotent; stale rounds fail.
          const current = await env.DB.prepare('SELECT status,round,round_started FROM rooms WHERE code=?').bind(roomCode).first();
          if (current.status !== 'question' || current.round !== room.round || current.round_started !== room.round_started || (duration>0&&now >= current.round_started + duration))
            return fail('Ez a kör már lezárult.', 409);
        }
      } else {
        if (!host) return fail('Csak a házigazda vezérelheti a játékot.', 403);
        if(action!=='start'&&(modern||env.REQUIRE_ROUND_MATCH||payload.round!==undefined)&&payload.round!==room.round)return fail('A kör közben megváltozott. Frissítsd a játékot!',409);
        if (action === 'start' && room.status === 'lobby') await env.DB.prepare("UPDATE rooms SET status='question',round_started=? WHERE code=? AND status='lobby'").bind(now, roomCode).run();
        else if (action === 'reveal' && room.status === 'question') {
          // A delayed reveal must never close a newer question that started
          // while this request was waiting for the database.
          const changed = await env.DB.prepare("UPDATE rooms SET status='reveal' WHERE code=? AND status='question' AND round=? AND round_started=?")
            .bind(roomCode, room.round, room.round_started).run();
          if (changed.meta?.changes === 0 || changed.changes === 0)
            return fail('A kör közben megváltozott. Frissítsd a játékot!', 409);
        }
        else if (action === 'next' && room.status === 'reveal') await env.DB.prepare("UPDATE rooms SET round=round+1,status=?,round_started=? WHERE code=? AND status='reveal' AND round=?").bind(room.round + 1 >= order.length ? 'finished' : 'question', now, roomCode, room.round).run();
        else return fail('Ez a művelet most nem végezhető el.', 409);
      }
    } else if (method !== 'GET') return fail('A művelet nem támogatott.', 405);
    const updated = await env.DB.prepare('SELECT status,round,round_started,mode FROM rooms WHERE code=?').bind(roomCode).first();
    const players = (await env.DB.prepare('SELECT id,name,avatar FROM players WHERE room_code=? ORDER BY joined_at,id').bind(roomCode).all()).results;
    const answers = (await env.DB.prepare('SELECT player_id,round,choice,answered_at,round_started FROM answers WHERE room_code=?').bind(roomCode).all()).results;
    const revealed = updated.status === 'reveal' || updated.status === 'finished';
    const leaderboard = players.map(p => {
      const score = answers.reduce((sum, a) => {
        if (a.player_id !== p.id || a.round>updated.round || (a.round === updated.round && !revealed)) return sum;
        const question = resolve(order[a.round]);
        if (!question||question.adult||a.choice !== question.correct) return sum;
        if(timed)return sum+timePoints(a.answered_at-a.round_started,roundDuration);
        const bonus = Math.max(0, Math.floor((CLOCK - Math.max(0, a.answered_at - a.round_started)) / 5000));
        return sum + 100 + Math.min(5, bonus) * 10;
      }, 0);
      return { name: p.name, avatar: p.avatar, score, id: p.id };
    }).sort((a,b) => b.score - a.score || a.name.localeCompare(b.name, 'hu'));
    const current = resolve(order[Math.min(updated.round, order.length - 1)]);
    const result = { code: roomCode, mode: updated.mode, status: updated.status, round: updated.round, total: order.length,
      durationMs:duration,maxPoints:timed?1000:150,scoring:timed?'time1000':'legacy',
      deadline: duration?updated.round_started + duration:0, serverTime: now, host, you: player.id,
      revision:updated.round*4+({lobby:0,question:1,reveal:2,finished:3}[updated.status]||0),vote:!!current.adult,adult:isAdult,
      pack: modern?spec.title:PACKS[room.pack]?.title || PACKS[0].title,
      players: leaderboard.map(({ name, avatar, score, id }) => ({ name, avatar, score, isYou: id === player.id })),
      answered: answers.some(a => a.player_id === player.id && a.round === updated.round),
      countAnswered: answers.filter(a => a.round === updated.round).length };
    if (updated.status !== 'lobby') result.question = { category: current.category, text: current.q, options: current.a, ...(current.image?{image:current.image}:{}),...(revealed&&!current.adult ? { correct: current.correct } : {}) };
    if(revealed&&current.adult){result.votes=current.a.map((_,i)=>answers.filter(a=>a.round===updated.round&&a.choice===i).length);result.passCount=answers.filter(a=>a.round===updated.round&&a.choice===-1).length;}
    return json(result);
  } catch (err) {
    console.error('quiz api failure',err?.name||'Error');
    return fail('Átmeneti szerverhiba.', 500);
  }
}

export function createQuizWorker(catalog=DEFAULT_CATALOG){return {
  async fetch(request, env) {
    const origin = request.headers.get('origin');
    if (origin && !ORIGINS.has(origin) && origin !== new URL(request.url).origin) return fail('Nem engedélyezett eredet.', 403);
    const headers = { 'access-control-allow-origin': origin || new URL(request.url).origin, 'vary': 'Origin', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'Authorization, Content-Type, X-Host-Token' };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    const response = await handle(request,{...env,REQUIRE_ROUND_MATCH:env.REQUIRE_ROUND_MATCH??true,ENABLE_API_LIMITS:env.ENABLE_API_LIMITS??true},Date.now(),catalog);
    const output = new Response(response.body, response);
    for (const [k,v] of Object.entries(headers)) output.headers.set(k,v);
    return output;
  }
};}
export default createQuizWorker();

async function limitRequest(request,env,now,path,method){
 const kind=path==='/rooms'&&method==='POST'?'create':path==='/join'&&method==='POST'?'join':'traffic';
 const max=kind==='create'?30:kind==='join'?240:3000,start=Math.floor(now/60000)*60000;
 const ip=request.headers.get('cf-connecting-ip')||'unattributed';
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip))),n=>n.toString(16).padStart(2,'0')).join('');
 const row=await env.DB.prepare('INSERT INTO quiz_api_limits(bucket,hits,expires_at) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 RETURNING hits').bind(kind+':'+start+':'+hash,start+60000).first();
 if(row.hits>max)return json({error:'Túl sok kérés. Rövidesen próbáld újra.',retryAfter:Math.ceil((start+60000-now)/1000)},429,{'retry-after':String(Math.ceil((start+60000-now)/1000))});
 if(kind==='create')await env.DB.prepare('DELETE FROM quiz_api_limits WHERE bucket IN (SELECT bucket FROM quiz_api_limits WHERE expires_at<? LIMIT 50)').bind(now-300000).run();
 return null;
}
