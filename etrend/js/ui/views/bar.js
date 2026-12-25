// GENERÁLT SZÉTBONTÁS (SPH-0066): az app.js nézetei; a közös állapotot a `c` (ctx) adja.
import { DRINK_KINDS, partyPlan } from '../../core/party.js';
import { bar } from '../charts.js';
import { esc, icon, num } from '../dom.js';

export function viewBar(c) {
  const { S, DRINKS } = c;
  const { BAR_SORTS, all, barMatches, drinkCard, drinkImg, em, favoriteFilter, mac, okRecipes, slot, thumb, ui } = c;
  const list = barMatches(), cover = DRINKS.find((d) => d.id === 'negroni' && d.img);
  const sort = ui.barSort;
  if (sort) list.sort((a, b) => (sort === 'name' ? 0 : a[sort] - b[sort]) || a.name.localeCompare(b.name, 'hu'));
  const pp = partyPlan(ui.guests, ui.hours, ui.cocktailShare);
  const snacks = okRecipes().filter((r) => r.tags?.includes('buli'));
  const stat = (label, value, note) => `<div class="stat"><dt>${label}</dt><dd>${value}<small>${note}</small></dd></div>`;
  const step = (k, label, v, unit) => `<div class="pp-s"><span>${label}</span><div class="stepper" role="group" aria-label="${label}"><button id="party-${k}-less" data-act="party" data-k="${k}" data-v="-1" aria-label="${label} csökkentése">−</button><output>${v} ${unit}</output><button id="party-${k}-more" data-act="party" data-k="${k}" data-v="1" aria-label="${label} növelése">+</button></div></div>`;
  return `<div class="bar-stage"><header class="bar-hero"><div class="bar-hero-copy"><p class="kicker">Bár</p><h1>Itallap</h1><p class="bar-hero-count">${DRINKS.length} koktél és alkoholmentes ital · adagonkénti kalóriával és szénhidráttal</p><div class="acts"><button class="btn btn-accent" data-act="randdrink"${list.length ? '' : ' disabled'}>${icon('ujra')} Lepj meg</button><a class="btn" href="#/coffee">${icon('kave')} Kávé</a><a class="btn" href="#/homebar">${icon('ital')} Házi bár</a></div></div>
      ${cover ? `<button class="bar-hero-media" data-act="drinkopen" data-id="${esc(cover.id)}" aria-label="${esc(cover.name)} megnyitása">${drinkImg(cover, true)}<span class="bar-hero-recipe">${esc(cover.name)} ${icon('nyil', 'ic-sm')}</span></button>` : ''}</header>
    ${viewTasting(c)}
    <section class="drink-menu" aria-label="Koktélok és alkoholmentes italok">
      <div class="drink-tools"><div class="bar-fields"><label class="field"><span class="sr">Keresés az itallapon</span><input id="bar-query" type="search" value="${esc(ui.barQuery)}" placeholder="Ital vagy hozzávaló" autocomplete="off"></label>
      <label class="field"><span class="sr">Rendezés</span><select id="bar-sort">${Object.entries(BAR_SORTS).map(([v, l]) => `<option value="${v}"${sort === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>
      <div class="seg drink-types" role="group" aria-label="Italfajta">${Object.entries(DRINK_KINDS).map(([v, l]) => `<button id="drink-kind-${v || 'all'}" data-act="set" data-k="barKind" data-v="${v}"${v === 'light' ? ' aria-label="≤ 3 g szénh. – legfeljebb 3 g szénhidrát"' : ''} aria-pressed="${ui.barKind === v}">${l}</button>`).join('')}</div>
      ${ui.barKind === 'light' ? '<p class="muted">Akkor is itt találod az italt, ha a könnyített változata fér bele a 3 g-os határba.</p>' : ''}</div>
      <div class="bar-index"><p class="count" role="status">${list.length} ital</p><div class="bar-links">${favoriteFilter('drink')}<button data-act="partyjump" aria-controls="bar-party">Bulikalkulátor ↓</button></div></div>
      ${list.length ? `<ul class="drink-cards">${list.slice(0, ui.barLimit).map(drinkCard).join('')}</ul>${list.length > ui.barLimit ? `<div class="library-more"><button id="drinks-more" class="btn" data-act="moreDrinks">További italok</button><small>${ui.barLimit} / ${list.length} ital</small></div>` : ''}` : `<p class="empty">${ui.drinkFavorites && !S.favoriteDrinks.length ? 'Az italok adatlapjáról mentheted a kedvenceidet.' : 'Nincs találat. Próbálj másik hozzávalót vagy italfajtát.'}</p>`}</section>
    <section class="panel party" id="bar-party" tabindex="-1" aria-labelledby="bar-party-title"><details data-bar-fold="party"${ui.barOpen.party ? ' open' : ''}><summary><h2 id="bar-party-title">Bulikalkulátor</h2></summary><div class="bar-fold"><p class="muted">Becsült mennyiség a vendégek száma, az időtartam és az italok megoszlása alapján.</p>
      <div class="pp">${step('guests', 'Vendégek', ui.guests, 'fő')}${step('hours', 'Időtartam', ui.hours, 'óra')}
        <label class="field"><span>Alkoholmentes italok aránya</span><select id="party-share">${[1, .75, .5, .25, 0].map((share) => `<option value="${share}"${share === ui.cocktailShare ? ' selected' : ''}>${num((1 - share) * 100)}%</option>`).join('')}</select></label></div>
      <dl class="stats">${stat('Ital összesen', `${pp.drinks} pohár`, 'Az első órában fejenként 2, utána óránként 1.')}${stat('Koktél és alkoholmentes', `${pp.cocktails} + ${pp.alcoholFree} pohár`, `${pp.bottles} üveg töményital, ha koktélonként 5 cl fogy.`)}${stat('Jég', `${pp.iceKg} kg`, 'Hűtéshez és a poharakba.')}${stat('Lime vagy citrom', `${pp.limes} db`, 'Négy italonként egy.')}${stat('Víz', `${pp.waterL} liter`, 'Fejenként óránként egy pohár.')}${stat('Falatok', `${pp.bites} db`, `${pp.snackKinds} féle snackből.`)}</dl></div></details></section>
    <section class="panel"><details data-bar-fold="snacks"${ui.barOpen.snacks ? ' open' : ''}><summary><h2>${em('🥨')} Bulisnackek a recepttárból</h2></summary><div class="bar-fold"><button class="btn" data-act="partytag">Mind megnézem</button>
      ${snacks.length ? `<ul class="cooklist">${snacks.map((r) => { const m = mac(r); return `<li><a href="#/recept/${esc(r.id)}">${thumb(r, 'slot-ph')}<span class="slot-t"><span class="slot-n">${esc(r.name)}</span><span class="slot-m">${num(m.kcal)} kcal · ${num(m.p)} g fehérje · ${num(m.c)} g szénh.</span></span></a></li>`; }).join('')}</ul>` : '<p class="muted">A mostani kizárásaid mellett nincs választható bulisnack.</p>'}</div></details></section>
    <div class="alert" role="note"><strong>Alkoholt csak mértékkel.</strong> Az alkoholos italok 18 éven felülieknek valók; vezetés előtt, várandósan és gyógyszer mellett ne igyál. A kalória- és szénhidrátértékek hozzávetőlegesek, az adagtól és a márkától függnek.</div></div>`;
}

export function viewTasting(c) {
  const { TASTINGS, drinkById, drinkImg, ui } = c;
  const [, ...ids] = TASTINGS[ui.tasting];
  const drinks = ids.map(drinkById);
  if (drinks.some((drink) => !drink)) return '';
  return `<section class="bar-tasting" aria-labelledby="bar-tasting-title">
    <div><h2 id="bar-tasting-title">Bárkóstoló</h2><p>Két ital hasonló ízvilággal. Az értékek egy pohárra szólnak.</p>
    <div class="tasting-flavors" role="group" aria-label="Ízvilág">${Object.entries(TASTINGS).map(([id, [label]]) => `<button id="tasting-${id}" class="btn" data-act="set" data-k="tasting" data-v="${id}" aria-pressed="${ui.tasting === id}">${label}</button>`).join('')}</div></div>
    <div class="tasting-pair">${drinks.map((drink) => `<button class="tasting-drink" data-act="drinkopen" data-id="${drink.id}">
      ${drinkImg(drink)}<span class="tasting-drink-copy"><small>${drink.kind === 'mentes' ? 'Alkoholmentes' : 'Koktél'}</small><strong>${esc(drink.name)}</strong><span>${num(drink.kcal)} kcal · ${num(drink.c, 1)} g szénh.</span></span></button>`).join('')}</div>
    </section>`;
}
