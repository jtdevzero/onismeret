// GENERÁLT SZÉTBONTÁS (SPH-0066): az app.js nézetei; a közös állapotot a `c` (ctx) adja.
import { ALLERGENS, CONDITIONS, DIETS, pantryMatch } from '../../core/filters.js';
import { ACTIVITY, GOALS, costOf, energyNeed, fmtAmount, macrosOf, zero } from '../../core/nutrition.js';
import { SLOTS, SLOT_NAMES, portions, weekLabel } from '../../core/plan.js';
import { CATS, aggregateNeeds, costSummary, sources, splitList } from '../../core/shopping.js';
import { bar, donut, legend } from '../charts.js';
import { esc, icon, num } from '../dom.js';
import { THEMES, listSnapshots } from '../store.js';

export function viewPantry(c) {
  const { S, INGS } = c;
  const { ING, banner, catName, em, mac, nPortions, okRecipes, pantry, slot, thumb, today, ui } = c;
  const p = pantry(), q = ui.pq.trim().toLocaleLowerCase('hu');
  const stockCheck = (r) => {
    const required = new Map();
    for (const [id, grams] of r.items) required.set(id, (required.get(id) || 0) + grams * nPortions());
    const short = [], unknown = [], dated = [];
    for (const [id, grams] of required) {
      if (!p.has(id)) continue;
      const item = S.pantryDetails?.[id];
      if (item?.expiry && item.expiry <= today()) dated.push(id);
      if (item?.grams == null) unknown.push(id);
      else if (item.grams < grams) short.push(id);
    }
    return { short, unknown, dated };
  };
  const cook = S.pantry.length ? okRecipes().map((r) => ({ r, m: mac(r), pm: pantryMatch(r, p, ING), stock: stockCheck(r) })).filter((x) => x.pm.have.length).sort((a, b) => a.stock.dated.length - b.stock.dated.length || (a.pm.missing.length + a.stock.short.length) - (b.pm.missing.length + b.stock.short.length) || a.stock.unknown.length - b.stock.unknown.length || b.pm.ratio - a.pm.ratio).slice(0, 8) : [];
  const cats = Object.keys(CATS).map((c) => {
    const all = INGS.filter((i) => i.cat === c && (!q || i.name.toLocaleLowerCase('hu').includes(q)));
    if (!all.length) return '';
    const open = Boolean(q) || ui.catOpen['p-' + c], items = open ? all : all.filter((i) => p.has(i.id));
    const toggle = q ? '' : `<button type="button" class="btn btn-sm btn-quiet" data-act="catopen" data-key="p-${c}" aria-expanded="${Boolean(open)}">${open ? 'Csak a kijelöltek' : `Mind megjelenítése (${all.length})`}</button>`;
    return `<fieldset class="cat"><legend>${catName(c)}</legend>${toggle}<ul>${items.map((i) => `<li><label class="check"><input type="checkbox" data-act="pantry" data-id="${i.id}"${p.has(i.id) ? ' checked' : ''}> ${em(i.emoji)} ${esc(i.name)}</label></li>`).join('')}</ul></fieldset>`;
  }).join('');
  return `<header class="head">${banner('kamra')}<div><p class="eyebrow">Kamra</p><h1>Mi van otthon?</h1><p class="lead">Jelöld be, ami megvan. A receptek ehhez igazodva rangsorolódnak, a bevásárlólistáról pedig lekerül, amit nem kell megvenni. A fűszerek és az olívaolaj alapkészletnek számítanak.</p></div>
      <div class="acts"><button class="btn btn-quiet" data-act="clearpantry">Kamra ürítése</button></div></header>
    <section class="panel"><h2>Készletáttekintés</h2><p class="lead">${p.size} megjelölt alapanyag</p><p class="muted">A megadott mennyiségeket az ajánló a háztartás adagjaihoz igazítja. A hiányzó mennyiségadat nem jelent elegendő készletet.</p><div class="acts"><a class="btn" href="#/receptek">Összes recept</a><a class="btn" href="#/mealprep">Előfőzés</a><a class="btn" href="#/premium">Konyhai stúdiók</a><a class="btn btn-quiet" href="#/lista">Bevásárlólista</a></div>${p.size ? `<ul class="stock-list">${[...p].filter(id => ING[id]).map(id => `<li><strong>${esc(ING[id].name)}</strong><label class="field"><span>Mennyiség (g)</span><input type="number" min="1" max="100000" step="any" data-act="stockgrams" data-id="${esc(id)}" value="${esc(String(S.pantryDetails?.[id]?.grams ?? ''))}"></label><label class="field"><span>Lejárati dátum</span><input type="date" data-act="stockexpiry" data-id="${esc(id)}" value="${esc(S.pantryDetails?.[id]?.expiry || '')}"></label><p class="miss stock-expiry-warning"${S.pantryDetails?.[id]?.expiry && S.pantryDetails[id].expiry <= today() ? '' : ' hidden'}>A megadott dátum elérkezett vagy elmúlt. Ellenőrizd a csomagolást.</p></li>`).join('')}</ul>` : '<p class="muted">Még nincs megjelölt alapanyag.</p>'}</section>
    <section class="panel" id="pantry-recommendations"><h2>Ebből főzhetsz</h2>${cook.length ? `<ul class="cooklist">${cook.map(({ r, m, pm, stock }) => `<li><a href="#/recept/${esc(r.id)}">${thumb(r, 'slot-ph')}<span class="slot-t"><span class="slot-n">${esc(r.name)}</span>
        <span class="slot-m">${num(m.kcal)} kcal · ${num(m.p)} g fehérje</span><span class="${pm.missing.length ? 'miss' : 'have'}">${pm.missing.length ? `Hiányzik: ${esc(pm.missing.map((x) => ING[x].name).join(', '))}` : 'Minden szükséges alapanyag meg van jelölve'}</span>${stock.short.length ? `<span class="miss">Kevés: ${esc(stock.short.map(id => ING[id].name).join(', '))}</span>` : ''}${stock.unknown.length ? `<span class="muted">Mennyiség nincs megadva: ${esc(stock.unknown.map(id => ING[id].name).join(', '))}</span>` : ''}${stock.dated.length ? `<span class="miss">Dátum ellenőrizendő: ${esc(stock.dated.map(id => ING[id].name).join(', '))}</span>` : ''}</span></a></li>`).join('')}</ul>` : '<p class="muted">Jelölj be néhány alapanyagot, és itt megjelennek a belőlük elkészíthető ételek.</p>'}</section>
    <label class="field"><span>Alapanyag keresése</span><input type="search" id="pq" value="${esc(ui.pq)}" autocomplete="off"></label>
    <div class="cats">${cats || '<p class="empty">Nincs ilyen alapanyag.</p>'}</div>`;
}

