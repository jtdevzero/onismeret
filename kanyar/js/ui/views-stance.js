/* Snowboard beállítás-segéd: állásszélesség és kötésszög. */
import { h, clear } from './dom.js';
import { page, card, btn, link, note, choice } from './widgets.js';
import { S } from './data.js';
import { stanceAdvice, STYLES, fmtAngle } from '../core/stance.js';

export async function stanceView() {
  const f = { height: '', boot: '', style: 'allmountain' };
  const out = h('div', { 'aria-live': 'polite' });
  const height = h('input', { type: 'number', min: 120, max: 215, inputMode: 'numeric', placeholder: 'pl. 175' });
  const boot = h('input', { type: 'number', min: 30, max: 52, step: 0.5, inputMode: 'decimal', placeholder: 'pl. 43' });
  const goofy = S.settings.stance === 'goofy';
  const calc = () => {
    const r = stanceAdvice({ height: height.value, boot: boot.value === '' ? NaN : boot.value, style: f.style });
    if (r.error === 'height') {
      clear(out).append(h('p', null, 'Add meg a testmagasságod 120 és 215 cm között.'));
      return;
    }
    clear(out).append(
      h('h3', null, 'Javaslat'),
      h(
        'ul',
        { class: 'rows' },
        h(
          'li',
          null,
          h('span', null, 'Állásszélesség (a két kötés közepe között)'),
          h('strong', null, `${r.width} cm`),
        ),
        h(
          'li',
          null,
          h('span', null, `Első kötés (${goofy ? 'jobb' : 'bal'} láb)`),
          h('strong', null, fmtAngle(r.front)),
        ),
        h(
          'li',
          null,
          h('span', null, `Hátsó kötés (${goofy ? 'bal' : 'jobb'} láb)`),
          h('strong', null, fmtAngle(r.back)),
        ),
      ),
      h('p', null, r.why),
      h(
        'p',
        { class: 'small' },
        `A szélességnél ${r.min}–${r.max} cm között próbálgass: ha szűk, instabil leszel, ha túl széles, nehezebb hajlítani és fordulni. A pozitív szög az orr felé fordul.`,
      ),
      r.wide
        ? note(
            'Nagy a cipőméreted: nézd meg, hogy a cipő orra és sarka ne lógjon túl a deszka szélén 1–2 cm-nél jobban, különben a kanyarban beleérhet a hóba. Lehet, hogy széles (wide) deszka kell.',
            'warn',
          )
        : null,
      note(
        'Ez ökölszabály, nem mérés. Az első napokon apránként állíts rajta, és kérd ki egy oktató vagy szaküzlet véleményét.',
        'small',
      ),
    );
  };
  return page(
    'Snowboard beállítás',
    h('p', { class: 'muted' }, 'Kiinduló állásszélesség és kötésszög a magasságod és a stílusod alapján.'),
    card(
      h('label', { class: 'field' }, h('span', null, 'Testmagasság (cm)'), height),
      h('label', { class: 'field' }, h('span', null, 'Cipőméret, EU (nem kötelező)'), boot),
      h('h3', null, 'Hogyan csúszol leginkább?'),
      choice(
        'style',
        Object.entries(STYLES).map(([k, s]) => [k, s.name]),
        f.style,
        v => {
          f.style = v;
        },
      ),
      btn('Kiszámolom', calc, 'primary'),
      out,
    ),
    link('#/learn', '← Tananyag', 'btn'),
  );
}
