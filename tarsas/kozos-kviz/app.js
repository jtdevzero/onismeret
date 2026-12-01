const APP = document.getElementById('app');
document.body.classList.add('room-quiz');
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
let roomCatalog=null;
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
    let data;try{data=await response.json();}catch{throw new Error('A szobaszerver nem adott használható választ. Lehet, hogy belépés szükséges.');} if (!response.ok) { const err=new Error(data.error || 'A kapcsolat megszakadt.'); err.status=response.status; throw err; }
    return data;
  } catch(err) {if(err.name==='TypeError')throw new Error('Nem sikerült kapcsolódni a szobaszerverhez. Ellenőrizd az internetkapcsolatot.');throw err;} finally { clearTimeout(timeout); }
}
const view = html => {
  APP.innerHTML = html;
  const form = document.getElementById('join') || document.getElementById('create');
  if (form) {
    const fields = document.createElement('div');
    fields.innerHTML = `<label for="avatar">Saját mesés vagy állatos avatárod</label><select id="avatar" name="avatar">${AVATARS.map((a,i)=>`<option value="${a}">${a} ${AVATAR_NAMES[i]}</option>`).join('')}</select>${form.id==='create'?`<label for="room-kind">Játéktípus</label><select id="room-kind" name="kind"><option value="quiz">Tudáskvíz</option><option value="picture">Képes: ki kicsoda?</option><option value="poll">Szavazás · 18+</option></select><div class="field-grid"><div><label for="room-category">Kategória</label><select id="room-category" name="category"><option value="">Vegyes</option>${(roomCatalog?.categories||[]).map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('')}</select></div><div><label for="room-difficulty">Nehézség</label><select id="room-difficulty" name="difficulty"><option value="">Vegyes</option><option value="1">Könnyű</option><option value="2">Közepes</option><option value="3">Nehéz</option></select></div></div><label for="room-time">Válaszidő</label><select id="room-time" name="timeLimit"><option value="15">Pörgős · 15 másodperc</option><option value="30" selected>Ráérősebb · 30 másodperc</option></select><p class="small">Legfeljebb 1000 pont: minél gyorsabb a helyes válasz, annál több jár.</p><details><summary>Korábbi tematikus csomagok</summary><label for="pack">Csomag</label><select id="pack" name="pack"><option value="">Az új kérdésbankból sorsolunk</option>${(roomCatalog?.legacyPacks||[]).map(p=>`<option value="${p.id}" data-adult="${p.adult}">${esc(p.title)}</option>`).join('')}</select></details><div id="room-consent" class="adult-settings" hidden><label class="consent"><input type="checkbox" name="adultConfirmed"> Elmúltam 18 éves, és önként választom a szavazást.</label></div>`:'<label class="consent"><input type="checkbox" name="adultConfirmed"> 18+ szobánál nagykorúként, önként veszek részt.</label>'}`;
    form.querySelector('button').before(fields);
  }
  const errorNode = document.getElementById('error'); if (errorNode) errorNode.textContent = error;
};
const leaderboard = () => `<table class="scoreboard" aria-label="Közös ranglista"><tbody>${state.players.map((p,i) => `<tr class="${p.isYou?'mine':''}"><td><span class="score-name">${state.players.findIndex(q=>q.score===p.score)+1}. ${avatarArt(p.avatar)} <span>${esc(p.name)} ${p.isYou?'(te)':''}</span></span></td><td>${p.score} pont</td></tr>`).join('')}</tbody></table>`;
function home() {
 document.body.dataset.phase='home';
 view(`<section class="arena-hero"><div class="hero-copy"><p class="eyebrow">TÁRSASEST · KVÍZARÉNA</p><h1>Na, ki tudja<br><em>jobban?</em></h1><p class="lead">Nagy megfejtések. Merész tippek.<br>Együtt a legjobb játszani.</p><div class="btn-row"><a class="btn primary" href="helyi.html?v=73" aria-label="Helyi kvíz indítása">Induljon a kvíz</a><a class="btn hero-secondary" href="#join-room">Van szobakódom</a></div><div class="hero-facts"><span>5000 kérdés és kártya</span><span>1–12 fő helyben</span><span>Kvíz · kép · szavazás</span></div></div><div class="arena-art" aria-hidden="true"><span class="art-star">✦</span><div class="art-question">?</div><div class="art-tiles"><span>▲</span><span>◆</span><span>●</span><span>■</span></div><span class="art-ticket">+100</span></div></section><div class="mode-heading"><h2>Mi legyen a mai témátok?</h2><a href="helyi.html?v=73&mode=picture">Képes: ki kicsoda?</a></div><section class="topic-deck" aria-label="Kvíztémák">${[['Filmek','Mozis nagyágyúk','Filmek',0],['Zene','Csak még egy sláger','Zene',1],['Tudomány','Aha-pillanatok','Biológia',2],['Világjáró','Fejben körbeutazunk','Földrajz',3],['Retró','Emlékszel még?','Retró és popkultúra',4],['Beszélgetős · 18+','Most a társaság dönt','',5]].map(([title,line,category,index])=>`<a class="topic-card" href="helyi.html?v=73&category=${encodeURIComponent(category)}${index===5?'&mode=poll':''}"><span class="topic-art art-${index}" aria-hidden="true"></span><span class="topic-copy"><strong>${title}</strong><small>${line}</small></span></a>`).join('')}</section><div class="mode-heading"><h2>Hogyan játszotok?</h2><a href="kerdesek.html?v=73">Kérdésbank böngészése</a></div><div class="play-modes"><a class="play-mode local-mode" href="helyi.html?v=73"><span class="mode-number">01</span><div><span class="mode-status">MOST JÁTSZHATÓ</span><h3>Egy telefon, az egész társaság</h3><p>Adjátok körbe! Tudáskvíz vagy külön 18+ szavazás, mentett állapottal.</p></div><span class="mode-symbol" aria-hidden="true">♧</span></a><button class="play-mode" data-action="mode" data-mode="stage"><span class="mode-number">02</span><div><span class="mode-status">${ROOM_SERVER_READY?'ONLINE · SZOBÁVAL':'ONLINE · SZOBASZERVER KELL'}</span><h3>Közös képernyő</h3><p>A kérdés a tévén. A válasz a telefonodon.</p></div><span class="mode-symbol" aria-hidden="true">▣</span></button><button class="play-mode" data-action="mode" data-mode="phones"><span class="mode-number">03</span><div><span class="mode-status">${ROOM_SERVER_READY?'ONLINE · SZOBÁVAL':'ONLINE · SZOBASZERVER KELL'}</span><h3>Mindenki a sajátján</h3><p>Kérdés és válasz egyenesen a mobilodra.</p></div><span class="mode-symbol" aria-hidden="true">▯</span></button></div>${serverNotice}<details class="panel join-panel" id="join-room" ${urlCode?'open':''}><summary>Csatlakozás szobakóddal</summary><form id="join"><label for="joinname">Játékosnév</label><input id="joinname" name="name" maxlength="24" required autocomplete="nickname" placeholder="Például: Anna"><label for="joincode">Szobakód</label><input id="joincode" name="code" maxlength="6" pattern="[A-HJ-NP-Z2-9]{6}" title="6 karakter, 0, 1, I és O nélkül" required autocapitalize="characters" spellcheck="false" value="${esc(urlCode?.toUpperCase().slice(0,6)||'')}" placeholder="ABC234"><button class="btn primary block" ${ROOM_SERVER_READY?'':'disabled'}>Csatlakozás</button></form><p id="error" class="error" role="alert"></p></details>`);
}