export function viewPlate(c) {
  const { S, INGS } = c;
  const { ING, banner, em, ft, targets } = c;
  const m = S.plateDraft.items.length ? macrosOf(S.plateDraft.items, ING) : zero();
  const opts = Object.keys(CATS).filter((c) => c !== 'fuszer').map((c) => `<optgroup label="${CATS[c]}">${INGS.filter((i) => i.cat === c).map((i) => `<option value="${i.id}">${i.emoji} ${esc(i.name)}</option>`).join('')}</optgroup>`).join('');
  const t = targets(), meal = { kcal: t.kcal / 3.5, p: t.p / 3.5, c: t.c / 3.5, f: t.f / 3.5 };
  return `<header class="head">${banner('tanyer')}<div><p class="eyebrow">Tányér</p><h1>Rakd össze a saját ételed</h1><p class="lead">Válassz alapanyagokat és mennyiséget; a makrók menet közben frissülnek. A mentett étel bekerül a receptek közé, és a heti tervbe is betehető.</p></div></header>
    <div class="cols"><section class="panel"><h2>Alapanyagok</h2>
        <form class="addrow" data-form="plateadd"><label class="field grow"><span>Alapanyag</span><select name="id">${opts}</select></label><label class="field"><span>Gramm</span><input name="g" type="number" min="1" max="2000" step="1" value="100" inputmode="numeric" required></label><button class="btn">Hozzáadás</button></form>
        ${S.plateDraft.items.length ? `<ul class="ings plate">${S.plateDraft.items.map(([id, g], i) => { const x = macrosOf([[id, g]], ING); return `<li><div class="ing-r"><span class="ing-n">${em(ING[id].emoji)} ${esc(ING[id].name)}<small>${num(x.kcal)} kcal · ${num(x.p)} g fehérje · ${num(x.c)} g szénh. · ≈ ${ft(costOf([[id, g]], ING))}</small></span>
          <span class="ing-e"><input type="number" min="1" max="2000" value="${g}" data-act="plateg" data-i="${i}" aria-label="${esc(ING[id].name)} mennyisége grammban" inputmode="numeric"> g <button class="icon-btn" data-act="platedel" data-i="${i}" aria-label="${esc(ING[id].name)} eltávolítása">${icon('x')}</button></span></div></li>`; }).join('')}</ul>` : '<p class="muted">Még üres a tányér. Jó kiindulás: egy fehérjeforrás, két marék zöldség és egy kevés jó minőségű zsiradék.</p>'}</section>
      <section class="panel"><h2>Tápérték</h2><div class="macro">${donut(m)}${legend(m)}</div>${S.plateDraft.items.length ? `<p class="price">${em('🛒')} Becsült alapanyagár: <b>≈ ${ft(costOf(S.plateDraft.items, ING))}</b></p>` : ''}
        <div class="summary-b">${bar('Energia egy étkezés céljához', m.kcal, meal.kcal, 'k', 'kcal')}${bar('Fehérje', m.p, meal.p, 'p')}${bar('Szénhidrát', m.c, meal.c, 'c', 'g', 'max')}</div>
        <form class="saveplate" data-form="platesave"><label class="field"><span>Az étel neve</span><input name="name" maxlength="60" value="${esc(S.plateDraft.name)}" required></label>
          <fieldset class="inline"><legend>Mikor ennéd?</legend>${SLOTS.map((s) => `<label class="check"><input type="checkbox" name="meals" value="${s}"${S.plateDraft.meals.includes(s) ? ' checked' : ''}> ${SLOT_NAMES[s]}</label>`).join('')}</fieldset>
          <button class="btn btn-primary"${S.plateDraft.items.length ? '' : ' disabled'}>Mentés saját ételként</button><p class="muted">A piszkozat újratöltés után is folytatható.</p></form></section></div>`;
}

