import {timeLimitMs,timePoints} from './scoring.mjs';
import {QUESTIONS} from './questions.js';
import {BY_ID,filterBank} from './bank.mjs?v=73';
import {questionKey} from './question-copy.mjs?v=73';
export const questionFor=game=>game.version===1?QUESTIONS[game.order[game.turn]]:asLegacy(BY_ID.get(game.order[game.turn]));
const asLegacy=q=>q&&({q:q.text,a:q.answers,correct:q.correct,category:q.category,image:q.image,source:q.source});
export const DURATION=25000;
export function createGame(names, random=Math.random, options={}){
 const players=[...new Set(names.map(n=>String(n).trim().replace(/\s+/g,' ').slice(0,24)).filter(Boolean))];
 if(!players.length||players.length>12)throw Error('1–12 játékos nevét add meg.');
 const picture=options.kind==='picture';
 const rounds=picture?Math.min(8,Math.floor(8/players.length)):8;
 if(rounds<1)throw Error('A képes körhöz legfeljebb 8 játékost adj meg.');
 const seenQuestions=new Set();
 const selected=filterBank(options).filter(q=>{if(options.kind==='poll')return true;const key=questionKey(q);if(seenQuestions.has(key))return false;seenQuestions.add(key);return true;});
 if(selected.length<8)throw Error('Ehhez a szűréshez nincs legalább 8 kérdés. Válassz tágabb kategóriát.');
 if(options.kind==='poll'&&!options.adult)throw Error('A szavazókártyákhoz minden résztvevő 18+ beleegyezése szükséges.');
 const order=selected.map(q=>q.id);
 for(let i=order.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
 const poll=options.kind==='poll';
 if(!poll&&order.length<players.length*rounds)throw Error('Nincs elég különböző kérdés ennyi játékosnak. Tágítsd a szűrést.');
 const scenarios=new Set();
 const pollOrder=order.filter(id=>{const key=BY_ID.get(id).scenario||id;if(scenarios.has(key))return false;scenarios.add(key);return true;});
 if(poll&&pollOrder.length<8)throw Error('Ehhez a szűréshez nincs 8 különböző helyzet.');
 return {version:3,durationMs:timeLimitMs(options.timeLimit),lastPoints:0,rounds,kind:poll?'poll':'quiz',adultConfirmed:!!options.adult,votes:[],players,scores:players.map(()=>0),order:poll?pollOrder.slice(0,8).flatMap(id=>players.map(()=>id)):order.slice(0,players.length*rounds),turn:0,phase:'ready',deadline:0,choice:null};
}
export function restore(value){
 if(!value||![1,2,3].includes(value.version)||!Array.isArray(value.players)||!value.players.length||value.players.length>12||value.players.some(n=>typeof n!=='string'||!n||n.length>24)||!Array.isArray(value.scores)||value.scores.length!==value.players.length||value.scores.some(n=>!Number.isInteger(n)||n<0||n>(value.version===3?8000:800))||!Array.isArray(value.order)||value.order.length!==value.players.length*(value.rounds||8)||!Number.isInteger(value.rounds||8)||(value.rounds||8)<1||(value.rounds||8)>8||(value.kind!=='poll'&&new Set(value.order).size!==value.order.length)||value.order.some(n=>(value.version===1?!Number.isInteger(n):typeof n!=='string')||!(value.version===1?QUESTIONS[n]:BY_ID.has(n)))||!Number.isInteger(value.turn)||value.turn<0||value.turn>=value.order.length||!['ready','question','reveal','finished'].includes(value.phase)||!Number.isFinite(value.deadline)||!(value.choice===null||Number.isInteger(value.choice)&&value.choice>=0&&value.choice<4))return null;
 if(value.version>=2&&(!['quiz','poll'].includes(value.kind)||!Array.isArray(value.votes)||value.order.some(id=>{const q=BY_ID.get(id);return q.kind!==value.kind||(q.audience==='adult'&&!value.adultConfirmed);})||value.votes.length>value.order.length||value.votes.some(v=>!(v===null||Number.isInteger(v)&&v>=0&&v<4))))return null;
 if(value.version>=2&&value.kind==='poll'&&(new Set(value.order.filter((_,i)=>i%value.players.length===0)).size!==8||value.order.some((id,i)=>id!==value.order[Math.floor(i/value.players.length)*value.players.length])))return null;
 if(value.version===3&&(![15000,30000].includes(value.durationMs)||!Number.isInteger(value.lastPoints)||value.lastPoints<0||value.lastPoints>1000))return null;
 return value;
}
export function begin(game,now=Date.now()){if(game.phase!=='ready')return false;game.phase='question';game.deadline=game.kind==='poll'?0:now+(game.version===3?game.durationMs:DURATION);game.choice=null;if(game.version===3)game.lastPoints=0;return true;}
export function answer(game,choice,now=Date.now()){
 if(game.phase!=='question'||!(choice===null||Number.isInteger(choice)&&choice>=0&&choice<4))return false;
 game.choice=game.kind==='poll'||now<game.deadline?choice:null;
 if(game.version>=2)game.votes[game.turn]=game.choice;
 const points=game.kind!=='poll'&&game.choice===questionFor(game).correct?(game.version===3?timePoints(now-(game.deadline-game.durationMs),game.durationMs):100):0;
 if(game.version===3)game.lastPoints=points;
 game.scores[game.turn%game.players.length]+=points;
 game.phase='reveal';return true;
}
export function advance(game){if(game.phase!=='reveal')return false;if(game.turn===game.order.length-1)game.phase='finished';else{game.turn++;game.phase='ready';game.choice=null;}return true;}
export function ranking(game){return game.players.map((name,i)=>({name,score:game.scores[i]})).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name,'hu')).map((r,i,all)=>({...r,rank:all.findIndex(x=>x.score===r.score)+1}));}
