#!/usr/bin/env node
/* C1 and business English expansion: content integrity (ids, counts, recorded audio) and the new views
   (C1 Use of English sets, note-taking, mediation in mock exams, business role-plays, presentation practice). */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{const u=decodeURIComponent(new URL(req.url,'http://local').pathname),f=path.join(ROOT,u.endsWith('/')?u+'index.html':u);if(!f.startsWith(ROOT+path.sep)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end();}res.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);});
let browser,count=0;const errors=[],uploads=[];function check(v,title){assert.ok(v,title);count++;console.log('  ✓ '+title);}
const data=n=>JSON.parse(fs.readFileSync(path.join(ROOT,'data',n),'utf8'));
const audio=n=>{const f=path.join(ROOT,'audio',n+'.json');return fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):null;};

/* ---------- content ---------- */
const en=data('en.json'),units=en.units,byTrack=t=>units.filter(u=>u.track===t);
check(byTrack('c1').length===20&&byTrack('biz').length===24&&byTrack('c2').length===4&&en.tracks.c2,'tracks: 20 C1, 24 business and 4 C2 taster lessons');
check(new Set(units.map(u=>u.id)).size===units.length&&units.every(u=>/^(en-[ubacd]\d+)$/.test(u.id)),'lesson ids are unique and match the progress-key pattern');
const itemIds=units.flatMap(u=>u.items.map(i=>i.id));
check(new Set(itemIds).size===itemIds.length&&units.every(u=>u.items.every(i=>i.id.startsWith(u.id+'-')&&i.it&&i.hu)),'card ids are unique and belong to their lesson');
check(units.every(u=>fs.existsSync(path.join(ROOT,'img',(u.img||u.id)+'.webp'))),'every lesson has a picture (its own or a named existing one)');
const missingAudio=[];const need=(bundle,text)=>{const b=audio(bundle);if(!b||typeof b[text]!=='string'||b[text].length<400)missingAudio.push(bundle+': '+text);};
units.forEach(u=>u.items.forEach(i=>need(u.id,i.it)));
const core=data('core-en.json'),c1=core.levels.find(L=>L.level==='C1');
check(c1&&c1.words.length>=1000&&new Set(c1.words.map(w=>w.id)).size===c1.words.length&&c1.words.every(w=>/^en-core-c1-\d+$/.test(w.id)&&/^core-en-c1-\d+$/.test(w.b)),'C1 core vocabulary: over 1000 words with stable ids and audio bundles');
const lower=new Set(core.levels.filter(L=>L.level!=='C1').flatMap(L=>L.words.map(w=>w.it.toLowerCase())));
check(c1.words.every(w=>!lower.has(w.it.toLowerCase())),'C1 core words do not repeat the A1–B2 lists');
c1.words.forEach(w=>need(w.b,w.it));
const packs=data('packs-en.json').packs;
check(packs.length===21&&['finance','erp','hr','legal','logistics','sales'].every(id=>packs.some(p=>p.id===id&&p.items.length===24)),'six professional word packs');
packs.forEach(p=>p.items.forEach(x=>{need('pk-en-'+p.id,x.it);need('pk-en-'+p.id,x.ex);}));
const pods=data('podcasts-en.json').podcasts;
check(pods.length===33&&pods.filter(p=>p.notes).length===3&&pods.filter(p=>p.notes).every(p=>p.notes.length===8&&p.notes.every(n=>n.q.split('___').length===2&&n.a)),'eight new podcasts, three with note-taking tasks');
check(pods.every(p=>p.lines.every(l=>p.cast[l.s])&&fs.existsSync(path.join(ROOT,'img',(p.img||'pod-'+p.id)+'.webp'))),'podcast lines have a cast voice and every podcast a picture');
pods.forEach(p=>p.lines.forEach(l=>need('pod-'+p.id,l.it)));
const mocks=data('mock-en.json').mocks;
check(['euro-c1','ecl-c1','biz'].every(id=>mocks.some(m=>m.id===id))&&mocks.filter(m=>m.parts.some(p=>p.type==='mediation'&&p.source&&p.task&&p.points.length)).length===2,'Euroexam and ECL style mocks with mediation, and a business mock');
check(mocks.every(m=>m.parts.filter(p=>p.type==='writing').length<=1&&m.parts.filter(p=>p.type==='mediation').length<=1),'a mock has at most one essay and one mediation part');
mocks.forEach(m=>m.parts.forEach(p=>(p.lines||[]).forEach(l=>need('mock-en-'+m.id,l.it))));
const serials=data('serials-en.json').serials,s4=serials.find(s=>s.id==='s4');
check(s4&&s4.chapters.length===6&&s4.chapters.every(c=>c.lines.length>=8&&c.questions.length===2),'business serial story in six chapters');
serials.forEach(s=>s.chapters.forEach(c=>c.lines.forEach(l=>need('ser-en-'+s.id,l.it))));
check(missingAudio.length===0,'every lesson, core word, pack, podcast, mock and serial line has recorded audio'+(missingAudio.length?` (missing ${missingAudio.length}, e.g. ${missingAudio[0]})`:''));
const exam=data('exam-en.json');
check(['c1mc','c1oc','c1wf','c1kwt'].every(k=>exam[k]&&exam[k].items.length>=24)&&exam.c1mc.items.every(q=>q.o[0]===q.a&&new Set(q.o).size===4)&&exam.c1oc.items.every(q=>q.q.split('___').length===2&&!/\s/.test(q.a)),'C1 Use of English: four task types with valid items');
const writing=data('writing-en.json').modules;
check(writing.length===13&&writing.filter(m=>m.cat==='c1').length===4&&writing.filter(m=>m.cat==='biz').length===5&&writing.every(m=>m.parts.length===3&&m.task&&m.drill.every(q=>q.o[0]===q.a)),'writing course: 4 C1 and 5 business modules');
check(data('offline-en.json').reads.filter(r=>r.level==='C2').length===2,'two C2 readings');

