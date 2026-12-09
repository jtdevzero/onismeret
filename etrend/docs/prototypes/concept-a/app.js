/* SPARHELT · Koncepció A · Szerkesztőségi gasztronómia — prototípus */
const I={nyil:"<path d=\"M7 7h10v10\" /> <path d=\"M7 17 17 7\" />",kereses:"<path d=\"m21 21-4.34-4.34\" /> <circle cx=\"11\" cy=\"11\" r=\"8\" />",plusz:"<path d=\"M5 12h14\" /> <path d=\"M12 5v14\" />",minusz:"<path d=\"M5 12h14\" />",nap:"<circle cx=\"12\" cy=\"12\" r=\"4\" /> <path d=\"M12 2v2\" /> <path d=\"M12 20v2\" /> <path d=\"m4.93 4.93 1.41 1.41\" /> <path d=\"m17.66 17.66 1.41 1.41\" /> <path d=\"M2 12h2\" /> <path d=\"M20 12h2\" /> <path d=\"m6.34 17.66-1.41 1.41\" /> <path d=\"m19.07 4.93-1.41 1.41\" />",hold:"<path d=\"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401\" />"};
const ico=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]||''}</svg>`;
const D='../../../data/',IMG='../../../assets/img/';
const load=async()=>{const[r,i,d]=await Promise.all(['recipes','ingredients','drinks'].map(f=>fetch(D+f+'.json').then(x=>x.json())));return{r:r.filter(x=>x.img&&x.img.file),i:Object.fromEntries(i.map(x=>[x.id,x])),d:d.filter(x=>x.img&&x.img.file)}};
const VIEWS=[['home','Főoldal'],['catalog','Receptek'],['recipe','Recept'],['kitchen','Konyha'],['ai','AI séf'],['planner','Tervező'],['bar','Bár'],['pro','Pro']];
const S={view:'home',rid:null,serv:2,q:'',meal:'mind',ai:'',kind:'mind'};
let DB;
const $=s=>document.querySelector(s);
const ft=n=>Math.round(n).toLocaleString('hu-HU')+' Ft';
const photo=(f,alt,cls)=>`<div class="ph ${cls}"><img src="${IMG}${f}" alt="${alt}" loading="lazy"></div>`;
const calc=r=>{let k=0,p=0,c=0,f=0,cost=0;for(const[id,g]of r.items){const x=DB.i[id];if(!x)continue;k+=x.kcal*g/100;p+=x.p*g/100;c+=x.c*g/100;f+=x.f*g/100;if(x.pack)cost+=x.pack.ft/x.pack.g*g}return{k,p,c,f,cost}};
const iname=id=>DB.i[id]?DB.i[id].name:id;
const rec=id=>DB.r.find(x=>x.id===id)||DB.r[0];
const card=r=>`<a class="card" href="#recipe/${r.id}">${photo(r.img.file,r.name,'r34')}<h3>${r.name}</h3><div class="meta"><span>${r.time} perc</span><span>${Math.round(calc(r).k)} kcal</span></div></a>`;
const secH=(t,l,h)=>`<div class="sec-h"><h2>${t}</h2>${l?`<a href="#${h}">${l} →</a>`:''}</div>`;

const V={};
V.home=()=>{const f=rec('shakshuka'),a=DB.r.slice(10,14),b=DB.r.slice(30,33),c=DB.d.slice(0,3);
 return`<section class="hero">${photo(f.img.file,f.name,'r1610')}<div class="txt"><div class="kicker">A hét receptje · Nº 12</div><h1>${f.name}: egy serpenyő, tíz perc, semmi felesleg</h1><p class="lede">Ételek, amelyeket érdemes megtanulni, és egy konyha, amely közben követi, mi van otthon.</p><p class="meta" style="margin:14px 0 18px"><span><b>${f.time} perc</b></span><span>${f.items.length} hozzávaló</span><span>${Math.round(calc(f).k)} kcal / adag</span></p><a class="btn" href="#recipe/${f.id}">Recept megnyitása ${ico('nyil')}</a></div></section>
 <section class="sec">${secH('Frissen a katalógusból','Mind a 128 recept','catalog')}<div class="grid2">${a.map(card).join('')}</div></section>
 <section class="sec cols"><div><div class="kicker">Az AI séf jegyzete</div><p class="pull" style="margin-top:12px">Mit főzzek abból, ami a hűtőben maradt? Mondd el, és tervet, bevásárlólistát és költséget kapsz.</p><p style="margin-top:18px"><a class="btn ghost" href="#ai">Kérdezd a séfet ${ico('nyil')}</a></p></div>
 <div>${secH('A kamrából','Konyha','kitchen')}<ul class="list">${b.map(r=>`<li><a class="thumb" href="#recipe/${r.id}">${photo(r.img.file,r.name,'r34')}</a><div><h3>${r.name}</h3><div class="meta small"><span>${r.time} perc</span><span>${r.cuisine||''}</span></div></div></li>`).join('')}</ul></div></section>
 <section class="sec">${secH('Bár · esti olvasnivaló','Bár Stúdió','bar')}<div class="feat">${c.map(d=>`<a class="card" href="#bar">${photo(d.img.file,d.name,'r1610')}<h3 style="margin-top:2px">${d.name}</h3><div class="meta small"><span>${d.vibe||d.kind}</span><span>${d.kcal} kcal</span></div></a>`).join('')}</div></section>`};

V.catalog=()=>{const q=S.q.toLowerCase();const L=DB.r.filter(r=>(S.meal==='mind'||r.meals.includes(S.meal))&&(!q||r.name.toLowerCase().includes(q)||r.items.some(([i])=>iname(i).toLowerCase().includes(q))));
 return`<div class="kicker">Katalógus</div><h1>Receptek</h1><p class="lede">${DB.r.length} fényképes recept. Keress névre vagy hozzávalóra.</p>
 <label class="search">${ico('kereses')}<input id="q" type="search" placeholder="Pl. lazac, shakshuka, spenót…" value="${S.q}" aria-label="Keresés"></label>
 <div class="seg">${['mind','reggeli','ebed','vacsora','snack'].map(m=>`<button data-meal="${m}" aria-pressed="${S.meal===m}">${{mind:'Mind',reggeli:'Reggeli',ebed:'Ebéd',vacsora:'Vacsora',snack:'Snack'}[m]}</button>`).join('')}</div>
 <p class="small muted" style="margin-bottom:14px" id="cnt">${L.length} találat</p><div class="grid2" id="grid">${L.slice(0,48).map(card).join('')||'<p class="muted">Nincs találat.</p>'}</div>`};

V.recipe=()=>{const r=rec(S.rid||'shakshuka'),n=S.serv,t=calc(r);
 return`<section class="hero">${photo(r.img.file,r.name,'r1610')}<div class="txt"><div class="kicker">${(r.cuisine||'').replace(/^./,c=>c.toUpperCase())} konyha · ${r.meals.join(', ')}</div><h1>${r.name}</h1><div class="meta"><span><b>${r.time} perc</b></span><span>${r.items.length} hozzávaló</span><span>${Math.round(t.k)} kcal / adag</span></div><p class="credit">Fotó: ${r.img.author}, ${r.img.license}</p></div></section>
 <section class="sec cols r"><div><div class="sec-h"><h2>Hozzávalók</h2><div class="stepper"><button data-s="-1" aria-label="Kevesebb adag">${ico('minusz')}</button><output>${n} adag</output><button data-s="1" aria-label="Több adag">${ico('plusz')}</button></div></div><ul class="ing">${r.items.map(([i,g])=>`<li><span>${iname(i)}</span><span>${Math.round(g*n)} g</span></li>`).join('')}</ul></div>
 <div><div class="sec-h"><h2>Tápérték / adag</h2></div><div class="nut"><div><b>${Math.round(t.k)}</b><span class="small muted">kcal</span></div><div><b>${Math.round(t.p)}</b><span class="small muted">fehérje g</span></div><div><b>${Math.round(t.c)}</b><span class="small muted">szh g</span></div><div><b>${Math.round(t.f)}</b><span class="small muted">zsír g</span></div></div><p class="small muted" style="margin-top:12px">Becsült érték a hozzávalók adatbázisából; ${n} adagra összesen ${ft(t.cost*n)}.</p></div></section>
 <section class="sec">${secH('Elkészítés')}<ol class="steps">${r.steps.map(s=>`<li><p>${s}</p></li>`).join('')}</ol></section>`};

V.kitchen=()=>{const p=DB.r.slice(40,43);
 return`<div class="kicker">Konyha</div><h1>Mi van otthon, mi fogy el, mit vegyünk</h1><p class="lede">Minta-adatokkal szemléltetett irányítópult. A <span class="tag">minta</span> címkével jelölt számok nem valódi készletből jönnek.</p>
 <div class="sec cols"><div class="panel"><h2>Futó időzítők <span class="tag">minta</span></h2>${[['Tészta főzés','07:42'],['Sütő előmelegítés','03:15'],['Pihentetés','18:00']].map(([a,b])=>`<div class="row"><span>${a}</span><b class="big" style="font-size:22px">${b}</b></div>`).join('')}</div>
 <div class="panel"><h2>Hamarosan lejár <span class="tag">minta</span></h2>${[['Natúr joghurt','holnap'],['Spenót','2 nap'],['Csirkemell','3 nap']].map(([a,b])=>`<div class="row"><span>${a}</span><span class="muted">${b}</span></div>`).join('')}</div></div>
 <div class="sec cols"><div class="panel"><h2>Kamra <span class="tag">minta</span></h2><div class="kpis" style="grid-template-columns:1fr 1fr 1fr"><div class="kpi"><b>47</b><span class="small muted">tétel</span></div><div class="kpi"><b>5</b><span class="small muted">fogy</span></div><div class="kpi"><b>3</b><span class="small muted">lejár</span></div></div></div>
 <div class="panel"><h2>Bevásárlólista <span class="tag">minta</span></h2>${['tojas','spenot','feta','olivaolaj'].map(i=>`<div class="row"><span>${iname(i)}</span><span class="muted">${DB.i[i]&&DB.i[i].pack?DB.i[i].pack.label:''}</span></div>`).join('')}</div></div>
 <section class="sec">${secH('Ma ebből főzhetsz')}<div class="feat">${p.map(r=>`<a class="card" href="#recipe/${r.id}">${photo(r.img.file,r.name,'r1610')}<h3>${r.name}</h3><div class="meta small"><span>${r.time} perc</span></div></a>`).join('')}</div></section>`};

V.ai=()=>{const w=S.ai.toLowerCase().split(/\s+/).filter(x=>x.length>2);
 let r=DB.r.find(x=>w.some(t=>x.name.toLowerCase().includes(t)||x.items.some(([i])=>iname(i).toLowerCase().includes(t))))||rec('shakshuka');
 const t=calc(r);const q=S.ai||'Mit főzzek tojásból és spenótból, 15 perc alatt?';
 return`<div class="kicker">AI séf <span class="tag">prototípus</span></div><h1>Beszélgess a séffel</h1><p class="lede">A válasz kártyái valódi recept- és árdata alapján készülnek, de a szöveget nem modell írja: ez statikus bemutató.</p>
 <form id="aiForm" class="search"><input id="aiq" placeholder="Írd le, mi van otthon…" value="${S.ai}" aria-label="Kérdés az AI séfnek"><button class="btn" style="padding:8px 14px">Küldés</button></form>
 <div class="bub">${q}</div>
 <div class="sec cols r" style="margin-top:28px"><div><p style="margin-bottom:16px">Ezt ajánlom: <b>${r.name}</b>, ${r.time} perc alatt kész, és nagyjából ${Math.round(t.k)} kcal adagonként.</p><a class="card" href="#recipe/${r.id}">${photo(r.img.file,r.name,'r1610')}<h3 style="margin-top:4px">${r.name}</h3><div class="meta"><span>${r.time} perc</span><span>${r.items.length} hozzávaló</span></div></a></div>
 <div><div class="panel"><h3>Bevásárlólista</h3>${r.items.slice(0,6).map(([i,g])=>`<div class="row"><span>${iname(i)}</span><span class="muted">${g} g</span></div>`).join('')}</div>
 <div class="panel"><h3>Költségbecslés / adag</h3><p class="big" style="margin-top:8px">${ft(t.cost)}</p><p class="small muted" style="margin-top:6px">Csomagár alapján, arányosítva. Becslés, nem boltárlekérdezés.</p></div></div></div>`};

V.planner=()=>{const days=['H','K','Sze','Cs','P','Szo','V'];const pick=(m,k)=>{const L=DB.r.filter(r=>r.meals.includes(m));return L[(k*7+m.length*3)%L.length]};
 return`<div class="kicker">Tervező</div><h1>A heted egy oldalon</h1><p class="lede">Minta-terv valódi receptekből; az étkezések automatikus kiosztása nem végleges javaslat.</p>
 <div class="sec"><div class="wk-h"><span></span><span>Reggeli</span><span>Ebéd</span><span>Vacsora</span></div><div class="week">${days.map((d,k)=>`<div class="day"><b>${d}</b>${['reggeli','ebed','vacsora'].map(m=>{const r=pick(m,k+(m==='ebed'?2:m==='vacsora'?5:0));return`<a class="slot" href="#recipe/${r.id}">${photo(r.img.file,r.name,'')}<small>${r.name}</small></a>`}).join('')}</div>`).join('')}</div></div>`};

V.bar=()=>{const L=DB.d.filter(d=>S.kind==='mind'||d.kind===S.kind);
 return`<div class="kicker">Bár Stúdió</div><h1>Esti italok</h1><p class="lede">Koktélok és alkoholmentes alternatívák, kalóriával és könnyített változattal.</p>
 <div class="seg" style="margin-top:18px">${[['mind','Mind'],['koktel','Koktél'],['mentes','Alkoholmentes']].map(([k,l])=>`<button data-kind="${k}" aria-pressed="${S.kind===k}">${l}</button>`).join('')}</div>
 <div class="grid2">${L.map(d=>`<article class="card">${photo(d.img.file,d.name,'r34')}<h3>${d.name}</h3><div class="meta"><span>${d.kcal} kcal</span><span>${d.vibe||''}</span></div>${d.light?`<p class="small muted" style="margin-top:4px">${d.light.tip}: ${d.light.kcal} kcal</p>`:''}</article>`).join('')}</div>`};

V.pro=()=>{const rows=DB.r.slice(0,14).map(r=>({r,c:calc(r)}));const avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
 return`<div class="kicker">Professzionális</div><h1>Receptportfólió</h1><p class="lede">Valódi katalógusadatokból számolt mutatók. A költség a csomagárakból becsült.</p>
 <div class="kpis sec"><div class="kpi"><b>${DB.r.length}</b><span class="small muted">recept</span></div><div class="kpi"><b>${Math.round(avg(DB.r.map(r=>r.time)))} perc</b><span class="small muted">átlagos idő</span></div><div class="kpi"><b>${avg(DB.r.map(r=>r.items.length)).toFixed(1)}</b><span class="small muted">átl. hozzávaló</span></div><div class="kpi"><b>${DB.d.length}</b><span class="small muted">ital</span></div></div>
 <div class="sec"><table><thead><tr><th>Recept</th><th class="n">Hozzáv.</th><th class="n">Perc</th><th class="n hide-s">kcal</th><th class="n">Költség</th></tr></thead><tbody>${rows.map(({r,c})=>`<tr><td><a href="#recipe/${r.id}">${r.name}</a></td><td class="n">${r.items.length}</td><td class="n">${r.time}</td><td class="n hide-s">${Math.round(c.k)}</td><td class="n">${ft(c.cost)}</td></tr>`).join('')}</tbody></table></div>`};

function nav(){$('#tabs').innerHTML=VIEWS.map(([k,l])=>`<a href="#${k}" ${k===S.view?'aria-current="page"':''}>${l}</a>`).join('');const a=$('#tabs [aria-current]');if(a)a.scrollIntoView({inline:'center',block:'nearest'})}
function render(keep){nav();$('#app').innerHTML=V[S.view]();if(!keep)window.scrollTo(0,0);bind()}
function bind(){
 const q=$('#q');if(q)q.oninput=()=>{S.q=q.value;const L=DB.r.filter(r=>(S.meal==='mind'||r.meals.includes(S.meal))&&(!S.q||r.name.toLowerCase().includes(S.q.toLowerCase())||r.items.some(([i])=>iname(i).toLowerCase().includes(S.q.toLowerCase()))));$('#cnt').textContent=L.length+' találat';$('#grid').innerHTML=L.slice(0,48).map(card).join('')||'<p class="muted">Nincs találat.</p>'};
 document.querySelectorAll('[data-meal]').forEach(b=>b.onclick=()=>{S.meal=b.dataset.meal;render(1)});
 document.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{S.kind=b.dataset.kind;render(1)});
 document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{S.serv=Math.max(1,Math.min(12,S.serv+ +b.dataset.s));render(1)});
 const f=$('#aiForm');if(f)f.onsubmit=e=>{e.preventDefault();S.ai=$('#aiq').value;render(1)}}
function route(){const[v,id]=location.hash.slice(1).split('/');S.view=V[v]?v:'home';if(v==='recipe')S.rid=id||S.rid;render()}
function theme(t){document.documentElement.dataset.theme=t;localStorage.setItem('sh-theme',t);$('#themeBtn').innerHTML=ico(t==='dark'?'nap':'hold')}
load().then(d=>{DB=d;const u=new URLSearchParams(location.search).get('theme');theme(u||localStorage.getItem('sh-theme')||'light');$('#themeBtn').onclick=()=>theme(document.documentElement.dataset.theme==='dark'?'light':'dark');addEventListener('hashchange',route);route();document.body.dataset.ready=1}).catch(e=>{$('#app').textContent='Hiba az adatbetöltésben: '+e});