export function viewList(c) {
  const { S } = c;
  const { ING, banner, byId, catName, costPanel, em, ft, listFor, nPortions, recipeUrl, weekPlan } = c;
  const monday = c.listMonday(), current = monday === c.thisMonday(), plan = weekPlan(monday);
  const items = listFor(plan, byId(), nPortions());
  const title = current ? 'Amit erre a hétre venni kell' : `Bevásárlás: ${weekLabel(monday)}`;
  const weeks = `<div class="weeknav no-print"><button class="btn" id="list-week-prev" data-act="listweek" data-v="-1" aria-label="Előző hét">${icon('balra')}</button><b class="week-label">${weekLabel(monday)}${current ? ' · ez a hét' : ''}</b><button class="btn" id="list-week-next" data-act="listweek" data-v="1" aria-label="Következő hét">${icon('jobbra')}</button>${current ? '' : '<button class="btn" id="list-week-today" data-act="listweek" data-v="0">Ez a hét</button>'}</div>`;
  const { buy, check, home } = splitList(items), done = new Set(S.checked);
  const meals = plan.reduce((n, d) => n + SLOTS.filter((s) => d[s]).length, 0);
  const row = (i) => { const src = sources(ING[i.id]); return `<li class="${done.has(i.id) ? 'is-done' : ''}"><label class="check"><input type="checkbox" data-act="check" data-id="${i.id}"${done.has(i.id) ? ' checked' : ''}><span class="li-n">${em(i.emoji)} ${esc(i.name)}</span></label>
    <span class="li-a"><b>${esc(fmtAmount(i.grams, ING[i.id]))}</b><small>${i.packs} × ${esc(i.packLabel)} · ≈ ${ft(i.ft)}</small></span>
    <details><summary>Mihez kell, hol kapható?</summary><p class="muted">${esc(i.uses.join(', '))}</p><p class="src">${src.online.map((o) => `<a href="${esc(o.url)}" target="_blank" rel="noopener noreferrer">${esc(o.name)} ${icon('kulso')}</a>`).join('')}</p><p class="muted">Személyesen: ${esc(src.offline.join(', '))}.</p></details></li>`; };
  const groups = Object.keys(CATS).map((c) => { const g = buy.filter((i) => i.cat === c); return g.length ? `<section class="lgroup"><h3>${catName(c)}<span class="sub">≈ ${ft(g.reduce((x, i) => x + i.ft, 0))}</span></h3><ul class="shop">${g.map(row).join('')}</ul></section>` : ''; }).join('');
  // Üres lista: nincs fotós fejléc és nincs mit megosztani; a következő lépés áll az első helyen.
  const empty = !items.length && !S.manualList.length && !S.listExtras.length;
  const actions = '<div class="acts no-print"><button class="btn btn-primary" data-act="share">Megosztás</button><button class="btn" data-act="copy">Másolás</button><button class="btn" data-act="print">Nyomtatás</button><button class="btn btn-quiet" data-act="uncheck">Jelölések törlése</button></div>';
  const head = items.length
    ? `<header class="head">${banner('lista')}<div><p class="eyebrow">Bevásárlólista</p><h1>${title}</h1>
      <p class="lead">${meals} étkezés, ${num(nPortions(), 2)} adaggal számolva (${esc(S.people.map((p) => `${p.name} ${num(p.share, 2)}×`).join(', '))}). A mennyiségek a bolti kiszerelésre felfelé kerekítve is láthatók.</p></div>
      ${actions}</header>`
    : `<header class="head"><div><p class="eyebrow">Bevásárlólista</p><h1>${title}</h1></div>${empty ? '' : actions}</header>
    <section class="panel list-empty"><p>${current ? 'A heti terv' : 'Ennek a hétnek a terve'} még üres. Tervezd meg a hetet, és a lista magától összeáll.</p><div class="acts no-print"><a class="btn btn-primary" href="#/terv">Heti terv összeállítása</a><a class="btn" href="#/receptek">Receptek böngészése</a></div></section>`;
  return `${head}${weeks}
    <section class="panel manual-list" aria-labelledby="ml-t"><h2 id="ml-t">Saját tételek</h2>
      <form class="addrow no-print" data-form="manualadd"><label class="field grow"><span>Mi hiányzik még? (pl. mosogatószer)</span><input name="n" maxlength="60" required autocomplete="off"></label><button class="btn btn-primary">Hozzáadás</button></form>
      ${S.manualList.length ? `<ul class="shop">${S.manualList.map((x, i) => `<li class="${x.done ? 'is-done' : ''}"><label class="check"><input type="checkbox" data-act="manualtoggle" data-i="${i}"${x.done ? ' checked' : ''}><span class="li-n">${esc(x.n)}</span></label><button class="btn btn-sm btn-quiet no-print" data-act="manualdel" data-i="${i}" aria-label="${esc(x.n)} törlése">${icon('x', 'ic-sm')}</button></li>`).join('')}</ul>` : ''}</section>
    ${S.listExtras.length ? `<section class="panel list-extras" aria-labelledby="le-t"><h2 id="le-t">Listára tett receptek</h2><ul>${S.listExtras.map((id) => byId()[id]).filter(Boolean).map((r) => `<li><a href="${recipeUrl(r.id)}">${esc(r.name)}</a> <button class="btn btn-sm btn-quiet" data-act="listdel" data-id="${esc(r.id)}" aria-label="${esc(r.name)} levétele a listáról">${icon('x', 'ic-sm')} Levétel</button></li>`).join('')}</ul></section>` : ''}
    ${items.length ? `${costPanel(costSummary(items, meals, nPortions()))}<p class="count" role="status">${buy.filter((i) => done.has(i.id)).length} / ${buy.length} tétel a kosárban</p>${buy.some((i) => done.has(i.id)) ? `<div class="acts no-print"><button class="btn" data-act="stockbought">${icon('pipa', 'ic-sm')} Megvettem: kamrába teszem a kipipáltakat</button></div>` : ''}<div class="lgroups">${groups}</div>
      ${check.length ? `<section class="panel"><h2>Alapkészlet</h2><p class="muted">Ezekből kevés kell, és általában van otthon. Vásárlás előtt nézd meg: ${esc(check.map((i) => i.name).join(', '))}.</p></section>` : ''}
      ${home.length ? `<section class="panel"><h2>Otthon megvan</h2><p class="muted">A kamrád szerint nem kell megvenni; a szükséges mennyiséget azért ellenőrizd.</p><ul class="homelist">${home.map((i) => `<li>${esc(i.name)} <b>${esc(fmtAmount(i.grams, ING[i.id]))}</b></li>`).join('')}</ul></section>` : ''}`
      : ''}`;
}

