import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,begin,answer} from './local-logic.mjs';
import {SESSION_KEY,requestedSelection,loadSession,saveSession} from './local-sessions.mjs';
const memory=()=>{const map=new Map();return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};};
test('A témalinkek nem állítják vissza másik kategória vagy mód játékát',()=>{
 const store=memory(),film={mode:'quiz',category:'Filmek'},music={mode:'quiz',category:'Zene'},picture={mode:'picture',category:''},poll={mode:'poll',category:''};
 const a=createGame(['Anna'],Math.random,{category:'Filmek'});saveSession(store,a,film);
 assert.equal(loadSession(store,music).game,null);assert.equal(loadSession(store,picture).game,null);assert.equal(loadSession(store,poll).game,null);
 // Merely opening another topic must not overwrite the existing game.
 assert.deepEqual(JSON.parse(store.getItem(SESSION_KEY)).order,a.order);
 const b=createGame(['Dani'],Math.random,{category:'Zene'});saveSession(store,b,music);
 assert.deepEqual(loadSession(store,film).game.order,a.order);assert.deepEqual(loadSession(store,music).game.order,b.order);
 begin(b,100);answer(b,0,101);saveSession(store,b,music);
 assert.equal(loadSession(store,music).game.phase,'reveal');assert.equal(loadSession(store,film).game.phase,'ready');
 saveSession(store,null,music);assert.deepEqual(loadSession(store,film).game.order,a.order);assert.equal(loadSession(store,music).game,null);
});
test('Régi mentés megmarad, az utoljára játszott parti paraméter nélküli címen folytatható',()=>{
 const store=memory(),legacy={version:1,players:['Régi'],scores:[0],order:[0,1,2,3,4,5,6,7],turn:0,phase:'ready',deadline:0,choice:null};
 store.setItem(SESSION_KEY,JSON.stringify(legacy));assert.deepEqual(loadSession(store,null).game,legacy);
 assert.equal(loadSession(store,{mode:'picture',category:''}).game,null);assert.deepEqual(JSON.parse(store.getItem(SESSION_KEY)),legacy);
 assert.deepEqual(requestedSelection('?category=Filmek'),{mode:'quiz',category:'Filmek'});assert.deepEqual(requestedSelection('?mode=picture&category=Filmek'),{mode:'picture',category:''});assert.equal(requestedSelection(''),null);
});
