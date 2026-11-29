import {QUESTIONS} from './questions.js';
import {createGame,restore,begin,answer,advance,ranking} from './local-logic.mjs';
const root=document.getElementById('local-app'),key='tarsas.quiz.local.v1';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let game=null;
try{game=restore(JSON.parse(localStorage.getItem(key)));}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(game));}catch{document.getElementById('save-status').textContent='A böngésző nem engedi a mentést. Ezt a játékot az oldal bezárásáig tudjátok folytatni.';}}
function board(){return `<table class="scoreboard"><caption>Ranglista</caption><tbody>${ranking(game).map(p=>`<tr><td>${p.rank}.</td><th scope="row">${esc(p.name)}</th><td>${p.score} pont</td></tr>`).join('')}</tbody></table>`;}
function render(focus=true){
 if(!game){root.innerHTML=`<section class="panel"><p class="eyebrow">HELYI KVÍZARÉNA</p><h1>Egy telefon.<br>Az egész társaság.</h1><p>Adjátok körbe a készüléket! Fejenként 8 különböző kérdés, válaszonként 25 másodperc. Minden helyes válasz 100 pontot ér. Egyedül is játszhatsz.</p><p>100 egyedi kérdés: 52 vegyes műveltségi feladat és 48 szorzási kérdés. Ez egy közös kérdésbank, nem 100 külön kvíz.</p><form id="local-setup"><label for="local-names">Játékosok, vesszővel elválasztva (1–12 fő)</label><input id="local-names" maxlength="320" required placeholder="Anna, Dani"><button class="btn primary block">Helyi játék indítása</button><p id="local-error" class="error" role="alert"></p></form></section>`;return;}
 const who=game.players[game.turn%game.players.length],q=QUESTIONS[game.order[game.turn]];
 let content=`<p class="eyebrow">${Math.floor(game.turn/game.players.length)+1}. / 8. KÖR · ${esc(who)}</p>`;
 if(game.phase==='ready')content+=`<h2>${esc(who)}, nálad a telefon!</h2><p>A kérdés csak a kezdés után jelenik meg. A többiek most ne súgjanak… túl hangosan.</p><button class="btn primary block" data-local="begin">Készen állok</button>`;
 if(['question','reveal'].includes(game.phase)){
  const revealed=game.phase==='reveal';
  content+=`<p>${esc(q.category)} · <span id="local-timer" class="timer" role="timer" aria-label="Hátralévő másodpercek"></span></p><h2>${esc(q.q)}</h2><div class="answers">${q.a.map((a,i)=>`<button class="option ${revealed&&i===q.correct?'correct':''} ${revealed&&i===game.choice&&i!==q.correct?'wrong':''}" data-choice="${i}" ${revealed?'disabled':''}><b>${'ABCD'[i]}</b>${esc(a)}</button>`).join('')}</div>`;
  if(revealed)content+=`<p class="state" role="status">${game.choice===null?'Lejárt az idő.':game.choice===q.correct?'Talált! +100 pont.':'Most nem talált.'} Helyes válasz: ${esc(q.a[q.correct])}</p><button class="btn primary block" data-local="next">${game.turn===game.order.length-1?'Végeredmény':'Következő játékos'}</button>`;
 }
 if(game.phase==='finished'){const leaders=ranking(game).filter(x=>x.rank===1);content=`<p class="eyebrow">VÉGEREDMÉNY</p><h1>${leaders.length>1?'Közös győzelem!':'Megvan a bajnok!'}</h1><p>${leaders.map(x=>esc(x.name)).join(' és ')} · ${leaders[0].score} pont</p>${board()}`;}
 root.innerHTML=`<section class="panel wide">${content}<div class="btn-row"><button class="btn ghost" data-local="reset">Új játék</button><a class="btn ghost" href="./">Másik kvízmód</a></div></section>`;
 tick();if(focus)root.focus({preventScroll:true});
}
function tick(){if(game?.phase!=='question')return;const left=Math.max(0,Math.ceil((game.deadline-Date.now())/1000));const el=document.getElementById('local-timer');if(el)el.textContent=left+' mp';if(!left){answer(game,null);save();render();}}
root.addEventListener('submit',e=>{if(e.target.id!=='local-setup')return;e.preventDefault();try{game=createGame(document.getElementById('local-names').value.split(/[,;\n]/));save();render();}catch(err){document.getElementById('local-error').textContent=err.message;}});
root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!game)return;if(b.dataset.local==='reset'){if(game.phase!=='finished'&&!confirm('Új játékot indítasz? A mostani helyi kvíz eredménye elvész.'))return;game=null;save();render();return;}if(b.dataset.local==='begin')begin(game);else if(b.dataset.local==='next')advance(game);else if(b.dataset.choice!==undefined)answer(game,Number(b.dataset.choice));else return;save();render();});
setInterval(tick,200);document.addEventListener('visibilitychange',tick);render(false);
