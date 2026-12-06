#!/usr/bin/env node
/* Merging two devices must neither resurrect deletions nor drop results that only one side holds.
   State that arrives from a file or another device is validated before the app uses it. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=name=>fs.readFileSync(path.join(__dirname,'../src/js',name),'utf8');
const c={console,setTimeout(){return 1;},clearTimeout(){},window:{},localStorage:{getItem:()=>null,setItem(){}},document:{addEventListener(){}},queueCloud(){},renderChips(){},dayNum:()=>100,Date};
vm.createContext(c);vm.runInContext(src('07-state.js')+src('32-sync-between-devices-web-app.js'),c);
const run=text=>vm.runInContext(text,c);
const state=o=>Object.assign({resetAt:0,xp:0,cards:{},lessons:{},settings:{}},o);
let count=0;const ok=(value,message)=>{assert.ok(value,message);count++;},plain=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v)),same=(a,b,message)=>{assert.deepEqual(plain(a),plain(b),message);count++;};

// A deleted own word stays deleted, with its card and its mistake counter.
c.a=state({updatedAt:20,own:{en:[]},gone:{'own:en-own-1':15}});
c.b=state({updatedAt:10,own:{en:[{id:'en-own-1',it:'a',hu:'b'},{id:'en-own-2',it:'c',hu:'d'}]},cards:{'en-own-1':{last:5},'en-own-2':{last:5}},miss:{'en-own-1':2}});
for(const order of ['mergeState(a,b)','mergeState(b,a)']){
  const m=run(order);
  same(m.own.en.map(w=>w.id),['en-own-2'],order+': deleted own word is not resurrected');
  ok(!('en-own-1' in m.cards)&&('en-own-2' in m.cards),order+': only the deleted word loses its card');
  ok(!('en-own-1' in m.miss),order+': the deleted word leaves no mistake counter');
  same(m.gone['own:en-own-1'],15,order+': the tombstone travels on');
}
// Removing the "hard" mark wins over an older mark; marking again later wins over the tombstone.
c.a=state({updatedAt:20,hard:{},gone:{'hard:x':50}});c.b=state({updatedAt:10,hard:{x:1,y:1}});
same(Object.keys(run('mergeState(a,b)').hard),['y'],'an unmarked card is not marked again by the other device');
c.b=state({updatedAt:10,hard:{x:60}});
same(run('mergeState(a,b)').hard.x,60,'a mark set after the removal is kept');
// A lesson released by a lower placement does not come back as skipped.
c.a=state({updatedAt:20,gone:{'lesson:u5':50}});c.b=state({updatedAt:10,lessons:{u5:{placed:true,done:false,at:40},u6:{done:true,best:90}}});
same(Object.keys(run('mergeState(a,b)').lessons),['u6'],'the released placement stays released, finished lessons stay');
c.b=state({updatedAt:10,lessons:{u5:{placed:true,done:false,at:70}}});
ok(run('mergeState(a,b)').lessons.u5,'a newer placement survives the older tombstone');

// Results held by only the older device survive.
c.a=state({updatedAt:99,xp:1,miss:{}});
c.b=state({updatedAt:10,miss:{w:3},wc:{email:{score:14,day:5}},vsize:[{at:1,size:4000}],placement:{en:{at:7,startLevel:'B1'}},readLast:{en:{topic:'t'}}});
let m=run('mergeState(a,b)');
same(m.miss.w,3,'mistake list survives a newer, empty device');
same(m.wc.email.score,14,'writing-course score survives');
same(m.vsize.length,1,'vocabulary-test history survives');
same(m.placement.en.startLevel,'B1','placement result survives');
same(m.readLast.en.topic,'t','last reading survives');
c.a=state({updatedAt:99,wc:{email:{score:9,day:6}},vsize:[{at:2,size:4200}]});m=run('mergeState(a,b)');
same(m.wc.email.score,14,'the better writing score wins');
same(m.vsize.map(x=>x.at),[1,2],'vocabulary tests from both devices are kept in order');

// The same two-week plan on two devices: finished days and tests add up.
const plan=(done,pre,post)=>({at:500,start:100,title:'t',pre,post,test:[],days:[0,1,2].map(i=>({t:'d'+i,done:done.includes(i),score:done.includes(i)?'4/5':undefined,items:[]}))});
c.a=state({updatedAt:99,plan:{en:plan([0],6,null)}});c.b=state({updatedAt:10,plan:{en:plan([1],null,null)}});
for(const order of ['mergeState(a,b)','mergeState(b,a)']){m=run(order);
  same(m.plan.en.days.map(d=>!!d.done),[true,true,false],order+': plan days from both devices count');
  same(m.plan.en.pre,6,order+': the opening test result is kept');}
c.b=state({updatedAt:10,plan:{en:Object.assign(plan([0,1,2],5,8),{at:400})}});
same(run('mergeState(a,b)').plan.en.days.map(d=>!!d.done),[true,false,false],'a different, older plan is not blended in');

// Malformed or hostile state is repaired before use.
m=run(`migrate({xp:"<img>",days:{"1":"\\"><img src=x onerror=alert(1)>","2":7},cards:null,newToday:null,mlog:{},own:{en:[null,{id:"a",it:"x",hu:"y"},{id:1}]},
  pods:{p:{ok:"<b>",n:5}},mock:{b2:[{pct:"<img>",scale:1},null]},log:{"3":{n:"x",ok:1},"4":{n:2,ok:1}},vsize:"no",settings:{goal:"x",lang:5,remind:"bad"}})`);
same(m.xp,0,'non-numeric XP is reset');same(m.days,{2:7},'non-numeric day totals are dropped');
same(m.cards,{},'a missing card map is restored');same(m.newToday,{day:0,n:0},'the daily new-card counter is restored');
same(m.mlog,[],'a malformed mistake log is restored');same(m.own.en.map(w=>w.id),['a'],'malformed own words are dropped');
ok(!('ok' in m.pods.p)&&m.pods.p.n===5,'a non-numeric podcast score is dropped');
same(m.mock.b2,[{pct:0,scale:'1'}],'mock exam results are normalised');same(Object.keys(m.log),['4'],'malformed review log entries are dropped');
same(m.vsize,[],'a malformed list is restored');same([m.settings.goal,m.settings.lang,'remind' in m.settings],[50,'en',false],'malformed settings fall back to defaults');
ok(!/[<>]/.test(JSON.stringify([m.xp,m.days,m.pods,m.mock])),'no markup survives in fields that the views print as numbers');
run('S=migrate({xp:5,days:null})');same(run('streak()'),0,'a file with a broken day map cannot crash the streak');

// The claude.ai build merges with the stored copy instead of overwriting it.
(async()=>{
  Object.assign(c,{P:null,CS:null,D:null,ST:null,PL:null,dailyActive:false,LESSONS:[],stopViews(){},learningViewActive:()=>false,saved:null});
  c.remoteDoc=state({updatedAt:50,xp:40,lessons:{u1:{done:true,best:80}},days:{10:40}});
  c.doc={get:async()=>({exists:true,data:()=>({state:c.remoteDoc})}),set:async value=>{c.saved=value;}};
  run('S=migrate({xp:10,updatedAt:60,lessons:{u2:{done:true,best:70}},days:{10:10,11:10},cards:{},settings:{}});docRef=doc');
  await run('pushRemote()');
  same(Object.keys(c.saved.state.lessons).sort(),['u1','u2'],'lessons finished on both devices are stored');
  same(c.saved.state.xp,40,'the higher XP is kept');same(c.saved.state.days,{10:40,11:10},'day totals from both devices are kept');
  same(run('Object.keys(S.lessons).sort()'),['u1','u2'],'this device also receives the other device\'s lesson');
  let wrote=false;c.saved=null;c.learningViewActive=()=>true;c.doc.set=async()=>{wrote=true;};
  await run('pushRemote()');ok(!wrote,'no overwrite happens while an exercise is open; the save is retried later');
  console.log(`sync-merge-safety: ${count} checks passed`);
})().catch(error=>{console.error(error);process.exit(1);});
