// GENERÁLT SZÉTBONTÁS (SPH-0066): az app.js nézetei; a közös állapotot a `c` (ctx) adja.
import { AI_CREDIT, isGeneratedImage, isOwnImage, MODIFIED } from '../../core/credit.js';
import { CUISINES, cuisineList } from '../../core/cuisines.js';
import { catalogPairings, drinkFor } from '../../core/drinks.js';
import { byPantryRank, dietBadges, pantryMatch } from '../../core/filters.js';
import { COURSES, MAX_MENU_GUESTS, suggestCountryMenu, validCountryMenu } from '../../core/menus.js';
import { add, fmtAmount } from '../../core/nutrition.js';
import { seasonalIngredients } from '../../core/offers.js';
import { filterDrinks } from '../../core/party.js';
import { SLOTS, SLOT_NAMES } from '../../core/plan.js';
import { sources } from '../../core/shopping.js';
import { difficulty, sectionHead } from '../cards.js';
import { donut, legend } from '../charts.js';
import { $, esc, icon, num } from '../dom.js';
import { recipePhotoId } from '../drink-photos.js';
import { save } from '../store.js';

export function viewRecipes(c) {
  const { S, RECIPES } = c;
  const { COLLECTIONS, FEATURED_RECIPES, ING, all, listed, card, cost, cuisineOptions, favoriteFilter, featuredOrder, ft, mac, menuUrl, pantry, recipeMatches, searchText, thumb, today, ui, why } = c;
  const p = pantry();
  // A Kedvencek szűrő a rejtett kedvenceket is mutatja.
  let list = (ui.recipeFavorites ? all().filter((r) => S.favoriteRecipes.includes(r.id)) : listed()).map((r) => ({ r, m: mac(r), w: why(r), pm: pantryMatch(r, p, ING) }));
  const banned = list.filter((x) => x.w.length).length;
  if (!ui.showBanned) list = list.filter((x) => !x.w.length);
  if (ui.meal) list = list.filter((x) => x.r.meals.includes(ui.meal));
  if (ui.tag) list = list.filter((x) => x.r.tags?.includes(ui.tag));
  if (ui.time) list = list.filter((x) => x.r.time && x.r.time <= ui.time);
  if (ui.onlyPantry) list = list.filter((x) => x.pm.missing.length <= 2);
  const terms = searchText(ui.q.trim()).split(/\s+/).filter(Boolean);
  if (terms.length) list = list.filter(({ r }) => recipeMatches(r, terms));
  const seasonal = seasonalIngredients(today());
  const collection = COLLECTIONS.find(([id]) => id === ui.collection) || COLLECTIONS[0];
  if (collection[0]) list = list.filter((entry) => collection[2](entry, seasonal));
  const featured = (id) => featuredOrder.get(id) ?? FEATURED_RECIPES.length;
  const rated = (r) => S.ratings[r.id] || 0;
  const recommended = (a, b) => rated(b.r) - rated(a.r) || featured(a.r.id) - featured(b.r.id) || Number(Boolean(b.r.img)) - Number(Boolean(a.r.img)) || a.r.name.localeCompare(b.r.name, 'hu');
  const sorts = { featured: recommended, ft: (a, b) => cost(a.r) - cost(b.r), p: (a, b) => b.m.p - a.m.p, ratio: (a, b) => b.m.p / b.m.kcal - a.m.p / a.m.kcal, c: (a, b) => a.m.c - b.m.c, time: (a, b) => (a.r.time || Infinity) - (b.r.time || Infinity), pantry: (a, b) => byPantryRank(a.pm, b.pm), kcal: (a, b) => a.m.kcal - b.m.kcal };
  if (ui.sort === 'new') list.reverse();
  else if (terms.length && ui.sort === 'featured') {
    // Relevancia: a névben szereplő találat előzze meg az alapanyag-találatot.
    const rank = (r) => { const n = searchText(r.name); return terms.every((t) => n.startsWith(t) || n.includes(' ' + t)) ? 0 : terms.every((t) => n.includes(t)) ? 1 : 2; };
    list.sort((a, b) => rank(a.r) - rank(b.r) || recommended(a, b));
  } else list.sort(sorts[ui.sort] || recommended);
  const cl = cuisineList(RECIPES), cur = cl.find((c) => c.id === ui.cuisine);
  if (cur) list = list.filter((x) => x.r.cuisine === cur.id);
  const countries = cl.filter((c) => c.country).length;
  const strip = `<section class="cuisine-shelf" aria-labelledby="cuisine-shelf-title"><h2 id="cuisine-shelf-title" class="sr">Konyhák</h2><div class="rail rail-cuisines cuis" role="group" aria-label="Konyha">
    <button class="cc cc-all" id="cuisine-all" data-act="set" data-k="cuisine" data-v="" aria-pressed="${!cur}"><span class="cc-media cc-all-media">${icon('glob')}</span><span class="cc-name">Minden konyha</span><span class="cc-count">${cl.length} válogatás</span></button>
    ${cl.map((c) => `<button class="cc" id="cuisine-${c.id}" data-act="set" data-k="cuisine" data-v="${c.id}" aria-pressed="${c.id === ui.cuisine}"><span class="cc-media">${c.cover ? thumb(c.cover, 'ph') : ''}</span><span class="cc-name">${c.name}</span><span class="cc-count">${c.count} recept</span></button>`).join('')}</div></section>`;
  const seg = (name, label, val, opts) => `<div class="field"><span>${label}</span><div class="seg" role="group" aria-label="${label}">${opts.map(([v, l]) => `<button id="recipe-${name}-${v || 'all'}" data-act="set" data-k="${name}" data-v="${v}" aria-pressed="${String(val) === String(v)}">${l}</button>`).join('')}</div></div>`;
  const filterCount = [ui.meal, ui.tag, ui.time, ui.onlyPantry, ui.showBanned].filter(Boolean).length;
  const title = cur ? (cur.country ? `${cur.name} konyha` : cur.name) : 'Receptek';
  return `<header class="catalog-head"><div><p class="kicker">${cur ? `${cur.count} recept` : `${listed().length} recept · ${countries} ország`}</p><h1>${title}</h1></div><div class="acts"><a class="btn btn-sm" href="${menuUrl(cur?.country ? cur.id : '')}">Országmenük ${icon('nyil', 'ic-sm')}</a><a class="btn btn-sm" href="#/tanyer">Saját étel</a></div></header>
    <section class="recipe-tools" aria-label="Receptkereső és szűrők">
      <label class="search world-search"><span class="sr">Keresés névre, konyhára vagy alapanyagra</span>${icon('kereses')}<input type="search" id="q" value="${esc(ui.q)}" placeholder="Étel, konyha vagy alapanyag" autocomplete="off" enterkeyhint="search"></label>
      <div class="chips collection-strip" role="group" aria-label="Válogatások">${COLLECTIONS.map(([id, name]) => `<button class="chip" data-act="collection" data-v="${id}" id="collection-${id || 'all'}" aria-pressed="${ui.collection === id}">${name}</button>`).join('')}</div>
      <details class="recipe-refine filter-panel"${$('.recipe-refine')?.open ? ' open' : ''}><summary>${icon('szuro')} Szűrők és rendezés${filterCount ? ` <span class="tag tag-info">${filterCount} aktív</span>` : ''}</summary>
      <div class="filter-body"><div class="grid2"><label class="field"><span>Ország vagy konyha</span><select id="recipe-country"><option value="">Minden ország</option>${cuisineOptions(cl, cur?.id)}</select></label>
      <label class="field"><span>Rendezés</span><select id="sort">${[['featured', 'Ajánlott'], ['new', 'Legújabb'], ['p', 'Fehérjedús'], ['ratio', 'Fehérje / kcal'], ['c', 'Kevesebb szénh.'], ['kcal', 'Kevesebb kcal'], ['ft', 'Alacsonyabb ár'], ['time', 'Gyorsabb'], ['pantry', 'Kamra szerint']].map(([v, l]) => `<option value="${v}"${ui.sort === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>
        ${seg('meal', 'Étkezés', ui.meal, [['', 'Mind'], ...SLOTS.map((s) => [s, SLOT_NAMES[s]])])}
        ${seg('tag', 'Fogás', ui.tag, [['', 'Mind'], ['desszert', 'Desszert'], ['buli', 'Bulisnack']])}
        ${seg('time', 'Elkészítési idő', ui.time, [[0, 'Bármennyi'], [15, '≤ 15 perc'], [30, '≤ 30 perc']])}
      <div class="recipe-tools-checks"><label class="check"><input id="recipe-pantry" type="checkbox" data-act="toggle" data-k="onlyPantry"${ui.onlyPantry ? ' checked' : ''}> Legfeljebb 2 alapanyag hiányzik</label>
      ${banned ? `<label class="check"><input id="recipe-banned" type="checkbox" data-act="toggle" data-k="showBanned"${ui.showBanned ? ' checked' : ''}> Kizártak mutatása (${banned})</label>` : ''}</div></div></details>
    </section>
    ${strip}
    <div class="library-results"><h2>${collection[0] ? collection[1] : cur ? `${cur.name} receptek` : 'Minden recept'}</h2><p class="count" role="status">${list.length} találat</p>${favoriteFilter('recipe')}</div>
    ${list.length ? `<ul class="cards catalog-cards">${list.slice(0, ui.recipeLimit).map(card).join('')}</ul>
    ${list.length > ui.recipeLimit ? `<div class="library-more"><button id="recipes-more" class="btn" data-act="moreRecipes">További receptek</button><small>${ui.recipeLimit} / ${list.length} recept</small></div>` : ''}` : `<div class="state"><span aria-hidden="true">${icon('kereses')}</span><h2>Nincs találat</h2><p>${ui.recipeFavorites && !S.favoriteRecipes.length ? 'A receptek adatlapjáról mentheted a kedvenceidet.' : 'Próbálj másik kulcsszót, vagy oldj a szűrőkön.'}</p><button class="btn" data-act="resetfilters">Szűrők törlése</button></div>`}`;
}

export function viewRecipe(c, id) {
  const { S, DRINKS } = c;
  const { ING, all, byId, card, catalogUrl, cost, drinkPhotos, favoriteButton, ft, licenseLink, mac, nPortions, pairingTiles, pantry, pendingPhotos, relatedRecipes, stepMinutes, substitutes, targets, ui, why } = c;
  const recipes = byId(), r = Object.hasOwn(recipes, id) ? recipes[id] : undefined;
  if (!r) return `<div class="state state-error"><span aria-hidden="true">${icon('hiba')}</span><h1>Nincs ilyen recept</h1><p>A hivatkozott recept nem található.</p><a class="btn btn-primary" href="#/receptek">Vissza a receptekhez</a></div>`;
  const m = mac(r), w = why(r), p = pantry(), n = ui.servings ?? nPortions(), cu = CUISINES[r.cuisine];
  const photoId = recipePhotoId(r.id), ownPhoto = drinkPhotos.get(photoId), photo = ownPhoto || (r.img && `assets/img/${r.img.file}`);
  const missing = r.items.filter(([iid]) => !p.has(iid));
  const main = [...r.items].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([iid]) => ING[iid].name.toLowerCase());
  const intro = `${cu ? `${cu.name} konyha` : 'Saját recept'}${r.time ? `, ${r.time} perc alatt elkészíthető` : ''}. Fő alapanyagai: ${main.length > 1 ? `${main.slice(0, -1).join(', ')} és ${main.at(-1)}` : main[0]}.`;
  const rows = r.items.map(([iid, g]) => {
    const i = ING[iid], home = p.has(iid);
    return `<li class="ing${home ? ' is-home' : ''}"><label class="ing-r"><input type="checkbox" aria-label="${esc(i.name)} előkészítve"><span class="ing-n">${esc(i.name)}${home ? ' <span class="tag tag-ok">otthon van</span>' : ''}</span><span class="ing-a num">${i.cat === 'fuszer' && g <= 3 ? 'ízlés szerint' : esc(fmtAmount(g * n, i))}</span></label><button class="ing-i" data-act="ingopen" data-id="${esc(iid)}" aria-label="${esc(i.name)}: leírás és tápérték">${icon('info', 'ic-sm')}</button></li>`;
  }).join('');
  const where = `<details class="ing-where"><summary>Hol kapható?</summary><ul>${r.items.map(([iid]) => { const src = sources(ING[iid]); return `<li><b>${esc(ING[iid].name)}</b><span class="src">${src.online.map((o) => `<a href="${esc(o.url)}" target="_blank" rel="noopener noreferrer">${esc(o.name)} ${icon('kulso', 'ic-sm')}</a>`).join('')}</span></li>`; }).join('')}</ul><p class="muted">Személyesen: piac, diszkont- és hipermarketek, szaküzletek.</p></details>`;
  const steps = r.steps.map((s, i) => { const min = stepMinutes(s); return `<li class="step"><span class="step-n num">${i + 1}</span><div><p>${esc(s)}</p>${min ? `<button class="btn btn-sm" data-act="steptimer" data-min="${min}" data-name="${esc(`${r.name} · ${i + 1}. lépés`)}">${icon('idozito', 'ic-sm')} ${min} perces időzítő</button>` : ''}</div></li>`; }).join('');
  const dr = r.custom ? null : drinkFor(r, ING), pairings = r.custom ? [] : catalogPairings(r, ING, DRINKS), subs = substitutes(r), rel = relatedRecipes(r);
  const cost1 = cost(r), inList = S.listExtras.includes(r.id);
  return `<article class="recipe">
    <header class="rp-hero">
      <div class="rp-photo">${photo ? `<img src="${esc(photo)}" alt="${ownPhoto ? '' : esc(r.img?.alt || '')}" width="960" height="720" fetchpriority="high" decoding="async">` : `<div class="ph ph-none" aria-hidden="true">${icon('receptek')}</div>`}
        <a class="icon-btn rp-back no-print" href="${catalogUrl(ui.cuisine)}" aria-label="Vissza a receptekhez">${icon('balra')}</a>${favoriteButton('recipe', r.id, `${r.name} · mentés`)}</div>
      <div class="rp-title"><p class="kicker">${esc(cu?.name || 'Recept')} · ${r.meals.map((s) => SLOT_NAMES[s]).join(' · ')}</p><h1>${esc(r.name)}</h1><p class="rp-intro">${esc(intro)}</p>${(() => { const b = dietBadges(r, ING); return b.length ? `<ul class="diet-badges" aria-label="Étrendi jelzések az alapanyag-adatok alapján">${b.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''; })()}
        <dl class="rp-facts"><div><dt>Idő</dt><dd>${r.time ? `${r.time} perc` : '–'}</dd></div><div><dt>Adag</dt><dd>${num(n, 2)}</dd></div><div><dt title="Becslés a lépésszámból és az időből">Nehézség</dt><dd>${difficulty(r)}</dd></div><div><dt>Költség</dt><dd>≈ ${ft(cost1)}<small>/adag</small></dd></div></dl>
        <div class="rp-actions no-print">${r.steps.length ? `<button id="recipe-cook" class="btn btn-accent btn-lg" data-act="cook" data-id="${esc(r.id)}">${icon('lejatsz')} ${S.cookDraft?.id === r.id ? 'Főzés folytatása' : 'Főzés indítása'}</button>` : ''}
          <div class="rp-secondary">${favoriteButton('recipe', r.id)}<button class="btn" data-act="rate" data-id="${esc(r.id)}" data-v="1" aria-pressed="${S.ratings[r.id] === 1}">Nagyon tetszett</button><button class="btn" data-act="rate" data-id="${esc(r.id)}" data-v="-1" aria-pressed="${S.ratings[r.id] === -1}" title="Nem kerül be az automatikus tervbe">Nem kérem többet</button><button class="btn" data-act="planadd" data-id="${esc(r.id)}">${icon('terv')} Tervhez adom</button><button class="btn" data-act="${inList ? 'listdel' : 'listadd'}" data-id="${esc(r.id)}" aria-pressed="${inList}">${icon(inList ? 'pipa' : 'kosar')} ${inList ? 'A listán van' : 'Listára'}</button></div></div>
      </div></header>
    ${w.length ? `<div class="alert no-print" role="note"><strong>Nem felel meg a beállításaidnak.</strong><ul>${w.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
    <div class="rp-cols">
      <section class="rp-ing" aria-labelledby="ing-t"><div class="panel-h"><h2 id="ing-t">Alapanyagok</h2><div class="stepper" role="group" aria-label="Adagok száma"><button data-act="serv" data-v="-0.25" aria-label="Kevesebb adag">−</button><output>${num(n, 2)} adag</output><button data-act="serv" data-v="0.25" aria-label="Több adag">+</button></div></div>
        <div class="chips serv-quick" role="group" aria-label="Gyors adagszám">${[1, 2, 4, 6].map((q) => `<button class="chip" data-act="servset" data-v="${q}" aria-pressed="${n === q}">${q} adag</button>`).join('')}</div>
        <p class="rp-stock ${missing.length ? '' : 'is-all'}">${missing.length ? `${icon('figyelem', 'ic-sm')} ${missing.length} hozzávaló hiányzik a kamrából` : `${icon('siker', 'ic-sm')} Minden hozzávaló megvan`}</p>
        <ul class="ings">${rows}</ul>${where}${r.custom ? `<button class="btn btn-quiet" data-act="delcustom" data-id="${esc(r.id)}">Saját étel törlése</button>` : ''}</section>
      <section class="rp-steps" aria-labelledby="steps-t"><h2 id="steps-t">Elkészítés</h2>${r.steps.length ? `<ol class="steps">${steps}</ol>` : '<p class="muted">Saját összeállítás, elkészítési leírás nélkül.</p>'}</section></div>
    <section class="rp-nutri panel" aria-labelledby="nut-t"><h2 id="nut-t">Tápérték egy adagra</h2><div class="macro">${donut(m, 120)}${legend(m)}</div>
      <form class="addplan no-print" data-form="addeat"><p class="muted">Napi cél: ${num(targets().kcal)} kcal. A számítás az alapanyagok táblázati értékeiből készül.</p><button type="button" class="btn" data-act="eat" data-id="${esc(r.id)}">Megettem ma</button></form></section>
    ${subs.length ? `<section class="panel" aria-labelledby="sub-t"><h2 id="sub-t">Helyettesítések</h2><p class="muted">Hasonló tápértékű alapanyagok, amelyek nem hoznak be új allergént. A főzési időt és az ízt ellenőrizd.</p><ul class="subs">${subs.map(({ from, to }) => `<li><b>${esc(from.name)}</b><span>${icon('jobbra', 'ic-sm')}</span><span>${to.map((o) => esc(o.name)).join(' · ')}</span></li>`).join('')}</ul></section>` : ''}
    ${dr ? `<section class="panel" aria-labelledby="dr-t"><h2 id="dr-t">Italpárosítás</h2>${pairingTiles(pairings)}<dl class="pairing-note"><dt>Alkoholmentes alternatíva</dt><dd>${esc(dr.na)}</dd>${dr.alc ? `<dt>Másik ital</dt><dd>${esc(dr.alc)}</dd>` : ''}</dl><p class="muted">${esc(dr.note)}</p></section>` : ''}
    ${rel.length ? `<section class="sec" aria-labelledby="rel-t">${sectionHead('Kapcsolódó receptek').replace('<h2>', '<h2 id="rel-t">')}<ul class="rail">${rel.map((x) => card({ r: x, m: mac(x), w: [] })).join('')}</ul></section>` : ''}
    <footer class="rp-foot no-print"><div class="acts cb-save"><label class="field"><span>Szakácskönyvbe</span><select id="cb-pick">${S.cookbooks.map((b, i) => `<option value="${i}">${esc(b.name)}${b.ids.includes(r.id) ? ' ✓' : ''}</option>`).join('')}<option value="new">Új könyv: Kedvenceim</option></select></label><button class="btn" data-act="cbsave" data-id="${esc(r.id)}">Mentés a könyvbe</button></div><div class="acts"><label class="btn btn-sm photo-upload">${icon('kamera', 'ic-sm')} Saját ételfotó<input class="sr" id="recipe-photo-file" data-id="${esc(r.id)}" type="file" accept="image/jpeg,image/png,image/webp,image/avif"${pendingPhotos.has(photoId) ? ' disabled' : ''}></label>${ownPhoto ? `<button class="btn btn-sm btn-quiet" data-act="recipephotoremove" data-id="${esc(r.id)}">Saját fotó eltávolítása</button>` : ''}${r.custom ? '' : `<button class="btn btn-sm btn-quiet" data-act="shareRecipe" data-id="${esc(r.id)}">${icon('megosztas', 'ic-sm')} Link másolása</button>`}<button class="btn btn-sm btn-quiet" data-act="print">${icon('nyomtat', 'ic-sm')} Nyomtatás</button>
      ${r.video ? `<a class="btn btn-sm btn-quiet" href="${esc(r.video.url)}" target="_blank" rel="noopener noreferrer">${icon('video', 'ic-sm')} ${r.video.title ? 'Videó a YouTube-on' : 'Videók keresése'}</a>` : ''}</div>
      ${r.custom ? '' : '<label class="field recipe-link-field" id="recipe-link-field" hidden><span>Másolható receptlink</span><input id="recipe-link" type="url" readonly></label>'}
      ${r.source ? `<p><a href="${esc(r.source)}" target="_blank" rel="noopener noreferrer">Importált recept forrása</a></p>` : ''}
      ${ownPhoto ? '<p class="credit">Saját fotó · ezen az eszközön tárolva</p>' : isGeneratedImage(r.img) ? `<p class="credit">${AI_CREDIT}</p>` : isOwnImage(r.img) ? `<p class="credit">Fotó: ${esc(r.img.author)}</p>` : r.img ? `<p class="credit">Fotó: ${esc(r.img.author)}, ${licenseLink(r.img.license)}, <a href="${esc(r.img.source)}" target="_blank" rel="noopener noreferrer">Wikimedia Commons</a>. ${MODIFIED} A kép illusztráció, az étel ettől eltérhet.</p>` : ''}</footer></article>`;
}

export function viewMenus(c, country) {
  const { S, RECIPES, DRINKS } = c;
  const { ING, banner, catalogUrl, cuisineOptions, eligibleMenuRecipes, guestUrl, menuUrl, pairingTiles, recipeUrl, thumb, ui } = c;
  const countries = cuisineList(RECIPES).filter((cuisine) => cuisine.country);
  const selected = countries.find((cuisine) => cuisine.id === country) || countries[0];
  if (!selected) return '<h1>Országmenük</h1><p class="empty">Nincs választható ország.</p>';
  const saved = S.countryMenus[selected.id];
  const eligible = eligibleMenuRecipes(selected.id, [...(saved || []), ...(ui.menuDraft?.country === selected.id ? ui.menuDraft.ids : [])]);
  const byRecipe = new Map(eligible.map((recipe) => [recipe.id, recipe]));
  if (ui.menuDraft?.country !== selected.id || !validCountryMenu(ui.menuDraft.ids, byRecipe)) {
    ui.menuDraft = { country: selected.id, ids: validCountryMenu(saved, byRecipe) ? [...saved] : suggestCountryMenu(eligibleMenuRecipes(selected.id)) };
  }
  const ids = ui.menuDraft.ids;
  const matchesSaved = ids.length && saved?.every((id, i) => ids[i] === id);
  const options = [...eligible].sort((a, b) => a.name.localeCompare(b.name, 'hu'));
  const meals = ids.length ? COURSES.map(({ name, id }, index) => {
    const recipe = byRecipe.get(ids[index]);
    return `<section class="menu-course"><a href="${recipeUrl(recipe.id)}">${thumb(recipe, 'menu-course-photo')}<strong>${esc(recipe.name)}</strong></a>
      <label class="field"><span>${name}</span><select name="${id}" id="menu-${id}" data-menu-index="${index}">${options.map((r) => `<option value="${esc(r.id)}"${r.id === recipe.id ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}</select></label></section>`;
  }).join('') : '';
  const savedMenus = countries.filter((cuisine) => S.countryMenus[cuisine.id]);
  return `<header class="library-hero menu-index-hero"><div><p>Három fogás egy konyhából</p><h1>Országmenük</h1><div class="library-actions"><a class="btn" href="${catalogUrl(selected.id)}">${selected.name} receptek ${icon('nyil')}</a></div></div>${banner('menuk', selected.cover?.id)}</header>
    <section class="panel menu-panel"><div class="panel-h"><h2>${selected.name} menü</h2><label class="field"><span class="sr">Ország az étlaphoz</span><select id="menu-country">${cuisineOptions(countries, selected.id)}</select></label></div>
      ${ids.length ? `<form data-form="countrymenu" data-country="${selected.id}"><div class="menu-courses">${meals}</div><div class="acts"><button class="btn btn-primary"${matchesSaved ? ' disabled' : ''}>Menü mentése</button>${matchesSaved ? '<span class="menu-saved">Mentett menü</span>' : ''}</div></form>
      <section class="menu-pairings" aria-label="Ital a főfogáshoz"><h3>Ital a főfogáshoz</h3>${pairingTiles(catalogPairings(byRecipe.get(ids[1]), ING, DRINKS))}</section>
      ${matchesSaved ? `<div class="guest-invitation"><div><h3>Vendégeket vársz?</h3><p class="muted">Készíts menükártyát és bevásárlólistát ehhez a menühöz.</p></div><a class="btn btn-primary" href="${guestUrl(selected.id)}">Vendégmenü ${icon('nyil')}</a></div>` : ''}` : '<p class="empty">A háromfogásos menühöz legalább három, a beállításaidnak megfelelő recept kell. Próbálj másik országot.</p>'}</section>
    ${savedMenus.length ? `<section class="panel"><h2>Mentett menüid</h2><div class="acts">${savedMenus.map((cuisine) => `<a class="btn" href="${menuUrl(cuisine.id)}">${cuisine.name} menü</a>`).join('')}</div></section>` : ''}`;
}

export function viewGuestMenu(c, country, query) {
  const { card, getGuestMenu, guestIngredients, guestMenuCard, guestShopping, menuUrl } = c;
  const menu = getGuestMenu(country, query);
  if (!menu) return `<section class="panel"><h1>Vendégmenü</h1><p class="muted">${query ? 'Ez a menülink hiányos vagy érvénytelen.' : 'Állíts össze és ments el egy háromfogásos országmenüt.'}</p><a href="${menuUrl(Object.hasOwn(CUISINES, country) ? country : '')}">Országmenük</a></section>`;
  return `<div class="guest-heading no-print"><a href="${menuUrl(country)}">← Országmenük</a>${menu.shared ? '<button class="btn" data-act="print">Menükártya nyomtatása</button>' : ''}</div>
    <div class="guest-layout${menu.shared ? ' guest-layout-shared' : ''}"><article class="guest-card" id="guest-menu-card">${guestMenuCard(menu)}</article>
    ${menu.shared ? '' : `<aside class="guest-sidebar no-print" data-guest-country="${country}"><section class="panel guest-controls">
      <h2>Vendégmenü beállításai</h2>
      <label class="field"><span>Menü címe</span><input id="guest-title" type="text" maxlength="70" value="${esc(menu.title)}" placeholder="${esc(menu.cuisine.name)} vendégmenü"></label>
      <label class="field"><span>Vendégek száma</span><input id="guest-count" type="number" min="1" max="${MAX_MENU_GUESTS}" step="1" inputmode="numeric" value="${menu.guests}"></label>
      <div class="acts"><button class="btn btn-primary" data-act="shareGuest">Menülink másolása</button><button class="btn" data-act="print">Nyomtatás</button></div>
      <label class="field" id="guest-link-field" hidden><span>Másolható menülink</span><input type="url" id="guest-link" readonly></label></section>
      <section class="panel guest-shopping"><div class="panel-h"><h2>Bevásárlólista</h2><button class="btn" data-act="copyGuestList" id="guest-list-copy">Lista másolása</button></div>
        <div id="guest-shopping-content">${guestShopping(guestIngredients(menu))}</div>
        <label class="field" id="guest-list-field" hidden><span>Másolható bevásárlólista</span><textarea id="guest-list-text" rows="7" readonly></textarea></label>
      </section></aside>`}</div>`;
}

export function viewGlobalSearch(c) {
  const { INGS, RECIPES, DRINKS } = c;
  const { recipeMatches, recipeUrl, searchText, ui } = c;
  const terms = searchText(ui.gq.trim()).split(/\s+/).filter(Boolean), LIMIT = 8;
  const section = (title, total, rows, more) => `<section class="panel gs-sec" aria-labelledby="gs-${esc(title)}"><div class="widget-h"><h2 id="gs-${esc(title)}">${esc(title)} <span class="muted">(${num(total)})</span></h2>${more || ''}</div>${rows.length ? `<ul class="gs-list">${rows.join('')}</ul>` : '<p class="muted">Nincs találat.</p>'}</section>`;
  let body = '<p class="muted">Írj be egy ételt, italt vagy alapanyagot.</p>';
  if (terms.length) {
    const rec = RECIPES.filter((r) => recipeMatches(r, terms));
    const dr = filterDrinks(DRINKS, '', ui.gq);
    const ig = INGS.filter((i) => terms.every((t) => searchText(i.name).includes(t)));
    body = section('Receptek', rec.length, rec.slice(0, LIMIT).map((r) => `<li><a href="${recipeUrl(r.id)}">${esc(r.name)}</a>${r.time ? ` <small class="muted">${r.time} perc</small>` : ''}</li>`), rec.length > LIMIT ? `<button class="btn btn-sm" data-act="gsrecipes">Mind a receptek között</button>` : '')
      + section('Italok', dr.length, dr.slice(0, LIMIT).map((d) => `<li><button class="linklike" data-act="drinkopen" data-id="${esc(d.id)}">${esc(d.name)}</button> <small class="muted">${d.kind === 'mentes' ? 'alkoholmentes' : 'koktél'}</small></li>`), dr.length > LIMIT ? `<button class="btn btn-sm" data-act="gsdrinks">Mind a bárban</button>` : '')
      + section('Alapanyagok', ig.length, ig.slice(0, LIMIT).map((i) => `<li><button class="linklike" data-act="ingopen" data-id="${esc(i.id)}">${esc(i.name)}</button></li>`));
  }
  return `<header class="head"><h1>Keresés</h1></header>
  <label class="search world-search"><span class="sr">Keresés receptek, italok és alapanyagok között</span>${icon('kereses')}<input type="search" id="gq" value="${esc(ui.gq)}" placeholder="Étel, ital vagy alapanyag" autocomplete="off" enterkeyhint="search" maxlength="80"></label>
  <div id="gs-results" aria-live="polite">${body}</div>`;
}

export function viewPasteImport(c) {
  return `<header class="head"><h1>Recept beillesztése</h1><p class="lead">Másolj be egy receptet szövegként (név, „Hozzávalók", „Elkészítés"). A felismerés az eszközön fut, semmi nem kerül ki. A párosítást és a grammokat te erősíted meg.</p></header>
  <section class="panel"><form data-form="pasteimport"><label class="field"><span>A recept szövege</span><textarea name="text" rows="12" maxlength="6000" required placeholder="Csirkés tészta&#10;Hozzávalók:&#10;200 g csirkemell&#10;…&#10;Elkészítés:&#10;1. …"></textarea></label><button class="btn btn-primary">Felismerés</button></form></section>
  <section id="paste-result" class="panel" aria-live="polite" hidden></section>`;
}

export function viewCookbooks(c) {
  const { S } = c;
  const { byId, pickable } = c;
  const books = S.cookbooks, map = byId(), recipes = pickable();
  return `<header class="head"><div><h1>Saját szakácskönyvek</h1><p class="lead">Gyűjtsd össze kedvenc receptjeidet tematikus könyvekbe.</p></div></header><section class="panel"><label class="field"><span>Új könyv neve</span><input id="cb-name" maxlength="60"></label><button class="btn" id="cb-create">Létrehozás</button></section>${books.map((b,i)=>`<section class="panel"><h2>${esc(b.name)}</h2><ul>${b.ids.filter(id=>map[id]).map(id=>`<li><a href="#/recept/${esc(id)}">${esc(map[id].name)}</a> <button class="btn btn-quiet" data-cb-remove="${i}" data-cb-id="${esc(id)}">Eltávolítás</button></li>`).join('')}</ul><label class="field"><span>Recept hozzáadása</span><select id="cb-select-${i}">${recipes.filter(r=>!b.ids.includes(r.id)).map(r=>`<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select></label><button class="btn" data-cb-add="${i}">Hozzáadás</button> <button class="btn btn-quiet" data-cb-delete="${i}">Könyv törlése</button></section>`).join('')}`;
}
