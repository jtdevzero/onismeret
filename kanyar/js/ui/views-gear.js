/* Felszerelés és öltözet, csomagolási lista. */
import { h, clear } from './dom.js';
import { page, card, btn, link, note, list, choice } from './widgets.js';
import { S, sportName } from './data.js';
import { kvGet, kvSet } from './store.js';
import { gearAdvice, packingList, TEMPS, WEATHER } from '../core/gear.js';

/* Öltözet és felszerelés: rétegek, kabát, szemüveglencse, védőfelszerelés, léc vagy deszka, csomagolási lista. */
export async function gearView() {
  const set = S.settings,
    saved = (await kvGet('gearForm', null)) || {};
  const f = {
    temp: saved.temp || 'cold',
    weather: saved.weather || 'mixed',
    runsCold: !!saved.runsCold,
    height: saved.height || '',
  };
  const out = h('div', { 'aria-live': 'polite' });
  const height = h('input', {
    type: 'number',
    min: 120,
    max: 215,
    inputMode: 'numeric',
    placeholder: 'pl. 175',
    value: f.height,
  });
  const cold = h('input', { type: 'checkbox', checked: f.runsCold });
  const LAYER = { base: 'Alsó réteg', mid: 'Középréteg', shell: 'Külső réteg' };
  const show = async () => {
    f.height = height.value;
    f.runsCold = cold.checked;
    await kvSet('gearForm', f);
    const r = gearAdvice({
      sport: set.sport,
      level: set.level,
      temp: f.temp,
      weather: f.weather,
      runsCold: f.runsCold,
      height: f.height === '' ? NaN : Number(f.height),
    });
    if (r.error) {
      clear(out).append(h('p', null, 'Válassz hőmérsékletet és időjárást.'));
      return;
    }
    const hw = r.hardware,
      isSki = r.sport === 'ski';
    clear(out).append(
      card(
        h('h2', null, 'Rétegek'),
        h(
          'ul',
          { class: 'rows' },
          r.layers.map(l =>
            h(
              'li',
              { class: 'stack' },
              h('span', { class: 'muted small' }, LAYER[l.id]),
              h('strong', null, l.pick),
              h('span', { class: 'small' }, l.why),
            ),
          ),
        ),
      ),
      card(
        h('h2', null, 'Mire figyelj a kabátnál és a nadrágnál?'),
        h(
          'ul',
          { class: 'rows' },
          r.jacket.map(j =>
            h(
              'li',
              { class: 'stack' },
              h('span', null, h('strong', null, j.label + ': '), j.value),
              h('span', { class: 'small muted' }, j.why),
            ),
          ),
        ),
      ),
      card(
        h('h2', null, 'Síszemüveg-lencse'),
        h('p', { class: 'lead' }, `${r.lens.cat} kategória`),
        h('p', null, r.lens.why),
      ),
      card(h('h2', null, 'Kéz és apróságok'), h('p', null, h('strong', null, r.hands)), list(r.extras)),
      card(h('h2', null, 'Védőfelszerelés'), list(r.protection.map(x => x.text))),
      card(
        h('h2', null, isSki ? 'Léc és sícipő' : 'Deszka és cipő'),
        hw.length
          ? h('p', { class: 'lead' }, `${isSki ? 'Léchossz' : 'Deszkahossz'}: ${hw.length.min}–${hw.length.max} cm`)
          : h('p', { class: 'muted' }, 'Add meg a magasságod, és kiszámolom a hossztartományt.'),
        hw.length ? h('p', { class: 'small' }, hw.length.why) : null,
        list(hw.tips),
        note(hw.rent, 'small'),
        isSki ? null : link('#/stance', 'Kötésszög és állásszélesség', 'btn small'),
      ),
      note(
        'Ökölszabályok, nem termékajánlás. Vásárlás előtt próbáld fel, és kérd ki egy szaküzlet véleményét.',
        'small',
      ),
    );
  };
  const opt = (name, map, key) =>
    choice(name, Object.entries(map), f[key], v => {
      f[key] = v;
      show();
    });
  /* csomagolási lista, kipipálva megmarad */
  const items = packingList(set.sport),
    packed = new Set((await kvGet('packing', {}))[set.sport] || []);
  const savePack = async () => {
    const all = await kvGet('packing', {});
    await kvSet('packing', { ...all, [set.sport]: [...packed] });
  };
  const packCount = h('p', { class: 'muted small', 'aria-live': 'polite' });
  const updCount = () => {
    packCount.textContent = `${[...packed].filter(x => items.includes(x)).length} / ${items.length} becsomagolva`;
  };
  const pack = h(
    'ul',
    { class: 'plain packing' },
    items.map(name => {
      const box = h('input', {
        type: 'checkbox',
        checked: packed.has(name),
        onchange: async () => {
          if (box.checked) packed.add(name);
          else packed.delete(name);
          updCount();
          await savePack();
        },
      });
      return h('li', null, h('label', { class: 'check' }, box, h('span', null, name)));
    }),
  );
  updCount();
  const reset = btn(
    'Lista ürítése',
    async () => {
      packed.clear();
      pack.querySelectorAll('input').forEach(b => {
        b.checked = false;
      });
      updCount();
      await savePack();
    },
    'small',
  );
  height.addEventListener('change', show);
  cold.addEventListener('change', show);
  await show();
  return page(
    'Felszerelés és öltözet',
    h('p', { class: 'muted' }, `${sportName(set.sport)} · ${set.level}. szint. Állítsd be, milyen időre készülsz.`),
    card(
      h('h3', null, 'Hőmérséklet'),
      opt('temp', TEMPS, 'temp'),
      h('h3', null, 'Időjárás'),
      opt('weather', WEATHER, 'weather'),
      h('label', { class: 'check' }, cold, h('span', null, 'Hamar fázom')),
      h('label', { class: 'field' }, h('span', null, 'Testmagasság (cm, a léc- vagy deszkahosszhoz)'), height),
    ),
    out,
    card(h('h2', null, 'Csomagolási lista'), packCount, pack, reset),
    link('#/', '← Kezdőlap', 'btn'),
  );
}
