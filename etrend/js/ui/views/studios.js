// Élmény-, Akadémia-, Professional-, Közösség-stúdió és a funkciótérkép. Csak valós adatot mutatnak: ami nincs rögzítve, azt nem szimulálják.
import { esc, num, icon } from '../dom.js';
import { recipeCard, recipeUrl, media, sectionHead } from '../cards.js';
import { CUISINES } from '../../core/cuisines.js';
import { ALLERGENS } from '../../core/filters.js';
import { CATS } from '../../core/shopping.js';
import { SLOT_NAMES } from '../../core/plan.js';
import { EXPERIENCES } from '../experiences.js';
import { experienceTiles } from './home.js';
import { AREAS } from '../nav.js';

export function viewExperience(c) {
  const visited = c.S.passport.length, total = Object.keys(CUISINES).filter((id) => CUISINES[id].country).length;
  const themes = [['Randivacsora', '#/datenight', 'randi'], ['Grillmester', '#/bbq', 'lang'], ['Reggeliklub', '#/breakfast', 'kave'], ['Street Food', '#/street', 'glob'], ['Desszert', '#/dessert', 'alma'], ['Családi konyha', '#/family', 'haz'], ['Ételpárosító', '#/foodmatch', 'szavaz']];
  const tiles = `<nav class="xp-tiles" aria-label="Tematikus válogatások">${themes.map(([n, h, i]) => `<a class="xp-tile" href="${h}">${icon(i)}<span>${n}</span></a>`).join('')}</nav>`;
  return `<header class="head xp-hero"><div><p class="kicker">Élménystúdió</p><h1>Élmények</h1><p class="lead">Különleges esték a konyhádban: tematikus háromfogásos menü, vendégszámra skálázott bevásárlólista és italpárosítás.</p></div></header>
    ${tiles}
    <h2 class="sr">Országmenük és élménymenük</h2><ul class="xc-grid">${experienceTiles(c)}</ul>
    <section class="widget"><div class="widget-h"><h2>Gasztroútlevél</h2><a class="sec-more" href="#/gasztro">Megnyitás ${icon('jobbra', 'ic-sm')}</a></div><p class="kd-big num">${visited}<small> / ${total} ország</small></p><progress max="${total}" value="${visited}" aria-label="Megjelölt konyhák"></progress></section>`;
}