async function setup(mode) {
  if(ROOM_SERVER_READY&&!roomCatalog){view('<section class="panel" role="status">Kérdéskategóriák betöltése…</section>');try{roomCatalog=await request('catalog');}catch(e){view(`<section class="panel"><h2>A szobaszerver most nem érhető el</h2><p>${esc(e.message)}</p><button class="btn" data-action="home">Vissza</button></section>`);return;}}
  document.body.dataset.phase='setup';
  view(`<section class="panel"><button class="back" data-action="home">← Vissza</button><p class="eyebrow">${mode==='stage'?'KÖZÖS KÉPERNYŐ':'MINDENKI TELEFONON'}</p><h2>Induljon a játék!</h2><p>Te leszel a házigazda. A szobakóddal legfeljebb 24-en csatlakozhattok.</p>${serverNotice}<form id="create" data-mode="${mode}"><label for="hostname">A neved</label><input id="hostname" name="name" maxlength="24" required autocomplete="nickname" placeholder="Például: Dani"><button class="btn primary block" ${ROOM_SERVER_READY?'':'disabled'}>Szoba létrehozása</button></form><p id="error" class="error" role="alert"></p></section>`);
}
function game() {
  if (!state) return;
  document.body.dataset.phase=state.status;
  const host = !!state.host;
  const stageDisplay=state.mode==='stage'&&host;
  document.body.classList.toggle('stage-display',stageDisplay);
  const shareUrl = new URL(location.href); shareUrl.searchParams.set('room',state.code);
  const head = `<div class="headrow"><div><p class="eyebrow">${state.mode==='stage'?'KÖZÖS KÉPERNYŐ':'TELEFONOS KVÍZ'} · ${esc(state.code)}</p><strong>${state.status==='lobby'?'Várakozószoba':`Kérdés ${Math.min(state.round+1,state.total)} / ${state.total}`}</strong></div><div class="btn-row"><button class="btn ghost" data-action="copy">Meghívó megosztása</button>${state.status!=='lobby'&&state.status!=='finished'?`<details class="room-scores"><summary>Ranglista</summary>${leaderboard()}</details>`:''}<button class="btn ghost" data-action="leave" aria-label="Kilépés">Kilépés</button></div></div>`;
  if (state.status === 'lobby') {
    view(`<div class="panel wide">${head}<h2>Gyűlik a csapat!</h2><p>Nyissátok meg a Társasest közös kvízét minden telefonon, és adjátok meg ezt a kódot:</p><div class="code">${esc(state.code)}</div><div class="roster">${state.players.map(p => `<span class="pill">${avatarArt(p.avatar)} ${esc(p.name)}</span>`).join('')}</div><p class="muted">${state.players.length} játékos · 8 ${state.vote?'szavazás · nincs időkorlát':`kérdés · ${Math.round((state.durationMs||25000)/1000)} másodperc kérdésenként`}</p>${state.scoring==='legacy'?'<p class="muted">Korábban indított parti · a korábbi pontozással.</p>':''}${state.adult?'<p class="adult-settings">18+ szavazás · önkéntes részvétel, bármikor passzolhatsz.</p>':''}${host?'<button class="btn primary block" data-action="start">Játék indítása</button>':'<div class="state">A házigazda indítja a játékot.</div>'}<p id="error" class="error" role="alert"></p></div>`); return;
  }
  if (state.status === 'finished') {
    if(state.vote){view(`<section class="panel wide">${head}<h1>A társaság döntött!</h1><p>A szavazás lezárult. Itt nincs helyes válasz vagy pontverseny.</p><button class="btn primary" data-action="leave">Másik játék</button></section>`);return;}
    const leaders=state.players.filter(p=>p.score===state.players[0]?.score);
    view(`<div class="panel wide">${head}<p class="eyebrow">VÉGEREDMÉNY</p><h1>Ez aztán menet volt!</h1><div class="winner" role="status"><span aria-hidden="true">🏆</span><strong>${leaders.length>1?'Holtverseny!':'A győztes:'}</strong><div class="winner-names">${leaders.map(p=>`${avatarArt(p.avatar)} <span>${esc(p.name)}</span>`).join(' · ')}</div><small>${leaders[0]?.score||0} pont</small></div><p>A közös ranglista minden résztvevőnél azonos.</p>${leaderboard()}<button class="btn primary block" data-action="leave">Új játék</button></div>`); return;
  }
  const showAnswers = state.mode === 'phones' || !host;
  const isVote=!!state.vote;
  const revealed = state.status === 'reveal';
  const options = state.question.options.map((answer,i) => `<button class="option ${revealed && i===state.question.correct?'correct':''} ${revealed&&selected===i&&i!==state.question.correct?'wrong':''} ${selected===i?'selected':''}" data-action="answer" data-choice="${i}" ${state.answered||revealed?'disabled':''}><b>${'ABCD'[i]}</b><span>${esc(answer)}</span></button>`).join('');
  const stageCards=state.question.options.map((answer,i)=>`<div class="option stage-answer ${revealed&&i===state.question.correct&&!isVote?'correct':''}" role="listitem"><b>${'ABCD'[i]}</b><span>${esc(answer)}</span>${revealed&&i===state.question.correct&&!isVote?'<small class="correct-label">✓ Helyes válasz</small>':''}</div>`).join('');
  const answerArea=stageDisplay&&(!revealed||!isVote)?`<div class="answers stage-answers" role="list" aria-label="Válaszlehetőségek a közös képernyőn">${stageCards}</div>`:showAnswers&&!revealed&&!state.answered?`<div class="answers">${options}</div>`:`<div class="stage-hint">${state.answered?'Válasz elküldve. Várjuk a társaságot!':revealed?'A kör lezárult.':'A válaszok a telefonokon érkeznek.'}</div>`;
  const content = `<div class="question-meta"><p class="eyebrow">${esc(state.question.category)}</p><span class="timer" id="countdown" role="timer" aria-label="Hátralévő idő"></span></div><progress class="round-progress" max="${state.total}" value="${Math.min(state.round+1,state.total)}" aria-label="Kvíz előrehaladása"></progress><h2 class="question">${state.mode==='stage'&&!host?'Válassz a közös képernyő alapján!':esc(state.question.text)}</h2>${state.question.image?`<figure class="picture-question"><img src="${esc(state.question.image)}" alt="Azonosítandó személy portréja" width="480" height="600"></figure>`:''}${answerArea}${state.answered&&!revealed?'<p class="state">Válasz rögzítve. Várd a következő kört!</p>':''}${isVote&&!revealed&&!state.answered&&showAnswers?'<button class="btn ghost" data-action="pass">Passzolok</button>':''}${revealed?(isVote?`<div class="state" role="status"><h3>Névtelen szavazatok</h3><ul>${state.question.options.map((a,i)=>`<li>${esc(a)}: ${state.votes?.[i]||0}</li>`).join('')}</ul><p>Passz: ${state.passCount||0}</p></div>`:stageDisplay?'':`<div class="state">Helyes válasz: <strong>${esc(state.question.options[state.question.correct])}</strong></div>`):''}<div class="headrow" style="margin-top:18px"><span>${state.countAnswered} / ${state.players.length} válasz érkezett</span></div>${host ? `<button class="btn primary block" data-action="${revealed?'next':'reveal'}">${revealed ? state.round + 1 >= state.total ? 'Végeredmény' : 'Következő kérdés' : 'Válaszok felfedése'}</button>` : ''}<p id="error" class="error" role="alert"></p>`;
  view(`${head}<div class="two-columns"><section class="panel wide">${content}</section><aside class="panel"><h3>Élő ranglista</h3>${leaderboard()}</aside></div>`);
  countdown();requestAnimationFrame(fitRoomScreen);
}
function countdown() {const target=document.getElementById('countdown');if(!target||!state)return;if(state.vote&&!state.deadline){target.hidden=true;return;}const ms=state.deadline-(Date.now()+serverClockOffset),left=Math.max(0,Math.ceil(ms/1000));target.hidden=state.status==='reveal';if(target.textContent!==String(left)){target.textContent=left;target.style.setProperty('--time',ms/(state.durationMs||25000));target.classList.toggle('urgent',left<=5);target.setAttribute('aria-label','Hátralévő idő: '+left+' másodperc');}if(ms<=0&&state.status==='question'){for(const btn of APP.querySelectorAll('[data-action="answer"]'))btn.disabled=true;}}

