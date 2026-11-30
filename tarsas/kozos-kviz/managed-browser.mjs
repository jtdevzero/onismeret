// Real browser + the production API module, with isolated in-memory SQLite.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {createQuizWorker} from './worker.js';
import {managedCatalog} from './managed/catalog.mjs';
const root=path.resolve(fileURLToPath(new URL('../../',import.meta.url)));
const sql=new DatabaseSync(':memory:');sql.exec(readFileSync(new URL('./schema-deploy.sql',import.meta.url),'utf8'));
const DB={prepare(query){const s=sql.prepare(query);return {bind(...v){return {first:async()=>s.get(...v)||null,all:async()=>({results:s.all(...v)}),run:async()=>s.run(...v)}}}},async batch(rows){sql.exec('BEGIN');try{const result=[];for(const r of rows)result.push(await r.run());sql.exec('COMMIT');return result}catch(e){sql.exec('ROLLBACK');throw e}}};
const worker=createQuizWorker(managedCatalog);
const server=createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://127.0.0.1:'+server.address().port);
 if(url.pathname.startsWith('/api/')){let body='';for await(const part of req)body+=part;const response=await worker.fetch(new Request(url,{method:req.method,headers:req.headers,...(req.method==='POST'?{body}: {})}),{DB,ENABLE_API_LIMITS:false});res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;}
 let f=path.resolve(root,'.'+decodeURIComponent(url.pathname));if(!f.startsWith(root+path.sep))throw Error('outside root');if(url.pathname.endsWith('/'))f=path.join(f,'index.html');const ext=path.extname(f);res.setHeader('content-type',({'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.webp':'image/webp'})[ext]||'application/octet-stream');res.end(readFileSync(f));
 }catch(e){res.statusCode=500;res.end(e.message)}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=`http://127.0.0.1:${server.address().port}/tarsas/kozos-kviz/`;
const browser=await chromium.launch();const errors=[];
try{
 const host=await browser.newPage({viewport:{width:390,height:650},serviceWorkers:'block'}),guest=await browser.newPage({viewport:{width:390,height:650},serviceWorkers:'block'});
 for(const p of [host,guest])p.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.message)});
 await host.goto(base);await host.locator('[data-mode=phones]').click();await host.locator('#hostname').fill('Gazda');await host.locator('#room-category').selectOption('Filmek');await host.locator('#create button').click();await host.locator('.code').waitFor();const code=await host.locator('.code').innerText();
 await guest.goto(base+'?room='+code);await guest.locator('#joinname').fill('Vendég');await guest.locator('#join button').click();await guest.locator('.code').waitFor();await host.locator('[data-action=start]').click();await guest.locator('.option').first().waitFor();assert.equal(await guest.locator('.option').count(),4);
 for(const theme of ['light','dark'])for(const [width,height]of [[320,480],[375,580],[390,650],[430,700],[768,900],[1024,768],[1440,900],[844,390]]){
  await guest.setViewportSize({width,height});await guest.evaluate(theme=>TarsasTheme.set(theme),theme);await guest.waitForTimeout(50);
  const layout=await guest.evaluate(()=>({width:innerWidth,height:innerHeight,scrollW:document.documentElement.scrollWidth,scrollH:document.documentElement.scrollHeight,buttons:[...document.querySelectorAll('.option')].map(n=>({height:n.getBoundingClientRect().height,bottom:n.getBoundingClientRect().bottom,overflow:n.scrollHeight>n.clientHeight+1}))}));assert.ok(layout.scrollW<=width+1&&layout.scrollH<=height+1&&layout.buttons.every(n=>n.height>=44&&n.bottom<=height+1&&!n.overflow),JSON.stringify({theme,width,height,layout}));
 }
 await guest.setViewportSize({width:390,height:650});await guest.locator('.option').first().click();await guest.getByText('Válasz rögzítve.',{exact:false}).waitFor();assert.equal(await guest.locator('.option').count(),0);await host.locator('[data-action=reveal]').click();await guest.getByText('Helyes válasz:',{exact:false}).waitFor();await host.locator('[data-action=next]').click();await guest.locator('.option').first().waitFor();await guest.reload();await guest.locator('.option').first().waitFor();await guest.locator('.room-scores summary').click();assert.ok(await guest.locator('.room-scores table').isVisible());await guest.locator('.room-scores summary').click();
 await guest.screenshot({path:'/tmp/v71-online-quiz.png'});
 await host.locator('[data-action=leave]').click();await host.locator('[data-mode=phones]').click();await host.locator('#hostname').fill('Szavazó');await host.locator('#room-kind').selectOption('poll');await host.locator('[name=adultConfirmed]').check();await host.locator('#create button').click();await host.locator('[data-action=start]').click();await host.locator('[data-action=pass]').waitFor();for(const [width,height]of [[320,480],[390,650],[844,390]]){await host.setViewportSize({width,height});await host.waitForTimeout(50);assert.ok(await host.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1),'poll question fits');}assert.ok(await host.locator('#countdown').isHidden());await host.locator('[data-action=pass]').click();await host.locator('[data-action=reveal]').click();await host.getByRole('heading',{name:'Névtelen szavazatok'}).waitFor();assert.ok(await host.getByText('Passz: 1',{exact:true}).isVisible());for(const [width,height]of [[320,480],[390,650],[844,390]]){await host.setViewportSize({width,height});await host.waitForTimeout(50);assert.ok(await host.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1),'poll reveal fits');}await host.locator('[data-action=leave]').click();await host.locator('[data-mode=phones]').click();await host.locator('#hostname').fill('Kép');await host.locator('#room-kind').selectOption('picture');await host.locator('#create button').click();await host.locator('[data-action=start]').click();await host.locator('.picture-question img').waitFor();for(const [width,height]of [[320,480],[390,650],[844,390]]){await host.setViewportSize({width,height});await host.waitForTimeout(50);assert.ok(await host.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1),'picture fits');}
 assert.deepEqual(errors,[]);console.log('PASS online host/guest: category, join, tappable answers, reveal, next, reload, ranking, unlimited poll/pass; 16 viewport/theme layouts. Emulation, not physical phones.');
}finally{await browser.close();await new Promise(r=>server.close(r));sql.close()}
