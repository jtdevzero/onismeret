/* Kezdő mód: első nap, esés és felállás, liftiskola, az első 5 nap, kölcsönző, pályák és táblák, szótár, félelem, tippkártya. */
import { h, clear, toast } from './dom.js';
import { page, card, btn, link, note, list } from './widgets.js';
import { D, S, sportName, saveSettings, levelName } from './data.js';
import { kvGet, kvSet, itemsAll } from './store.js';
import { speak } from './live.js';
import { pisteAdvice, dayProgress, levelUpSuggestion, tipDeck } from '../core/beginner.js';

const SECTIONS = [
  ['first', 'Első napom', 'Lépésről lépésre a kölcsönzőtől az első csúszásig'],
  ['fall', 'Esés és felállás', 'Hogyan ess biztonságosan, és hogyan állj fel'],
  ['lift', 'Liftiskola', 'Futószalag, tányéros, csákányos és ülőlift'],
  ['days', 'Az első 5 nap', 'Napi célok és önellenőrzés'],
  ['rental', 'Kölcsönzős lista', 'Mire figyelj a cipőnél és a kötésnél'],
  ['pistes', 'Pályák és táblák', 'Melyik pályára mehetsz'],
  ['words', 'Szótár', 'Hóeke, élváltás, goofy és a többi'],
  ['fear', 'Ha félsz', 'Légzés, nézés, kisebb lépés'],
  ['tip', 'Tippkártya a pályára', 'Egy tipp, nagy betűvel, felolvasva'],
];
const sport = () => (S.settings.sport === 'snowboard' ? 'snowboard' : 'ski');
const back = () => link('#/b', '← Kezdő mód', 'btn');
async function getState() {
  return (await kvGet('beginner', null)) || {};
}
async function setState(patch) {
  const st = await getState();
  const next = { ...st, ...patch };
  await kvSet('beginner', next);
  return next;
}

/* kipipálható lépéslista, az állapot a 'beginner' kulcs alatt marad meg */
function checklist(key, steps, state, onChange) {
  const done = { ...(state[key] || {}) };
  const count = h('p', { class: 'muted small', 'aria-live': 'polite' });
  const upd = () => {
    count.textContent = `${Object.values(done).filter(Boolean).length} / ${steps.length} kész`;
  };
  upd();
  return [
    count,
    h(
      'ol',
      { class: 'bsteps' },
      steps.map((s, i) => {
        const box = h('input', {
          type: 'checkbox',
          checked: !!done[i],
          onchange: async () => {
            done[i] = box.checked;
            upd();
            await setState({ [key]: done });
            if (onChange) onChange(done);
          },
        });
        return h(
          'li',
          { class: 'bstep' },
          h('label', { class: 'check' }, box, h('span', null, h('strong', null, s.title))),
          s.text ? h('p', null, s.text) : null,
        );
      }),
    ),
  ];
}

async function hub() {
  const st = await getState(),
    sp = sport(),
    days = D.beginner.days[sp],
    prog = dayProgress(st.days || {}, days);
  const nextDay = prog.next ? days.find(d => d.day === prog.next) : null;
  return page(
    'Kezdő mód',
    h(
      'p',
      { class: 'muted' },
      `${sportName(S.settings.sport)} · ${S.settings.level}. szint: ${levelName(S.settings.sport, S.settings.level)}. Minden, ami az első napokhoz kell.`,
    ),
    card(
      h('p', { class: 'eyebrow' }, 'Az első 5 nap'),
      h('h2', null, prog.all ? 'Megvan mind az öt nap!' : `${prog.next}. nap: ${nextDay.goal}`),
      h('progress', { max: days.length, value: prog.done, 'aria-label': 'Az első 5 nap' }),
      h('p', { class: 'muted small' }, `${prog.done} / ${days.length} nap kész`),
      link('#/b/days', prog.all ? 'Áttekintés' : 'A mai nap terve', 'btn primary'),
    ),
    h(
      'ul',
      { class: 'bgrid' },
      SECTIONS.filter(([id]) => id !== 'days').map(([id, title, sub]) =>
        h('li', null, h('a', { class: 'bcard', href: '#/b/' + id }, h('strong', null, title), h('span', null, sub))),
      ),
    ),
    note(
      'Ökölszabályok és tapasztalati tanácsok, oktató még nem lektorálta. Az első napokra a legjobb befektetés egy oktató.',
      'small',
    ),
  );
}

