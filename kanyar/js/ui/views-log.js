/* Napló: haladás, napi terv a hegyre, bejegyzések. */
import { h, clear, fmtDate, fmtSec } from './dom.js';
import { page, card, btn, link, note, list } from './widgets.js';
import { D, S, sportName } from './data.js';
import { kvGet, itemsAll, itemDelete, kvSet } from './store.js';
import { weeklyActivity, weekStreak, metricTrails, dayPlan, runsOfDay } from '../core/progress.js';

/* Haladás: heti aktivitás oszlopokban és a havas mutatók alakulása pöttyökkel. */
function progressCard(items) {
  const weeks = weeklyActivity(items),
    max = Math.max(1, ...weeks.map(w => w.total)),
    streak = weekStreak(items);
  const bars = h(
    'div',
    {
      class: 'bars',
      role: 'img',
      'aria-label': 'Bejegyzések száma az utolsó nyolc hétben: ' + weeks.map(w => w.total).join(', '),
    },
    weeks.map((w, i) => {
      const bar = h('div', { class: 'bar' + (w.total ? '' : ' empty') });
      bar.style.height = Math.max(4, Math.round((100 * w.total) / max)) + '%';
      return h(
        'div',
        { class: 'bar-col' },
        h('span', { class: 'bar-n' }, w.total || ''),
        h('div', { class: 'bar-track' }, bar),
        h(
          'span',
          { class: 'bar-l' },
          i === weeks.length - 1
            ? 'most'
            : new Date(w.start).toLocaleDateString('hu-HU', { month: 'numeric', day: 'numeric' }),
        ),
      );
    }),
  );
  const trails = metricTrails(items, S.settings.sport);
  const M = D.faults.metricNames,
    LABEL = { better: 'Javult', worse: 'Romlott', same: 'Változatlan' };
  return card(
    h('h2', null, 'Haladás'),
    h(
      'p',
      { class: 'muted' },
      streak >= 2
        ? `${streak} hete megszakítás nélkül aktív vagy.`
        : 'Heti bejegyzések: edzések, felvett gyakorlatok és havas elemzések.',
    ),
    bars,
    trails.length
      ? [
          h('h3', null, 'Havas mutatók alakulása'),
          h(
            'ul',
            { class: 'rows' },
            trails.map(t =>
              h(
                'li',
                null,
                h(
                  'span',
                  null,
                  M[t.id],
                  h(
                    'span',
                    {
                      class: 'dots',
                      role: 'img',
                      'aria-label': t.points.map(p => (p.band === 'ok' ? 'rendben' : 'javítandó')).join(', '),
                    },
                    t.points.slice(-8).map(p => h('span', { class: 'dot ' + (p.band === 'ok' ? 'ok' : 'off') })),
                  ),
                ),
                h(
                  'span',
                  { class: 'badge ' + (t.trend === 'better' ? 'good' : t.trend === 'worse' ? 'warn' : '') },
                  LABEL[t.trend],
                ),
              ),
            ),
          ),
          note(
            'Egy pötty egy elemzés: zöld, ha a mutató rendben volt, sárga, ha javítandó. Balról jobbra halad az idő.',
            'small',
          ),
        ]
      : null,
  );
}

/* Napi terv a hegyre: az utolsó elemzés fő hibájára épülő három gyakorlat, kipipálható, a végén újrafilmezés. */
export async function dayView() {
  const items = await itemsAll(),
    sport = S.settings.sport;
  const last = items.find(i => i.kind === 'snow' && i.sport === sport);
  if (!last)
    return page(
      'Mai terv a hegyen',
      card(
        h('p', null, 'A napi terv az utolsó havas elemzésedre épül. Előbb tölts fel egy videót.'),
        link('#/snow', 'Havas elemzés', 'btn primary'),
      ),
    );
  const plan = dayPlan(last.coach, D.faults, D.lessons.lessons, sport, S.settings.level);
  const today = new Date().toDateString();
  let state = await kvGet('dayplan', null);
  if (!state || state.day !== today || state.basis !== last.id) state = { day: today, basis: last.id, done: {} };
  const doneCount = () => plan.drills.filter(id => state.done[id]).length + (state.done.warmup ? 1 : 0);
  const total = plan.drills.length + 1;
  const bar = h('progress', { max: total, value: doneCount() });
  const finish = h('div', { 'aria-live': 'polite' });
  const refresh = () => {
    bar.value = doneCount();
    clear(finish);
    if (doneCount() >= total)
      finish.append(
        card(
          h('h2', null, 'Megvan a mai adag'),
          h('p', null, 'Most filmeztesd le magad újra ugyanabból a nézetből, és nézd meg, változott-e a mérés.'),
          link('#/snow', 'Újrafilmezés és elemzés', 'btn primary'),
        ),
      );
  };
  const row = (id, title, sub, href) => {
    const box = h('input', {
      type: 'checkbox',
      checked: !!state.done[id],
      onchange: async () => {
        if (box.checked) state.done[id] = Date.now();
        else delete state.done[id];
        await kvSet('dayplan', state);
        refresh();
      },
    });
    return h(
      'li',
      null,
      h(
        'label',
        { class: 'check plan-item' },
        box,
        h('span', null, h('strong', null, title), h('br'), h('span', { class: 'muted small' }, sub)),
      ),
      link(href, 'Megnyitás', 'btn small'),
    );
  };
  refresh();
  return page(
    'Mai terv a hegyen',
    h('p', { class: 'muted' }, `A ${fmtDate(last.date)}-i elemzésed alapján`),
    card(
      h('h2', null, 'Erre figyelj ma'),
      h('p', { class: 'lead' }, last.coach.main_issue.what),
      last.coach.cue ? h('p', { class: 'cue' }, last.coach.cue) : null,
    ),
    card(
      h('h2', null, 'Teendők'),
      bar,
      h(
        'ul',
        { class: 'rows plan' },
        row('warmup', 'Bemelegítés', '5 perc az első csúszás előtt', '#/l/guide_mountain_routine'),
        plan.drills.map(id => {
          const l = D.lesson[id];
          return row(id, l.title, l.terrain || (l.kind === 'drill' ? 'Javító gyakorlat' : 'Lecke'), '#/l/' + id);
        }),
      ),
      note('Egy csúszásra egy gyakorlatot vigyél. Könnyű, belátható pályán gyakorolj.', 'small'),
    ),
    finish,
    link('#/a/' + last.id, 'Az elemzés megnyitása', 'btn'),
  );
}

