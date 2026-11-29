import {BANK,CATEGORIES,categoryLabel} from './bank.mjs';
import {createGame,restore,begin,answer,advance,ranking,questionFor} from './local-logic.mjs';
const root=document.getElementById('local-app'),key='tarsas.quiz.local.v1';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let game=null;
try{game=restore(JSON.parse(localStorage.getItem(key)));}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(game));}catch{document.getElementById('save-status').textContent='A böngésző nem engedi a mentést. Ezt a játékot az oldal bezárásáig tudjátok folytatni.';}}
function board(){return `<table class="scoreboard"><caption>Ranglista</caption><tbody>${ranking(game).map(p=>`<tr><td>${p.rank}.</td><th scope="row">${esc(p.name)}</th><td>${p.score} pont</td></tr>`).join('')}</tbody></table>`;}
function pollResult(round){
 const start=round*game.players.length;
 const q=BANK.find(q=>q.id===game.order[start]);
 const votes=game.votes.slice(start,start+game.players.length);
 return `<section><h3>${esc(q.text)}</h3><ul>${q.answers.map((a,i)=>`<li>${esc(a)}: ${votes.filter(v=>v===i).length} szavazat</li>`).join('')}</ul><p>Passz / lejárt idő: ${votes.filter(v=>v===null).length}</p></section>`;
}
function render(focus=true){
 document.body.dataset.phase=game?.phase||'setup';
 if(!game){root.innerHTML=`<section class="setup-heading"><p class="eyebrow">HELYI KVÍZ · SZERVER NÉLKÜL</p><h1>Gyűljön a<br><em>csapat!</em></h1><p>8 kérdés fejenként. 25 másodperc válaszonként.<br>A jó válasz 100 pont. A jó társaság felbecsülhetetlen.</p></section><section class="panel setup-panel"><form id="local-setup"><label for="local-names">Kik játszanak?</label><input id="local-names" maxlength="320" required placeholder="Anna, Dani, Miri…" aria-describedby="names-help"><p id="names-help" class="small">1–12 név, vesszővel elválasztva.</p><div class="field-grid"><div><label for="local-kind">Játékmód</label><select id="local-kind"><option value="quiz">Tudáskvíz</option><option value="poll">Szavazás · 18+</option></select></div><div><label for="local-difficulty">Nehézség</label><select id="local-difficulty"><option value="">Vegyes</option><option value="1">Könnyű</option><option value="2">Közepes</option><option value="3">Nehéz</option></select></div></div><label for="local-category">Miben vagytok otthon?</label><select id="local-category"><option value="">Minden kategória</option>${CATEGORIES.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('')}</select><div class="adult-settings" hidden><label class="consent"><input id="local-adult" type="checkbox"> Minden résztvevő elmúlt 18 éves, és önként választja a 18+ szavazást.</label><p class="small">Nincs helyes válasz vagy pont. Az összesítés a kör végén jelenik meg; passzolni mindig lehet.</p></div><button class="btn primary block">Helyi játék indítása</button><p id="local-error" class="error" role="alert"></p></form><a class="bank-link" href="kerdesek.html">Nézz bele az 5000 elemű kérdésbankba</a></section>`;return;}

 const who=game.players[game.turn%game.players.length],q=questionFor(game);
 let content=`<div class="round-hud"><p class="eyebrow">${Math.floor(game.turn/game.players.length)+1}. / 8. KÖR · ${esc(who)}</p><span class="score-pill">${game.kind==='poll'?'SZAVAZÁS':game.scores[game.turn%game.players.length]+' PONT'}</span></div><progress class="round-progress" max="8" value="${Math.floor(game.turn/game.players.length)+1}" aria-label="Kvíz előrehaladása"></progress>`;
 if(game.phase==='ready')content+=`<h2>${esc(who)}, nálad a telefon!</h2><p>A kérdés csak a kezdés után jelenik meg. A többiek most ne súgjanak… túl hangosan.</p><button class="btn primary block" data-local="begin">Készen állok</button>`;
 if(['question','reveal'].includes(game.phase)){
  const revealed=game.phase==='reveal';
  content+=`<div class="question-meta"><span>${esc(categoryLabel(q.category))}</span><span id="local-timer" class="timer" ${revealed?'hidden':''} role="timer" aria-label="Hátralévő másodpercek"></span></div><h2 class="question">${esc(q.q)}</h2><div class="answers">${q.a.map((a,i)=>`<button class="option ${revealed&&game.kind!=='poll'&&i===q.correct?'correct':''} ${revealed&&game.kind!=='poll'&&i===game.choice&&i!==q.correct?'wrong':''}" data-choice="${i}" ${revealed?'disabled':''}><b><span aria-hidden="true">${['▲','◆','●','■'][i]}</span> ${'ABCD'[i]}</b>${esc(a)}</button>`).join('')}</div>`;
  if(game.kind==='poll'&&!revealed)content+='<button class="btn ghost" data-local="pass">Passzolok</button>';
  if(revealed){
   const result=game.kind==='poll'?`<div class="state" role="status">${game.choice===null?'Passz vagy lejárt idő.':'Szavazat rögzítve.'} ${game.turn%game.players.length===game.players.length-1?pollResult(Math.floor(game.turn/game.players.length)):'Az összesítés a kör utolsó játékosa után jelenik meg.'}</div>`:`<p class="state ${game.choice===q.correct?'feedback-correct':'feedback-wrong'}" role="status">${game.choice===null?'Lejárt az idő.':game.choice===q.correct?'Talált! +100 pont.':'Most nem talált.'} Helyes válasz: ${esc(q.a[q.correct])}</p>`;
   content+=result+`<button class="btn primary block" data-local="next">${game.turn===game.order.length-1?'Végeredmény':'Következő játékos'}</button>`;
  }
 }
 if(game.phase==='finished'){const leaders=ranking(game).filter(x=>x.rank===1);content=game.kind==='poll'?`<h1>A társaság döntött!</h1>${Array.from({length:8},(_,i)=>pollResult(i)).join('')}`:`<p class="eyebrow">VÉGEREDMÉNY</p><h1>${leaders.length>1?'Közös győzelem!':'Megvan a bajnok!'}</h1><p>${leaders.map(x=>esc(x.name)).join(' és ')} · ${leaders[0].score} pont</p>${board()}`;}
 root.innerHTML=`<section class="panel wide game-stage">${content}<div class="btn-row"><button class="btn ghost" data-local="reset">Új játék</button><a class="btn ghost" href="./">Másik kvízmód</a></div></section>`;
 tick();if(focus)root.focus({preventScroll:true});
}
function tick(){if(game?.phase!=='question')return;const left=Math.max(0,Math.ceil((game.deadline-Date.now())/1000));const el=document.getElementById('local-timer');if(el&&el.textContent!==String(left)){el.textContent=left;el.setAttribute('aria-label','Hátralévő idő: '+left+' másodperc');el.classList.toggle('urgent',left<=5);el.style.setProperty('--time',left/25);}if(!left){answer(game,null);save();render();}}
root.addEventListener('change',e=>{if(e.target.id==='local-kind'){const adult=root.querySelector('.adult-settings');adult.hidden=e.target.value!=='poll';if(adult.hidden)document.getElementById('local-adult').checked=false;}});
root.addEventListener('submit',e=>{if(e.target.id!=='local-setup')return;e.preventDefault();try{game=createGame(document.getElementById('local-names').value.split(/[,;\n]/),Math.random,{kind:document.getElementById('local-kind').value,category:document.getElementById('local-category').value,difficulty:document.getElementById('local-difficulty').value,adult:document.getElementById('local-adult').checked});save();render();}catch(err){document.getElementById('local-error').textContent=err.message;}});
root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!game)return;if(b.dataset.local==='reset'){if(game.phase!=='finished'&&!confirm('Új játékot indítasz? A mostani helyi kvíz eredménye elvész.'))return;game=null;save();render();return;}if(b.dataset.local==='begin')begin(game);else if(b.dataset.local==='next')advance(game);else if(b.dataset.local==='pass')answer(game,null);else if(b.dataset.choice!==undefined)answer(game,Number(b.dataset.choice));else return;save();render();});
setInterval(tick,200);document.addEventListener('visibilitychange',tick);render(false);

document.addEventListener('keydown',event=>{if(event.repeat||event.ctrlKey||event.altKey||event.metaKey||/INPUT|SELECT|TEXTAREA/.test(event.target.tagName)||game?.phase!=='question')return;const i='abcd'.indexOf(event.key.toLowerCase());const choice=i>=0?i:'1234'.indexOf(event.key);if(choice>=0){event.preventDefault();root.querySelector(`[data-choice="${choice}"]`)?.click();}});