export function viewMealPrep(c) {
  const { S } = c;
  const { ING, byId, nPortions, pantry, today, weekPlan } = c;
  const map = byId(), batches = new Map(), needs = new Map(), portions = nPortions();
  const plan = weekPlan();
  for (const day of plan) for (const slot of SLOTS) {
    const r = map[day[slot]];
    if (!r) continue;
    const batch = batches.get(r.id) || { r, count: 0 };
    batch.count++; batches.set(r.id, batch);
  }
  for (const [id, e] of aggregateNeeds(plan, map, portions)) needs.set(id, e.grams);
  const rows = [...needs].filter(([id]) => ING[id]).map(([id, grams]) => {
    const item = S.pantry.includes(id) ? S.pantryDetails?.[id] : null;
    const flagged = item?.expiry && item.expiry <= today();
    const available = !flagged && item?.grams != null ? item.grams : 0;
    return { id, grams, missing: Math.max(0, grams - available), flagged };
  });
  return `<header class="head"><div><p class="eyebrow">Előfőzés</p><h1>Heti főzési előkészületek</h1><p class="lead">A heti terv összesített adagjai és alapanyagigénye.</p></div><div class="acts"><a class="btn" href="#/">Heti terv</a><a class="btn btn-quiet" href="#/kamra">Smart Fridge</a></div></header>
  <section class="panel"><h2>Főzési adagok</h2>${batches.size ? `<ul>${[...batches.values()].map(({r,count}) => `<li><a href="#/recept/${esc(r.id)}">${esc(r.name)}</a> · ${num(count * portions, 2)} adag</li>`).join('')}</ul>` : '<p class="muted">Először tervezz be ételeket a heti tervbe.</p>'}</section>
  <section class="panel"><h2>Összesített alapanyagigény</h2><p class="muted">Csak a megadott, dátum alapján nem jelzett készletmennyiséget vonjuk le. A tényleges fogyaszthatóságot mindig ellenőrizd.</p>${rows.length ? `<ul>${rows.map(({id,grams,missing,flagged}) => `<li><strong>${esc(ING[id].name)}</strong> · szükséges: ${num(grams)} g · beszerzendő: ${num(missing)} g${flagged ? ' · dátum ellenőrizendő' : ''}</li>`).join('')}</ul>` : '<p class="muted">Nincs tervezett alapanyag.</p>'}</section>`;
}