const LESSONS = [
  ['mise', 'Mise en place', 'kezdo', 'Olvasd végig a receptet, mérd ki és vágd fel a hozzávalókat, készítsd elő az edényeket. Főzés közben így nem kell keresgélned, és az időzítés is pontosabb.'],
  ['so', 'A sózás ideje', 'kezdo', 'A húst főzés előtt 20–40 perccel sózd, a levest és a szószt több lépésben ízesítsd. Fokozatosan adj hozzá, és minden lépés után kóstolj.'],
  ['hocsere', 'Serpenyő hőfoka', 'kezdo', 'A húst forró, de nem füstölő serpenyőbe tedd, és ne zsúfold: a sok darab lehűti az edényt, és a hús párolódik pirulás helyett.'],
  ['toj', 'Tojás főzési idők', 'kezdo', 'Forrásba érkezéstől számítva: lágy 5–6 perc, közepes 7–8, kemény 10–11 perc. Utána jeges vízbe tedd, így könnyebb hámozni.'],
  ['pihentet', 'A hús pihentetése', 'halado', 'Sütés után 5–10 percet hagyd pihenni fólia nélkül, hogy a nedv elosztódjon. A vágáskor így kevesebb lé folyik ki.'],
  ['vagas', 'Vágástechnikák', 'halado', 'Az egyforma darabok egyszerre puhulnak meg. Hagymát félbevágva, a gyökér felől hagyva aprítsd; a húst az izomrostokra merőlegesen szeletelj.'],
  ['szosz', 'Alap szószok', 'halado', 'A pan sauce a serpenyő pirult alapjából készül: folyadékkal old, majd redukálj, a végén adj hozzá vajat vagy zöldfűszert.'],
  ['ize', 'Ízek egyensúlya', 'halado', 'Savanyú, sós, édes, keserű és umami egyensúlyát keresd. Ha az étel laposnak tűnik, gyakran néhány csepp citromlé vagy ecet segít.'],
  ['hofok', 'Hőfokok a tűzhelyen', 'kezdo', 'Kis lángon párolsz és olvasztasz, közepesen főzöl és pirítasz, erős lángon forralsz vizet és sütsz gyorsan. A serpenyőt melegítsd elő 1–2 percig; a víz nem sistereg, hanem csendesen gyöngyözik, ha jó a párolási hőfok.'],
  ['rizs', 'Rizs és gabonák', 'kezdo', 'A fehér rizst öblítsd át, főzd kb. 1:1,5–2 arányú vízben fedő alatt kis lángon, majd hagyd pihenni 10 percig. A bulgurt 1:2 arányban, a kuszkuszt azonos mennyiségű forró vízben duzzaszd; mindig a csomagoláson lévő idő az irányadó.'],
  ['zoldseg', 'Zöldségek blansírozása', 'kezdo', 'Tedd a zöldséget bő, sós, forrásban lévő vízbe 1–3 percre, majd jeges vízbe. Így megmarad a színe és az állaga; fagyasztás vagy saláta előtt is hasznos.'],
  ['biztos', 'Élelmiszer-biztonság', 'kezdo', 'A nyers húshoz külön deszkát és kést használj, kezet moss. Belső hőmérséklet: csirke 74 °C, darált hús 71 °C, sertés és marha egészben legalább 63 °C pihentetéssel. A maradékot 2 órán belül hűtsd, hűtőben 3–4 napig tartsd, és felmelegítéskor legyen átforrósodva.'],
  ['maillard', 'Pirulás és ízek', 'halado', 'A barnulás (Maillard-reakció) száraz felületen, forró serpenyőben, mozgatás nélkül indul. Itasd le a hús vagy zöldség nedvességét, ne zsúfold az edényt, és csak akkor fordítsd, ha magától elenged.'],
  ['emulzio', 'Öntetek és emulziók', 'halado', 'Az alap arány 3 rész olaj : 1 rész sav (citrom, ecet). Egy kevés mustár vagy méz segít összetartani; az olajat vékony sugárban, folyamatos keverés közben add hozzá, és sózz a végén.'],
  ['noveny', 'Növényi fehérje', 'halado', 'A hüvelyest gabonával párosítva teljesebb fehérjéhez jutsz (pl. lencse és rizs). A tofut préseld ki, hogy jobban pirul; a szárított hüvelyest áztasd, és sót csak a főzés vége felé tegyél.'],
  ['tarol', 'Tárolás és előfőzés', 'halado', 'Az előfőzött ételt oszd kisebb dobozokba, hogy gyorsan lehűljön, és címkézd dátummal. Hűtőben 3–4 napig, fagyasztóban hónapokig tartható; a nyers húsok és a főtt ételek külön polcra kerüljenek.'],
];
const PATHS = [['kezdo', 'Kezdő útvonal', 'A főzés alapjai: előkészítés, hőfok, ízesítés.'], ['halado', 'Haladó útvonal', 'Pihentetés, vágás, szószok és ízegyensúly.']];

export function viewAcademy(c) {
  const done = new Set(c.S.academy), q = (c.ui.spiceQ || '').toLocaleLowerCase('hu');
  const list = c.INGS.filter((i) => (!c.ui.ingCat || i.cat === c.ui.ingCat) && (!q || i.name.toLocaleLowerCase('hu').includes(q)));
  return `<header class="head"><div><p class="kicker">Akadémia</p><h1>Főzési akadémia</h1><p class="lead">Rövid leckék tanulási útvonalakban. Az előrehaladásod ezen az eszközön marad.</p></div><p class="count num">${done.size} / ${LESSONS.length} lecke kész</p></header>
    ${PATHS.map(([pid, name, text]) => { const ls = LESSONS.filter((l) => l[2] === pid), n = ls.filter((l) => done.has(l[0])).length;
      return `<section class="panel" aria-labelledby="path-${pid}"><div class="panel-h"><div><h2 id="path-${pid}">${name}</h2><p class="muted">${text}</p></div><span class="tag ${n === ls.length ? 'tag-ok' : ''}">${n} / ${ls.length}</span></div><progress max="${ls.length}" value="${n}" aria-label="${name} előrehaladása"></progress>
        <ul class="lessons">${ls.map(([id, title, , body]) => `<li class="lesson${done.has(id) ? ' is-done' : ''}"><details><summary><span class="lesson-n">${done.has(id) ? icon('pipa', 'ic-sm') : ''}</span>${esc(title)}</summary><p>${esc(body)}</p><button class="btn btn-sm" data-act="lesson" data-id="${id}" aria-pressed="${done.has(id)}">${done.has(id) ? 'Jelölés visszavonása' : 'Kész, megtanultam'}</button></details></li>`).join('')}</ul></section>`; }).join('')}
    <section class="panel" aria-labelledby="sp-t"><div class="panel-h"><h2 id="sp-t">Alapanyag-ismertető</h2><span class="count">${list.length} / ${c.INGS.length} alapanyag</span></div>
      <p class="muted">Leírás, felhasználás, tárolás és tápérték (100 g-ra) minden alapanyaghoz. Érintsd meg a nevét.</p>
      <label class="search"><span class="sr">Alapanyag keresése</span>${icon('kereses')}<input type="search" id="spice-q" value="${esc(c.ui.spiceQ || '')}" placeholder="Alapanyag neve" autocomplete="off"></label>
      <div class="chips" role="group" aria-label="Kategória">${[['', 'Mind'], ...Object.entries(CATS)].map(([k, n]) => `<button class="chip" data-act="ingcat" data-v="${k}" aria-pressed="${(c.ui.ingCat || '') === k}">${esc(n)}</button>`).join('')}</div>
      <ul class="spices">${list.slice(0, c.ui.spiceLimit || 60).map((i) => `<li><button class="spice-b" data-act="ingopen" data-id="${esc(i.id)}"><b>${esc(i.name)}</b><small>${esc(CATS[i.cat] || '')} · ${num(i.kcal)} kcal/100 g</small></button></li>`).join('') || '<li class="muted">Nincs találat.</li>'}</ul>${list.length > (c.ui.spiceLimit || 60) ? `<div class="library-more"><button class="btn" data-act="moreSpices">További alapanyagok</button><small>${c.ui.spiceLimit || 60} / ${list.length}</small></div>` : ''}</section>
    <div class="acts"><a class="btn" href="#/sauces">Szószkönyvtár</a><a class="btn" href="#/idozitok">Időzítők</a></div>`;
}

