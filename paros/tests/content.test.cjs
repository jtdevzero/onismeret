'use strict';
// A kártyák tartalmi ellenőrzése böngésző nélkül: tiltott témák, hossz, majdnem-ismétlés, csomagméret.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','data.js'),'utf8'),ctx);
const {PAIR_DATA:D,PAIR_PACKS:P}=ctx.window;
const text=c=>typeof c==='string'?c:Array.isArray(c)?c[0]:c.t;
const packs=[...Object.entries(D).map(([k,v])=>({id:'alap:'+k,cards:v})),
 ...Object.values(P).flat().map(p=>({id:p.id,cards:[...(p.items||[]),...(p.truth||[]),...(p.dare||[])]})),
 {id:'szerepjatek',cards:ctx.window.PAIR_SCENES.flatMap(c=>[c.t,...c.detail])}];
packs.push({id:'jackpot',cards:require('../jackpot-core.js').categories.flatMap(c=>c.tasks)});
const BANNED=[/fojt/i,/légszomj|levegőt (?:se|ne)/i,/nyilvános|parkban szex|autóban szex/i,/\bvér/i,/kiskorú|iskolá|tanár|\bdiák/i,/kényszer|erőszak/i,/részeg/i,/\balvó\b|alszik.*(?:dug|szex)/i,/vérfertőz|testvér|mostoha/i];
const tri=s=>{s=s.toLowerCase();const t=new Set();for(let i=0;i<s.length-2;i++)t.add(s.slice(i,i+3));return t;};
const sim=(a,b)=>{const x=tri(a),y=tri(b);let n=0;x.forEach(v=>{if(y.has(v))n++;});return 2*n/(x.size+y.size);};

test('nincs tiltott téma egyetlen kártyán sem',()=>{
 // A fojtogatásról csak beszélgetőkérdés lehet a Tabuk nélkül csomagban; kihívás, kívánság vagy pörgetés soha.
 const discussable=(p,t,re)=>re===BANNED[0]&&p.id==='taboo'&&/\?$/.test(t);
 for(const p of packs)for(const c of p.cards)for(const re of BANNED)assert.ok(!re.test(text(c))||discussable(p,text(c),re),`${p.id}: ${text(c)} (${re})`);
});
test('minden kártya legfeljebb 110 karakter',()=>{
 for(const p of packs)for(const c of p.cards)assert.ok(text(c).length<=110,`${p.id}: ${text(c)}`);
});
test('nincs pontos vagy majdnem-ismétlés egy csomagon belül',()=>{
 for(const p of packs){const t=p.cards.map(text);
  for(let i=0;i<t.length;i++)for(let j=i+1;j<t.length;j++)assert.ok(sim(t[i],t[j])<.85,`${p.id}: „${t[i]}” ~ „${t[j]}”`);}
});
test('nincs pontosan ismétlődő kérdés különböző csomagok között',()=>{
 const seen=new Map();
 for(const p of packs.filter(p=>p.id!=='szerepjatek'&&p.id!=='jackpot'))for(const c of p.cards){
  const t=text(c).toLocaleLowerCase('hu').replace(/[^\p{L}\p{N}]/gu,'');
  assert.ok(!seen.has(t),`${p.id}: „${text(c)}” már szerepel itt: ${seen.get(t)}`);
  seen.set(t,p.id);
 }
});
test('nincs 90% feletti szöveghasonlóság különböző kérdéscsomagok között',()=>{
 const cards=packs.filter(p=>!['szerepjatek','jackpot'].includes(p.id))
  .flatMap(p=>p.cards.map(c=>({pack:p.id,t:text(c),grams:tri(text(c))})));
 for(let i=0;i<cards.length;i++)for(let j=i+1;j<cards.length;j++){
  const a=cards[i],b=cards[j];
  if(a.pack===b.pack)continue;
  let common=0;
  for(const gram of a.grams)if(b.grams.has(gram))common++;
  assert.ok(2*common/(a.grams.size+b.grams.size)<.9,`${a.pack} / ${b.pack}: „${a.t}” ~ „${b.t}”`);
 }
});
test('minden csomag elég nagy a leghosszabb körhöz',()=>{
 for(const p of packs)assert.ok(p.cards.length>=12,`${p.id}: ${p.cards.length}`);
});
test('a jelölők ismert címkéket használnak',()=>{
 const tags=new Set(['anal','oral','testnedv','fajdalom','kotozes','foto','szerep','jatekszer','harmadik','mult','erintes','meztelen','pozicio']);
 for(const p of packs)for(const c of p.cards){const t=Array.isArray(c)?c[3]?.tags||[]:c.tags||[];for(const x of t)assert.ok(tags.has(x),`${p.id}: ismeretlen címke ${x}`);}
});
test('az új humoros csomagok 18+ nélkül elérhetőek és 24 külön elemet tartalmaznak',()=>{
 const funny=P.closer.find(p=>p.id==='abszurd');
 const dilemmas=P.radar.find(p=>p.id==='dilemmas');
 for(const p of [funny,dilemmas]){
  assert.ok(p&&!p.adult,`${p?.id||'hiányzó csomag'}: 18+ nélkül elérhető`);
  assert.equal(p.items.length,24,`${p.id}: pontosan 24 elem`);
 }
 assert.ok(dilemmas.items.every(c=>Array.isArray(c)&&c.length>=3&&c[1]&&c[2]));
});

test('a passzolást egyetlen kihívás sem bünteti',()=>{
 for(const p of packs)for(const c of p.cards){
  const t=text(c);
  assert.ok(!/büntetés[^.!?]*ha passzol|passzol[^.!?]*büntetés/i.test(t),p.id+': '+t);
 }
});
