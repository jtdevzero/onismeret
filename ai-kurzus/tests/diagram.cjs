// A gyökér Playwright-függőségét használja, a kéréseket helyi fájlokra irányítja.
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const url='https://course.test/';
async function audit(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width===390});
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.route('**/*',route=>{
    const u=new URL(route.request().url());
    const file=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
    if(u.origin+'/'!==url||!file.startsWith(root+path.sep)){
      errors.push(u.href);
      return route.abort();
    }
    return route.fulfill({path:file});
  });
  await page.goto(url);
  await page.evaluate(()=>document.fonts.ready);
  const result=await page.evaluate(async()=>{
    const issues=[];
    let lessons=0,scenes=0,moves=0;
    const rect=e=>e.getBoundingClientRect();
    const check=()=>{
      const sel='.unit:not(.future),.cap,.transfers,.ctl button,.steps button,.opt,.tx,.scenehead,.unit b,.unit small,.lh h1,.sum,.why,.script li,.pill,.path,.card,.act,.hero,.nav2 a';
      for(const el of document.querySelectorAll(sel)){
        if(!el.offsetHeight)continue;
        if(el.scrollWidth>el.clientWidth+1&&el.clientWidth||el.scrollHeight>el.clientHeight+1&&el.clientHeight)
          issues.push([location.hash,el.className,el.textContent.slice(0,40),'overflow']);
      }
      if(document.documentElement.scrollWidth>innerWidth)issues.push([location.hash,'scroll']);
      const texts=[...document.querySelectorAll('.unit b,.unit small,.tx,.cap .no,.transfers span,.steps button,.ctl button,.opt,.why,.scenehead span,.scenehead button,.unit .pxi')].map(rect).filter(r=>r.width);
      texts.forEach((a,i)=>texts.slice(i+1).forEach(b=>{
        if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)
          issues.push([location.hash,'overlap',i,Math.round(a.y),Math.round(b.y)]);
      }));
    };
    check();
    for(const k of AK.kurzusok)for(const l of k.leckek){
      const changed=new Promise(resolve=>addEventListener('hashchange',()=>resolve(),{once:true}));
      location.hash='/l/'+k.id+'/'+l.id;
      await changed;
      const buttons=[...document.querySelectorAll('.steps button')];
      if(buttons.length!==l.s.length)throw Error(location.hash);
      for(const [i,button] of buttons.entries()){
        button.click();
        if(button.getAttribute('aria-current')!=='step')throw Error(location.hash);
        const go=l.s[i].go||[];
        if(document.querySelectorAll('.packet').length!==go.length)issues.push([location.hash,'packet',i]);
        moves+=go.length;
        check();
        scenes++;
      }
      if(l.q){document.querySelector('.opt').click();if(!document.activeElement.matches('.why'))throw Error('focus');check()}
      lessons++;
    }
    return {lessons,scenes,moves,count:issues.length,issues:issues.slice(0,10)};
  });
  console.log(width,height,result,'errors',errors.length,errors.slice(0,3));
  await page.close();
  assert.equal(result.count+errors.length,0);
}
(async()=>{
  const browser=await chromium.launch(process.env.PW_CHROMIUM?{executablePath:process.env.PW_CHROMIUM}:{});
  try{
    const runs=await Promise.allSettled([audit(browser,390,844),audit(browser,1280,900)]);
    for(const r of runs)if(r.status==='rejected')throw r.reason;
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