async function firstDay() {
  const st = await getState(),
    sp = sport();
  return page(
    'Első napom',
    h(
      'p',
      { class: 'muted' },
      sp === 'snowboard' ? 'Snowboard, az első nap a tanulópályán.' : 'Sí, az első nap a tanulópályán.',
    ),
    card(...checklist('first_' + sp, D.beginner.firstDay[sp], st)),
    card(
      h('h2', null, 'Ha ma csak egy dolgot jegyzel meg'),
      h(
        'p',
        null,
        sp === 'snowboard'
          ? 'Előbb a megállás (oldalcsúszás mindkét élen), aztán a kanyar.'
          : 'Előbb a megállás (hóeke), aztán a kanyar.',
      ),
      link('#/b/fall', 'Esés és felállás', 'btn small'),
    ),
    back(),
  );
}

async function falling() {
  const sp = sport(),
    f = D.beginner.falling[sp];
  return page(
    'Esés és felállás',
    note(
      sp === 'snowboard'
        ? 'Snowboardon a csukló sérül a leggyakrabban: ne nyújtott kézzel támaszkodj, és viselj csuklóvédőt.'
        : 'Síen a térd sérül a leggyakrabban: ha esel, ne próbáld egy lábon megállni.',
      'warn',
    ),
    card(h('h2', null, 'Hogyan ess'), list(f.fall)),
    card(
      h('h2', null, 'Hogyan állj fel'),
      h(
        'ol',
        null,
        f.getup.map(t => h('li', null, t)),
      ),
    ),
    card(
      h('h2', null, 'Gyakorold'),
      h(
        'p',
        null,
        'Az első napon szándékosan ess el néhányszor lankás, puha havon, és állj fel. Ha tudod, hogyan kell, kevésbé félsz, és kevesebbet merevedsz meg.',
      ),
    ),
    back(),
  );
}

async function lifts() {
  const sp = sport();
  return page(
    'Liftiskola',
    h('p', { class: 'muted' }, 'A lift a kezdők egyik legnagyobb félelme. Futószalaggal kezdj, aztán jöhet a többi.'),
    D.beginner.lifts.map(l =>
      card(
        h('h2', null, l.title),
        h('h3', null, 'Fel- és leszállás'),
        h(
          'ol',
          null,
          l.up.map(t => h('li', null, t)),
        ),
        sp === 'snowboard' && l.snowboard ? [h('h3', null, 'Snowboarddal'), list(l.snowboard)] : null,
        h('h3', null, 'Ne csináld'),
        list(l.dont),
      ),
    ),
    note('Ha bizonytalan vagy, szólj a liftesnek: lelassítja a liftet, és segít.', 'small'),
    back(),
  );
}

async function days() {
  const sp = sport(),
    list5 = D.beginner.days[sp];
  let st = await getState();
  const doneMap = { ...(st.days || {}) };
  const level = S.settings.level;
  const top = h('div', { 'aria-live': 'polite' });
  const drawTop = () => {
    const prog = dayProgress(doneMap, list5),
      up = levelUpSuggestion(prog, level);
    clear(top).append(
      h('progress', { max: list5.length, value: prog.done, 'aria-label': 'Az első 5 nap' }),
      h('p', { class: 'muted small' }, `${prog.done} / ${list5.length} nap kész`),
      up
        ? card(
            h('h2', null, 'Mehetsz tovább a következő szintre'),
            h(
              'p',
              null,
              `Mind az öt nap megvan. Átállítsam a szinted ${up}. szintre (${levelName(S.settings.sport, up)})? A leckék és az elemzés is ehhez igazodik.`,
            ),
            btn(
              `Igen, ${up}. szint`,
              async () => {
                await saveSettings({ level: up });
                toast(`Átállítva: ${up}. szint.`);
                location.hash = '#/learn';
              },
              'primary',
            ),
          )
        : null,
    );
  };
  drawTop();
  return page(
    'Az első 5 nap',
    h(
      'p',
      { class: 'muted' },
      'Napi cél, lépések és a nap végén egy önellenőrzés. Nem baj, ha egy nap kettőre nyúlik.',
    ),
    top,
    list5.map(d => {
      const box = h('input', {
        type: 'checkbox',
        checked: !!doneMap[d.day],
        onchange: async () => {
          doneMap[d.day] = box.checked;
          st = await setState({ days: doneMap });
          drawTop();
        },
      });
      return card(
        h('p', { class: 'eyebrow' }, `${d.day}. nap`),
        h('h2', null, d.goal),
        h(
          'ol',
          null,
          d.steps.map(s => h('li', null, s)),
        ),
        h('label', { class: 'check bcheck' }, box, h('span', null, h('strong', null, 'A nap végén: '), d.check)),
      );
    }),
    back(),
  );
}

