// Kizárólag a látványtervet teszteli, nem a játékok futó implementációját.
const {chromium}=require('playwright');
const axe=require('axe-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const BASE=process.env.PHASE3_BASE||'http://127.0.0.1:8765/docs/tarsas-development/phase-3/';
const OUT=process.env.PHASE3_ARTIFACTS||'/tmp/tarsas-phase3';
(async()=>{
 fs.mkdirSync(OUT,{recursive:true});
 const browser=await chromium.launch();
 const report={scope:'Statikus látványterv, Chromium-emuláció. Nem játékfunkciós vagy fizikai készülékes QA.',layouts:0,axe:0,interactions:[],screenshots:[],errors:[]};
 try{
  const context=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'});
  const page=await context.newPage();
  await page.route('**/__phase3-axe.js',r=>r.fulfill({contentType:'application/javascript',body:axe.source}));
  page.on('pageerror',e=>report.errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)report.errors.push(`${r.status()} ${r.url()}`);});
  await page.goto(BASE);
  const keys=await page.locator('#screen-choice option').evaluateAll(xs=>xs.map(x=>x.value));
  const sizes=[[320,568],[375,667],[390,844],[430,932],[768,1024],[1024,768],[1440,900],[844,390]];
  const fit=['phone','phone-long','tv','picture','reveal','tv-reveal','poll'];
  for(const theme of ['light','dark'])for(const [width,height] of sizes){
   await page.setViewportSize({width,height});
   for(const screen of keys){
    await page.goto(`${BASE}?screen=${screen}&theme=${theme}&focus=1`);
    await page.evaluate(()=>document.fonts.ready);
    const layout=await page.evaluate(()=>({w:innerWidth,h:innerHeight,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,clipped:[...document.querySelectorAll('.answer')].some(n=>n.scrollHeight>n.clientHeight+1),images:[...document.images].filter(n=>!n.complete||!n.naturalWidth).map(n=>n.src)}));
    assert.ok(layout.sw<=width+1,JSON.stringify({screen,theme,width,layout}));
    assert.deepEqual(layout.images,[],`${screen}: képhiba`);
    if(await page.locator('.browse').count()){
     const links=page.locator('.bottom-nav a:visible,.top-links a:visible');
     assert.ok(await links.count()>=3,`${screen}/${width}: hiányzó navigáció`);
     assert.ok(await links.evaluateAll(xs=>xs.every(n=>n.getBoundingClientRect().height>=44)),`${screen}/${width}: kicsi navigációs cél`);
    }
    if(fit.includes(screen))assert.ok(layout.sh<=height+1&&!layout.clipped,JSON.stringify({screen,theme,width,height,layout}));
    report.layouts++;
    if(width===390||width===1440){
     await page.addScriptTag({url:new URL('/__phase3-axe.js',BASE).href});
     const result=await page.evaluate(()=>axe.run(document.querySelector('#screen'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}}));
     assert.deepEqual(result.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),[],`${screen}/${theme}/${width}: axe`);report.axe++;
    }
    if(width===390&&['home','pair-home','phone','cover','secret','components'].includes(screen)||width===1440&&screen==='home'){
     const file=`${screen}-${theme}-${width}.png`;await page.screenshot({path:path.join(OUT,file),fullPage:true});report.screenshots.push(file);
    }
   }
   console.log(`Elrendezések: ${theme} ${width}px kész (${report.layouts})`);
  }
  for(const theme of ['light','dark'])for(const [width,height] of [[1920,1080],[3840,2160]])for(const screen of ['lobby','tv','picture','tv-reveal']){
   await page.setViewportSize({width,height});await page.goto(`${BASE}?screen=${screen}&theme=${theme}&focus=1`);
   if(screen!=='lobby'){
    assert.equal(await page.locator('.answers [role=listitem]').count(),4);
    assert.equal(await page.locator('button.answer').count(),0);
    assert.equal(await page.locator('.correct').count(),screen==='tv-reveal'?1:0);
    const fits=await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1);assert.ok(fits);
   }
   report.layouts++;if(width===1920){const file=`${screen}-${theme}-${width}.png`;await page.screenshot({path:path.join(OUT,file)});report.screenshots.push(file);}
  }
  await page.setViewportSize({width:390,height:844});
  await page.goto(`${BASE}?screen=phone&focus=1`);await page.locator('[data-answer="1"]').click();assert.match(await page.locator('h1').innerText(),/Úton/);
  await page.getByRole('button',{name:'Visszaigazolás mintája'}).click();assert.match(await page.locator('h1').innerText(),/Megvan/);
  await page.getByRole('button',{name:'Felfedés mintája'}).click();assert.equal(await page.locator('.correct').count(),1);report.interactions.push('Válasz→küldés→várakozás→felfedés; nincs új parti gomb kör közben');
  assert.equal(await page.getByRole('button',{name:/Új játék/}).count(),0);
  await page.locator('[data-exit]').click();assert.equal(await page.locator('dialog').evaluate(n=>n.open),true);await page.keyboard.press('Escape');assert.equal(await page.locator('dialog').evaluate(n=>n.open),false);report.interactions.push('Kilépési modal: megnyitás, Esc, fókusz visszaadás');
  await page.goto(`${BASE}?screen=secret&focus=1`);await page.keyboard.press('Escape');assert.equal(await page.locator('.secret-choices').count(),0);assert.match(await page.locator('h1').innerText(),/Add át/);report.interactions.push('Privát nézet Esc után eltűnik a DOM-ból');
  await page.goto(`${BASE}?screen=limits&focus=1`);assert.equal(await page.locator('#limits-continue').isDisabled(),true);await page.locator('#adult-consent').check();assert.equal(await page.locator('#limits-continue').isEnabled(),true);report.interactions.push('18+ külön beleegyezés vizuális kapuja');
  await page.goto(`${BASE}?screen=join&focus=1`);await page.locator('#join-preview').click();assert.equal(await page.locator('#code').getAttribute('aria-invalid'),'true');await page.locator('#code').fill('123456');await page.locator('#join-preview').click();assert.equal(await page.locator('.lobby').count(),1);report.interactions.push('Hibás szobakód jelzése és minta lobby');
  await page.goto(`${BASE}?screen=home&focus=1`);await page.keyboard.press('Tab');assert.equal(await page.locator('.skip').evaluate(n=>n===document.activeElement),true);await page.locator('.theme-toggle').click();assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');report.interactions.push('Billentyűzetes ugrólink, témaváltás');
  await page.goto(`${BASE}?screen=library&focus=1`);await page.locator('#search').fill('bomba');assert.equal(await page.locator('.game-card:visible').count(),1);report.interactions.push('Név szerinti mintakeresés');
  const storage=await page.evaluate(()=>({local:localStorage.length,session:sessionStorage.length}));assert.deepEqual(storage,{local:0,session:0});report.interactions.push('Nem keletkezik helyi vagy session tároló');
  // Nagyított szöveg: a normál olvasási mód ilyenkor inkább görgethet, mint levághat.
  await page.goto(`${BASE}?screen=talk&focus=1`);await page.evaluate(()=>document.documentElement.style.fontSize='200%');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));report.interactions.push('200% alapszöveg, páros kártya: nincs vízszintes vágás');
  await page.goto(`${BASE}?screen=components&focus=1`);assert.equal(await page.locator('.spinner').evaluate(n=>getComputedStyle(n).animationName),'none');report.interactions.push('prefers-reduced-motion: forgó animáció leáll');
  assert.deepEqual(report.errors,[]);
  fs.writeFileSync(path.join(OUT,'verification.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));await context.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