export async function logView() {
  const items = await itemsAll();
  if (!items.length)
    return page(
      'Napló',
      card(
        h('p', null, 'Még nincs bejegyzésed. Az elemzéseid és a felvett gyakorlataid ide kerülnek.'),
        h(
          'div',
          { class: 'row' },
          link('#/prep', 'Felkészülés', 'btn primary'),
          link('#/snow', 'Havas elemzés', 'btn'),
        ),
      ),
    );
  const rows = h('ul', { class: 'rows log' });
  const draw = list => {
    clear(rows).append(
      ...list.map(it => {
        if (it.kind === 'snow')
          return h(
            'li',
            null,
            h(
              'a',
              { href: '#/a/' + it.id, class: 'log-item' },
              h('strong', null, `${sportName(it.sport)} · ${fmtDate(it.date)}`),
              h('span', { class: 'muted' }, it.coach.main_issue.what),
            ),
          );
        if (it.kind === 'day') {
          const L = D.slope,
            runs = runsOfDay(list, it).length;
          const pick = (arr, i) => (Number.isInteger(i) && arr[i] ? arr[i].toLowerCase() : null);
          const snow = pick(L.snow, it.snow),
            vis = pick(L.visibility, it.vis),
            tired = pick(L.tired, it.tired);
          const facts = [
            snow ? 'Hó: ' + snow : null,
            vis ? 'látás: ' + vis : null,
            tired,
            Number.isInteger(it.runs) ? it.runs + ' lesiklás' : null,
            runs ? runs + ' elemzés' : null,
          ]
            .filter(Boolean)
            .join(' · ');
          return h(
            'li',
            null,
            h(
              'div',
              { class: 'log-item' },
              h('strong', null, `Pályanap · ${fmtDate(it.date)}`),
              facts ? h('span', { class: 'muted' }, facts) : null,
              it.note ? h('span', null, it.note) : null,
            ),
            btn(
              'Törlés',
              async () => {
                await itemDelete(it.id);
                draw(await itemsAll());
              },
              'small danger',
            ),
          );
        }
        if (it.kind === 'workout')
          return h(
            'li',
            null,
            h(
              'div',
              { class: 'log-item' },
              h('strong', null, `Edzés · ${fmtDate(it.date)}`),
              h(
                'span',
                { class: 'muted' },
                `${it.week}. hét, ${it.session + 1}. edzés: ${it.name} · ${it.minutes} perc`,
              ),
            ),
            btn(
              'Törlés',
              async () => {
                await itemDelete(it.id);
                draw(await itemsAll());
              },
              'small danger',
            ),
          );
        const ex = D.ex[it.exercise],
          r = it.result;
        return h(
          'li',
          null,
          h(
            'div',
            { class: 'log-item' },
            h('strong', null, `${ex ? ex.name : it.exercise} · ${fmtDate(it.date)}`),
            h(
              'span',
              { class: 'muted' },
              (r.holdSeconds ? fmtSec(r.holdSeconds) + ' tartás' : r.reps + ' ismétlés') +
                ' · ' +
                r.checks.filter(c => c.band === 'fix').length +
                ' javítandó pont',
            ),
          ),
          btn(
            'Törlés',
            async () => {
              await itemDelete(it.id);
              draw(await itemsAll());
            },
            'small danger',
          ),
        );
      }),
    );
  };
  draw(items);
  return page(
    'Napló',
    progressCard(items),
    h(
      'div',
      { class: 'row' },
      link('#/badges', 'Célok és jelvények', 'btn'),
      link('#/report', 'Összefoglaló az oktatónak', 'btn'),
    ),
    rows,
  );
}
