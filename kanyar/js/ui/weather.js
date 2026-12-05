/* Időjárás a síterepen (Open-Meteo). Csak akkor megy ki kérés, ha a felhasználó keres vagy frissít;
   a keresett helynév és a koordináták mennek el, más adat nem. Az utolsó előrejelzés a készüléken marad,
   így térerő nélkül is látszik. Minden szöveg szövegként jelenik meg. */
import { h, clear, extLink } from './dom.js';
import { card, btn, note } from './widgets.js';
import { kvGet, kvSet } from './store.js';
import {
  geoUrl,
  forecastUrl,
  parsePlaces,
  parseForecast,
  codeInfo,
  gearInputs,
  dayNotes,
  ageHours,
  dayOffset,
} from '../core/weather.js';

const DAYS = ['vasárnap', 'hétfő', 'kedd', 'szerda', 'csütörtök', 'péntek', 'szombat'];
const deg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v)) + ' °C';

async function getJson(url) {
  const ctl = new AbortController(),
    timer = setTimeout(() => ctl.abort(), 12000);
  try {
    const r = await fetch(url, { signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!r.ok) throw new Error('http ' + r.status);
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}

function dayLabel(date) {
  const d = new Date(date + 'T12:00'),
    off = dayOffset(date);
  /* a „Ma” és a „Holnap” a valódi dátumból jön: egy régebben mentett előrejelzésnél a sorrend félrevezetne */
  const name = off === 0 ? 'Ma' : off === 1 ? 'Holnap' : DAYS[d.getDay()];
  return `${name} · ${d.toLocaleDateString('hu-HU', { month: 'short', day: 'numeric' })}`;
}

export async function weatherCard() {
  let state = (await kvGet('resort', null)) || null;
  const box = h('div', { 'aria-live': 'polite' });
  const q = h('input', {
    type: 'search',
    placeholder: 'pl. Schladming',
    maxLength: 60,
    autocomplete: 'off',
    'aria-label': 'Síterep vagy település neve',
  });
  const elev = h('input', { type: 'number', min: 0, max: 5000, inputMode: 'numeric', placeholder: 'pl. 1800' });
  const msg = h('p', { class: 'small', 'aria-live': 'polite' });
  const results = h('div');

  const useForGear = async day => {
    const cur = (await kvGet('gearForm', null)) || {};
    await kvSet('gearForm', { ...cur, ...gearInputs(day) });
    location.hash = '#/gear';
  };

  const draw = () => {
    clear(box);
    if (!state || !state.place) return;
    const p = state.place,
      f = state.forecast;
    box.append(
      h('h3', null, [p.name, p.region, p.country].filter(Boolean).join(', ')),
      h(
        'p',
        { class: 'muted small' },
        (f && f.elevation != null
          ? `${Math.round(f.elevation)} m magasságra számolva`
          : 'A település magasságára számolva') +
          (state.fetchedAt
            ? ` · frissítve ${ageHours(state.fetchedAt) < 1 ? 'most' : ageHours(state.fetchedAt) + ' órája'}`
            : ''),
      ),
    );
    if (!f) {
      box.append(h('p', null, 'Ehhez a helyhez még nincs letöltött előrejelzés.'));
      return;
    }
    if (state.fetchedAt && ageHours(state.fetchedAt) >= 12)
      box.append(note('Az előrejelzés régebbi 12 óránál. Ha van térerő, frissítsd.', 'small'));
    box.append(
      h(
        'ul',
        { class: 'wx' },
        f.days.map((d, i) => {
          const info = codeInfo(d.code),
            notes = dayNotes(d);
          return h(
            'li',
            { class: 'wx-day' },
            h(
              'div',
              { class: 'wx-top' },
              h('strong', null, dayLabel(d.date)),
              h('span', { class: 'wx-temp' }, `${deg(d.tmin)} … ${deg(d.tmax)}`),
            ),
            h(
              'p',
              { class: 'small' },
              [
                info.label,
                d.snow != null && d.snow > 0
                  ? `friss hó ${d.snow.toFixed(d.snow < 10 ? 1 : 0).replace('.', ',')} cm`
                  : null,
                d.gust != null ? `széllökés ${Math.round(d.gust)} km/h` : null,
                d.uv != null ? `UV ${Math.round(d.uv)}` : null,
              ]
                .filter(Boolean)
                .join(' · '),
            ),
            notes.map(n => h('p', { class: 'wx-note' + (n.level === 'warn' ? ' warn' : '') }, n.text)),
            btn('Öltözet ehhez a naphoz', () => useForGear(d), 'small'),
          );
        }),
      ),
    );
  };

  const load = async () => {
    const url = state && state.place ? forecastUrl(state.place, state.elevation) : null;
    if (!url) return;
    msg.textContent = 'Előrejelzés letöltése…';
    try {
      const f = parseForecast(await getJson(url));
      if (!f) throw new Error('format');
      state = { ...state, forecast: f, fetchedAt: Date.now() };
      await kvSet('resort', state);
      msg.textContent = '';
    } catch {
      msg.textContent = state.forecast
        ? 'Most nem sikerült frissíteni (nincs térerő?). A legutóbb letöltött előrejelzést látod.'
        : 'Most nem sikerült letölteni az előrejelzést. Próbáld újra, ha van térerő.';
    }
    draw();
  };

  const pick = async place => {
    const e = elev.value === '' ? null : Number(elev.value);
    state = { place, elevation: Number.isFinite(e) && e >= 0 && e <= 5000 ? e : null, forecast: null, fetchedAt: null };
    await kvSet('resort', state);
    clear(results);
    draw();
    await load();
  };

  const search = async () => {
    const url = geoUrl(q.value);
    clear(results);
    if (!url) {
      msg.textContent = 'Írj be legalább két betűt.';
      return;
    }
    msg.textContent = 'Keresés…';
    try {
      const places = parsePlaces(await getJson(url));
      msg.textContent = places.length
        ? 'Válaszd ki a helyet:'
        : 'Nem találtam ilyen helyet. Próbáld a település nevével.';
      results.append(
        h(
          'ul',
          { class: 'rows' },
          places.map(p =>
            h(
              'li',
              null,
              h(
                'span',
                null,
                [p.name, p.region, p.country].filter(Boolean).join(', '),
                p.elevation != null ? h('span', { class: 'muted small' }, ` · ${Math.round(p.elevation)} m`) : null,
              ),
              btn('Ezt', () => pick(p), 'small'),
            ),
          ),
        ),
      );
    } catch {
      msg.textContent = 'A keresés most nem sikerült. Ellenőrizd a térerőt, és próbáld újra.';
    }
  };
  q.addEventListener('keydown', e => {
    if (e.key === 'Enter') search();
  });
  if (state && state.elevation != null) elev.value = String(state.elevation);
  draw();
  return card(
    h('h2', null, 'Időjárás a síterepen'),
    box,
    h('label', { class: 'field' }, h('span', null, 'Hova mész?'), q),
    h('label', { class: 'field' }, h('span', null, 'A pálya magassága méterben (nem kötelező)'), elev),
    h('div', { class: 'row' }, btn('Keresés', search, 'primary'), state && state.place ? btn('Frissítés', load) : null),
    msg,
    results,
    note(
      'A hegyen 100 méterenként nagyjából 0,6 °C-kal hidegebb van, mint a völgyben: ha megadod a pálya magasságát, arra számol.',
      'small',
    ),
    h(
      'p',
      { class: 'muted small' },
      'Időjárási adatok: ',
      extLink('https://open-meteo.com/', 'Open-Meteo.com'),
      ' (CC BY 4.0). Kereséskor csak a beírt helynév és a hely koordinátái mennek el a szolgáltatáshoz.',
    ),
  );
}
