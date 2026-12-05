/* Összefoglaló az oktatónak. */
import { h, fmtDate, toast } from './dom.js';
import { page, card, btn, link, note, list } from './widgets.js';
import { D, S, sportName, levelName } from './data.js';
import { kvGet, itemsAll } from './store.js';
import { reportData, reportText } from '../core/report.js';
import { TESTS, buildProfile } from '../core/program.js';

/* Összefoglaló az oktatónak: nyomtatható (PDF-be menthető) lap, és sima szöveges megosztás. Minden a telefonon készül. */
export async function reportView() {
  const items = await itemsAll(),
    profile = buildProfile(await kvGet('assessment', {})),
    program = await kvGet('program', null);
  const r = reportData({ items, profile, program, tests: TESTS });
  const set = S.settings,
    F = D.faults;
  const names = {
    sport: sportName(set.sport),
    level: `${set.level}. szint (${levelName(set.sport, set.level)})`,
    ex: Object.fromEntries(Object.values(D.ex).map(e => [e.id, e.name])),
    weak: D.exercises.weakNames,
    metric: F.metricNames,
    band: F.bandNames,
    issue: Object.fromEntries(F.faults.map(f => [f.id, f.what.split(':')[0]])),
  };
  const T = { better: ['Javult', 'good'], worse: ['Romlott', 'warn'], same: ['Változatlan', ''] };
  const share = async () => {
    const text = reportText(r, names);
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Kanyar – összefoglaló', text });
        return;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
    try {
      await navigator.clipboard.writeText(text);
      toast('Vágólapra másolva: beillesztheted üzenetbe.');
      return;
    } catch {
      /* nincs vágólap-engedély */
    }
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const a = h('a', { href: url, download: 'kanyar-osszefoglalo.txt' });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  const empty = !r.testsDone && !r.snowCount && !r.workouts;
  return page(
    'Összefoglaló az oktatónak',
    h('p', { class: 'muted' }, `${names.sport} · ${names.level} · ${fmtDate(Date.now())}`),
    h(
      'div',
      { class: 'row no-print' },
      btn('Nyomtatás vagy PDF', () => window.print(), 'primary'),
      btn('Megosztás szövegként', share),
    ),
    note(
      'A lap csak a telefonodon készül. Te döntöd el, kinek küldöd el; videó és kép nem kerül bele.',
      'small no-print',
    ),
    empty
      ? card(
          h(
            'p',
            null,
            'Még nincs miből összefoglalót készíteni. Végezz el néhány felmérő tesztet, vagy tölts fel egy videót.',
          ),
        )
      : null,
    card(
      h('h2', null, 'Mozgásfelmérés'),
      h('p', null, `${r.testsDone} / ${r.testsTotal} teszt kész.`),
      r.weak.length
        ? h('p', null, 'Fejlesztendő: ', h('strong', null, r.weak.map(w => names.weak[w] || w).join(', ')), '.')
        : r.testsDone
          ? h('p', null, 'Nincs kiemelt gyenge pont.')
          : null,
      r.asym.length
        ? list(
            r.asym.map(
              a =>
                `${names.ex[a.test] || a.test}: a ${a.weaker === 'left' ? 'bal' : 'jobb'} oldal gyengébb (${a.pct}%)`,
            ),
          )
        : null,
      r.progress.length
        ? [
            h('h3', null, 'Fejlődés'),
            h(
              'ul',
              { class: 'rows' },
              r.progress.map(p =>
                h(
                  'li',
                  null,
                  h(
                    'span',
                    null,
                    names.ex[p.test] || p.test,
                    h('span', { class: 'muted small' }, ` · javítandó pont ${p.first.fixes} → ${p.last.fixes}`),
                  ),
                  h('span', { class: 'badge ' + T[p.trend][1] }, T[p.trend][0]),
                ),
              ),
            ),
          ]
        : null,
      r.program ? h('p', null, `Felkészülési program: ${r.program.done} / ${r.program.total} edzés kész.`) : null,
    ),
    r.runs.length
      ? card(
          h('h2', null, 'Havas elemzések'),
          h('p', { class: 'muted' }, `Összesen ${r.snowCount}, itt a legutóbbiak.`),
          r.runs.map(s =>
            h(
              'div',
              { class: 'report-run' },
              h('h3', null, `${fmtDate(s.date)} · ${s.view === 'side' ? 'oldalról' : 'szemből/hátulról'}`),
              h('p', null, h('strong', null, s.issue)),
              s.cue ? h('p', { class: 'small' }, 'Tipp: ' + s.cue) : null,
              s.metrics.length
                ? h(
                    'p',
                    { class: 'small muted' },
                    s.metrics
                      .map(
                        m =>
                          `${names.metric[m.id] || m.id}: ${(names.band[m.id] && names.band[m.id][m.band]) || m.band}`,
                      )
                      .join(' · '),
                  )
                : null,
            ),
          ),
          r.recurring.length
            ? note(
                'Visszatérő fő hiba: ' +
                  r.recurring.map(x => `${names.issue[x.id] || x.id} (${x.n}×)`).join(', ') +
                  '.',
              )
            : null,
        )
      : null,
    r.days ? card(h('h2', null, 'Pályanapok'), h('p', null, `${r.days} pályanap a naplóban.`)) : null,
    note(
      'A mérés egy kamerából, automatikusan készült, és tévedhet. A határértékeket szakember még nem lektorálta.',
      'small',
    ),
    h('div', { class: 'no-print' }, link('#/log', '← Napló', 'btn')),
  );
}
