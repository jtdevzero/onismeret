'use strict';
const CACHE='paros-v47';
const SHELL=['../tarsas/theme.js?v=66','./','index.html','style.css?v=26','data.js?v=14','app.js?v=36','images/evening-editorial-v2.webp','premium.css?v=35','manifest.webmanifest','icon.svg','jackpot-core.js?v=1','jackpot-3d.js?v=1','vendor/three-r160.min.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('paros-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const req=e.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==location.origin||(!u.pathname.startsWith(new URL(self.registration.scope).pathname)&&!SHELL.some(path=>new URL(path,self.registration.scope).href===u.href)))return;
 if(req.mode==='navigate')e.respondWith(fetch(req).then(res=>{if(!res.ok)throw Error('navigation');return res;}).catch(()=>caches.match('index.html')));
 else e.respondWith(caches.match(req).then(hit=>hit||fetch(req)));
});