function render() { session ? game() : home(); }
function acceptState(next){if(state?.code===next.code&&((next.revision??next.round*4)<(state.revision??state.round*4)||next.round===state.round&&next.status===state.status&&next.countAnswered<state.countAnswered))return false;if(state?.code!==next.code||state?.round!==next.round)selected=null;state=next;return true;}
async function poll() {
  if (!session || busy || offline || polling) return;
  polling=true;const polledCode=session.code;
  try { const next = await request(`rooms/${polledCode}`);if(session?.code!==polledCode)return; serverClockOffset = next.serverTime - Date.now(); const changed=JSON.stringify({...next,serverTime:0})!==JSON.stringify({...state,serverTime:0}); acceptState(next);if(changed)render();else countdown(); setError(''); setConnection(''); consecutiveFailures=0;nextPollAt=0; }
  catch(err){
    if([401,404,410].includes(err.status)){session=null;state=null;selected=null;save();history.replaceState(null,'',location.pathname);error=err.message;home();setConnection('');return;}
    consecutiveFailures++;nextPollAt=Date.now()+Math.min(10000,1800*consecutiveFailures);setConnection('A szobaszerver nem válaszol. Automatikusan újrapróbálkozunk.');setError(err.name==='AbortError'?'A szerver nem válaszol. Újrapróbálkozunk.':err.message);
  }
  finally {polling=false;}
}
async function mutate(action, payload) {
  if (!session || busy) return;
  busy=true; setError('');
  try { acceptState(await request(`rooms/${session.code}/${action}`,'POST',{...payload,round:state.round})); serverClockOffset = state.serverTime - Date.now(); if(action==='next') selected=null;window.TarsasSignal?.play(action==='answer'?'tap':action==='reveal'?'end':'start');render(); }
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
  if(action==='pass'&&!state?.answered&&state?.vote&&state.status==='question'){await mutate('answer',{choice:null});}
  if(action==='answer'&&!state?.answered&&state?.status==='question'){ selected=Number(btn.dataset.choice);await mutate('answer',{choice:selected}); }
});
APP.addEventListener('submit',async event=>{
  const form=event.target;if(!['join','create'].includes(form.id))return;event.preventDefault();if(busy)return;
  busy=true;const submit=form.querySelector('button[type=submit],button:not([type])');if(submit)submit.disabled=true;setError('');
  try{const data=new FormData(form);const creating=form.id==='create';const result=await request(creating?'rooms':'join','POST',{name:data.get('name'),avatar:data.get('avatar'),adultConfirmed:data.get('adultConfirmed')==='on',...(creating?{mode:form.dataset.mode,timeLimit:Number(data.get('timeLimit')||30),...(data.get('pack')?{pack:Number(data.get('pack'))}:{source:'bank',kind:data.get('kind')||'quiz',category:data.get('category')||'',difficulty:data.get('difficulty')||''})}:{code:String(data.get('code')).toUpperCase()})});session=result;save();history.replaceState(null,'',`?room=${result.code}`);state=await request(`rooms/${result.code}`);serverClockOffset=state.serverTime-Date.now();selected=null;render();}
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

APP.addEventListener('change',()=>{
 const kind=document.getElementById('room-kind'),consent=document.getElementById('room-consent');if(!kind||!consent)return;
 const pack=document.getElementById('pack'),old=!!pack?.value;
 consent.hidden=!(kind.value==='poll'||pack?.selectedOptions[0]?.dataset.adult==='true');
 document.getElementById('room-time').disabled=kind.value==='poll'&&!old;
 for(const id of ['room-category','room-difficulty']){const n=document.getElementById(id);n.disabled=kind.value==='picture'||old;if(n.disabled)n.value='';}
});

function fitRoomScreen(){
 document.documentElement.style.setProperty('--room-height',Math.floor(window.visualViewport?.height||innerHeight)+'px');
 if(!['question','reveal'].includes(state?.status))return;
 const panel=APP.querySelector('.two-columns>.panel');if(!panel)return;
 const display=state.mode==='stage'&&state.host;
 let size=display?Math.min(96,Math.max(26,innerWidth*.032)):26,answerSize=display?Math.min(72,Math.max(18,innerWidth*.023)):18;
 for(let i=0;i<60;i++){panel.style.setProperty('--room-question-size',size+'px');panel.style.setProperty('--room-answer-size',answerSize+'px');if(panel.scrollHeight<=panel.clientHeight+1&&[...panel.querySelectorAll('.option')].every(n=>n.scrollHeight<=n.clientHeight+1))break;size=Math.max(14,size-1);answerSize=Math.max(14,answerSize-.5);}
}
window.addEventListener('resize',()=>requestAnimationFrame(fitRoomScreen));window.visualViewport?.addEventListener('resize',()=>requestAnimationFrame(fitRoomScreen));