export function viewProfile(c) {
  const { S, INGS } = c;
  const { banner, catName, em, listed, nPortions, okRecipes, targets, ui } = c;
  const t = targets(), pr = S.profile, need = energyNeed(S);
  const group = (key, defs, note) => `<fieldset class="chipset"><legend>${note}</legend>${Object.entries(defs).map(([k, v]) => { const name = typeof v === 'string' ? v : v.name; return `<label class="chip"><input type="checkbox" data-act="prof" data-k="${key}" data-v="${k}"${pr[key].includes(k) ? ' checked' : ''}><span>${esc(name)}${v.note ? `<small>${esc(v.note)}</small>` : ''}</span></label>`; }).join('')}</fieldset>`;
  const left = okRecipes().length;
  return `<header class="head">${banner('profil')}<div><p class="eyebrow">Profil</p><h1>Háztartás, célok, kizárások</h1><p class="lead">Minden adat ezen a készüléken marad, a böngésző tárhelyén.</p></div><div class="acts"><a class="btn btn-primary" href="#/profil/izles">Amit nem szeretek</a></div></header>
    <section class="panel appearance" aria-labelledby="appearance-title"><h2 id="appearance-title">Megjelenés</h2><label class="field"><span>Téma</span><select id="appearance-theme">${Object.entries(THEMES).map(([id, name]) => `<option value="${id}"${S.theme === id ? ' selected' : ''}>${name}</option>`).join('')}</select></label></section>
    <div class="cols"><section class="panel"><h2>Kik esznek?</h2><p class="muted">Az adagszorzó mutatja, ki mennyit eszik egy alapadaghoz képest (például gyerek 0,5×, nagy étvágy 1,5×). A bevásárlólista ezek összegével számol.</p>
        <ul class="people">${S.people.map((p, i) => `<li><label class="field grow"><span>Név</span><input value="${esc(p.name)}" maxlength="30" data-act="pname" data-i="${i}"></label>
          <div class="stepper" role="group" aria-label="${esc(p.name)} adagszorzója"><button data-act="pshare" data-i="${i}" data-v="-0.25" aria-label="Kisebb adag">−</button><output>${num(p.share, 2)}×</output><button data-act="pshare" data-i="${i}" data-v="0.25" aria-label="Nagyobb adag">+</button></div>
          ${S.people.length > 1 ? `<button class="icon-btn" data-act="pdel" data-i="${i}" aria-label="${esc(p.name)} törlése">${icon('x')}</button>` : ''}</li>`).join('')}</ul>
        ${S.people.length < 8 ? '<button class="btn" data-act="padd">Új fő hozzáadása</button>' : ''}<p class="total">Összesen <b>${num(nPortions(), 2)} adag</b> étkezésenként</p></section>
      <section class="panel"><h2>${em('🧮')} Makrókalkulátor – ${esc(S.people[0].name)}</h2>
        <div class="grid2"><label class="field"><span>Nem</span><select data-act="goalsel" data-k="sex"><option value="ferfi"${S.sex === 'ferfi' ? ' selected' : ''}>Férfi</option><option value="no"${S.sex === 'no' ? ' selected' : ''}>Nő</option></select></label>
          <label class="field"><span>Életkor (év)</span><input type="number" data-act="goal" data-k="age" min="14" max="100" value="${S.age}" inputmode="numeric"></label>
          <label class="field"><span>Magasság (cm)</span><input type="number" data-act="goal" data-k="height" min="120" max="230" value="${S.height}" inputmode="numeric"></label>
          <label class="field"><span>Testsúly (kg)</span><input type="number" data-act="goal" data-k="weight" min="30" max="250" value="${S.weight}" inputmode="numeric"></label>
          <label class="field"><span>Aktivitás</span><select data-act="goalsel" data-k="activity">${Object.entries(ACTIVITY).map(([k, v]) => `<option value="${k}"${S.activity === k ? ' selected' : ''}>${v.name}</option>`).join('')}</select></label>
          <label class="field"><span>Cél</span><select data-act="goalsel" data-k="goal">${Object.entries(GOALS).map(([k, v]) => `<option value="${k}"${S.goal === k ? ' selected' : ''}>${v.name}${v.note ? ` (${v.note})` : ''}</option>`).join('')}</select></label></div>
        <div class="calc"><dl class="stats"><div class="stat"><dt>Alapanyagcsere</dt><dd>${num(need.bmr)} kcal</dd></div><div class="stat"><dt>Napi felhasználás</dt><dd>${num(need.tdee)} kcal</dd></div><div class="stat stat-hi"><dt>Javasolt bevitel</dt><dd>${num(need.kcal)} kcal</dd></div></dl>
          ${need.kcal === S.kcal ? '<p class="have">Ez a mostani napi célod.</p>' : `<button class="btn btn-primary" data-act="usecalc">Beállítom napi célnak (${num(need.kcal)} kcal)</button>`}</div>
        <h3>Napi cél</h3>
        <div class="grid2"><label class="field"><span>Napi energia (kcal)</span><input type="number" data-act="goal" data-k="kcal" min="1000" max="5000" step="50" value="${S.kcal}" inputmode="numeric"></label>
          <label class="field"><span>Fehérje (g / testsúlykg)</span><input type="number" data-act="goal" data-k="proteinPerKg" min="0.8" max="3" step="0.1" value="${S.proteinPerKg}" inputmode="decimal"></label>
          <label class="field"><span>Szénhidrát legfeljebb (g)</span><input type="number" data-act="goal" data-k="carbMax" min="20" max="300" step="5" value="${S.carbMax}" inputmode="numeric"></label></div>
        <div class="macro">${donut({ kcal: t.kcal, p: t.p, c: t.c, f: t.f, fiber: 0 })}<div class="summary-b grow">${bar('Fehérje', t.p, 0, 'p')}${bar('Szénhidrát legfeljebb', t.c, 0, 'c')}${bar('Zsír (a maradék energia)', t.f, 0, 'f')}</div></div>
        <p class="muted">A becslés a Mifflin–St Jeor képlettel készül; egyéni eltérés előfordul. Kiindulásnak jó, a mérleg és a közérzeted alapján finomítsd.</p>
        <button class="btn" data-act="fitshare">Adagom igazítása a kalóriacélhoz</button><p class="muted">A megtervezett napok átlagából számolja ki, mekkora adagszorzóval éred el a napi energiacélt.</p></section></div>
    <section class="panel"><h2>Kizárások</h2><p class="muted">A bejelölt szempontoknak nem megfelelő receptek eltűnnek a recepttárból és az automatikus tervezésből. Jelenleg <b>${left}</b> recept választható a ${listed().length}-ből.</p>
      ${group('allergens', ALLERGENS, 'Allergia, intolerancia')}${group('diets', DIETS, 'Étrend')}${group('conditions', CONDITIONS, 'Egészségi állapot')}
      <p class="muted"><b>Tej és laktóz:</b> a „Tejfehérje” kizárás minden tejtermékre vonatkozik. A „Laktóz” kizárás csak az érdemben laktózt tartalmazó termékeket zárja ki; az érlelt kemény sajtokat és a ghít az adatok többnyire csak tejfehérjeként jelölik. Erős intolerancia vagy tejallergia esetén a „Tejfehérje” a biztonságosabb választás, és kérdezd a dietetikust.</p>
      <p class="muted">Az egyes alapanyagokat lejjebb, az „Amit nem szeretek” listán zárhatod ki.</p>
      <div class="alert" role="note"><strong>Tájékoztató jellegű szűrés, nem orvosi tanács.</strong> Az allergénadatok az alapanyagok jellemző összetételén alapulnak; a konkrét termék címkéjét mindig olvasd el, mert nyomokban mást is tartalmazhat. Betegség, gyógyszerszedés, várandósság esetén az étrendet egyeztesd orvossal vagy dietetikussal.</div></section>
    <section class="panel" id="izles"><div class="panel-h"><div><h2>Amit nem szeretek</h2><p class="muted">Jelöld be, amit nem eszel meg. Az ilyen alapanyagot tartalmazó receptek kimaradnak a recepttárból és a heti tervből. ${pr.banned.length ? `<b>${pr.banned.length}</b> alapanyag kizárva, <b>${left}</b> recept maradt.` : 'Még semmit nem zártál ki.'}</p></div>
        ${pr.banned.length ? '<button class="btn btn-quiet" data-act="banclear">Mindent visszaengedek</button>' : ''}</div>
      ${Object.keys(CATS).map((c) => { const items = INGS.filter((i) => i.cat === c), n = items.filter((i) => pr.banned.includes(i.id)).length, allOff = n === items.length;
        return `<fieldset class="dislike"><legend>${catName(c)}${n ? ` <span class="tag tag-no">${n} kizárva</span>` : ''}</legend>
          <button class="ban" data-act="bancat" data-c="${c}" aria-pressed="${allOff}">${allOff ? 'Az egész kategória visszaengedése' : 'Az egész kategória kizárása'}</button>
          <button type="button" class="btn btn-sm btn-quiet" data-act="catopen" data-key="b-${c}" aria-expanded="${Boolean(ui.catOpen['b-' + c])}">${ui.catOpen['b-' + c] ? 'Csak a kizártak' : `Mind megjelenítése (${items.length})`}</button>
          <div class="chipset">${(ui.catOpen['b-' + c] ? items : items.filter((i) => pr.banned.includes(i.id))).map((i) => `<label class="chip chip-no"><input type="checkbox" id="ban-${i.id}" data-act="dislike" data-id="${i.id}"${pr.banned.includes(i.id) ? ' checked' : ''}><span>${em(i.emoji)} ${esc(i.name)}</span></label>`).join('')}</div></fieldset>`; }).join('')}</section>
    <section class="panel" aria-labelledby="fb-t"><h2 id="fb-t">Visszajelzés</h2><p class="muted">Hibát találtál, vagy van ötleted? Írd meg a projekt nyilvános hibakövetőjében (GitHub-fiók kell hozzá). Az appból semmilyen adatod nem kerül át automatikusan.</p><a class="btn" href="https://github.com/jtdevzero/onismeret/issues/new?title=SPARHELT%20visszajelz%C3%A9s" target="_blank" rel="noopener noreferrer">Visszajelzés küldése ${icon('kulso', 'ic-sm')}</a></section>
    <section class="panel" id="mentes" tabindex="-1"><h2>Mentés és visszaállítás</h2><p class="muted">A terved, a kamrád és a saját ételeid fájlba menthetők, és másik készüléken visszatölthetők.</p>
      <div class="acts"><button class="btn" data-act="export">Mentés fájlba</button><label class="btn">Visszatöltés fájlból<input type="file" id="import" accept="application/json,.json" class="sr"></label><button class="btn btn-quiet" data-act="reset">Minden adat törlése</button></div>
      ${(() => { const snaps = listSnapshots(); return snaps.length ? `<h3>Automatikus pillanatképek</h3><p class="muted">Az eszköz naponta egyszer, az első módosítás előtt megőrzi az előző állapotot (legfeljebb 3 nap). Visszaállításkor a mostani adatok felülíródnak.</p><ul class="snaps">${snaps.map((x) => `<li><span>${esc(x.at)} · ${x.kb} KB</span> <button class="btn btn-sm" data-act="snaprestore" data-i="${x.i}">Visszaállítás</button></li>`).join('')}</ul>` : '<p class="muted">Automatikus pillanatkép az első módosítás után, naponta egyszer készül.</p>'; })()}</section>
    <section class="panel" aria-labelledby="legal-t"><h2 id="legal-t">Jogi információk</h2><div class="acts"><a class="btn" href="#/adatkezeles">Adatkezelési tájékoztató</a><a class="btn" href="#/impresszum">Impresszum</a></div></section>`;
}
