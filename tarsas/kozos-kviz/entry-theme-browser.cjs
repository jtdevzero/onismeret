const{chromium}=require('playwright');const assert=require('node:assert/strict');
const BASE=process.env.TARSAS_BASE||'http://127.0.0.1:8765/tarsas/kozos-kviz/';
(async()=>{const b=await chromium.launch();try{
 const p=await b.newPage({viewport:{width:390,height:600},hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(BASE+'?v=73');
 assert.ok(await p.locator('.topic-card').evaluateAll(nodes=>nodes.every(n=>new URL(n.href).searchParams.get('v')==='73')));
 await p.locator('.topic-card').filter({hasText:'Filmek'}).click();await p.locator('#local-names').fill('Anna');await p.locator('form button').click();await p.getByRole('button',{name:'Készen állok'}).tap();
 const question=await p.locator('.question').innerText();
 assert.equal(new URL(p.url()).searchParams.get('resume'),'1');
 const colours=[];
 for(const theme of ['light','dark']){
  await p.evaluate(t=>TarsasTheme.set(t),theme);
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const values=await p.evaluate(()=>({body:getComputedStyle(document.body).backgroundColor,panel:getComputedStyle(document.querySelector('.game-stage')).backgroundColor,answers:[...document.querySelectorAll('.option')].map(n=>getComputedStyle(n).backgroundColor)}));
  assert.equal(values.body,theme==='light'?'rgb(241, 245, 255)':'rgb(22, 12, 48)');assert.equal(values.panel,theme==='light'?'rgb(255, 255, 255)':'rgb(41, 22, 74)');
  assert.deepEqual(values.answers,['rgb(229, 27, 72)','rgb(25, 84, 237)','rgb(255, 218, 36)','rgb(33, 223, 128)']);colours.push(values.body);
  await p.screenshot({path:`/tmp/v70-entry-${theme}.png`,fullPage:true});
 }
 assert.notEqual(colours[0],colours[1]);await p.locator('.play-theme').tap();assert.equal(await p.locator('html').getAttribute('data-theme'),'light');assert.equal(await p.locator('.question').innerText(),question);
 await p.reload();assert.equal(await p.locator('.question').innerText(),question);
 const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('tarsas.quiz.local.v1')).order);
 // Entry links always show selection. Resume is a separate, explicit action.
 await p.goto(BASE+'helyi.html?v=73');assert.equal(await p.locator('.question').count(),0);assert.equal(await p.locator('#local-setup').count(),1);
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('tarsas.quiz.local.v1')).order),saved);
 await p.getByRole('button',{name:'Mentett játék folytatása'}).tap();assert.equal(await p.locator('.question').innerText(),question);
 await p.goto(BASE+'helyi.html?v=73&category=Filmek');assert.equal(await p.locator('.question').count(),0);assert.equal(await p.locator('#local-category').inputValue(),'Filmek');assert.equal(await p.locator('form button').isDisabled(),true);
 await p.goto(BASE+'helyi.html?v=73&category=Zene');assert.equal(await p.locator('#local-category').inputValue(),'Zene');assert.equal(await p.getByRole('button',{name:'Mentett játék folytatása'}).count(),0);
 for(const kind of ['poll','picture']){await p.goto(BASE+'helyi.html?v=73&mode='+kind);assert.equal(await p.locator('.question').count(),0);assert.equal(await p.locator('#local-kind').inputValue(),kind);}
 assert.deepEqual(errors,[]);console.log('PASS fresh versioned entry, no automatic resume on generic/topic/mode links, explicit resume and reload, distinct light/dark surfaces, vivid answer colours, in-game theme toggle');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
