const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const BASE=process.env.TARSAS_BASE||'http://127.0.0.1:8765/tarsas/kozos-kviz/';
(async()=>{
 const b=await chromium.launch();
 try{
  const p=await b.newPage({viewport:{width:390,height:650},hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(BASE);
  await p.locator('.topic-card').filter({hasText:'Filmek'}).click();
  assert.equal(await p.locator('#local-category').inputValue(),'Filmek');
  await p.locator('#local-names').fill('Anna');await p.locator('form button').click();await p.getByRole('button',{name:'Készen állok'}).tap();
  const film=await p.locator('.question').innerText();assert.match(await p.locator('.question-meta').innerText(),/Filmek/);
  await p.getByRole('link',{name:'Kilépés · játék mentése'}).click();await p.locator('.topic-card').filter({hasText:'Zene'}).click();
  assert.equal(await p.locator('#local-category').inputValue(),'Zene');await p.locator('#local-names').fill('Dani');await p.locator('form button').click();await p.getByRole('button',{name:'Készen állok'}).tap();
  assert.match(await p.locator('.question-meta').innerText(),/Zene/);assert.notEqual(await p.locator('.question').innerText(),film);
  await p.getByRole('link',{name:'Kilépés · játék mentése'}).click();await p.locator('.topic-card').filter({hasText:'Filmek'}).click();assert.equal(await p.locator('.question').count(),0);await p.getByRole('button',{name:'Mentett játék folytatása'}).click();assert.equal(await p.locator('.question').innerText(),film);
  await p.getByRole('link',{name:'Kilépés · játék mentése'}).click();await p.getByRole('link',{name:'Képes: ki kicsoda?'}).click();assert.equal(await p.locator('#local-kind').inputValue(),'picture');
  await p.goto(BASE);await p.locator('.topic-card').filter({hasText:'Beszélgetős'}).click();assert.equal(await p.locator('#local-kind').inputValue(),'poll');
  for(const [title,category] of [['Tudomány','Biológia'],['Világjáró','Földrajz'],['Retró','Retró és popkultúra']]){await p.goto(BASE);await p.locator('.topic-card').filter({hasText:title}).click();assert.equal(await p.locator('#local-category').inputValue(),category);await p.locator('#local-names').fill('Anna');await p.locator('form button').click();await p.getByRole('button',{name:'Készen állok'}).tap();assert.match(await p.locator('.question-meta').innerText(),new RegExp(category));}
  console.log('PASS témakártyák: Filmek/Zene külön játék, Filmek mentése folytatható, képes és szavazás saját setup');
  const sizes=[[320,480],[375,580],[390,600],[430,700],[768,900],[1024,768],[1440,900],[844,390]];
  let checks=0;
  for(const theme of ['light','dark'])for(const [width,height] of sizes)for(const kind of ['quiz','poll','picture'])for(const phase of ['ready','question','reveal']){
   await p.setViewportSize({width,height});await p.goto(BASE+'helyi.html');
   await p.evaluate(async({theme,kind,phase})=>{
    TarsasTheme.set(theme);
    const {BANK}=await import('./bank.mjs');const {createGame,begin,answer}=await import('./local-logic.mjs?v=70');const {saveSession}=await import('./local-sessions.mjs?v=70');
    const g=createGame(['Anna'],Math.random,{kind,adult:kind==='poll'});
    if(kind!=='picture'){
     const q=BANK.filter(q=>q.kind===kind).sort((a,b)=>(b.text.length+Math.max(...b.answers.map(a=>a.length))*3)-(a.text.length+Math.max(...a.answers.map(a=>a.length))*3))[0];
     const i=g.order.indexOf(q.id);if(i>=0)[g.order[0],g.order[i]]=[g.order[i],g.order[0]];else g.order[0]=q.id;
    }
    if(phase!=='ready')begin(g);if(phase==='reveal')answer(g,0);saveSession(localStorage,g,{mode:kind,category:''});
   },{theme,kind,phase});
   await p.goto(BASE+'helyi.html?resume=1');await p.waitForFunction(()=>document.documentElement.style.getPropertyValue('--play-height'));
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const layout=await p.evaluate(()=>{
    const stage=document.querySelector('.game-stage'),nodes=[...stage.querySelectorAll('.option,[data-local=begin],[data-local=next],[data-local=pass],.play-exit,.play-theme')];
    return {page:document.documentElement.scrollHeight,width:document.documentElement.scrollWidth,height:innerHeight,vw:innerWidth,stage:stage.scrollHeight,box:stage.clientHeight,controls:nodes.map(n=>({text:n.textContent,top:n.getBoundingClientRect().top,bottom:n.getBoundingClientRect().bottom,height:n.getBoundingClientRect().height,overflow:n.scrollHeight>n.clientHeight+1}))};
   });
   assert.ok(layout.page<=height+1&&layout.width<=width+1&&layout.stage<=layout.box+1&&layout.controls.every(n=>n.top>=0&&n.bottom<=height+1&&n.height>=44&&!n.overflow),JSON.stringify({theme,width,height,kind,phase,layout}));
   if(width===390&&kind==='quiz'&&phase==='question')await p.screenshot({path:`/tmp/v70-screen-${theme}.png`,fullPage:true});
   checks++;
  }
  assert.deepEqual(errors,[]);console.log('PASS',checks,'egy képernyős nézet: 8 viewport × 2 téma × 3 mód × 3 állapot, minden vezérlő látható, min. 44 px, nincs tartalomvágás vagy görgetés');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