export function viewPro(c) {
  const all = c.okRecipes(), q = (c.ui.proQ || '').toLocaleLowerCase('hu'), pct = c.ui.proPct || 30;
  const rows = all.map((r) => ({ r, cost: c.cost(r), m: c.mac(r) })).filter((x) => x.cost > 0 && (!q || x.r.name.toLocaleLowerCase('hu').includes(q)));
  const sorts = { cost: (a, b) => b.cost - a.cost, name: (a, b) => a.r.name.localeCompare(b.r.name, 'hu'), p: (a, b) => b.m.p - a.m.p, kcal: (a, b) => b.m.kcal - a.m.kcal };
  rows.sort(sorts[c.ui.proSort] || sorts.cost);
  const costs = [...rows].map((x) => x.cost).sort((a, b) => a - b), med = costs.length ? costs[Math.floor(costs.length / 2)] : 0, avg = costs.length ? costs.reduce((a, b) => a + b, 0) / costs.length : 0;
  const shown = rows.slice(0, c.ui.proLimit || 25), r = c.byId()[c.ui.proRecipe];
  const aKeys = Object.keys(ALLERGENS);
  const allergensOf = (rec) => new Set(rec.items.flatMap(([id]) => c.ING[id]?.allergens || []));
  const matrix = rows.slice(0, 12);
  const sheet = r ? (() => { const m = c.mac(r), al = allergensOf(r), lines = r.items.map(([id, g]) => ({ i: c.ING[id], g, ft: (g / c.ING[id].pack.g) * c.ING[id].pack.ft }));
    return `<article class="panel datasheet" aria-labelledby="ds-t"><div class="panel-h"><div><p class="kicker">Technológiai adatlap</p><h2 id="ds-t">${esc(r.name)}</h2></div><div class="acts no-print"><button class="btn btn-sm" data-act="print">${icon('nyomtat', 'ic-sm')} Nyomtatás</button><button class="btn btn-sm btn-quiet" data-act="proclose">Bezárás</button></div></div>
      <p class="muted">${esc(CUISINES[r.cuisine]?.name || '')} · ${r.meals.map((s) => SLOT_NAMES[s]).join(', ')} · 1 adag${r.time ? ` · ${r.time} perc` : ''}</p>
      <div class="table-wrap" tabindex="0" role="region" aria-label="Alapanyagnorma egy adagra, görgethető táblázat"><table class="table"><caption>Alapanyagnorma egy adagra</caption><thead><tr><th>Alapanyag</th><th class="r">Mennyiség</th><th class="r">Becsült költség</th></tr></thead><tbody>${lines.map((l) => `<tr><td>${esc(l.i.name)}</td><td class="r">${num(l.g)} g</td><td class="r">${num(l.ft, 0)} Ft</td></tr>`).join('')}<tr><th>Összesen</th><th class="r">${num(r.items.reduce((s, [, g]) => s + g, 0))} g</th><th class="r">${num(lines.reduce((s, l) => s + l.ft, 0), 0)} Ft</th></tr></tbody></table></div>
      <p><b>Tápérték/adag:</b> ${num(m.kcal)} kcal · fehérje ${num(m.p)} g · szénhidrát ${num(m.c)} g · zsír ${num(m.f)} g</p>
      <p><b>Allergének:</b> ${al.size ? [...al].map((a) => esc(ALLERGENS[a] || a)).join(', ') : 'a hozzávalók alapján nincs jelölt allergén'}</p>
      ${r.steps.length ? `<ol class="steps">${r.steps.map((s, i) => `<li class="step"><span class="step-n">${i + 1}</span><div><p>${esc(s)}</p></div></li>`).join('')}</ol>` : ''}<p class="muted">Az allergén- és tápértékadatok táblázati értékekből számolódnak, tájékoztató jellegűek; a konkrét termék címkéje az irányadó.</p></article>`; })() : '';
  return `<header class="head"><div><p class="kicker">Professional Studio</p><h1>Food cost és adatlapok</h1><p class="lead">Becsült alapanyagköltség, árrés, allergénmátrix és nyomtatható technológiai adatlap a katalógus receptjeiből.</p></div></header>
    <dl class="kpis"><div class="kpi"><dt>Recept</dt><dd>${num(rows.length)}</dd><dd class="kpi-s">a szűrőkkel</dd></div><div class="kpi"><dt>Medián költség</dt><dd>${num(Math.round(med / 10) * 10)} Ft</dd><dd class="kpi-s">adagonként</dd></div><div class="kpi"><dt>Átlagos költség</dt><dd>${num(Math.round(avg / 10) * 10)} Ft</dd><dd class="kpi-s">adagonként</dd></div><div class="kpi"><dt>Cél élelmiszerköltség</dt><dd>${pct}%</dd><dd class="kpi-s">az eladási ár számításához</dd></div></dl>
    <section class="panel no-print"><div class="grid2"><label class="field"><span>Keresés recept szerint</span><input id="pro-q" type="search" value="${esc(c.ui.proQ || '')}" autocomplete="off"></label>
      <label class="field"><span>Cél élelmiszerköltség-arány (%)</span><input id="pro-pct" type="number" min="10" max="90" step="1" value="${pct}" inputmode="numeric"></label></div>
      <div class="seg" role="group" aria-label="Rendezés">${[['cost', 'Költség'], ['name', 'Név'], ['p', 'Fehérje'], ['kcal', 'Energia']].map(([v, l]) => `<button data-act="set" data-k="proSort" data-v="${v}" aria-pressed="${(c.ui.proSort || 'cost') === v}">${l}</button>`).join('')}</div></section>
    ${sheet}
    <div class="table-wrap" tabindex="0" role="region" aria-label="Food cost, görgethető táblázat"><table class="table" id="pro-table"><caption>Food cost · ${num(shown.length)} / ${num(rows.length)} recept</caption><thead><tr><th scope="col">Recept</th><th scope="col">Konyha</th><th class="r" scope="col">Költség / adag</th><th class="r" scope="col">Eladási ár (${pct}%)</th><th class="r" scope="col">Árrés</th><th class="r" scope="col">kcal</th><th scope="col"><span class="sr">Adatlap</span></th></tr></thead>
      <tbody>${shown.map(({ r: x, cost, m }) => { const price = Math.ceil(cost / (pct / 100) / 10) * 10; return `<tr><td><a href="${recipeUrl(x.id)}">${esc(x.name)}</a></td><td>${esc(CUISINES[x.cuisine]?.name || '')}</td><td class="r">${num(Math.round(cost))} Ft</td><td class="r">${num(price)} Ft</td><td class="r">${num(price - Math.round(cost))} Ft</td><td class="r">${num(m.kcal)}</td><td><button class="btn btn-sm btn-quiet" data-act="prosheet" data-id="${esc(x.id)}">Adatlap</button></td></tr>`; }).join('')}</tbody></table></div>
    ${rows.length > shown.length ? `<div class="library-more"><button class="btn" data-act="promore">További sorok</button></div>` : ''}
    <section class="panel"><div class="panel-h"><h2>Allergénmátrix</h2><span class="count">az első ${matrix.length} találat</span></div><div class="table-wrap" tabindex="0" role="region" aria-label="Allergénmátrix, görgethető táblázat"><table class="table matrix"><caption class="sr">Allergénmátrix</caption><thead><tr><th scope="col">Recept</th>${aKeys.map((a) => `<th scope="col" class="r"><span title="${esc(ALLERGENS[a])}">${esc(ALLERGENS[a].slice(0, 4))}.</span></th>`).join('')}</tr></thead>
      <tbody>${matrix.map(({ r: x }) => { const al = allergensOf(x); return `<tr><th scope="row">${esc(x.name)}</th>${aKeys.map((a) => `<td class="r">${al.has(a) ? `<span class="dot" role="img" aria-label="${esc(ALLERGENS[a])}: tartalmaz">●</span>` : '<span class="sr">nem</span>'}</td>`).join('')}</tr>`; }).join('')}</tbody></table></div><p class="muted">A ● az alapanyagok allergénjelölése alapján számolt. Tájékoztató jellegű.</p></section>
    <section class="panel"><h2>Nem rögzített adatok</h2><p class="muted">Beszállítói árlisták, árhistorika és éttermi menüverziók jelenleg nincsenek tárolva, ezért nem jelennek meg. Az árak a bolti kiszerelésekből becsült alapanyagárak.</p></section>`;
}

