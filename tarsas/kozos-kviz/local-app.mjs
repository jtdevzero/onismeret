import {BANK,CATEGORIES,categoryLabel} from './bank.mjs';
import {createGame,begin,answer,advance,ranking,questionFor} from './local-logic.mjs?v=69';
import {requestedSelection,loadSession,saveSession,selectionFor} from './local-sessions.mjs?v=69';
const root=document.getElementById('local-app');
document.body.classList.add('local-quiz');
let selection=requestedSelection(location.search),otherSave=false;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let game=null,resumable=null;
try{const loaded=loadSession(localStorage,selection);resumable=loaded.game;otherSave=loaded.other;if(new URLSearchParams(location.search).get('resume')==='1'&&resumable){game=resumable;selection=selectionFor(game);}}catch{}
function playURL(){const url=new URL(location.href);url.searchParams.set('resume','1');url.searchParams.set('mode',selection.mode);if(selection.category)url.searchParams.set('category',selection.category);else url.searchParams.delete('category');history.replaceState(null,'',url);}
function save(){try{saveSession(localStorage,game,selection);}catch{document.getElementById('save-status').textContent='A böngésző nem engedi a mentést. Ezt a játékot az oldal bezárásáig tudjátok folytatni.';}}
function board(){return `<table class="scoreboard"><caption>Ranglista</caption><tbody>${ranking(game).map(p=>`<tr><td>${p.rank}.</td><th scope="row">${esc(p.name)}</th><td>${p.score} pont</td></tr>`).join('')}</tbody></table>`;}
function pollResult(round,compact=false){
 const start=round*game.players.length;
 const q=BANK.find(q=>q.id===game.order[start]);
 const votes=game.votes.slice(start,start+game.players.length);
 return `<section><h3>${compact?'Így szavazott a társaság':esc(q.text)}</h3><ul>${q.answers.map((a,i)=>`<li>${esc(a)}: ${votes.filter(v=>v===i).length} szavazat</li>`).join('')}</ul><p>Kihagyott válaszok: ${votes.filter(v=>v===null).length}</p></section>`;
}
function render(focus=true){
 document.body.dataset.phase=game?.phase||'setup';
 if(!game){const title=selection?.mode==='picture'?'Ki kicsoda?':selection?.mode==='poll'?'A társaság dönt':selection?.category||'Gyűljön a csapat!';root.innerHTML=`<section class="setup-heading"><p class="eyebrow">HELYI KVÍZ · SZERVER NÉLKÜL</p><h1>${esc(title)}</h1><p>Tudáskvíz és képes felismerés: 25 másodperc válaszonként. Szavazás: időkorlát nélkül.<br>A jó válasz 100 pont. A jó társaság felbecsülhetetlen.</p></section>${otherSave?'<p class="saved-topic-note">Másik témát választottál. A korábbi partid megmarad.</p>':''}${resumable?`<section class="panel resume-card"><p>Mentett parti · ${esc(selectionFor(resumable).category||({quiz:'Vegyes kvíz',poll:'Szavazás',picture:'Képes kvíz'}[selectionFor(resumable).mode]))}</p><button class="btn" data-local="resume">Mentett játék folytatása</button></section>`:''}<section class="panel setup-panel"><form id="local-setup"><label for="local-names">Kik játszanak?</label><input id="local-names" maxlength="320" required placeholder="Anna, Dani, Miri…" aria-describedby="names-help"><p id="names-help" class="small">1–12 név, vesszővel elválasztva.</p><div class="field-grid"><div><label for="local-kind">Játékmód</label><select id="local-kind"><option value="quiz">Tudáskvíz</option><option value="poll">Szavazás · 18+</option><option value="picture">Képes: ki kicsoda?</option></select></div><div><label for="local-difficulty">Nehézség</label><select id="local-difficulty"><option value="">Vegyes</option><option value="1">Könnyű</option><option value="2">Közepes</option><option value="3">Nehéz</option></select></div></div><label for="local-category">Miben vagytok otthon?</label><select id="local-category"><option value="">Minden kategória</option>${CATEGORIES.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('')}</select><div class="adult-settings" hidden><label class="consent"><input id="local-adult" type="checkbox"> Minden résztvevő elmúlt 18 éves, és önként választja a 18+ szavazást.</label><p class="small">Nincs helyes válasz vagy pont. Az összesítés a kör végén jelenik meg; passzolni mindig lehet.</p></div><button class="btn primary block">Helyi játék indítása</button><p id="local-error" class="error" role="alert"></p></form><a class="bank-link" href="kerdesek.html">Nézz bele az 5000 elemű kérdésbankba</a></section>`;if(selection){document.getElementById('local-kind').value=selection.mode;document.getElementById('local-category').value=selection.category;}syncLocalMode();return;}

 const who=game.players[game.turn%game.players.length],q=questionFor(game);
 let content=`<div class="round-hud"><p class="eyebrow">${Math.floor(game.turn/game.players.length)+1}. / ${game.rounds||8}. KÖR · ${esc(who)}</p><a class="play-exit" href="./?v=69" aria-label="Kilépés · játék mentése" title="Kilépés">×</a><span class="score-pill">${game.kind==='poll'?'SZAVAZÁS':game.scores[game.turn%game.players.length]+' PONT'}</span><button type="button" class="theme-toggle play-theme" data-theme-toggle aria-label="${window.TarsasTheme?.get()==='dark'?'Világos mód bekapcsolása':'Sötét mód bekapcsolása'}" aria-pressed="${window.TarsasTheme?.get()==='dark'}">${window.TarsasTheme?.get()==='dark'?'☀':'☾'}</button></div>`;
 if(game.phase==='ready')content+=`<h2>${esc(who)}, nálad a telefon!</h2><p>${game.kind==='poll'?'A szavazás időkorlát nélkül vár rád. A választ csak egyszer rögzítjük.':'A kérdés csak a kezdés után jelenik meg. Ezután 25 másodperced lesz válaszolni.'}</p><button class="btn primary block" data-local="begin">Készen állok</button>`;
 if(['question','reveal'].includes(game.phase)){
  const revealed=game.phase==='reveal';
  content+=`<div class="question-meta"><span>${esc(categoryLabel(q.category))}</span>${game.kind==='poll'?`<span class="vote-open">${revealed?'Szavazás lezárva':'Nincs időkorlát'}</span>`:`<span id="local-timer" class="timer" ${revealed?'hidden':''} role="timer" aria-label="Hátralévő másodpercek"></span>`}</div><h2 class="question">${esc(q.q)}</h2>${q.image?`<figure class="picture-question"><img src="${esc(q.image)}" alt="Azonosítandó történelmi személy portréja" width="480" height="600"><figcaption>Képes kvíz · közkincs portré</figcaption></figure>`:''}`;
  if(!revealed)content+=`<div class="answers">${q.a.map((a,i)=>`<button type="button" class="option" data-choice="${i}"><b aria-hidden="true">${'ABCD'[i]}</b><span>${esc(a)}</span></button>`).join('')}</div>`;
  if(game.kind==='poll'&&!revealed)content+='<button class="btn ghost" data-local="pass">Passzolok</button>';
  if(revealed){
   const result=game.kind==='poll'?`<div class="state" role="status">${game.choice===null?(game.deadline>0?'A korábbi időkorlát lejárt. A következő szavazás már időkorlát nélkül vár.':'Ezt a kérdést passzoltad.'):'Szavazat rögzítve.'} ${game.turn%game.players.length===game.players.length-1?pollResult(Math.floor(game.turn/game.players.length),true):'Az összesítés a kör utolsó játékosa után jelenik meg.'}</div>`:`<p class="state ${game.choice===q.correct?'feedback-correct':'feedback-wrong'}" role="status">${game.choice===null?'Lejárt az idő. A válaszadás lezárult.':game.choice===q.correct?'Talált! +100 pont.':'Most nem talált.'} Helyes válasz: ${esc(q.a[q.correct])}</p>`;
   content+=result+`<button class="btn primary block" data-local="next">${game.turn===game.order.length-1?'Végeredmény':'Következő játékos'}</button>`;

  }
 }
 if(game.phase==='finished'){const leaders=ranking(game).filter(x=>x.rank===1);content=game.kind==='poll'?`<h1>A társaság döntött!</h1>${Array.from({length:8},(_,i)=>pollResult(i)).join('')}`:`<p class="eyebrow">VÉGEREDMÉNY</p><h1>${leaders.length>1?'Közös győzelem!':'Megvan a bajnok!'}</h1><p>${leaders.map(x=>esc(x.name)).join(' és ')} · ${leaders[0].score} pont</p>${board()}`;}
 root.innerHTML=`<section class="panel wide game-stage">${content}<div class="btn-row game-exit" ${game.phase!=='finished'?'hidden':''}>${game.phase==='finished'?'<button class="btn ghost" data-local="reset">Új játék</button><a class="btn ghost" href="./">Másik kvízmód</a>':''}</div></section>`;
 tick();requestAnimationFrame(fitStage);if(focus)root.focus({preventScroll:true});
}
function tick(){if(game?.phase!=='question'||game.kind==='poll')return;const left=Math.max(0,Math.ceil((game.deadline-Date.now())/1000));const el=document.getElementById('local-timer');if(el&&el.textContent!==String(left)){el.textContent=left;el.setAttribute('aria-label','Hátralévő idő: '+left+' másodperc');el.classList.toggle('urgent',left<=5);el.style.setProperty('--time',left/25);}if(!left){window.TarsasSignal?.play('end');answer(game,null);save();render();}}
function matchingSave(){if(!resumable||resumable.phase==='finished')return false;const saved=selectionFor(resumable);return saved.mode===document.getElementById('local-kind')?.value&&saved.category===document.getElementById('local-category')?.value;}
function syncStart(){const button=root.querySelector('#local-setup button');if(button){button.disabled=matchingSave();button.textContent=button.disabled?'Ezt a partit fent folytathatod':'Helyi játék indítása';}}
function syncLocalMode(){const kind=document.getElementById('local-kind');if(!kind)return;document.getElementById('names-help').textContent=kind.value==='picture'?'Képes kör: 1–8 játékos. A 8 portrét egyenlően osztjuk el.':'1–12 név, vesszővel elválasztva.';const adult=root.querySelector('.adult-settings');adult.hidden=kind.value!=='poll';if(adult.hidden)document.getElementById('local-adult').checked=false;for(const id of ['local-category','local-difficulty']){const field=document.getElementById(id);field.disabled=kind.value==='picture';if(field.disabled)field.value='';}syncStart();}
root.addEventListener('change',e=>{if(e.target.id==='local-kind')syncLocalMode();else if(e.target.id==='local-category')syncStart();});
root.addEventListener('submit',e=>{if(e.target.id!=='local-setup')return;e.preventDefault();if(matchingSave())return;try{game=createGame(document.getElementById('local-names').value.split(/[,;\n]/),Math.random,{kind:document.getElementById('local-kind').value,category:document.getElementById('local-category').value,difficulty:document.getElementById('local-difficulty').value,adult:document.getElementById('local-adult').checked});selection={mode:document.getElementById('local-kind').value,category:document.getElementById('local-category').value};save();otherSave=false;playURL();resumable=null;render();}catch(err){document.getElementById('local-error').textContent=err.message;}});
root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.local==='resume'&&resumable){game=resumable;selection=selectionFor(game);playURL();save();render();return;}if(b.hasAttribute('data-theme-toggle')){window.TarsasTheme?.set(window.TarsasTheme.get()==='dark'?'light':'dark');return;}if(!game)return;if(b.dataset.local==='reset'){if(game.phase!=='finished')return;game=null;save();resumable=null;const url=new URL(location.href);url.searchParams.delete('resume');history.replaceState(null,'',url);render();return;}if(b.dataset.local==='begin'&&questionFor(game)?.image){const snapshot=game,image=new Image();b.disabled=true;b.textContent='Kép betöltése…';image.onload=()=>{if(game!==snapshot||game.phase!=='ready')return;window.TarsasSignal?.play('start');begin(game);save();render();};image.onerror=()=>{if(game!==snapshot)return;b.disabled=false;b.textContent='Kép újratöltése';let error=root.querySelector('.picture-load-error');if(!error){error=document.createElement('p');error.className='picture-load-error error';error.setAttribute('role','alert');b.after(error);}error.textContent='A kép nem tölthető be. Kapcsolódj az internetre, vagy töltsd le előbb az offline csomagot.';};image.src=questionFor(game).image;return;}if(b.dataset.local==='begin'){window.TarsasSignal?.play('start');begin(game);}else if(b.dataset.local==='next')advance(game);else if(b.dataset.local==='pass')answer(game,null);else if(b.dataset.choice!==undefined){window.TarsasSignal?.play('tap');answer(game,Number(b.dataset.choice));}else return;save();render();});
setInterval(tick,200);document.addEventListener('visibilitychange',tick);render(false);

