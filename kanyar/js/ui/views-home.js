/* Első indítás és kezdőlap. */
import { h, clear } from './dom.js';
import { page, card, btn, link, note, list, choice } from './widgets.js';
import { D, S, saveSettings, sportName, levelName } from './data.js';
import { kvGet, itemsAll } from './store.js';
import { getProfile } from './views-train.js';
import { isBeginner } from '../core/beginner.js';

const LEVEL_DESC = {
  ski: [
    'Most kezdem, vagy hóekével csúszom és fékezek.',
    'Kék pályán kanyarodom, a kanyar végén már zárom a léceket.',
    'Párhuzamos lécekkel kanyarodom kék és piros pályán.',
    'Piros pályán élen vezetett íveket is húzok.',
    'Bármilyen pályán magabiztosan, élen csúszom.',
  ],
  snowboard: [
    'Most kezdem: oldalcsúszás, falevél.',
    'Megvannak az első kanyarok mindkét élen, de még megállok köztük.',
    'Kék és piros pályán folyamatosan kötöm a kanyarokat.',
    'Élen vezetett íveket is húzok, csúsztatás nélkül.',
    'Bármilyen pályán magabiztosan, élen csúszom.',
  ],
};

export async function startView() {
  const f = {
    sport: (S.settings && S.settings.sport) || 'ski',
    level: (S.settings && S.settings.level) || 1,
    stance: (S.settings && S.settings.stance) || 'regular',
    pain: !!(S.settings && S.settings.health && S.settings.health.pain),
    accepted: false,
  };
  const levels = h('div'),
    stance = h('div');
  const draw = () => {
    clear(levels).append(
      choice(
        'level',
        LEVEL_DESC[f.sport].map((d, i) => [i + 1, `${i + 1}. ${D.lessons.levels[f.sport][i]}: ${d}`]),
        f.level,
        v => {
          f.level = v;
        },
      ),
    );
    clear(stance);
    if (f.sport === 'snowboard')
      stance.append(
        h('h3', null, 'Melyik lábad van elöl?'),
        choice(
          'stance',
          [
            ['regular', 'Bal (regular)'],
            ['goofy', 'Jobb (goofy)'],
          ],
          f.stance,
          v => {
            f.stance = v;
          },
        ),
      );
  };
  draw();
  const accept = h('input', {
    type: 'checkbox',
    onchange: () => {
      f.accepted = accept.checked;
      go.disabled = !f.accepted;
    },
  });
  const go = h(
    'button',
    {
      type: 'button',
      class: 'btn primary',
      disabled: true,
      onclick: async () => {
        await saveSettings({
          sport: f.sport,
          level: Number(f.level),
          stance: f.sport === 'snowboard' ? f.stance : null,
          health: { pain: f.pain },
          accepted: Date.now(),
        });
        location.hash = '#/';
      },
    },
    'Kezdjük',
  );
  return h(
    'div',
    { class: 'page home start' },
    h(
      'header',
      { class: 'home-hero sport-snowboard' },
      h('div', { class: 'snowfall', 'aria-hidden': 'true' }),
      h('p', { class: 'home-kicker' }, 'Sí · Snowboard'),
      h('h1', null, 'Kanyar'),
      h(
        'p',
        { class: 'home-tag' },
        'Sí- és snowboard-edző a zsebedben: felkészít a szezonra, és a videódból megmondja, min javíts.',
      ),
    ),
    card(
      h('h2', null, 'Mit űzöl?'),
      choice(
        'sport',
        [
          ['ski', 'Sí'],
          ['snowboard', 'Snowboard'],
        ],
        f.sport,
        v => {
          f.sport = v;
          f.level = 1;
          draw();
        },
      ),
      stance,
    ),
    card(h('h2', null, 'Melyik írja le legjobban a tudásod?'), levels),
    card(
      h('h2', null, 'Egészség'),
      h('p', null, 'Van most fájdalmad, friss sérülésed, vagy volt műtéted az elmúlt fél évben?'),
      choice(
        'pain',
        [
          ['no', 'Nincs'],
          ['yes', 'Van'],
        ],
        f.pain ? 'yes' : 'no',
        v => {
          f.pain = v === 'yes';
        },
      ),
      note(
        'Ha van, a program ugrások nélkül készül, és azt kérjük, előbb beszélj orvossal vagy gyógytornásszal.',
        'small',
      ),
    ),
    card(
      h('h2', null, 'Mielőtt elkezded'),
      list([
        'Az app nem helyettesíti az oktatót, és nem ad orvosi tanácsot.',
        'A mérés egy kamerából készül, ezért tévedhet; a határértékek szakmai becslések.',
        'A gyakorlatokat saját felelősségedre végzed, a tudásodnak megfelelő terepen.',
        'A videóid a telefonodon maradnak. Másokat csak a beleegyezésükkel filmezz.',
      ]),
      h('label', { class: 'check' }, accept, h('span', null, 'Megértettem és elfogadom.')),
    ),
    go,
  );
}

