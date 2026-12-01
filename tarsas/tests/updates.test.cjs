const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');

const source=fs.readFileSync(path.join(__dirname,'../updates.js'),'utf8');
function harness({waiting=true,online=true}={}) {
  const listeners={};
  const workerMessages=[];
  const worker={postMessage:message=>workerMessages.push(message)};
  const registration={waiting:waiting?worker:null,active:{},installing:null,updates:0,addEventListener(type,fn){listeners['reg:'+type]=fn;},update(){this.updates++;return Promise.resolve();}};
  const nodes={offlineStatus:{textContent:''},updatePanel:{hidden:true},updateButton:{disabled:false,textContent:'Frissítés most',addEventListener(type,fn){listeners['button:'+type]=fn;}}};
  let reloads=0;
  const serviceWorker={register:async()=>registration,addEventListener(type,fn){listeners['sw:'+type]=fn;}};
  const context={navigator:{serviceWorker,onLine:online},location:{protocol:'https:',reload(){reloads++;}},window:{addEventListener(type,fn){listeners['win:'+type]=fn;}},document:{hidden:false,getElementById:id=>nodes[id],addEventListener(type,fn){listeners['doc:'+type]=fn;}}};
  vm.runInNewContext(source,context);
  return {nodes,listeners,workerMessages,registration,get reloads(){return reloads;}};
}
test('Várakozó PWA frissítés csak felhasználói kattintásra aktiválódik',async()=>{
  const h=harness();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(h.nodes.updatePanel.hidden,false);
  assert.equal(h.workerMessages.length,0);
  h.listeners['button:click']();
  assert.equal(h.workerMessages.length,1);
  assert.equal(h.workerMessages[0].type,'TARSAS_ACTIVATE_UPDATE');
  assert.equal(h.reloads,0);
  h.listeners['sw:controllerchange']();
  assert.equal(h.reloads,1);
});
test('Offline és láthatósági események megőrzik a státuszt és az ellenőrzést',async()=>{
  const h=harness({waiting:false,online:false});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(h.nodes.updatePanel.hidden,true);
  assert.match(h.nodes.offlineStatus.textContent,/Offline mód/);
  h.listeners['doc:visibilitychange']();
  assert.equal(h.registration.updates,0);
});
