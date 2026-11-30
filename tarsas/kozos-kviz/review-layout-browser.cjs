'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const edits=JSON.parse(fs.readFileSync(path.join(__dirname,'../../docs/content-audit/quiz-corrections.json'),'utf8'));
const ids=edits.map(e=>e.id),base=process.env.TARSAS_BASE||'http://127.0.0.1:8765/tarsas/kozos-kviz/';
(async()=>{const browser=await chromium.launch();try{
 const page=await browser.newPage({viewport:{width:320,height:600},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'helyi.html');
 const longest=await page.evaluate(async ids=>{
  const {BANK}=await import('./bank.mjs?v=70');
  return BANK.filter(q=>q.kind==='quiz'&&ids.includes(q.id)).sort((a,b)=>(b.text.length+Math.max(...b.answers.map(a=>a.length)))-(a.text.length+Math.max(...a.answers.map(a=>a.length)))).slice(0,12).map(q=>({id:q.id,text:q.text}));
 },ids);
 assert.equal(longest.length,12);
 for(const width of [320,390])for(const q of longest){
  await page.setViewportSize({width,height:600});
  await page.evaluate(async id=>{
   const {BY_ID,categoryLabel}=await import('./bank.mjs?v=70');const {createGame,begin}=await import('./local-logic.mjs?v=70');const {saveSession}=await import('./local-sessions.mjs?v=70');
   localStorage.clear();const q=BY_ID.get(id),category=categoryLabel(q.category),g=createGame(['Miri'],Math.random,{category});const at=g.order.indexOf(id);if(at>=0)[g.order[0],g.order[at]]=[g.order[at],g.order[0]];else g.order[0]=id;begin(g);saveSession(localStorage,g,{mode:'quiz',category});
  },q.id);
  await page.goto(base+'helyi.html?resume=1');await page.locator('.question').waitFor();
  assert.equal(await page.locator('.question').innerText(),q.text,q.id);
  assert.equal(await page.locator('.option').count(),4,q.id);
  const size=await page.evaluate(()=>({width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,w:innerWidth,h:innerHeight}));
  assert.ok(size.width<=size.w+1,`${q.id}: vízszintes túlcsordulás ${width}px-en`);
  assert.ok(size.height<=size.h+1,`${q.id}: függőleges túlcsordulás ${width}px-en`);
 }
 assert.deepEqual(errors,[]);console.log('PASS 12 leghosszabb javított tudáskérdés, 320/390 × 600: négy válasz, teljes szöveg, túlcsordulás nélkül');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
