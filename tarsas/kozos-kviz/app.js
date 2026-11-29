const APP = document.getElementById('app');
const configuredOrigin = document.querySelector('meta[name="quiz-api-origin"]')?.content;
const ORIGIN = configuredOrigin || location.origin;
const API = new URL('/api/', ORIGIN);
// GitHub Pages is static hosting. The D1-backed room API requires a separate
// deployment; never present a sign-in-gated external Site as a working backend.
const ROOM_SERVER_READY = !!configuredOrigin || !location.hostname.endsWith('.github.io');
const serverNotice = ROOM_SERVER_READY ? '' : '<p class="server-warning" role="status">A többtelefonos kvíz saját felülete elérhető, de a szobaszerver ezen a címen még nincs beállítva. Szobát létrehozni és csatlakozni csak a backend telepítése után lehet.</p>';
const STORAGE = 'tarsas-multiquiz-session-v1';
const AVATARS = ['🦊','🐻','🐼','🐸','🐰','🦄','🐉','🧙','🧚','🦁','🐙','🐧'];
const AVATAR_NAMES = ['Róka','Medve','Panda','Béka','Nyuszi','Unikornis','Sárkány','Varázsló','Tündér','Oroszlán','Polip','Pingvin'];
const ATLAS_ORDER = ['🦊','🐼','🐻','🐰','🐧','🐸','🦄','🐉','🧙','🧚','🦁','🐙'];
const avatarArt = value => {
  const i = ATLAS_ORDER.indexOf(value);
  return i<0 ? `<span aria-hidden="true">${esc(value)}</span>` : `<span class="quiz-avatar" style="--avatar-x:${(i%4)*100/3}%;--avatar-y:${Math.floor(i/4)*50}%" aria-hidden="true"></span>`;
};
const TOPICS = ['⚡ Vegyes villámkvíz','🦊 Állatvilág','🌍 Világjáró','🔬 Tudomány','🏆 Sport','🍕 Gasztro','🐉 Mesés világ','🧩 Logika','🎉 Családi kör','👑 Bajnokok próbája'];
let session = null, state = null, timer = null, selected = null, busy = false, error = '', serverClockOffset = 0;
let offline = !navigator.onLine;
let consecutiveFailures = 0, polling = false, nextPollAt = 0;
const connection = document.getElementById('connection');
function setConnection(message = '') {
  connection.hidden = !message;
  connection.textContent = message;
}
function syncNetwork() {
  offline = !navigator.onLine;
  setConnection(offline ? 'Nincs internetkapcsolat. A szoba megmarad, visszacsatlakozunk, amint újra online leszel.' : '');
  if (!offline && session) poll();
}
window.addEventListener('online', syncNetwork);
window.addEventListener('offline', syncNetwork);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const save = () => session ? localStorage.setItem(STORAGE, JSON.stringify(session)) : localStorage.removeItem(STORAGE);
const urlCode = new URL(location.href).searchParams.get('room');
try { session = JSON.parse(localStorage.getItem(STORAGE)); } catch { session = null; }
if (session && (!/^[A-HJ-NP-Z2-9]{6}$/.test(session.code || '') || !/^[0-9a-f]{48}$/.test(session.token || ''))) session = null;
if (urlCode && session?.code !== urlCode.toUpperCase()) session = null;
function setError(message) { error = message; const node = document.getElementById('error'); if (node) node.textContent = message; }
async function request(path, method = 'GET', payload = null) {
  if (!ROOM_SERVER_READY) throw new Error('A Társasest kvízszobák szervere még nincs telepítve erre a címre.');
  const controller = new AbortController(); const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetch(new URL(path.replace(/^\//, ''), API), { method, signal: controller.signal, headers: { ...(method === 'POST' ? { 'content-type': 'application/json' } : {}), ...(session?.token ? { authorization: `Bearer ${session.token}` } : {}), ...(session?.hostToken ? { 'x-host-token': session.hostToken } : {}) }, ...(method === 'POST' ? { body: JSON.stringify(payload || {}) } : {}), cache:'no-store' });
    const data = await response.json(); if (!response.ok) { const err=new Error(data.error || 'A kapcsolat megszakadt.'); err.status=response.status; throw err; }
    return data;
  } finally { clearTimeout(timeout); }
}
const view = html => {
  APP.innerHTML = html;
  const form = document.getElementById('join') || document.getElementById('create');
  if (form) {
    const fields = document.createElement('div');
    fields.innerHTML = `<label for="avatar">Saját mesés vagy állatos avatárod</label><select id="avatar" name="avatar">${AVATARS.map((a,i)=>`<option value="${a}">${a} ${AVATAR_NAMES[i]}</option>`).join('')}</select>${form.id==='create'?`<label for="pack">100 választható kvízforduló</label><select id="pack" name="pack">${TOPICS.map((topic,t)=>Array.from({length:10},(_,n)=>`<option value="${t*10+n}">${topic} · ${n+1}. kör</option>`).join('')).join('')}</select>`:''}`;
    form.querySelector('button').before(fields);
  }
  const errorNode = document.getElementById('error'); if (errorNode) errorNode.textContent = error;
};
const leaderboard = () => `<table class="scoreboard" aria-label="Közös ranglista"><tbody>${state.players.map((p,i) => `<tr class="${p.isYou?'mine':''}"><td><span class="score-name">${state.players.findIndex(q=>q.score===p.score)+1}. ${avatarArt(p.avatar)} <span>${esc(p.name)} ${p.isYou?'(te)':''}</span></span></td><td>${p.score} pont</td></tr>`).join('')}</tbody></table>`;
function home() {
 document.body.dataset.phase='home';
 view(`<section class="arena-hero"><div class="hero-copy"><p class="eyebrow">TÁRSASEST · KVÍZARÉNA</p><h1>Na, ki tudja<br><em>jobban?</em></h1><p class="lead">Nagy megfejtések. Merész tippek.<br>Együtt a legjobb játszani.</p><div class="btn-row"><a class="btn primary" href="helyi.html" aria-label="Helyi kvíz indítása">Induljon a kvíz</a><a class="btn hero-secondary" href="#join-room">Van szobakódom</a></div><div class="hero-facts"><span>5000 kérdés és kártya</span><span>1–12 fő helyben</span><span>Kvíz · kép · szavazás</span></div></div><div class="arena-art" aria-hidden="true"><span class="art-star">✦</span><div class="art-question">?</div><div class="art-tiles"><span>▲</span><span>◆</span><span>●</span><span>■</span></div><span class="art-ticket">+100</span></div></section><div class="mode-heading"><h2>Mi legyen a mai témátok?</h2><a href="helyi.html?mode=picture">Képes: ki kicsoda?</a></div><section class="topic-deck" aria-label="Kvíztémák">${[['Filmek','Mozis nagyágyúk','Filmek',0],['Zene','Csak még egy sláger','Zene',1],['Tudomány','Aha-pillanatok','Biológia',2],['Világjáró','Fejben körbeutazunk','Földrajz',3],['Retró','Emlékszel még?','Retró és popkultúra',4],['Beszélgetős · 18+','Most a társaság dönt','',5]].map(([title,line,category,index])=>`<a class="topic-card" href="helyi.html?category=${encodeURIComponent(category)}${index===5?'&mode=poll':''}"><span class="topic-art art-${index}" aria-hidden="true"></span><span class="topic-copy"><strong>${title}</strong><small>${line}</small></span></a>`).join('')}</section><div class="mode-heading"><h2>Hogyan játszotok?</h2><a href="kerdesek.html">Kérdésbank böngészése</a></div><div class="play-modes"><a class="play-mode local-mode" href="helyi.html"><span class="mode-number">01</span><div><span class="mode-status">MOST JÁTSZHATÓ</span><h3>Egy telefon, az egész társaság</h3><p>Adjátok körbe! Tudáskvíz vagy külön 18+ szavazás, mentett állapottal.</p></div><span class="mode-symbol" aria-hidden="true">♧</span></a><button class="play-mode" data-action="mode" data-mode="stage"><span class="mode-number">02</span><div><span class="mode-status">ONLINE · SZOBASZERVER KELL</span><h3>Közös képernyő</h3><p>A kérdés a tévén. A válasz a telefonodon.</p></div><span class="mode-symbol" aria-hidden="true">▣</span></button><button class="play-mode" data-action="mode" data-mode="phones"><span class="mode-number">03</span><div><span class="mode-status">ONLINE · SZOBASZERVER KELL</span><h3>Mindenki a sajátján</h3><p>Kérdés és válasz egyenesen a mobilodra.</p></div><span class="mode-symbol" aria-hidden="true">▯</span></button></div>${serverNotice}<details class="panel join-panel" id="join-room" ${urlCode?'open':''}><summary>Csatlakozás szobakóddal</summary><form id="join"><label for="joinname">Játékosnév</label><input id="joinname" name="name" maxlength="24" required autocomplete="nickname" placeholder="Például: Anna"><label for="joincode">Szobakód</label><input id="joincode" name="code" maxlength="6" pattern="[A-HJ-NP-Z2-9]{6}" title="6 karakter, 0, 1, I és O nélkül" required autocapitalize="characters" spellcheck="false" value="${esc(urlCode?.toUpperCase().slice(0,6)||'')}" placeholder="ABC234"><button class="btn primary block" ${ROOM_SERVER_READY?'':'disabled'}>Csatlakozás</button></form><p id="error" class="error" role="alert"></p></details>`);
}

function setup(mode) {
  document.body.dataset.phase='setup';
  view(`<section class="panel"><button class="back" data-action="home">← Vissza</button><p class="eyebrow">${mode==='stage'?'KÖZÖS KÉPERNYŐ':'MINDENKI TELEFONON'}</p><h2>Induljon a játék!</h2><p>Te leszel a házigazda. A szobakóddal legfeljebb 24-en csatlakozhattok.</p>${serverNotice}<form id="create" data-mode="${mode}"><label for="hostname">A neved</label><input id="hostname" name="name" maxlength="24" required autocomplete="nickname" placeholder="Például: Dani"><button class="btn primary block" ${ROOM_SERVER_READY?'':'disabled'}>Szoba létrehozása</button></form><p id="error" class="error" role="alert"></p></section>`);
}
function game() {
  if (!state) return;
  document.body.dataset.phase=state.status;
  const host = !!state.host;
  const shareUrl = new URL(location.href); shareUrl.searchParams.set('room',state.code);
  const head = `<div class="headrow"><div><p class="eyebrow">${state.mode==='stage'?'KÖZÖS KÉPERNYŐ':'TELEFONOS KVÍZ'} · ${esc(state.code)}</p><strong>${state.status==='lobby'?'Várakozószoba':`Kérdés ${Math.min(state.round+1,state.total)} / ${state.total}`}</strong></div><div class="btn-row"><button class="btn ghost" data-action="copy">Meghívó megosztása</button><button class="btn ghost" data-action="leave">Kilépés</button></div></div>`;
  if (state.status === 'lobby') {
    view(`<div class="panel wide">${head}<h2>Gyűlik a csapat!</h2><p>Nyissátok meg a Társasest közös kvízét minden telefonon, és adjátok meg ezt a kódot:</p><div class="code">${esc(state.code)}</div><div class="roster">${state.players.map(p => `<span class="pill">${avatarArt(p.avatar)} ${esc(p.name)}</span>`).join('')}</div><p class="muted">${state.players.length} játékos · 8 kérdés · 25 másodperc kérdésenként</p>${host?'<button class="btn primary block" data-action="start">Játék indítása</button>':'<div class="state">A házigazda indítja a játékot.</div>'}<p id="error" class="error" role="alert"></p></div>`); return;
  }
  if (state.status === 'finished') {
    const leaders=state.players.filter(p=>p.score===state.players[0]?.score);
    view(`<div class="panel wide">${head}<p class="eyebrow">VÉGEREDMÉNY</p><h1>Ez aztán menet volt!</h1><div class="winner" role="status"><span aria-hidden="true">🏆</span><strong>${leaders.length>1?'Holtverseny!':'A győztes:'}</strong><div class="winner-names">${leaders.map(p=>`${avatarArt(p.avatar)} <span>${esc(p.name)}</span>`).join(' · ')}</div><small>${leaders[0]?.score||0} pont</small></div><p>A közös ranglista minden résztvevőnél azonos.</p>${leaderboard()}<button class="btn primary block" data-action="leave">Új játék</button></div>`); return;
  }
  const showAnswers = state.mode === 'phones' || !host;
  const revealed = state.status === 'reveal';
  const options = state.question.options.map((answer,i) => `<button class="option ${revealed && i===state.question.correct?'correct':''} ${revealed&&selected===i&&i!==state.question.correct?'wrong':''} ${selected===i?'selected':''}" data-action="answer" data-choice="${i}" ${state.answered||revealed?'disabled':''}><b><span aria-hidden="true">${['▲','◆','●','■'][i]}</span> ${'ABCD'[i]}</b><span>${esc(answer)}</span></button>`).join('');
  const content = `<div class="question-meta"><p class="eyebrow">${esc(state.question.category)}</p><span class="timer" id="countdown" role="timer" aria-label="Hátralévő idő"></span></div><progress class="round-progress" max="${state.total}" value="${Math.min(state.round+1,state.total)}" aria-label="Kvíz előrehaladása"></progress><h2 class="question">${esc(state.question.text)}</h2>${showAnswers?`<div class="answers">${options}</div>`:`<div class="stage-hint">A válaszlehetőségek a játékosok telefonján jelennek meg.</div>`}${state.answered&&!revealed?'<p class="state">Válasz rögzítve. Várd a következő kört!</p>':''}${revealed?`<div class="state">Helyes válasz: <strong>${esc(state.question.options[state.question.correct])}</strong></div>`:''}<div class="headrow" style="margin-top:18px"><span>${state.countAnswered} / ${state.players.length} válasz érkezett</span></div>${host ? `<button class="btn primary block" data-action="${revealed?'next':'reveal'}">${revealed ? state.round + 1 >= state.total ? 'Végeredmény' : 'Következő kérdés' : 'Válaszok felfedése'}</button>` : ''}<p id="error" class="error" role="alert"></p>`;
  view(`${head}<div class="two-columns"><section class="panel wide">${content}</section><aside class="panel"><h3>Élő ranglista</h3>${leaderboard()}</aside></div>`);
  countdown();
}
function countdown() {const target=document.getElementById('countdown');if(!target||!state)return;const ms=state.deadline-(Date.now()+serverClockOffset),left=Math.max(0,Math.ceil(ms/1000));target.hidden=state.status==='reveal';if(target.textContent!==String(left)){target.textContent=left;target.style.setProperty('--time',left/25);target.classList.toggle('urgent',left<=5);target.setAttribute('aria-label','Hátralévő idő: '+left+' másodperc');}if(ms<=0&&state.status==='question'){for(const btn of APP.querySelectorAll('[data-action="answer"]'))btn.disabled=true;}}

function render() { session ? game() : home(); }
async function poll() {
  if (!session || busy || offline || polling) return;
  polling=true;
  try { const next = await request(`rooms/${session.code}`); serverClockOffset = next.serverTime - Date.now(); const changed=JSON.stringify({...next,serverTime:0})!==JSON.stringify({...state,serverTime:0}); state=next;if(changed)render();else countdown(); setError(''); setConnection(''); consecutiveFailures=0;nextPollAt=0; }
  catch(err){
    if([401,404,410].includes(err.status)){session=null;state=null;selected=null;save();history.replaceState(null,'',location.pathname);error=err.message;home();setConnection('');return;}
    consecutiveFailures++;nextPollAt=Date.now()+Math.min(10000,1800*consecutiveFailures);setConnection('A szobaszerver nem válaszol. Automatikusan újrapróbálkozunk.');setError(err.name==='AbortError'?'A szerver nem válaszol. Újrapróbálkozunk.':err.message);
  }
  finally {polling=false;}
}
async function mutate(action, payload) {
  if (!session || busy) return;
  busy=true; setError('');
  try { state = await request(`rooms/${session.code}/${action}`,'POST',payload); serverClockOffset = state.serverTime - Date.now(); if(action==='next') selected=null; render(); }
  catch(err){ setError(err.message); }
  finally { busy=false; }
}
APP.addEventListener('click', async event => {
  const btn=event.target.closest('[data-action]'); if(!btn)return;
  const action=btn.dataset.action;
  if(action==='mode')setup(btn.dataset.mode);
  if(action==='home')home();
  if(action==='leave'){session=null;state=null;selected=null;save();history.replaceState(null,'',location.pathname);home();}
  if(action==='copy'){const share=new URL(location.href);share.searchParams.set('room',state.code);try{if(navigator.share){await navigator.share({title:'Társasest kvíz',text:`Csatlakozz a ${state.code} szobához!`,url:share.href});}else{await navigator.clipboard.writeText(share.href);btn.textContent='Link másolva!';}}catch(err){if(err.name!=='AbortError')setError('A megosztás nem sikerült. A szobakód: '+state.code);}}
  if(['start','reveal','next'].includes(action))mutate(action);
  if(action==='answer'&&!state?.answered&&state?.status==='question'){ selected=Number(btn.dataset.choice);await mutate('answer',{choice:selected}); }
});
APP.addEventListener('submit',async event=>{
  const form=event.target;if(!['join','create'].includes(form.id))return;event.preventDefault();if(busy)return;
  busy=true;const submit=form.querySelector('button[type=submit],button:not([type])');if(submit)submit.disabled=true;setError('');
  try{const data=new FormData(form);const creating=form.id==='create';const result=await request(creating?'rooms':'join','POST',{name:data.get('name'),avatar:data.get('avatar'),...(creating?{mode:form.dataset.mode,pack:Number(data.get('pack'))}:{code:String(data.get('code')).toUpperCase()})});session=result;save();history.replaceState(null,'',`?room=${result.code}`);state=await request(`rooms/${result.code}`);serverClockOffset=state.serverTime-Date.now();selected=null;render();}
  catch(err){setError(err.message);}
  finally{busy=false;if(submit)submit.disabled=false;}
});
APP.addEventListener('input',event=>{
  if(event.target?.id==='joincode') event.target.value=event.target.value.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g,'').slice(0,6);
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden && session)poll();});
syncNetwork();
if(session)poll();else home();
timer=setInterval(()=>{if(session && !document.hidden && Date.now()>=nextPollAt)poll();},1800);
setInterval(countdown,250);

document.addEventListener('click',event=>{if(event.target.closest('a[href="#join-room"]')){document.getElementById('join-room').open=true;document.getElementById('joincode').focus();}});

document.addEventListener('keydown',event=>{if(event.repeat||event.ctrlKey||event.altKey||event.metaKey||/INPUT|SELECT|TEXTAREA/.test(event.target.tagName)||state?.status!=='question')return;const i='abcd'.indexOf(event.key.toLowerCase());const choice=i>=0?i:'1234'.indexOf(event.key);if(choice>=0){const button=APP.querySelector(`[data-action="answer"][data-choice="${choice}"]:not(:disabled)`);if(button){event.preventDefault();button.click();}}});