async function rental() {
  const st = await getState();
  const steps = D.beginner.rental.map((t, i) => ({ title: `${i + 1}.`, text: t }));
  return page(
    'Kölcsönzős lista',
    h('p', { class: 'muted' }, 'Pipáld ki a kölcsönzőben.'),
    card(
      ...checklist(
        'rental',
        steps.map(s => ({ title: s.text, text: '' })),
        st,
      ),
    ),
    link('#/gear', 'Felszerelés és öltözet', 'btn small'),
    back(),
  );
}

async function pistes() {
  const P = D.beginner.pistes,
    adv = pisteAdvice(S.settings.level);
  return page(
    'Pályák és táblák',
    card(
      h('h2', null, 'Melyik pályára mehetsz?'),
      h(
        'ul',
        { class: 'rows' },
        P.colors.map(c =>
          h(
            'li',
            { class: 'stack' },
            h(
              'span',
              null,
              h('span', { class: 'piste piste-' + c.id, 'aria-hidden': 'true' }),
              h('strong', null, c.name),
              adv.ok.includes(c.id)
                ? h('span', { class: 'badge good' }, 'Neked való')
                : adv.stretch === c.id
                  ? h('span', { class: 'badge warn' }, 'Hamarosan')
                  : null,
            ),
            h('span', { class: 'small' }, c.who),
          ),
        ),
      ),
      note(P.note, 'small'),
    ),
    card(
      h('h2', null, 'Táblák és jelzések'),
      h(
        'ul',
        { class: 'rows' },
        P.signs.map(s =>
          h('li', { class: 'stack' }, h('strong', null, s.title), h('span', { class: 'small' }, s.text)),
        ),
      ),
    ),
    link('#/safety', 'A pálya szabályai és kvíz', 'btn small'),
    back(),
  );
}

async function words() {
  const q = h('input', { type: 'search', placeholder: 'Keresés', 'aria-label': 'Keresés a szótárban' });
  const ul = h('dl', { class: 'gloss' });
  const draw = () => {
    const t = q.value.trim().toLowerCase();
    clear(ul).append(
      ...D.beginner.glossary
        .filter(g => !t || (g.term + ' ' + g.def).toLowerCase().includes(t))
        .flatMap(g => [h('dt', null, g.term), h('dd', null, g.def)]),
    );
  };
  q.addEventListener('input', draw);
  draw();
  return page('Szótár', card(h('label', { class: 'field' }, h('span', null, 'Mit keresel?'), q), ul), back());
}

async function fear() {
  return page(
    'Ha félsz',
    h('p', { class: 'muted' }, 'A félelem teljesen normális, a legtöbb kezdő érzi. Ezek segítenek.'),
    D.beginner.fear.map(f => card(h('h2', null, f.title), h('p', null, f.text))),
    back(),
  );
}

async function tipCard(onCleanup) {
  const items = await itemsAll(),
    last = items.find(i => i.kind === 'snow' && i.sport === S.settings.sport);
  const deck = tipDeck(D.beginner.tips[sport()], last && last.coach && last.coach.cue);
  let i = 0;
  const text = h('p', { class: 'tipcard-text', 'aria-live': 'polite' });
  const from = h('p', { class: 'muted small' });
  const draw = () => {
    text.textContent = deck[i];
    from.textContent =
      i === 0 && last && last.coach && last.coach.cue === deck[0]
        ? 'A legutóbbi elemzésed alapján'
        : `${i + 1} / ${deck.length}`;
  };
  draw();
  onCleanup(() => {
    try {
      if ('speechSynthesis' in window) speechSynthesis.cancel();
    } catch {
      /* a hang nem létfontosságú */
    }
  });
  return page(
    'Tippkártya',
    h('div', { class: 'tipcard' }, from, text),
    h(
      'div',
      { class: 'row' },
      btn('Felolvasás', () => speak(deck[i], true), 'primary'),
      btn('Következő tipp', () => {
        i = (i + 1) % deck.length;
        draw();
      }),
    ),
    note('A liften nézd meg, és a következő lesiklásnál csak erre az egy dologra figyelj.', 'small'),
    back(),
  );
}

const VIEWS = { first: firstDay, fall: falling, lift: lifts, days, rental, pistes, words, fear };
export async function beginnerView(arg, onCleanup) {
  if (arg === 'tip') return tipCard(onCleanup);
  return (VIEWS[arg] || hub)();
}
