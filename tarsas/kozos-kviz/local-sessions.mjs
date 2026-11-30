import {BY_ID,CATEGORIES,categoryLabel} from './bank.mjs?v=72';
import {QUESTIONS} from './questions.js';
import {restore} from './local-logic.mjs?v=72';
export const SESSION_KEY='tarsas.quiz.local.v1';
const modes=['quiz','poll','picture'];
const slot=selection=>SESSION_KEY+'.topic.'+encodeURIComponent(JSON.stringify(selection));
export function requestedSelection(search){
 const params=new URLSearchParams(search);
 if(!params.has('mode')&&!params.has('category'))return null;
 const mode=modes.includes(params.get('mode'))?params.get('mode'):'quiz';
 return {mode,category:mode==='picture'?'':CATEGORIES.includes(params.get('category'))?params.get('category'):''};
}
export function selectionFor(game){
 const questions=game.order.map(id=>game.version===1?{category:QUESTIONS[id].category}:BY_ID.get(id));
 const mode=game.kind==='poll'?'poll':questions.every(q=>q.image)?'picture':'quiz';
 const saved=game.selection;
 if(saved&&saved.mode===mode&&typeof saved.category==='string'&&(!saved.category||CATEGORIES.includes(saved.category)&&questions.every(q=>categoryLabel(q.category)===saved.category)))return {mode,category:mode==='picture'?'':saved.category};
 const categories=new Set(questions.map(q=>categoryLabel(q.category)));
 return {mode,category:mode!=='picture'&&categories.size===1?[...categories][0]:''};
}
const same=(a,b)=>a.mode===b.mode&&a.category===b.category;
const read=(storage,key)=>{try{return restore(JSON.parse(storage.getItem(key)));}catch{return null;}};
export function loadSession(storage,requested){
 const latest=read(storage,SESSION_KEY);
 if(!requested)return {game:latest,other:false};
 if(latest&&same(selectionFor(latest),requested))return {game:latest,other:false};
 const cached=read(storage,slot(requested));
 if(cached&&same(selectionFor(cached),requested))return {game:cached,other:false};
 return {game:null,other:!!latest};
}
export function saveSession(storage,game,selection){
 const latest=read(storage,SESSION_KEY);
 // Archive before changing the "last played" alias. Other topic saves stay intact.
 if(latest)storage.setItem(slot(selectionFor(latest)),JSON.stringify(latest));
 if(game){game.selection=selection;const value=JSON.stringify(game);storage.setItem(slot(selection),value);storage.setItem(SESSION_KEY,value);}
 else{
  if(selection)storage.removeItem(slot(selection));
  if(!latest||!selection||same(selectionFor(latest),selection))storage.removeItem(SESSION_KEY);
 }
}
