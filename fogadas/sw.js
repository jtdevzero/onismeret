'use strict';
const CACHE='hidegfej-v13';
const SHELL=['./','index.html','style.css?v=8','core.js?v=6','fx.js?v=1','odds.js?v=4','sync.js?v=2','app.js?v=8','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('hidegfej-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const req=e.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==location.origin||!u.pathname.startsWith(new URL(self.registration.scope).pathname))return;
 if(req.mode==='navigate')e.respondWith(fetch(req).then(res=>{if(!res.ok)throw Error('navigation');return res;}).catch(()=>caches.match('index.html')));
 else e.respondWith(caches.match(req).then(hit=>hit||fetch(req)));
});
/* emlékeztetők (a saját szerver küldi, lásd worker/) */
self.addEventListener('push',e=>{
 let m={title:'Hidegfej',body:'Nézz rá a naplódra.',url:'./#home',tag:'hidegfej'};
 try{m=Object.assign(m,e.data?e.data.json():{});}catch(err){}
 e.waitUntil(self.registration.showNotification(String(m.title).slice(0,80),{body:String(m.body).slice(0,240),icon:'icon-192.png',badge:'icon-192.png',tag:String(m.tag).slice(0,40),data:{url:m.url}}));
});
self.addEventListener('notificationclick',e=>{
 e.notification.close();
 const raw=(e.notification.data&&e.notification.data.url)||'./';
 const url=new URL(raw,self.registration.scope);
 const target=url.origin===location.origin&&url.pathname.startsWith(new URL(self.registration.scope).pathname)?url.href:self.registration.scope;
 e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(ws=>{
  for(const w of ws)if(w.url.startsWith(self.registration.scope))return w.focus().then(c=>(c||w).navigate?(c||w).navigate(target):c).catch(()=>w.focus());
  return clients.openWindow(target);
 }));
});