/* ---------- views ---------- */
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await chromium.launch({...(process.env.PW_CHROMIUM?{executablePath:process.env.PW_CHROMIUM}:{}),args:['--no-proxy-server']});
  const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!['GET','HEAD'].includes(r.method()))uploads.push(r.url());});
  await ctx.addInitScript(()=>{if(!localStorage.getItem('parliamo.v1'))localStorage.setItem('parliamo.v1',JSON.stringify({onboarded:true,settings:{lang:'en',sound:false}}));});
  await p.goto(`http://127.0.0.1:${server.address().port}/`);await p.waitForSelector('#hRound');
  await p.evaluate(()=>{
    window.__aiCalls=[];getSample=async()=>{
      const request=(kind,prompt,opts)=>new Promise(resolve=>window.__aiCalls.push({kind,prompt,signal:opts&&opts.signal,resolve}));
      const sample=(prompt,opts)=>request('text',prompt,opts);sample.json=(prompt,opts)=>request('json',prompt,opts);return sample;
    };say=async()=>{};
  });
  const tick=()=>p.evaluate(()=>new Promise(r=>setTimeout(r,0)));
  const begin=async action=>{const i=await p.evaluate(()=>window.__aiCalls.length);await action();await p.waitForFunction(i=>window.__aiCalls.length===i+1,i);return i;};
  const reply=async(i,data)=>{await p.evaluate(({i,data})=>window.__aiCalls[i].resolve(data),{i,data});await tick();};
  const XSS='<img src=x onerror="window.__unsafe=1">';

  check(await p.evaluate(()=>LESSONS.length===96&&LG().levels.includes('C2')&&LESSONS.filter(L=>L.level==='C2').length===4&&SCEN.filter(s=>s.biz).length===5),'course loads 96 lessons, the C2 level and five business role-plays');
  await p.evaluate(()=>{S.lessons['en-d1']={done:true,best:90};S.lessons['en-c20']={done:true,best:80};pruneState();});
  check(await p.evaluate(()=>!!S.lessons['en-d1']&&!!S.lessons['en-c20']),'progress of the new C1 and C2 lessons survives pruning');

  /* C1 open cloze: exact word only, alternatives accepted. */
  await p.evaluate(()=>{go('gyakorlas');renderExam();});
  check(await p.locator('[data-x="c1mc"],[data-x="c1oc"],[data-x="c1wf"],[data-x="c1kwt"]').count()===4,'exam prep lists the four C1 sets');
  await p.click('[data-x="c1oc"]');await p.waitForSelector('#xans');
  const oc=await p.evaluate(()=>({a:EX.queue[EX.pos].a,k:EX.k}));
  await p.fill('#xans',oc.a+'x');await p.click('#xgo');
  check(await p.evaluate(()=>EX.n===1&&EX.ok===0&&examResult('c1oc').n===1),'open cloze rejects a near miss and counts under its own key');
  await p.click('#xgo');const oc2=await p.evaluate(()=>EX.queue[EX.pos].a);await p.fill('#xans',oc2.toUpperCase());await p.click('#xgo');
  check(await p.evaluate(()=>EX.ok===1),'open cloze accepts the right word regardless of case');
  await p.evaluate(()=>{renderExam();});await p.click('[data-x="c1mc"]');await p.waitForSelector('[data-o]');await p.click('[data-o="0"]');
  check(await p.evaluate(()=>D.k==='exam-c1mc'&&examResult('c1mc').n===1),'C1 multiple choice keeps its own statistics');

  /* Note-taking on a lecture. */
  await p.evaluate(()=>{go('gyakorlas');renderPods();});await p.click('[data-p="en-p31"]');await p.click('#pdNotes');await p.waitForSelector('[data-nt]');
  await p.evaluate(()=>{PD.p.notes.forEach((n,k)=>{PD.notes[k]=k===0?'definitely wrong':k===1&&n.accept&&n.accept[0]?n.accept[0]:n.a.toUpperCase();});drawPod();});
  const xpBefore=await p.evaluate(()=>S.xp);await p.click('#pdNChk');
  check(await p.evaluate(xp=>PD.notesChk&&S.xp===xp+14&&document.querySelector('.score').textContent.trim()==='7 / 8',xpBefore),'note-taking marks answers (case and listed variants accepted) and awards XP');
  await p.click('#pdQ');check(await p.evaluate(()=>PD.stage==='quiz'),'notes lead on to the comprehension questions');

  /* Mock exam with mediation: two AI-marked parts. */
  await p.evaluate(()=>{go('gyakorlas');});await p.evaluate(()=>new Promise(r=>{renderMocks();const t=setInterval(()=>{if(document.querySelector('[data-mk="euro-c1"]')){clearInterval(t);r();}},20);}));
  await p.click('[data-mk="euro-c1"]');
  const medIndex=await p.evaluate(()=>MK.m.parts.findIndex(x=>x.type==='mediation'));
  await p.evaluate(i=>{MK.pi=i;drawMock();},medIndex);
  check(await p.evaluate(()=>!!document.querySelector('#mkText')&&document.body.textContent.includes('Forrásszöveg magyarul')),'mediation part shows the Hungarian source and a text box');
  await p.fill('#mkText',Array(40).fill('summary').join(' '));
  check(await p.evaluate(()=>MK.med.split(' ').length===40&&MK.text===''),'mediation text is kept apart from the essay');
  await p.evaluate(()=>{MK.m.parts.forEach((pt,pi)=>(pt.questions||pt.items||[]).forEach((q,k)=>{MK.ans[pi+'-'+k]=q.a;}));MK.text=Array(60).fill('word').join(' ');});
  const score={scores:{content:4,communicative:4,organisation:4,language:4},comments:{},band:'C1',summary:'Rendben '+XSS,errors:[],model:'Model.'};
  const first=await begin(()=>p.evaluate(()=>{submitMock(false);}));
  check(await p.evaluate(i=>window.__aiCalls[i].prompt.includes('közvetítési')&&window.__aiCalls[i].prompt.includes('forrásszöveg'),first),'the mediation is marked against its Hungarian source');
  await reply(first,score);await p.waitForFunction(i=>window.__aiCalls.length===i+2,first);await reply(first+1,score);await p.waitForSelector('#mkRes .stat');
  check(await p.evaluate(()=>{const h=S.mock['euro-c1'][0];return h.parts.some(x=>x.t==='mediation'&&x.pct===80)&&h.parts.some(x=>x.t==='writing'&&x.pct===80)&&h.pct>=80;}),'both written parts count in the result');
  check(await p.locator('#mkRes img').count()===0&&!await p.evaluate(()=>window.__unsafe),'examiner feedback is rendered as plain text');

  /* Business role-play: the evaluation asks for register and shows it. */
  await p.evaluate(()=>{stopViews();go('tanar');});await p.waitForSelector('[data-s="biz-price"]');
  const open=await begin(()=>p.click('[data-s="biz-price"]'));await reply(open,{reply:'What discount can you offer?',reply_hu:'Mekkora kedvezményt tud adni?',correction:null,suggestions:[]});
  for(const text of ['We can offer five per cent.','I want you sign today.']){await p.waitForSelector('#cin:not([disabled])');await p.fill('#cin',text);const c=await begin(()=>p.click('#csend'));await reply(c,{reply:'I see.',reply_hu:'Értem.',correction:null,suggestions:[]});}
  await p.waitForSelector('#cSum:not([disabled])');const sum=await begin(()=>p.click('#cSum'));
  check(await p.evaluate(i=>window.__aiCalls[i].prompt.includes('"register"')&&window.__aiCalls[i].prompt.includes('upgrades'),sum),'business role-play evaluation requests register and politeness');
  await reply(sum,{score:7,level:'B2',summary:'Jó.',good:[],fixes:[],register:{score:3,note:'Kissé nyers '+XSS},upgrades:[{said:'I want you sign today.',better:'Would you be in a position to sign today?',why:'Udvariasabb.'}],next:''});
  await p.waitForFunction(()=>document.querySelector('#csum').textContent.includes('Regiszter és udvariasság'));
  check(await p.locator('#csum img').count()===0&&await p.locator('#csum').innerText().then(t=>t.includes('Would you be in a position to sign today?')),'register feedback and more professional wording are shown, escaped');

  /* Presentation practice. */
  await p.evaluate(()=>{stopViews();go('gyakorlas');startDrill('present');});await p.click('[data-pt="project-status"]');await p.waitForSelector('#ptText');
  await p.fill('#ptText','Too short.');await p.click('#ptSend');check(await p.evaluate(()=>window.__aiCalls.every(c=>!c.prompt.includes('prezentációs trénerként'))),'a talk under 60 words is not sent for evaluation');
  await p.fill('#ptText',Array(80).fill('today').join(' '));const talk=await begin(()=>p.click('#ptSend'));
  check(await p.evaluate(i=>window.__aiCalls[i].prompt.includes('Risks and issues'),talk),'the evaluation request contains the slide outline');
  await reply(talk,{scores:{structure:4,signposting:3,language:4,register:5},comments:{structure:'Jó '+XSS},cefr:'B2',summary:'Szép munka.',phrases:[{it:'Let me turn to the risks.',hu:'Térjünk rá a kockázatokra.'}],errors:[],model:'Good morning.'});
  await p.waitForFunction(()=>!!PT.res);
  check(await p.evaluate(()=>{const x=S.spk[S.spk.length-1];return x.fmt==='pres'&&x.band==='16/20'&&x.l==='en';})&&await p.locator('#ptRes img').count()===0,'presentation feedback is saved to the speaking history and rendered safely');
  await p.evaluate(()=>{stopViews();});check(await p.evaluate(()=>PT===null),'leaving the presentation view releases it');

  /* Learning path: goal, daily plan sized by minutes, progress and task launch. */
  const date=new Date(Date.now()+60*864e5).toISOString().slice(0,10);
  await p.evaluate(d=>{S.goal={exam:'biz',date:d,target:'',mins:10,at:Date.now()};go('home');},date);await p.waitForSelector('#goalToday');
  check(await p.locator('#goalToday [data-gt]').count()===2,'ten minutes a day gives two tasks on the home page');
  check(await p.evaluate(()=>{S.goal.mins=40;const a=goalToday(S.goal),b=goalToday(S.goal);return a.length===4&&JSON.stringify(a)===JSON.stringify(b)&&new Set(a.map(x=>x.label)).size===4&&a[0].act.cards===1;}),'forty minutes gives four distinct tasks, stable within the day');
  check(await p.evaluate(()=>{const P=goalProgress(S.goal);return P.pct>=0&&P.pct<=100&&P.parts.length===3&&goalTracks(S.goal).join()==='biz';}),'the path progress of a business goal counts the business track');
  check(await p.evaluate(()=>{const g={exam:'c1a',date:S.goal.date,mins:20};return goalToday(g).length===3&&goalTracks(g).join()==='adv,c1'&&goalMock({exam:'euro'}).join()==='euro-c1';}),'exam goals use the B2 and C1 tracks and their own mocks');
  await p.evaluate(()=>{go('home');});await p.click('#goalToday [data-gt="0"]');
  check(await p.evaluate(()=>route==='kartyak'&&S.goal.did.day===today()&&S.goal.did.keys.length===1),'starting a task opens it and marks it for today');
  await p.evaluate(()=>{S.goal.date='2020-01-01';go('home');});
  check(await p.locator('#goalToday').count()===0,'a past goal date shows no daily plan');
  await p.evaluate(()=>{S.goal=null;});

  /* Writing course groups and C1 core level. */
  await p.evaluate(()=>{go('gyakorlas');renderWCourse();});
  check(await p.locator('[data-wc]').count()===13&&await p.locator('.sec-head').count()===3,'writing course shows 13 modules in three groups');
  await p.evaluate(()=>loadExtra('core'));await p.waitForFunction(()=>!!CORE);
  check(await p.evaluate(()=>{coreOn().C1=true;rebuildCore();return POOL.filter(c=>c.core==='C1').length>900&&!!AUDIO_IDX['albeit'];}),'switching on the C1 core level feeds its words and audio into the card pool');
  check(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'new views fit the mobile viewport');check(uploads.length===0,'all AI responses are mocked without external requests');check(errors.length===0,'no uncaught errors: '+errors.join('; '));
  await ctx.close();console.log(`\n${count} C1 and business checks passed.`);
})().catch(e=>{console.error(e.stack||e);process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();server.close();});
