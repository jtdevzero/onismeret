/* Tananyag és lecke. */
import { h } from './dom.js';
import { page, card, btn, link, note, list } from './widgets.js';
import { D, S, sportName, lessonsFor } from './data.js';

export async function learnView() {
  const sport = S.settings.sport,
    lv = S.settings.level;
  const levelCards = D.lessons.levels[sport].map((name, i) => {
    const ls = lessonsFor(sport, 'lesson', i + 1);
    return h(
      'details',
      { class: 'card', open: i + 1 === Math.min(lv, 2) },
      h(
        'summary',
        null,
        h('h2', null, `${i + 1}. szint: ${name}`),
        i + 1 === lv ? h('span', { class: 'badge good' }, 'A te szinted') : null,
      ),
      ls.length
        ? h(
            'ul',
            { class: 'rows' },
            ls.map(l => h('li', null, link('#/l/' + l.id, l.title))),
          )
        : h('p', { class: 'muted' }, 'Ennek a szintnek a leckéi még nem készültek el.'),
    );
  });
  return page(
    'Tananyag',
    h('p', { class: 'muted' }, sportName(sport)),
    levelCards,
    card(
      h('h2', null, 'Javító gyakorlatok'),
      h('p', null, 'Ezeket ajánlja az elemzés egy-egy hibára.'),
      h(
        'ul',
        { class: 'rows' },
        lessonsFor(sport, 'drill').map(l => h('li', null, link('#/l/' + l.id, l.title))),
      ),
    ),
    card(
      h('h2', null, 'Útmutatók'),
      h(
        'ul',
        { class: 'rows' },
        D.lessons.lessons.filter(l => l.kind === 'guide').map(l => h('li', null, link('#/l/' + l.id, l.title))),
        h('li', null, link('#/b', 'Kezdő mód: első nap, esés, lift, az első 5 nap, szótár')),
        h('li', null, link('#/safety', 'Biztonság: a pálya szabályai és kvíz')),
        h('li', null, link('#/gear', 'Felszerelés és öltözet: rétegek, kabát, szemüveg, csomagolás')),
        sport === 'snowboard'
          ? h('li', null, link('#/stance', 'Snowboard beállítás: állásszélesség és kötésszög'))
          : null,
      ),
    ),
    D.lessons.reviewed ? null : note('A tananyagot képesített oktató még nem lektorálta.', 'small'),
  );
}

export async function lessonView(id) {
  const l = D.lesson[id];
  if (!l) return page('Nincs ilyen lecke', link('#/learn', '← Tananyag', 'btn'));
  return page(
    l.title,
    l.terrain ? h('p', { class: 'muted' }, 'Terep: ' + l.terrain) : null,
    card(
      l.body.map(p => h('p', null, p)),
      l.steps && l.steps.length
        ? [
            h('h2', null, l.kind === 'guide' ? 'Lépések' : 'Így gyakorold'),
            h(
              'ol',
              null,
              l.steps.map(s => h('li', null, s)),
            ),
          ]
        : null,
      l.check && l.check.length ? [h('h2', null, 'Ellenőrizd magad'), list(l.check)] : null,
    ),
    link('#/learn', '← Tananyag', 'btn'),
  );
}
