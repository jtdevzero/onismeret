// SPARHELT kártyakomponensek: recept, ital, konyha. Minden szöveg az esc() függvényen megy át.
import { esc, num, icon } from './dom.js';
import { CUISINES } from '../core/cuisines.js';
import { dietBadges } from '../core/filters.js';

export const photoOf = (r) => (r?.img ? `assets/img/${r.img.file}` : '');
// Kártyákhoz 480 px-es bélyegkép (assets/img/t/), nagy felületre az eredeti.
export const thumbOf = (r) => (r?.img ? `assets/img/t/${r.img.file}` : '');
export const recipeUrl = (id) => `#/recept/${encodeURIComponent(id)}`;

/** A nehézség becslés: a lépésszámból és az időből számolódik, nem szerkesztői adat. */
export function difficulty(r) {
  const steps = r.steps?.length || 0, time = r.time || 0;
  if (steps >= 6 || time > 60) return 'Haladó';
  if (steps <= 3 && time <= 25) return 'Könnyű';
  return 'Közepes';
}

/** Egységes képkezelés: fotó, vagy kulturált helykitöltő (soha nem hamis ételfotó). */
export function media(r, { cls = 'ph', eager = false, w = 640, h = 480 } = {}) {
  if (r?.img) return `<img class="${cls}" src="${w > 700 ? photoOf(r) : thumbOf(r)}" alt="" width="${w}" height="${h}" decoding="async"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}>`;
  // Szerkesztői helykitöltő fotó nélküli recepthez: tónusos felület és az étkezésnek megfelelő ikon (nem hamis ételfotó).
  const glyph = { reggeli: 'nap', ebed: 'konyha', vacsora: 'konyha', snack: 'alma' }[r?.meals?.[0]] || 'receptek';
  return `<div class="${cls} ph-none" aria-hidden="true">${icon(glyph)}</div>`;
}

export function favButton(c, kind, id, label) {
  const key = kind === 'drink' ? 'favoriteDrinks' : 'favoriteRecipes';
  return `<button class="fav" aria-label="${esc(label)}" data-act="favorite" data-kind="${kind}" data-id="${esc(id)}" aria-pressed="${c.S[key].includes(id)}">${icon('sziv')}</button>`;
}

/** Receptkártya. variant: grid (4:3), rail (görgethető sáv), row (lista), wide (16:10 kiemelés), tall (3:4 szerkesztői). */
export function recipeCard(c, entry, { variant = 'grid', meta = '' } = {}) {
  const r = entry.r || entry, m = entry.m || c.mac(r), banned = entry.w || [];
  const cuisine = CUISINES[r.cuisine];
  const time = r.time ? `<span>${icon('ido', 'ic-sm')} ${r.time} perc</span>` : '';
  const diet = (c.ING ? dietBadges(r, c.ING) : []).find((b) => b === 'Vegán' || b === 'Vegetáriánus');
  const facts = meta || `${time}<span>${num(m.kcal)} kcal</span>${diet ? `<span class="diet-chip">${diet}</span>` : ''}`;
  const origin = esc(cuisine?.name || (r.custom ? 'Saját recept' : 'Recept'));
  return `<li class="rc rc-${variant}${banned.length ? ' is-banned' : ''}${r.img ? '' : ' rc-noimg'}"><a class="rc-link" href="${recipeUrl(r.id)}">
    <div class="rc-media">${media(r, { w: variant === 'tall' ? 480 : 640, h: variant === 'tall' ? 640 : 480 })}</div>
    <div class="rc-body"><p class="rc-origin">${origin}</p><h3>${esc(r.name)}</h3><p class="rc-meta">${facts}</p>${banned.length ? `<p class="warn">Kizárva: ${esc(banned[0])}</p>` : ''}</div></a>
    ${favButton(c, 'recipe', r.id, `${r.name} · kedvenc`)}</li>`;
}

export function drinkCard(c, d, index = 0, eager = false) {
  const own = c.drinkPhoto(d);
  const kind = d.kind === 'koktel' ? 'Koktél' : 'Alkoholmentes';
  return `<li class="dc"><button class="dc-link" data-act="drinkopen" data-id="${esc(d.id)}"${index < 2 ? '' : ''}>
    <div class="dc-media">${own || d.img ? `<img src="${esc(own || `assets/img/${d.img.file}`)}" alt="" width="480" height="640" decoding="async"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}>` : `<div class="ph ph-none" aria-hidden="true">${icon('ital')}</div>`}</div>
    <div class="dc-body"><p class="rc-origin">${kind}${d.vibe ? ` · ${esc(d.vibe)}` : ''}</p><h3>${esc(d.name)}</h3><p class="rc-meta"><span>${num(d.kcal)} kcal</span><span>${num(d.c)} g szénh.</span></p></div></button>
    ${favButton(c, 'drink', d.id, `${d.name} · kedvenc`)}</li>`;
}

/** Konyhakártya (1:1 borító + név + receptszám). */
export function cuisineCard(cu, { href, pressed } = {}) {
  return `<a class="cc" href="${href}"${pressed ? ' aria-current="true"' : ''}><div class="cc-media">${cu.cover ? media(cu.cover, { w: 400, h: 400 }) : `<div class="ph ph-none" aria-hidden="true">${icon('glob')}</div>`}</div><p class="cc-name">${esc(cu.name)}</p><p class="cc-count">${cu.count} recept</p></a>`;
}

export function sectionHead(title, { href, label = 'Mind', kicker = '' } = {}) {
  return `<div class="sec-h"><div>${kicker ? `<p class="kicker">${esc(kicker)}</p>` : ''}<h2>${esc(title)}</h2></div>${href ? `<a class="sec-more" href="${href}">${esc(label)} ${icon('jobbra', 'ic-sm')}</a>` : ''}</div>`;
}
