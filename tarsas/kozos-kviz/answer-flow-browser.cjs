const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const BASE=process.env.TARSAS_BASE||'http://127.0.0.1:8765/tarsas/kozos-kviz/';
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const theme of ['light','dark']){
   const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:'reduce'});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.clock.install();
   await page.goto(BASE+'helyi.html?mode=poll');
   await page.evaluate(t=>TarsasTheme.set(t),theme);
   await page.locator('#local-names').fill('Anna');
   await page.locator('#local-adult').check();
   await page.locator('form button').click();
   for(let turn=0;turn<8;turn++){
    assert.equal(await page.getByRole('button',{name:'Új játék',exact:true}).count(),0);
    await page.getByRole('button',{name:'Készen állok'}).tap();
    assert.equal(await page.locator('#local-timer').count(),0);
    assert.deepEqual(await page.locator('.option b').allTextContents(),['A','B','C','D']);
    if(turn===0){
     await page.clock.fastForward(90000);
     await page.reload();
     assert.equal(await page.locator('button.option:enabled').count(),4);
    }
    await page.locator(`button.option[data-choice="${turn%4}"] span`).tap();
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('tarsas.quiz.local.v1')));
    assert.equal(saved.votes[turn],turn%4);
    assert.equal(await page.locator('button.option').count(),0);
    assert.equal(await page.getByRole('button',{name:'Új játék',exact:true}).count(),0);
    if(turn===0){
     await page.getByRole('link',{name:'Kilépés · játék mentése'}).click();
     await page.goto(BASE+'helyi.html');
     assert.equal(await page.locator('.question').count(),0);await page.getByRole('button',{name:'Mentett játék folytatása'}).click();
     assert.equal(await page.locator('.state').count(),1);
     assert.equal(await page.locator('#local-setup').count(),0);
    }
    await page.getByRole('button',{name:turn===7?'Végeredmény':'Következő játékos'}).tap();
   }
   await page.getByRole('button',{name:'Új játék',exact:true}).tap();
   await page.locator('#local-kind').selectOption('quiz');
   await page.locator('#local-names').fill('Anna');
   await page.locator('form button').click();
   await page.getByRole('button',{name:'Készen állok'}).tap();
   await page.clock.fastForward(26000);
   assert.match(await page.locator('.state').innerText(),/Lejárt az idő/);
   assert.equal(await page.locator('button.option').count(),0);
   assert.equal(await page.locator('.answer-review li').count(),0);
   assert.equal(await page.getByRole('button',{name:'Új játék',exact:true}).count(),0);
   assert.deepEqual(errors,[]);
   await context.close();
   console.log('PASS',theme,': mind a 4 válasz érintéssel, 90 mp + reload utáni szavazás, egyedi A–D, kilépés/folytatás, új játék csak a végén, kvízlejárat');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