document.addEventListener('keydown',event=>{if(event.repeat||event.ctrlKey||event.altKey||event.metaKey||/INPUT|SELECT|TEXTAREA/.test(event.target.tagName)||game?.phase!=='question')return;const i='abcd'.indexOf(event.key.toLowerCase());const choice=i>=0?i:'1234'.indexOf(event.key);if(choice>=0){event.preventDefault();root.querySelector(`[data-choice="${choice}"]`)?.click();}});

// Use the visible viewport: Safari toolbars and on-screen keyboards reduce it.
function fitStage(){
 const height=Math.floor(window.visualViewport?.height||window.innerHeight);
 document.documentElement.style.setProperty('--play-height',height+'px');
 if(!['ready','question','reveal'].includes(game?.phase))return;
 const stage=root.querySelector('.game-stage');if(!stage)return;
 let size=Math.min(36,Math.max(22,height*.042)),answerSize=Math.min(21,Math.max(16,height*.028));
 const fits=()=>stage.scrollHeight<=stage.clientHeight+1&&[...stage.querySelectorAll('.option')].every(n=>n.scrollHeight<=n.clientHeight+1);
 for(let i=0;i<24;i++){
  stage.style.setProperty('--question-size',size+'px');stage.style.setProperty('--answer-size',answerSize+'px');
  if(fits())break;
  size=Math.max(14,size-1);answerSize=Math.max(14,answerSize-.5);
 }
}
window.addEventListener('resize',()=>requestAnimationFrame(fitStage));
window.visualViewport?.addEventListener('resize',()=>requestAnimationFrame(fitStage));

window.addEventListener('pageshow',e=>{if(e.persisted&&!new URLSearchParams(location.search).has('resume')){game=null;try{resumable=loadSession(localStorage,requestedSelection(location.search)).game;}catch{}render(false);}});
