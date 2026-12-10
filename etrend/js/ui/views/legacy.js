// GENERÁLT SZÉTBONTÁS (SPH-0066): az app.js nézetei; a közös állapotot a `c` (ctx) adja.
import { CUISINES } from '../../core/cuisines.js';
import { catalogPairings } from '../../core/drinks.js';
import { add } from '../../core/nutrition.js';
import { seasonalIngredients } from '../../core/offers.js';
import { recipeCard } from '../cards.js';
import { bar } from '../charts.js';
import { esc, num } from '../dom.js';

export function viewKitchenTimers(c) {
  return `<header class="head"><div><p class="eyebrow">Chef Mode</p><h1>Főzési időzítők</h1><p class="lead">Indíts több időzítőt egymás mellett. Az időzítők megmaradnak újratöltés után is; hang és rezgés jelez, ha lejár az idő, de a lap bezárása után a böngésző nem tud jelezni.</p></div></header>
  <section class="panel"><h2>Új időzítő</h2><label class="field"><span>Megnevezés</span><input id="kt-name" maxlength="60" placeholder="Például: sütő"></label><label class="field"><span>Perc</span><input id="kt-min" type="number" min="1" max="720" value="10"></label><button class="btn" id="kt-add">Indítás</button><ul id="kt-list" aria-live="off"></ul></section>`;
}

export function viewSeasonalStudio(c) {
  const { DRINKS } = c;
  const { ING, okRecipes, pairingTiles, today } = c;
  const season=seasonalIngredients(today());
  const recipes=okRecipes().map(r=>({r,ids:[...new Set(r.items.map(([id])=>id).filter(id=>season.has(id)))]})).filter(x=>x.ids.length).sort((a,b)=>b.ids.length-a.ids.length||a.r.name.localeCompare(b.r.name,'hu')).slice(0,30);
  return `<header class="head"><div><h1>Szezonális konyha</h1><p class="lead">Közép-európai szezonális és tárolható alapanyagok, havi válogatás.</p></div></header><section class="panel"><h2>Aktuális alapanyagok</h2><p>${[...season].filter(id=>ING[id]).map(id=>esc(ING[id].name)).join(', ')}</p></section><section class="panel"><h2>Receptötletek és italpárosítás</h2>${recipes.map(({r,ids})=>`<article><h3><a href="#/recept/${esc(r.id)}">${esc(r.name)}</a></h3><p>${ids.map(id=>esc(ING[id].name)).join(', ')}</p>${pairingTiles(catalogPairings(r,ING,DRINKS))}</article>`).join('')||'<p>Nincs találat.</p>'}</section>`;
}

export function viewMagazine(c) {
  const { mac, okRecipes } = c;
  const recipes=okRecipes();
  const groups=[['Gyors hétköznapok',r=>r.time>0&&r.time<=20],['Fehérjedús fogások',r=>mac(r).p>=25],['Édes pillanatok',r=>r.tags?.includes('desszert')],['Vendégváró falatok',r=>r.tags?.includes('buli')]];
  return `<header class="head"><div><h1>SPARHELT Magazin</h1><p class="lead">Tematikus válogatások a recepttárból, a profilodhoz igazítva.</p></div></header>${groups.map(([name,filter])=>`<section class="sec"><div class="sec-h"><h2>${esc(name)}</h2></div><ul class="catalog-cards">${recipes.filter(filter).slice(0,8).map(r=>recipeCard(c,r,{meta:`<span>${r.time?esc(String(r.time))+' perc':''}</span><span>${num(mac(r).p)} g fehérje</span>`})).join('')||'<li class="muted">Nincs megfelelő recept.</li>'}</ul></section>`).join('')}`;
}