export function viewSocial(c) {
  const books = c.S.cookbooks, origin = c.cloudOrigin();
  return `<header class="head"><div><p class="kicker">Közösség</p><h1>Háztartás és közösség</h1><p class="lead">Kik főznek veled, mi közös, és mi marad privát.</p></div></header>
    <div class="bento">
      <section class="widget bento-wide"><div class="widget-h"><h2>Háztartás</h2><a class="sec-more" href="#/profil">Szerkesztés ${icon('jobbra', 'ic-sm')}</a></div><ul class="people">${c.S.people.map((p, i) => `<li><span class="avatar avatar-${i % 4}" aria-hidden="true">${esc(p.name.slice(0, 1).toUpperCase())}</span><span><b>${esc(p.name)}</b><small>${num(p.share, 2)}× adag</small></span></li>`).join('')}</ul><p class="muted num">${c.S.people.length} fő · ${num(c.nPortions(), 2)} adag étkezésenként</p></section>
      <section class="widget"><div class="widget-h"><h2>Szakácskönyvek</h2><a class="sec-more" href="#/szakacskonyvek">Mind ${icon('jobbra', 'ic-sm')}</a></div><p class="kd-big num">${books.length}<small> könyv</small></p><ul class="kd-list">${books.slice(0, 3).map((b) => `<li><span>${esc(b.name)}</span><span class="muted num">${b.ids.length} recept</span></li>`).join('') || '<li class="muted">Még nincs szakácskönyv.</li>'}</ul></section>
      <section class="widget"><div class="widget-h"><h2>Közös választás</h2></div><p class="muted">Két egymást követő választás egy készüléken; a közös találatokból lesz a vacsora.</p><a class="btn" href="#/foodmatch">Ételpárosító indítása</a></section>
      <section class="widget bento-wide"><div class="widget-h"><h2>Mi osztható meg?</h2><span class="tag ${origin ? 'tag-ok' : ''}">${origin ? 'Felhős funkciók elérhetők' : 'Felhős funkciók még nem érhetők el'}</span></div>
        <div class="grid2"><div><h3><span class="tag tag-info">Megosztott</span></h3><p class="muted">Heti terv, háztartási adagok, kamra, saját receptek (titkosított háztartási mentés).</p></div><div><h3><span class="tag">Privát</span></h3><p class="muted">Napló, egészségi profil, fotók és kedvencek: ezen az eszközön maradnak.</p></div></div>
        <a class="btn" href="#/online">Felhőszinkron és háztartási kód</a></section></div>
    <p class="muted">Szavazások, események és meghívók még nincsenek megvalósítva.</p>`;
}

export function viewHub() {
  return `<header class="head"><div><p class="kicker">SPARHELT</p><h1>Funkciótérkép</h1><p class="lead">Minden terület és funkció egy helyen.</p></div></header>
    <div class="hub">${AREAS.map((a) => `<section class="widget"><div class="widget-h"><h2><a href="${a.href}">${esc(a.name)}</a></h2><span class="quick-i">${icon(a.icon)}</span></div><p class="muted">${esc(a.text)}</p>${a.sub.length ? `<ul class="hub-links">${a.sub.map(([n, h]) => `<li><a href="${h}">${esc(n)}</a></li>`).join('')}</ul>` : ''}</section>`).join('')}</div>`;
}
