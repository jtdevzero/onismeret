import {QUESTIONS} from './questions.js';
export const DURATION=25000;
export function createGame(names, random=Math.random){
 const players=[...new Set(names.map(n=>String(n).trim().replace(/\s+/g,' ').slice(0,24)).filter(Boolean))];
 if(!players.length||players.length>12)throw Error('1–12 játékos nevét add meg.');
 const order=QUESTIONS.map((_,i)=>i);
 for(let i=order.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
 return {version:1,players,scores:players.map(()=>0),order:order.slice(0,players.length*8),turn:0,phase:'ready',deadline:0,choice:null};
}
export function restore(value){
 if(!value||value.version!==1||!Array.isArray(value.players)||!value.players.length||value.players.length>12||value.players.some(n=>typeof n!=='string'||!n||n.length>24)||!Array.isArray(value.scores)||value.scores.length!==value.players.length||value.scores.some(n=>!Number.isInteger(n)||n<0||n>800)||!Array.isArray(value.order)||value.order.length!==value.players.length*8||new Set(value.order).size!==value.order.length||value.order.some(n=>!Number.isInteger(n)||!QUESTIONS[n])||!Number.isInteger(value.turn)||value.turn<0||value.turn>=value.order.length||!['ready','question','reveal','finished'].includes(value.phase)||!Number.isFinite(value.deadline)||!(value.choice===null||Number.isInteger(value.choice)&&value.choice>=0&&value.choice<4))return null;
 return value;
}
export function begin(game,now=Date.now()){if(game.phase!=='ready')return false;game.phase='question';game.deadline=now+DURATION;game.choice=null;return true;}
export function answer(game,choice,now=Date.now()){
 if(game.phase!=='question'||!(choice===null||Number.isInteger(choice)&&choice>=0&&choice<4))return false;
 game.choice=now<game.deadline?choice:null;
 if(game.choice===QUESTIONS[game.order[game.turn]].correct)game.scores[game.turn%game.players.length]+=100;
 game.phase='reveal';return true;
}
export function advance(game){if(game.phase!=='reveal')return false;if(game.turn===game.order.length-1)game.phase='finished';else{game.turn++;game.phase='ready';game.choice=null;}return true;}
export function ranking(game){return game.players.map((name,i)=>({name,score:game.scores[i]})).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name,'hu')).map((r,i,all)=>({...r,rank:all.findIndex(x=>x.score===r.score)+1}));}