export async function homeView() {
  const s = S.settings,
    items = await itemsAll(),
    profile = await getProfile(),
    prog = await kvGet('program', null);
  const lastSnow = items.find(i => i.kind === 'snow');
  const progDone = prog ? Object.keys(prog.done || {}).length : 0,
    runs = items.filter(i => i.kind === 'snow').length;
  let next;
  if (!profile.done)
    next = [
      'Kezdd a mozgásfelméréssel',
      'Nyolc rövid teszt a kamerával, nagyjából 10 perc. Ebből készül a személyre szabott programod.',
      '#/prep',
      'Felmérés indítása',
    ];
  else if (!prog)
    next = [
      'Készítsd el a programod',
      `A felmérésből ${profile.done} teszt megvan. Mehet a 6 hetes program.`,
      '#/prep',
      'Program készítése',
    ];
  else if (!lastSnow)
    next = [
      'Folytasd az edzést',
      `${progDone} / 18 edzés kész. A hegyen töltsd fel az első videód.`,
      '#/program',
      'Program megnyitása',
    ];
  else
    next = [
      'Mai terv a hegyen',
      lastSnow.coach.main_issue.what + (lastSnow.coach.cue ? ' ' + lastSnow.coach.cue : ''),
      '#/day',
      'Terv megnyitása',
    ];
  const sport = s.sport === 'snowboard' ? 'snowboard' : 'ski';
  /* fotós kártya a vízszintes sorban: a kép díszítés (CSS-háttér), a szöveg a kép alján */
  const feature = (href, photo, title, sub) =>
    h('a', { class: 'feat tile tile-' + photo, href }, h('strong', null, title), h('span', null, sub));
  const tool = (href, icon, title, sub) =>
    h(
      'a',
      { class: 'tool', href },
      h('span', { class: 'tool-ic' }, h('span', { class: 'ic ic-' + icon, 'aria-hidden': 'true' })),
      h('span', { class: 'tool-txt' }, h('strong', null, title), h('span', null, sub)),
      h('span', { class: 'tool-go', 'aria-hidden': 'true' }, '›'),
    );
  const stat = (n, of, label) =>
    h(
      'div',
      { class: 'stat' },
      h('span', { class: 'stat-n' }, String(n), of != null ? h('small', null, ' / ' + of) : null),
      h('span', { class: 'stat-l' }, label),
    );
  return h(
    'div',
    { class: 'page home' },
    h(
      'header',
      { class: 'home-hero sport-' + sport },
      h('div', { class: 'snowfall', 'aria-hidden': 'true' }),
      h('p', { class: 'home-kicker' }, `${sportName(s.sport)} · ${s.level}. szint: ${levelName(s.sport, s.level)}`),
      h('h1', null, 'Kanyar'),
      h('p', { class: 'home-tag' }, 'Edző a zsebedben, a szezon előtt és a pályán.'),
    ),
    h(
      'section',
      { class: 'focus', 'aria-labelledby': 'focus-h' },
      h('p', { class: 'focus-k' }, 'Mai fókusz'),
      h('h2', { id: 'focus-h' }, next[0]),
      h('p', null, next[1]),
      link(next[2], next[3], 'btn hot wide'),
    ),
    isBeginner(s.level)
      ? h(
          'a',
          { class: 'begin-card', href: '#/b' },
          h('span', { class: 'focus-k' }, 'Kezdő mód'),
          h('strong', null, 'Az első napjaid, lépésről lépésre'),
          h('span', null, 'Első nap, esés és felállás, liftiskola, az első 5 nap terve'),
        )
      : null,
    h(
      'div',
      { class: 'stats', role: 'group', 'aria-label': 'Haladás' },
      stat(profile.done, profile.total, 'felmérő teszt'),
      stat(progDone, prog ? 18 : null, 'edzés'),
      stat(runs, null, 'havas elemzés'),
    ),
    h('h2', { class: 'home-h' }, 'Fedezd fel'),
    h(
      'div',
      { class: 'feats' },
      isBeginner(s.level) ? null : feature('#/b', 'begin', 'Kezdő mód', 'Az első napok útmutatója'),
      feature('#/prep', 'prep', 'Felkészülés', 'Felmérés és 6 hetes program'),
      feature('#/snow', 'snow', 'Havas elemzés', 'Videóból visszajelzés'),
      feature('#/slope', 'slope', 'Pályanap', 'Bemelegítés és napló'),
      feature('#/gear', 'gear', 'Felszerelés', 'Öltözet és csomagolás'),
      feature('#/learn', 'learn', 'Tananyag', 'Leckék és gyakorlatok'),
    ),
    h('h2', { class: 'home-h' }, 'Eszközök'),
    h(
      'nav',
      { class: 'tools', 'aria-label': 'Eszközök' },
      tool('#/log', 'log', 'Napló', items.length + ' bejegyzés, haladás'),
      tool('#/badges', 'star', 'Célok és jelvények', 'Heti cél, 13 jelvény'),
      tool('#/safety', 'shield', 'Biztonság', 'A pálya szabályai és kvíz'),
      tool('#/report', 'book', 'Összefoglaló az oktatónak', 'Nyomtatható lap'),
    ),
    s.health && s.health.pain
      ? note(
          'Fájdalmat vagy sérülést jeleztél: a program kíméletes, ugrások nélkül. A Beállításokban módosíthatod.',
          'warn',
        )
      : null,
  );
}
