const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

function launchHarness() {
  const listeners = {};
  const nodes = {
    'launch-room-code': {value:'', attrs:{}, setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},focus(){this.focused=true;}},
    'launch-code-help': {textContent:''}
  };
  const visited=[];
  const context={
    V:{home:()=>'<section class="portal-hero">Régi kiemelés</section><section id="jatekok"><div class="games"><button class="game">Szóbomba</button></div></section>'},
    A:{},esc:x=>String(x).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'),
    document:{getElementById:id=>nodes[id],addEventListener:(type,fn)=>{listeners[type]=fn;},querySelectorAll:()=>[]},
    location:{assign:url=>visited.push(url)},matchMedia:()=>({matches:true}),queueMicrotask
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../launcher.js'),'utf8'),context);
  return {context,nodes,listeners,visited};
}

test('Prémium indító nem duplázza a régi hero blokkot, és megőrzi a katalógust',()=>{
  const {context}=launchHarness();
  const html=context.V.home();
  assert.match(html,/Játék indítása/);
  assert.match(html,/launch-game-search/);
  assert.match(html,/Szóbomba/);
  assert.doesNotMatch(html,/Régi kiemelés/);
});
test('Szobakódos csatlakozás érvénytelen kód esetén nem navigál',()=>{
  const {context,nodes,visited}=launchHarness();
  nodes['launch-room-code'].value='BAD';
  context.A.launchJoin();
  assert.equal(visited.length,0);
  assert.equal(nodes['launch-room-code'].attrs['aria-invalid'],'true');
});
test('Szobakódos csatlakozás helyes kódot továbbít',()=>{
  const {context,nodes,visited}=launchHarness();
  nodes['launch-room-code'].value='abc234';
  context.A.launchJoin();
  assert.equal(visited.length,1);
  assert.match(visited[0],/\?room=ABC234$/);
});
