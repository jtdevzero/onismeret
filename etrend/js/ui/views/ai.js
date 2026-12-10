// AI-séf: önálló termékélmény gazdag válaszkomponensekkel. A válaszokat a helyi receptmotor adja a katalógusból
// (kamra, kizárások, költség, tápérték); szabad szöveges generatív AI csak a szerveres stúdióban érhető el.
import { esc, num, icon } from '../dom.js';
import { recipeUrl, media } from '../cards.js';
import { CUISINES, cuisineList } from '../../core/cuisines.js';
import { pantryMatch } from '../../core/filters.js';
import { fmtAmount } from '../../core/nutrition.js';
import { suggestCountryMenu, COURSES } from '../../core/menus.js';
import { shoppingList, splitList } from '../../core/shopping.js';
import { ring, bar } from '../charts.js';
import { heroPicks } from './home.js';

export const PROMPTS = [
  ['fridge', 'Mi van a hűtőmben?', 'kamra'], ['today', 'Mit főzzek ma?', 'konyha'], ['cheap', 'Tervezz olcsó vacsorát.', 'penz'],
  ['weekend', 'Készíts hétvégi menüt.', 'lufi'], ['rescue', 'Segíts megmenteni ezt az ételt.', 'level'],
];

const minutesIn = (s) => Number(s.match(/(?<![\d,.])(\d{1,3})(?:\s*[-–]\s*\d{1,3})?\s*perc/iu)?.[1]) || 0;
const norm = (t) => t.toLocaleLowerCase('hu').normalize('NFD').replace(/\p{M}/gu, '');

const recipeMini = (c, r, note = '') => `<li class="ai-recipe"><a href="${recipeUrl(r.id)}"><span class="ai-thumb">${media(r, { w: 160, h: 160 })}</span><span><b>${esc(r.name)}</b><small>${r.time ? `${r.time} perc · ` : ''}${esc(CUISINES[r.cuisine]?.name || '')} · ${num(c.mac(r).kcal)} kcal${note ? ` · ${esc(note)}` : ''}</small></span></a>
  <span class="ai-acts">${r.steps.length ? `<button class="btn btn-sm" data-act="cook" data-id="${esc(r.id)}">${icon('lejatsz', 'ic-sm')} Főzés</button>` : ''}<button class="btn btn-sm" data-act="planadd" data-id="${esc(r.id)}">${icon('terv', 'ic-sm')} Terv</button><button class="btn btn-sm" data-act="listadd" data-id="${esc(r.id)}">${icon('kosar', 'ic-sm')} Lista</button></span></li>`;

const nutrition = (c, r) => { const m = c.mac(r), t = c.targets(); return `<div class="ai-card ai-nutri"><h4>Tápérték egy adagra · ${esc(r.name)}</h4><div class="ai-nutri-in">${ring(m.kcal, t.kcal, { size: 84, label: 'Energia', unit: 'kcal' })}<div class="balance-bars">${bar('Fehérje', m.p, t.p, 'p')}${bar('Szénhidrát', m.c, t.c, 'c', 'g', 'max')}${bar('Zsír', m.f, t.f, 'f')}</div></div></div>`; };
const costCard = (c, rs) => `<div class="ai-card"><h4>Költségbecslés</h4><ul class="ai-lines">${rs.map((r) => `<li><span>${esc(r.name)}</span><b class="num">≈ ${c.ft(c.cost(r))} / adag</b></li>`).join('')}<li class="ai-total"><span>Összesen ${num(c.nPortions(), 2)} adagra</span><b class="num">≈ ${c.ft(rs.reduce((s, r) => s + c.cost(r), 0) * c.nPortions())}</b></li></ul><p class="muted">Becsült alapanyagárak, nem aktuális bolti ajánlatok.</p></div>`;
const shopCard = (c, rs) => {
  const items = splitList(shoppingList(rs.map((r) => ({ reggeli: r.id })), Object.fromEntries(rs.map((r) => [r.id, r])), c.ING, c.nPortions(), c.pantry(), c.S.pantryDetails, c.today())).buy;
  return `<div class="ai-card"><h4>Bevásárlólista</h4>${items.length ? `<ul class="ai-lines">${items.slice(0, 12).map((i) => `<li><span>${esc(i.name)}</span><b class="num">${esc(fmtAmount(i.grams, c.ING[i.id]))}</b></li>`).join('')}</ul>${items.length > 12 ? `<p class="muted">+ ${items.length - 12} további tétel</p>` : ''}` : '<p>A kamra alapján minden megvan.</p>'}<div class="acts">${rs.map((r) => `<button class="btn btn-sm" data-act="listadd" data-id="${esc(r.id)}">${icon('kosar', 'ic-sm')} ${esc(r.name.length > 22 ? `${r.name.slice(0, 20)}…` : r.name)}</button>`).join('')}</div></div>`;
};
const timelineCard = (r) => { let t = 0; const rows = r.steps.map((s, i) => { const m = minutesIn(s); const row = `<li><small>${t ? `+${t} perc` : 'Indulás'}</small>${i + 1}. ${esc(s.length > 110 ? `${s.slice(0, 108)}…` : s)}</li>`; t += m || 2; return row; }); return `<div class="ai-card"><h4>Főzési idővonal · ${esc(r.name)}</h4><ol class="timeline">${rows.join('')}</ol></div>`; };

