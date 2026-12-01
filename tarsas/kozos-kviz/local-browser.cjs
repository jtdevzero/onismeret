const {chromium}=require('playwright');const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch();try{
 const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8765/tarsas/kozos-kviz/',{waitUntil:'networkidle'});await page.getByRole('link',{name:'Helyi kvíz indítása'}).click();
 await page.addScriptTag({path:require.resolve('axe-core')});
 const audit=await page.evaluate(()=>axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}));assert.deepEqual(audit.violations.map(v=>v.id),[]);
 for(const width of [320,375,390,430,768,1024,1440]){await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}
 await page.clock.install({time:new Date('2026-11-30T00:00:00Z')});await page.clock.pauseAt(new Date('2026-11-30T00:00:01Z'));
 await page.setViewportSize({width:390,height:844});await page.locator('#local-names').fill('Anna, Dani');await page.getByRole('button',{name:'Helyi játék indítása'}).click();
 for(let turn=0;turn<16;turn++){
  await page.getByRole('button',{name:'Készen állok'}).click();
  const index=await page.evaluate(async()=>{const {questionFor}=await import('./local-logic.mjs');const g=JSON.parse(localStorage.getItem('tarsas.quiz.local.v1'));return questionFor(g).correct;});
  await page.locator(`[data-choice="${index}"]`).click();assert.ok((await page.locator('.state').innerText()).match(/Talált! \+\d+ pont/));
  if(turn===0){await page.reload();assert.ok((await page.locator('.state').innerText()).match(/Talált! \+\d+ pont/));}
  await page.getByRole('button',{name:turn===15?'Végeredmény':'Következő játékos'}).click();
 }
 assert.ok((await page.locator('h1').innerText()).includes('Közös győzelem'));assert.equal(await page.getByText('8000 pont',{exact:true}).count(),2);
 await page.getByRole('button',{name:'Új játék',exact:true}).click();await page.locator('#local-names').fill('Évi');await page.getByRole('button',{name:'Helyi játék indítása'}).click();
 await page.getByRole('button',{name:'Készen állok'}).click();await page.clock.fastForward(31000);assert.ok((await page.locator('.state').innerText()).includes('Lejárt'));
 assert.deepEqual(errors,[]);
 // The parent PWA owns offline caching; verify a real installed shell.
 await page.goto('http://127.0.0.1:8765/tarsas/');await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await page.context().setOffline(true);
 await page.goto('http://127.0.0.1:8765/tarsas/kozos-kviz/helyi.html');await page.getByRole('button',{name:'Mentett játék folytatása'}).click();await page.getByRole('button',{name:'Következő játékos'}).waitFor();assert.ok((await page.locator('.state').innerText()).includes('Lejárt'));await page.context().setOffline(false);
 console.log('PASS helyi kvíz: 7 viewport, 2 játékos, 16 kérdés, holtverseny, mentés, időtúllépés, offline folytatás');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