export function viewRestaurantHome(c) {
  const { okRecipes } = c;
 const recipes=okRecipes();
 const groups=[['Előétel',r=>r.meals.includes('snack')&&!r.tags?.includes('desszert')],['Főfogás',r=>r.meals.some(m=>m==='ebed'||m==='vacsora')&&!r.tags?.includes('desszert')],['Desszert',r=>r.tags?.includes('desszert')]];
 const options=groups.map(([label,filter],i)=>`<label class="field"><span>${label}</span><select id="rh-course-${i}"><option value="">Válassz receptet</option>${recipes.filter(filter).map(r=>`<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select></label>`).join('');
 return `<header class="head"><div><h1>Vacsora otthon</h1><p class="lead">Állíts össze háromfogásos otthoni menüt.</p></div></header><section class="panel">${options}<label class="field"><span>Vendégek száma</span><input id="rh-guests" type="number" min="1" max="30" value="2"></label><button class="btn" id="rh-build">Menü összeállítása</button><div id="rh-result" aria-live="polite"></div></section>`;
}

export function viewBudgetChef(c) {
  const { cost, okRecipes, studioList } = c; const rs=okRecipes().filter(r=>r.meals.some(m=>m==='ebed'||m==='vacsora')).sort((a,b)=>cost(a)-cost(b));return `<header class="head"><h1>Költségkeret</h1></header><section class="panel"><label class="field"><span>Maximum Ft/adag</span><input id="bc-limit" type="number" min="1" value="1000"></label><button class="btn" id="bc-filter">Szűrés</button><div id="bc-results">${studioList(rs.filter(r=>cost(r)<=1000).slice(0,30))}</div><p class="muted">Becsült alapanyagárak, nem aktuális bolti ajánlatok.</p></section>`;}

export function viewPassport(c) { const { S } = c; const visited=new Set(S.passport);return `<header class="head"><h1>Gasztroútlevél</h1></header><section class="panel"><h2>${visited.size} megjelölt konyha</h2>${Object.entries(CUISINES).filter(([id])=>id!=='fitnesz').map(([id,c])=>`<p><label><input type="checkbox" id="passport-${esc(id)}" data-passport="${esc(id)}" ${visited.has(id)?'checked':''}> ${esc(c.name)}</label></p>`).join('')}</section>`;}

export function viewHomeBarStudio(c) { const { S, DRINKS } = c; const stock=new Set(S.barStock);const bases=[...new Set(DRINKS.map(d=>d.base).filter(Boolean))].sort();return `<header class="head"><h1>Házi bár</h1></header><section class="panel"><h2>Italalapok otthon</h2>${bases.map((b, index)=>`<p><label><input type="checkbox" id="bar-stock-${index}" data-bar-stock="${esc(b)}" ${stock.has(b)?'checked':''}> ${esc(b)}</label></p>`).join('')}<h2>Elérhető alapú italok</h2><ul>${DRINKS.filter(d=>stock.has(d.base)).map(d=>`<li>${esc(d.name)}</li>`).join('')}</ul><p class="muted">Csak az italalapot ellenőrzi, a többi hozzávalót külön ellenőrizd.</p><a href="#/bar">Teljes italkatalógus</a></section>`;}

export function viewThemeStudio(c, key) {
  const { okRecipes, studioList, studioThemes } = c; const entry=studioThemes.find(x=>x[0]===key);if(!entry)return '';const [,title,filter]=entry;const rs=okRecipes().filter(filter);return `<header class="head"><h1>${esc(title)}</h1></header><section class="panel"><p>${rs.length} profilodhoz illő recept. ${key==='family'?'Gyors családi fogások; az egyéni családtagok allergiáit külön ellenőrizd.':''}</p>${rs.length?studioList(rs.slice(0,60)):'<p>Nincs találat.</p>'}</section>`;}

export function viewLeftover(c) {
  const { okRecipes, pantry } = c; const stock=pantry();const rs=okRecipes().map(r=>({r,have:r.items.filter(([id])=>stock.has(id)).length,missing:r.items.filter(([id])=>!stock.has(id)).length})).filter(x=>x.have>0).sort((a,b)=>a.missing-b.missing||b.have-a.have).slice(0,30);return `<header class="head"><h1>Maradékok</h1></header><section class="panel"><p>A kamrában megjelölt alapanyagok alapján. Mennyiséget és fogyaszthatóságot ellenőrizd.</p><a href="#/kamra">Készlet szerkesztése</a><ul>${rs.map(x=>`<li><a href="#/recept/${esc(x.r.id)}">${esc(x.r.name)}</a> · ${x.missing} hiányzó összetevő</li>`).join('')||'<li>Jelölj meg alapanyagokat a kamrában.</li>'}</ul></section>`;}

export function viewSauces(c) {
  const { okRecipes, studioList } = c; const rs=okRecipes().filter(r=>/szósz|mártás|öntet|pesto|dresszing/i.test(r.name));return `<header class="head"><h1>Sauce Library</h1></header><section class="panel"><p>Szószos, mártásos fogások a recepttárból.</p>${studioList(rs.slice(0,60))}</section>`;}

export function viewCoffee(c) { const { DRINKS } = c; const ds=DRINKS.filter(d=>/kávé|espresso|coffee|latte|cappuccino/i.test(d.name+' '+d.items.join(' ')));return `<header class="head"><h1>Coffee Lab</h1></header><section class="panel">${ds.map(d=>`<article><h2>${esc(d.name)}</h2><p>${d.kind==='koktel'?'Alkoholos':'Alkoholmentes'}</p><ul>${d.items.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul><ol>${d.steps.map(x=>'<li>'+esc(x)+'</li>').join('')}</ol></article>`).join('')||'<p>Nincs kávés ital a katalógusban.</p>'}</section>`;}

export function viewAcademy(c) { return `<header class="head"><h1>Kitchen Academy</h1></header><section class="panel"><h2>Főzési alapok</h2><details><summary>Mise en place</summary><p>Olvasd végig a receptet, mérd ki a hozzávalókat, készítsd elő az eszközöket.</p></details><details><summary>Ízesítés</summary><p>Fokozatosan ízesíts, kóstolj, és igazítsd az ízeket az ételhez.</p></details><details><summary>Időzítés</summary><p>A hosszabb elkészítési idejű fogással kezdj, használj külön időzítőket.</p></details><a href="#/idozitok">Időzítők</a></section>`;}

export function viewShoppingOptimizer(c) { return `<header class="head"><h1>Shopping Optimizer</h1></header><section class="panel"><p>Heti terv, készlet és becsült költségek összehangolása.</p><a class="btn" href="#/mealprep">Heti alapanyagigény</a><a class="btn" href="#/lista">Bevásárlólista</a><a class="btn" href="#/budgetchef">Olcsóbb fogások</a></section>`;}

export function viewRemix(c) {
  const { okRecipes } = c; const rs=okRecipes();return `<header class="head"><h1>Recipe Remix</h1></header><section class="panel"><label class="field"><span>Kiinduló recept</span><select id="remix-base">${rs.map(r=>`<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select></label><button class="btn" id="remix-find">Hasonló receptek</button><div id="remix-results"></div></section>`;}

export function viewDateNight(c) { return `<header class="head"><h1>Randivacsora</h1></header><section class="panel"><h2>Vacsora kettesben</h2><p>Válasszatok közösen fogást, majd állítsatok össze háromfogásos menüt két vendégre.</p><a class="btn" href="#/foodmatch">Közös választás</a><a class="btn" href="#/etterem">Menütervezés</a></section>`;}
