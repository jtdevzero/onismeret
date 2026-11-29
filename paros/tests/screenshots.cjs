#!/usr/bin/env node
'use strict';
// Visual QA snapshots. Never captures private answers or 18+ gameplay.
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'../..');
const OUT=path.join(ROOT,'test-artifacts','paros');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
  let file;
  try{const u=new URL(req.url,'http://localhost');file=path.resolve(ROOT,'.'+decodeURIComponent(u.pathname)+(u.pathname.endsWith('/')?'index.html':''));}
  catch{res.writeHead(400).end();return;}
  if(!file.startsWith(ROOT+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(file,(err,data)=>err?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'}).end(data));
});
(async()=>{
  fs.mkdirSync(OUT,{recursive:true});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin=`http://127.0.0.1:${server.address().port}`;
  const browser=await chromium.launch({args:['--no-sandbox']});
  try{
    for(const width of [320,390,768,1024]){
      const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:1});
      await page.goto(origin+'/paros/');
      await page.waitForSelector('.game');
      await page.screenshot({path:path.join(OUT,`home-${width}.png`),fullPage:true});
      await page.evaluate(()=>go('closer'));
      await page.screenshot({path:path.join(OUT,`setup-${width}.png`),fullPage:true});
      await page.evaluate(()=>{run=null;start('quiz',false,4);render();});
      if(await page.locator('.handoff-screen [data-a="open"]').count()!==1)throw new Error(`${width}px: the handoff screenshot does not show a real private handoff`);
      await page.screenshot({path:path.join(OUT,`handoff-${width}.png`),fullPage:true});
      await page.evaluate(()=>{run=null;start('closer',false,6);render();});
      if(await page.locator('.card .question').count()!==1)throw new Error(`${width}px: the card screenshot does not show a playable prompt`);
      await page.screenshot({path:path.join(OUT,`card-${width}.png`),fullPage:true});
      await page.evaluate(()=>{run=null;go('settings');});
      await page.screenshot({path:path.join(OUT,`settings-${width}.png`),fullPage:true});
      await page.evaluate(()=>{go('jackpot');});
      await page.screenshot({path:path.join(OUT,`jackpot-setup-${width}.png`),fullPage:true});
      await page.close();
    }
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