export function respond(c, intent, text = '') {
  const ok = c.okRecipes(), stock = c.pantry();
  if (intent === 'fridge') {
    if (!stock.size) return { text: 'A Kamrában még nincs bejelölt alapanyag, ezért nem tudom, mi van otthon. Jelöld be őket, és javaslom a fogásokat.', html: '<a class="btn btn-primary" href="#/kamra">Kamra és hűtő megnyitása</a>' };
    const list = ok.map((r) => ({ r, m: pantryMatch(r, stock, c.ING) })).filter((x) => x.m.have.length).sort((a, b) => a.m.missing.length - b.m.missing.length || b.m.ratio - a.m.ratio).slice(0, 4);
    if (!list.length) return { text: 'A bejelölt alapanyagokhoz nem találtam illeszkedő receptet.', html: '' };
    return { text: `${stock.size} bejelölt alapanyag alapján ezek állnak a legközelebb. Elöl vannak azok, amelyekhez a legkevesebb hozzávaló hiányzik.`, html: `<ul class="ai-list">${list.map(({ r, m }) => recipeMini(c, r, m.missing.length ? `${m.missing.length} hiányzik` : 'minden megvan')).join('')}</ul>${shopCard(c, [list[0].r])}` };
  }
  if (intent === 'today') {
    const r = heroPicks(c)[(c.ui.offerIndex || 0) % 12] || ok[0];
    if (!r) return { text: 'A mostani kizárásaiddal nem találtam ajánlható receptet.', html: '' };
    return { text: 'A napszak, a kamra és a szezon alapján ezt ajánlom ma:', html: `<ul class="ai-list">${recipeMini(c, r)}</ul>${nutrition(c, r)}${r.steps.length ? timelineCard(r) : ''}`, chips: [['today2', 'Másik ötlet']] };
  }
  if (intent === 'today2') { c.ui.offerIndex = (c.ui.offerIndex || 0) + 1; return respond(c, 'today'); }
  if (intent === 'cheap') {
    const list = ok.filter((r) => r.meals.includes('vacsora')).sort((a, b) => c.cost(a) - c.cost(b)).slice(0, 3);
    return { text: 'A katalógus legkedvezőbb önköltségű vacsorái a háztartásod adagszámával:', html: `<ul class="ai-list">${list.map((r) => recipeMini(c, r, `≈ ${c.ft(c.cost(r))}`)).join('')}</ul>${costCard(c, list.slice(0, 1))}` };
  }
  if (intent === 'weekend') {
    const options = cuisineList(c.RECIPES).filter((x) => x.country && x.count >= 6);
    const cu = options[(c.ui.offerIndex || 0) % options.length];
    const ids = suggestCountryMenu(c.RECIPES.filter((r) => r.cuisine === cu.id && !c.why(r).length)) || [];
    const rs = ids.map((id) => c.byId()[id]).filter(Boolean);
    if (!rs.length) return { text: 'Ehhez a konyhához nem tudtam menüt összeállítani a kizárásaiddal.', html: '' };
    return { text: `${cu.name} hétvégi menüt állítottam össze három fogásból:`, html: `<div class="ai-card"><h4>Menüsor · ${esc(cu.country)}</h4><ol class="ai-menu">${rs.map((r, i) => `<li><small>${esc(COURSES[i]?.name || '')}</small><a href="${recipeUrl(r.id)}">${esc(r.name)}</a></li>`).join('')}</ol><a class="btn btn-sm" href="#/menuk/${cu.id}">Menü tervezése és vendégszám</a></div>${costCard(c, rs)}${shopCard(c, rs)}`, chips: [['weekend2', 'Másik konyha']] };
  }
  if (intent === 'weekend2') { c.ui.offerIndex = (c.ui.offerIndex || 0) + 1; return respond(c, 'weekend'); }
  if (intent === 'rescue') {
    const names = [...new Set(ok.flatMap((r) => r.items.map(([id]) => id)))].map((id) => c.ING[id]).filter((i) => i && i.cat !== 'fuszer').sort((a, b) => a.name.localeCompare(b.name, 'hu'));
    const mine = c.S.pantry.map((id) => c.ING[id]).filter(Boolean);
    return { text: 'Melyik alapanyagot szeretnéd felhasználni? Válaszd ki, és receptet keresek hozzá.', html: '', chips: (mine.length ? mine : names.slice(0, 12)).slice(0, 12).map((i) => [`use:${i.id}`, i.name]) };
  }
  if (intent.startsWith('use:')) {
    const id = intent.slice(4), i = c.ING[id];
    const list = ok.filter((r) => r.items.some(([x]) => x === id)).sort((a, b) => (b.items.find(([x]) => x === id)[1]) - (a.items.find(([x]) => x === id)[1])).slice(0, 4);
    return { text: list.length ? `${i.name} felhasználásához ezeket ajánlom:` : `Nem találtam receptet ${i.name} alapanyaggal.`, html: list.length ? `<ul class="ai-list">${list.map((r) => recipeMini(c, r)).join('')}</ul>` : '' };
  }
  // szabad szöveg: helyettesítés vagy keresés a katalógusban
  const q = norm(text);
  const sub = /helyett|csere|helyettes/.test(q) && c.INGS.find((i) => q.includes(norm(i.name).split(' ')[0]) && norm(i.name).length > 3);
  if (sub) {
    const near = c.INGS.filter((o) => o.id !== sub.id && o.cat === sub.cat && Math.abs(o.kcal - sub.kcal) <= sub.kcal * .25 + 8 && o.allergens.every((a) => sub.allergens.includes(a))).slice(0, 4);
    return { text: near.length ? `${sub.name} helyett hasonló tápértékű, új allergént nem hozó alapanyagok:` : `Nem találtam jó helyettesítőt ehhez: ${sub.name}.`, html: near.length ? `<div class="ai-card"><h4>Alapanyag-helyettesítés</h4><ul class="ai-lines">${near.map((o) => `<li><span>${esc(o.name)}</span><b class="num">${num(o.kcal)} kcal / 100 g</b></li>`).join('')}</ul><p class="muted">A főzési időt és az ízt ellenőrizd.</p></div>` : '' };
  }
  const terms = q.split(/\s+/).filter((w) => w.length > 2);
  const hits = terms.length ? ok.filter((r) => { const hay = norm(`${r.name} ${CUISINES[r.cuisine]?.name || ''} ${r.items.map(([id]) => c.ING[id]?.name).join(' ')}`); return terms.every((t) => hay.includes(t)); }).slice(0, 4) : [];
  return hits.length ? { text: `${hits.length} találat a recepttárban:`, html: `<ul class="ai-list">${hits.map((r) => recipeMini(c, r)).join('')}</ul>` }
    : { text: 'Erre a kérdésre a helyi receptmotor nem tud válaszolni: a katalógusban nem találtam illeszkedő receptet. Szabad szöveges kérdésekhez a szerveres AI-séf szükséges.', html: '<a class="btn btn-sm" href="#/online">Szerveres AI-séf</a>' };
}

