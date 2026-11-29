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
 if(!game){root.innerHTML=`<section class="panel"><p class="eyebrow">HELYI KVÍZARÉNA</p><h1>Egy telefon.<br>Az egész társaság.</h1><p>Adjátok körbe a készüléket! Fejenként 8 különböző kérdés, válaszonként 25 másodperc. Minden helyes válasz 100 pontot ér. Egyedül is játszhatsz.</p><p>5000 kérdés és szavazókártya az eredeti bankból: 4186 tudáskérdés és 814 külön kezelt, 18+ szavazókártya. A tartalmi lektorálás még folyamatban. <a href="kerdesek.html">Kérdések böngészése</a></p><form id="local-setup"><label for="local-names">Játékosok, vesszővel elválasztva (1–12 fő)</label><input id="local-names" maxlength="320" required placeholder="Anna, Dani"><label for="local-kind">Játéktípus</label><select id="local-kind"><option value="quiz">Tudáskvíz</option><option value="poll">Szavazás · 18+</option></select><label for="local-category">Kategória</label><select id="local-category"><option value="">Minden kategória</option>${CATEGORIES.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('')}</select><label for="local-difficulty">Nehézség</label><select id="local-difficulty"><option value="">Vegyes</option><option value="1">Könnyű</option><option value="2">Közepes</option><option value="3">Nehéz</option></select><label><input id="local-adult" type="checkbox"> Minden résztvevő elmúlt 18 éves, és önként választja a 18+ szavazást.</label><p>A szavazásban nincs helyes válasz vagy pont. Mindenki ugyanarra a 8 kérdésre válaszol; az összesítés a kör végén jelenik meg. Bármikor passzolhattok.</p><button class="btn primary block">Helyi játék indítása</button><p id="local-error" class="error" role="alert"></p></form></section>`;return;}
 const who=game.players[game.turn%game.players.length],q=questionFor(game);
 let content=`<p class="eyebrow">${Math.floor(game.turn/game.players.length)+1}. / 8. KÖR · ${esc(who)}</p>`;
 if(game.phase==='ready')content+=`<h2>${esc(who)}, nálad a telefon!</h2><p>A kérdés csak a kezdés után jelenik meg. A többiek most ne súgjanak… túl hangosan.</p><button class="btn primary block" data-local="begin">Készen állok</button>`;
 if(['question','reveal'].includes(game.phase)){
  const revealed=game.phase==='reveal';
  content+=`<p>${esc(categoryLabel(q.category))} · <span id="local-timer" class="timer" role="timer" aria-label="Hátralévő másodpercek"></span></p><h2>${esc(q.q)}</h2><div class="answers">${q.a.map((a,i)=>`<button class="option ${revealed&&game.kind!=='poll'&&i===q.correct?'correct':''} ${revealed&&game.kind!=='poll'&&i===game.choice&&i!==q.correct?'wrong':''}" data-choice="${i}" ${revealed?'disabled':''}><b>${'ABCD'[i]}</b>${esc(a)}</button>`).join('')}</div>`;
  if(game.kind==='poll'&&!revealed)content+='<button class="btn ghost" data-local="pass">Passzolok</button>';
  if(revealed){
   const result=game.kind==='poll'?`<div class="state" role="status">${game.choice===null?'Passz vagy lejárt idő.':'Szavazat rögzítve.'} ${game.turn%game.players.length===game.players.length-1?pollResult(Math.floor(game.turn/game.players.length)):'Az összesítés a kör utolsó játékosa után jelenik meg.'}</div>`:`<p class="state" role="status">${game.choice===null?'Lejárt az idő.':game.choice===q.correct?'Talált! +100 pont.':'Most nem talált.'} Helyes válasz: ${esc(q.a[q.correct])}</p>`;
   content+=result+`<button class="btn primary block" data-local="next">${game.turn===game.order.length-1?'Végeredmény':'Következő játékos'}</button>`;
  }
 }
 if(game.phase==='finished'){const leaders=ranking(game).filter(x=>x.rank===1);content=game.kind==='poll'?`<h1>A társaság döntött!</h1>${Array.from({length:8},(_,i)=>pollResult(i)).join('')}`:`<p class="eyebrow">VÉGEREDMÉNY</p><h1>${leaders.length>1?'Közös győzelem!':'Megvan a bajnok!'}</h1><p>${leaders.map(x=>esc(x.name)).join(' és ')} · ${leaders[0].score} pont</p>${board()}`;}
 root.innerHTML=`<section class="panel wide">${content}<div class="btn-row"><button class="btn ghost" data-local="reset">Új játék</button><a class="btn ghost" href="./">Másik kvízmód</a></div></section>`;
 tick();if(focus)root.focus({preventScroll:true});
}
function tick(){if(game?.phase!=='question')return;const left=Math.max(0,Math.ceil((game.deadline-Date.now())/1000));const el=document.getElementById('local-timer');if(el)el.textContent=left+' mp';if(!left){answer(game,null);save();render();}}
root.addEventListener('submit',e=>{if(e.target.id!=='local-setup')return;e.preventDefault();try{game=createGame(document.getElementById('local-names').value.split(/[,;\n]/),Math.random,{kind:document.getElementById('local-kind').value,category:document.getElementById('local-category').value,difficulty:document.getElementById('local-difficulty').value,adult:document.getElementById('local-adult').checked});save();render();}catch(err){document.getElementById('local-error').textContent=err.message;}});
root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!game)return;if(b.dataset.local==='reset'){if(game.phase!=='finished'&&!confirm('Új játékot indítasz? A mostani helyi kvíz eredménye elvész.'))return;game=null;save();render();return;}if(b.dataset.local==='begin')begin(game);else if(b.dataset.local==='next')advance(game);else if(b.dataset.local==='pass')answer(game,null);else if(b.dataset.choice!==undefined)answer(game,Number(b.dataset.choice));else return;save();render();});
setInterval(tick,200);document.addEventListener('visibilitychange',tick);render(false);
