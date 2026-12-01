'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try {
  for(const width of [320,375,390,430,768,1024,1440]) {
   const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:8765/tarsas/',{waitUntil:'networkidle'});
   await page.addScriptTag({path:require.resolve('axe-core')});
   const a11y=await page.evaluate(()=>axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}));
   assert.deepEqual(a11y.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})),[],`${width}px: axe hibák`);
   const size=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,view:innerWidth}));
   assert.ok(size.scroll<=size.view+3,`${width}px: vízszintes túlcsordulás`);
   assert.equal(await page.locator('#launch-game-search').count(),0);
   const start=await page.locator('.launch-main').boundingBox();
   assert.ok(start.y+start.height<650, 'A játékindítás legyen gyorsan elérhető');
   await page.getByRole('button',{name:'Játékok',exact:true}).click();
   assert.ok(page.url().endsWith('#library'));
   const search=page.locator('#launch-game-search');
   await search.fill('nemletezojatekkifejezes');
   await assert.doesNotReject(()=>page.locator('#launch-search-empty').waitFor({state:'visible'}));
   await page.locator('[data-a="launchReset"]').click();
   assert.ok(await page.locator('#jatekok .games > .game:visible').count()>0);
   const catalogA11y=await page.evaluate(()=>axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}));
   assert.deepEqual(catalogA11y.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})),[],`${width}px katalógus`);
   await page.goBack();
   assert.equal(await page.locator('.launch-main').count(),1);
   await page.getByRole('button',{name:'Csatlakozás kóddal',exact:true}).click();
   assert.equal(await page.locator('#launch-room-code').evaluate(el=>el===document.activeElement),true);
   await page.getByRole('button',{name:'Játékosok',exact:true}).click();
   assert.ok(page.url().endsWith('#players'));
   await page.getByRole('button',{name:'Kezdőlap',exact:true}).click();
   assert.equal(await page.locator('#launch-game-search').count(),0);
   assert.deepEqual(errors,[]);
   fs.mkdirSync('/tmp/tarsas-qa',{recursive:true});
   await page.screenshot({path:`/tmp/tarsas-qa/home-${width}.png`,fullPage:true});
   console.log(`PASS ${width}px: kezdőlap, keresés, visszaállítás, túlcsordulás`);
   await page.close();
  }
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
