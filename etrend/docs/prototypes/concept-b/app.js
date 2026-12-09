/* SPARHELT · Koncepció B · Kortárs kulináris stúdió — prototípus */
const I={haz:"<path d=\"M8.62 13.8A2.25 2.25 0 1 1 12 10.836a2.25 2.25 0 1 1 3.38 2.966l-2.626 2.856a.998.998 0 0 1-1.507 0z\" /> <path d=\"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\" />",receptek:"<path d=\"M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2\" /> <path d=\"M7 2v20\" /> <path d=\"M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2zm0 0v7\" />",tanyer:"<path d=\"M11.248 3c.273.1.808.53.747 1.36-.05.83-.938 1.2-.989 2.02-.06.78.333 1.24.727 1.62\" /> <path d=\"M16.252 3c.268.1.794.53.745 1.36-.06.83-.923 1.2-.993 2.02-.05.78.338 1.24.725 1.62\" /> <path d=\"M19.5 12 22 6\" /> <path d=\"M4 12a1 1 0 0 0-.99 1.133A9 9 0 0 0 12 21a9 9 0 0 0 8.99-7.867A1 1 0 0 0 20 12z\" /> <path d=\"M6.252 3c.268.1.794.53.745 1.36-.06.83-.923 1.2-.993 2.02-.05.78.338 1.24.735 1.62\" /> <path d=\"M7 21h10\" />",kamra:"<path d=\"M5 6a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z\" /> <path d=\"M5 10h14\" /> <path d=\"M15 7v6\" />",ai:"<path d=\"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z\" /> <path d=\"M20 2v4\" /> <path d=\"M22 4h-4\" /> <circle cx=\"4\" cy=\"20\" r=\"2\" />",terv:"<path d=\"M8 2v3\" /> <path d=\"M16 2v3\" /> <rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\" /> <path d=\"M3 9h18\" /> <path d=\"M8 13h.01\" /> <path d=\"M12 13h.01\" /> <path d=\"M16 13h.01\" /> <path d=\"M8 17h.01\" /> <path d=\"M12 17h.01\" /> <path d=\"M16 17h.01\" />",ital:"<path d=\"M12 12 4.207 4.207A.707.707 0 0 1 4.707 3h14.586a.707.707 0 0 1 .5 1.207z\" /> <path d=\"M12 12v10\" /> <path d=\"M7 22h10\" />",grafikon:"<path d=\"M5 21v-6\" /> <path d=\"M12 21V3\" /> <path d=\"M19 21V9\" />",kereses:"<path d=\"m21 21-4.34-4.34\" /> <circle cx=\"11\" cy=\"11\" r=\"8\" />",plusz:"<path d=\"M5 12h14\" /> <path d=\"M12 5v14\" />",minusz:"<path d=\"M5 12h14\" />",bevasarlas:"<path d=\"m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18\" /> <path d=\"M4.563 5h16.435a1 1 0 0 1 .981 1.204l-1.026 6.226A2 2 0 0 1 18.962 14H6.25\" /> <circle cx=\"18\" cy=\"20\" r=\"2\" /> <circle cx=\"8\" cy=\"20\" r=\"2\" />",nap:"<circle cx=\"12\" cy=\"12\" r=\"4\" /> <path d=\"M12 2v2\" /> <path d=\"M12 20v2\" /> <path d=\"m4.93 4.93 1.41 1.41\" /> <path d=\"m17.66 17.66 1.41 1.41\" /> <path d=\"M2 12h2\" /> <path d=\"M20 12h2\" /> <path d=\"m6.34 17.66-1.41 1.41\" /> <path d=\"m19.07 4.93-1.41 1.41\" />",hold:"<path d=\"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401\" />"};
const ico=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]||''}</svg>`;
const DATA='../../../data/',IMG='../../../assets/img/';
async function loadData(){const[r,i,d]=await Promise.all(['recipes','ingredients','drinks'].map(f=>fetch(DATA+f+'.json').then(x=>x.json())));return{r:r.filter(x=>x.img&&x.img.file),i:Object.fromEntries(i.map(x=>[x.id,x])),d:d.filter(x=>x.img&&x.img.file)}}
const NAV=[['home','Főoldal','haz'],['catalog','Receptek','receptek'],['recipe','Recept','tanyer'],['kitchen','Konyha','kamra'],['ai','AI séf','ai'],['planner','Tervező','terv'],['bar','Bár','ital'],['pro','Pro','grafikon']];
const st={v:'home',id:null,n:2,q:'',meal:'mind',kind:'mind',ai:'',sort:'ido'};
let DB;const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const ft=n=>Math.round(n).toLocaleString('hu-HU')+' Ft';
const ph=(f,a,c)=>`<div class="ph ${c||''}"><img src="${IMG}${f}" alt="${a}" loading="lazy"></div>`;
const nm=id=>DB.i[id]?DB.i[id].name:id;
const rec=id=>DB.r.find(x=>x.id===id)||DB.r[0];
function calc(r){const o={k:0,p:0,c:0,f:0,ft:0};for(const[id,g]of r.items){const x=DB.i[id];if(!x)continue;o.k+=x.kcal*g/100;o.p+=x.p*g/100;o.c+=x.c*g/100;o.f+=x.f*g/100;if(x.pack)o.ft+=x.pack.ft/x.pack.g*g}return o}
const rc=r=>`<a class="rc" href="#recipe/${r.id}">${ph(r.img.file,r.name,'r43')}<b>${r.name}</b><span class="sm muted"><span>${r.time} perc</span><span>${Math.round(calc(r).k)} kcal</span></span></a>`;
const match=r=>{const q=st.q.trim().toLowerCase();return(st.meal==='mind'||r.meals.includes(st.meal))&&(!q||r.name.toLowerCase().includes(q)||r.items.some(([i])=>nm(i).toLowerCase().includes(q)))};
const tile=(t,body,c,extra)=>`<section class="tile ${c||''}"><h2>${t}${extra||''}</h2>${body}</section>`;
const smp='<span class="sample">minta</span>';
const meter=(l,v,m,u)=>`<div><div class="lbl"><span>${l}</span><span class="muted">${v} / ${m} ${u}</span></div><div class="bar-m"><i style="width:${Math.min(100,v/m*100)}%"></i></div></div>`;

const V={
home(){const f=rec('shakshuka'),t=calc(f);
 return`<div class="acts">${[['catalog','kereses','Keresés'],['ai','ai','Kérdezd az AI-t'],['planner','terv','Heti terv'],['kitchen','bevasarlas','Bevásárlás'],['bar','ital','Ital']].map(([v,i,l])=>`<a class="chip" href="#${v}">${ico(i)}${l}</a>`).join('')}</div>
 <div class="bento">
 <a class="tile img w2 r2" href="#recipe/${f.id}">${ph(f.img.file,f.name,'r43')}<div class="cap"><span class="sm muted">Mai javaslat · ${f.time} perc</span><b style="font-size:17px">${f.name}</b><span class="sm muted">${Math.round(t.k)} kcal · ${Math.round(t.p)} g fehérje · ${ft(t.ft)}</span></div></a>
 ${tile('Mai kalória',`<div class="num">1 840<span class="sm muted"> / 2 200</span></div>${meter('Fehérje',112,140,'g')}${meter('Szénhidrát',190,260,'g')}`,'w2',smp)}
 ${tile('Időzítő',`<div class="num">07:42</div><span class="sm muted">Tészta főzés</span>`,'',smp)}
 ${tile('Kamra',`<div class="num">47</div><span class="sm muted">tétel · 3 lejár</span>`,'',smp)}
 ${tile('Heti költség',`<div class="num">${ft(DB.r.slice(0,7).reduce((s,r)=>s+calc(r).ft,0))}</div><span class="sm muted">7 recept becsült ára</span>`,'w2')}
 ${tile('Receptek',`<div class="num">${DB.r.length}</div><span class="sm muted">fényképes</span>`,'')}
 ${tile('Italok',`<div class="num">${DB.d.length}</div><span class="sm muted">fényképes</span>`,'')}
 </div>
 <h2 style="font-size:15px;margin:20px 0 10px">Gyors, 15 perc alatt <a class="sm muted" href="#catalog" style="float:right">Összes</a></h2>
 <div class="grid">${DB.r.filter(r=>r.time<=15).slice(0,8).map(rc).join('')}</div>`},
catalog(){const L=DB.r.filter(match);
 return`<label class="search">${ico('kereses')}<input id="q" type="search" placeholder="Recept vagy hozzávaló" value="${st.q}" aria-label="Keresés"><kbd>${DB.r.length}</kbd></label>
 <div class="acts">${[['mind','Mind'],['reggeli','Reggeli'],['ebed','Ebéd'],['vacsora','Vacsora'],['snack','Snack']].map(([k,l])=>`<button class="chip" data-meal="${k}" aria-pressed="${st.meal===k}">${l}</button>`).join('')}</div>
 <p class="sm muted" id="cnt" style="margin-bottom:8px">${L.length} találat</p><div class="grid" id="grid">${L.slice(0,60).map(rc).join('')||'<p class="muted">Nincs találat.</p>'}</div>`},
recipe(){const r=rec(st.id||'shakshuka'),t=calc(r);
 return`<div class="two l"><div>${ph(r.img.file,r.name,'r43')}<p class="sm muted" style="margin-top:4px">Fotó: ${r.img.author}, ${r.img.license}</p></div>
 <div class="hd" style="margin-top:12px"><h2>${r.name}</h2><div class="kv"><span>${r.time} perc</span><span>${r.cuisine||'—'}</span><span>${r.meals.join(' · ')}</span></div>
 <div class="nm"><div><b>${Math.round(t.k)}</b><span class="sm muted">kcal</span></div><div><b>${Math.round(t.p)}g</b><span class="sm muted">fehérje</span></div><div><b>${Math.round(t.c)}g</b><span class="sm muted">szh</span></div><div><b>${Math.round(t.f)}g</b><span class="sm muted">zsír</span></div></div><p class="sm muted">Adagonként, a hozzávaló-adatbázisból számolva.</p></div></div>
 <div class="two" style="margin-top:12px">${tile('Hozzávalók',`<div><div class="stp" style="margin:4px 0 8px"><button data-n="-1" aria-label="Kevesebb adag">${ico('minusz')}</button><output>${st.n} adag</output><button data-n="1" aria-label="Több adag">${ico('plusz')}</button></div><ul class="tbl-l">${r.items.map(([i,g])=>`<li><span>${nm(i)}</span><span>${Math.round(g*st.n)} g</span></li>`).join('')}</ul><p class="sm muted" style="margin-top:6px">Becsült költség: <b style="color:var(--ink)">${ft(t.ft*st.n)}</b></p></div>`)}
 ${tile('Elkészítés',`<ol class="stps">${r.steps.map((s,k)=>`<li><b>${k+1}</b><span>${s}</span></li>`).join('')}</ol>`)}</div>`},
kitchen(){return`<div class="bento">
 ${tile('Időzítők',[['Tészta','07:42'],['Sütő','03:15'],['Pihentetés','18:00']].map(([a,b])=>`<div class="lbl"><span>${a}</span><b>${b}</b></div>`).join(''),'w2',smp)}
 ${tile('Kamra',`<div class="num">47</div><span class="sm muted">tétel</span>${meter('Telítettség',32,50,'polc')}`,'',smp)}
 ${tile('Lejár',`<div class="num" style="color:var(--ac-t)">3</div><span class="sm muted">3 napon belül</span>`,'',smp)}
 ${tile('Lejáró tételek',[['Natúr joghurt','1 nap'],['Spenót','2 nap'],['Csirkemell','3 nap']].map(([a,b])=>`<div class="lbl"><span>${a}</span><span class="muted">${b}</span></div>`).join(''),'w2',smp)}
 ${tile('Bevásárlólista',['tojas','spenot','feta','olivaolaj'].map(i=>`<div class="lbl"><span>${nm(i)}</span><span class="muted">${DB.i[i]&&DB.i[i].pack?ft(DB.i[i].pack.ft):''}</span></div>`).join(''),'w2',smp)}
 </div><h2 style="font-size:15px;margin:20px 0 10px">Főzhető a kamrából</h2><div class="grid">${DB.r.slice(60,64).map(rc).join('')}</div>`},
ai(){const w=st.ai.toLowerCase().split(/\s+/).filter(x=>x.length>2);const r=DB.r.find(x=>w.some(t=>x.name.toLowerCase().includes(t)||x.items.some(([i])=>nm(i).toLowerCase().includes(t))))||rec('shakshuka');const t=calc(r);
 return`<p class="sm muted" style="margin-bottom:10px">${smp} AI séf prototípus: a kártyák valódi adatból épülnek, a válasz szövege előre megírt.</p>
 <form id="aiF" class="search"><input id="aiq" value="${st.ai}" placeholder="Mi van otthon?" aria-label="Kérdés"><button class="btn" style="height:28px">Küldés</button></form>
 <div class="msg">${st.ai||'Mit főzzek tojásból és spenótból?'}</div>
 <div class="two l" style="margin-top:12px"><div style="display:grid;gap:10px"><a class="tile img" href="#recipe/${r.id}">${ph(r.img.file,r.name,'r43')}<div class="cap"><span class="sm muted">Recept · ${r.time} perc</span><b>${r.name}</b></div></a>
 ${tile('Költségbecslés',`<div class="num">${ft(t.ft)}</div><span class="sm muted">adagonként · ${ft(t.ft*4)} 4 főre</span>`)}</div>
 ${tile('Bevásárlólista',`<ul class="tbl-l">${r.items.map(([i,g])=>`<li><span>${nm(i)}</span><span>${g} g</span></li>`).join('')}</ul>`)}</div>`},
planner(){const D=['H','K','Sze','Cs','P','Szo','V'],M=[['reggeli','Reggeli'],['ebed','Ebéd'],['vacsora','Vacsora']];const pick=(m,k)=>{const L=DB.r.filter(r=>r.meals.includes(m));return L[(k*5+m.length)%L.length]};
 return`<p class="sm muted" style="margin-bottom:10px">Minta-terv valódi receptekből.</p>${M.map(([m,l])=>`<div class="sm" style="font-weight:700;margin:12px 0 4px">${l}</div><div class="wk">${D.map((d,k)=>{const r=pick(m,k);return`<a class="c" href="#recipe/${r.id}" title="${r.name}"><span class="h">${d}</span>${ph(r.img.file,r.name)}</a>`}).join('')}</div>`).join('')}
 <div class="bento" style="margin-top:16px">${tile('Heti kcal',`<div class="num">${Math.round(DB.r.slice(0,7).reduce((s,r)=>s+calc(r).k,0)).toLocaleString('hu-HU')}</div><span class="sm muted">7 recept összege</span>`,'w2')}${tile('Bevásárlás',`<div class="num">${ft(DB.r.slice(0,7).reduce((s,r)=>s+calc(r).ft,0))}</div><span class="sm muted">becsült</span>`,'w2')}</div>`},
bar(){const L=DB.d.filter(d=>st.kind==='mind'||d.kind===st.kind);
 return`<div class="acts">${[['mind','Mind'],['koktel','Koktél'],['mentes','Alkoholmentes']].map(([k,l])=>`<button class="chip" data-kind="${k}" aria-pressed="${st.kind===k}">${l}</button>`).join('')}</div>
 <div class="grid">${L.map(d=>`<article class="rc">${ph(d.img.file,d.name,'r34')}<b>${d.name}</b><span class="sm muted"><span>${d.kcal} kcal</span><span>${d.vibe||''}</span></span></article>`).join('')}</div>`},
pro(){const A=DB.r.map(r=>({r,c:calc(r)}));const av=f=>A.reduce((s,x)=>s+f(x),0)/A.length;const rows=A.slice().sort((a,b)=>st.sort==='ing'?b.r.items.length-a.r.items.length:st.sort==='ft'?b.c.ft-a.c.ft:a.r.time-b.r.time).slice(0,16);
 return`<div class="kpi">${[['Recept',DB.r.length],['Átl. idő',Math.round(av(x=>x.r.time))+' perc'],['Átl. költség',ft(av(x=>x.c.ft))],['Átl. kcal',Math.round(av(x=>x.c.k))]].map(([a,b])=>tile(a,`<div class="num">${b}</div>`)).join('')}</div>
 <div class="acts"><span class="sm muted" style="align-self:center">Rendezés:</span>${[['ido','Idő'],['ing','Hozzávalók'],['ft','Költség']].map(([k,l])=>`<button class="chip" data-sort="${k}" aria-pressed="${st.sort===k}">${l}</button>`).join('')}</div>
 <div class="tw"><table class="dt"><thead><tr><th>Recept</th><th class="n">Hozz.</th><th class="n">Perc</th><th class="n th">kcal</th><th class="n">Ft</th></tr></thead><tbody>${rows.map(({r,c})=>`<tr><td><a class="t" href="#recipe/${r.id}">${ph(r.img.file,'','')}<span>${r.name}</span></a></td><td class="n">${r.items.length}</td><td class="n">${r.time}</td><td class="n th">${Math.round(c.k)}</td><td class="n">${Math.round(c.ft)}</td></tr>`).join('')}</tbody></table></div>`}};

function draw(keep){const cur=NAV.find(n=>n[0]===st.v);$('#ttl').textContent=cur[1];
 $('#nav').innerHTML=NAV.map(([k,l,i])=>`<a href="#${k}" ${k===st.v?'aria-current="page"':''}>${ico(i)}${l}</a>`).join('');
 $('#chips').innerHTML=NAV.map(([k,l,i])=>`<a class="chip" href="#${k}" ${k===st.v?'aria-current="page"':''}>${ico(i)}${l}</a>`).join('');
 const a=$('#chips [aria-current]');if(a)a.scrollIntoView({inline:'center',block:'nearest'});
 $('#app').innerHTML=V[st.v]();if(!keep)scrollTo(0,0);wire()}
function wire(){const q=$('#q');if(q)q.oninput=()=>{st.q=q.value;const L=DB.r.filter(match);$('#cnt').textContent=L.length+' találat';$('#grid').innerHTML=L.slice(0,60).map(rc).join('')||'<p class="muted">Nincs találat.</p>'};
 $$('[data-meal]').forEach(b=>b.onclick=()=>{st.meal=b.dataset.meal;draw(1)});
 $$('[data-kind]').forEach(b=>b.onclick=()=>{st.kind=b.dataset.kind;draw(1)});
 $$('[data-sort]').forEach(b=>b.onclick=()=>{st.sort=b.dataset.sort;draw(1)});
 $$('[data-n]').forEach(b=>b.onclick=()=>{st.n=Math.max(1,Math.min(12,st.n+ +b.dataset.n));draw(1)});
 const f=$('#aiF');if(f)f.onsubmit=e=>{e.preventDefault();st.ai=$('#aiq').value;draw(1)}}
function route(){const[v,id]=location.hash.slice(1).split('/');st.v=V[v]?v:'home';if(v==='recipe'&&id)st.id=id;draw()}
function setTheme(t){document.documentElement.dataset.theme=t;localStorage.setItem('sh-theme-b',t);$$('.tbtn').forEach(b=>b.innerHTML=ico(t==='dark'?'nap':'hold'))}
loadData().then(d=>{DB=d;const u=new URLSearchParams(location.search).get('theme');setTheme(u||localStorage.getItem('sh-theme-b')||'light');$$('.tbtn').forEach(b=>b.onclick=()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark'));addEventListener('hashchange',route);route();document.body.dataset.ready=1}).catch(e=>{$('#app').textContent='Hiba: '+e});