export function viewAI(c) {
  const chat = c.ui.chat;
  const q = new URLSearchParams(location.hash.split('?')[1] || '').get('q');
  return `<div class="ai"><header class="ai-head"><div><p class="kicker">Személyes séf</p><h1>Recept-asszisztens</h1><p class="muted">Helyi receptmotor: a kamrád, a kizárásaid és a katalógus alapján válaszol. Szabad szöveges generatív AI a <a href="#/online">szerveres stúdióban</a> érhető el.</p></div></header>
    <div class="ai-quick chips" role="group" aria-label="Gyorsindítók">${PROMPTS.map(([k, t, ic]) => `<button class="chip" data-act="aiask" data-intent="${k}" data-text="${esc(t)}">${icon(ic, 'ic-sm')} ${esc(t)}</button>`).join('')}</div>
    <div class="ai-thread" role="log" aria-live="polite" aria-label="Beszélgetés">${chat.length ? chat.map((m) => m.role === 'user' ? `<div class="msg msg-user"><p>${esc(m.text)}</p></div>` : `<div class="msg msg-chef"><span class="msg-av">${icon('ai', 'ic-sm')}</span><div class="msg-body">${m.loading ? '<div class="skeleton ai-skel"></div><div class="skeleton ai-skel short"></div>' : `<p>${esc(m.text)}</p>${m.html || ''}${(m.chips || []).length ? `<div class="chips ai-chips">${m.chips.map(([k, t]) => `<button class="chip" data-act="aiask" data-intent="${esc(k)}" data-text="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}`}</div></div>`).join('') : `<div class="state"><span aria-hidden="true">${icon('ai')}</span><h2>Miben segíthetek?</h2><p>Válassz egy gyorsindítót, vagy írd le, mit keresel.</p></div>`}</div>
    <form class="ai-form" data-form="aichat"><label class="sr" for="ai-input">Kérdés a séfnek</label><input id="ai-input" name="q" maxlength="200" autocomplete="off" placeholder="Pl.: csirke, vagy: mivel helyettesítsem a tejfölt?" value="${esc(q ? q.replace(/-/g, ' ') : '')}" enterkeyhint="send"><button class="btn btn-primary" aria-label="Küldés">${icon('nyil')}</button></form>
    <p class="muted ai-photo">Fotóelemzés: ${'a szerveres stúdióban érhető el'} · <a href="#/online">Food Scanner</a></p></div>`;
}
