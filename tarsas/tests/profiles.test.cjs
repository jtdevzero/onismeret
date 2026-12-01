const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');

function harness(){
  const saved=new Map();
  const S={players:['Anna','Béla']};
  const R={results:[{game:'bomb',entries:[{name:'Anna',points:20},{name:'Béla',points:10}]}]};
  const A={};
  const V={players:()=>'<form id="original-players">Meglévő névsor</form>'};
  const context={S,R,A,V,localStorage:{getItem:key=>saved.get(key)||null,setItem:(key,value)=>saved.set(key,value)},esc:s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../profiles.js'),'utf8'),context);
  return {S,R,A,V,saved};
}
test('A profilok a régi játékosnévsort megőrzik, és eredménystatisztikát mutatnak',()=>{
  const h=harness(),html=h.V.players();
  assert.match(html,/original-players/);
  assert.match(html,/Anna/);
  assert.match(html,/1 eredmény · 1 első hely/);
});
test('A tizenkét avatár közül választás menthető a játékosnévhez',()=>{
  const h=harness();
  assert.equal((h.V.players().match(/data-a="profileAvatar"/g)||[]).length,24);
  h.A.profileAvatar('0:dragon');
  assert.equal(h.S.avatarPrefs.Anna,'dragon');
  assert.match(h.V.players(),/class="profile-face"[^>]*>\s*<span class="studio-avatar-art" style="--avatar-x:100%;--avatar-y:50%"/);
  assert.match(h.V.players(),/aria-label="Sárkány" aria-pressed="true"/);
  assert.equal(h.A.profileAvatar('0:unknown'),false);
});
test('Az aktív játékos ugyanazt a kulcsot használja, mint a közös session',()=>{
  const h=harness();
  h.A.profileActive('1');
  assert.equal(h.saved.get('tarsas.shared.activePlayer.v1'),'"Béla"');
  assert.match(h.V.players(),/Aktív játékos/);
  assert.equal(h.A.profileActive('99'),false);
});
