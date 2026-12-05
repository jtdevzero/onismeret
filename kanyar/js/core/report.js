/* Összefoglaló az oktatónak: a felmérés, a fejlődés és a havas elemzések egy lapon. Tiszta függvények.
   A szöveges változat megosztáshoz készül (sima szöveg, HTML nélkül). */
import { RELIABLE } from './snow.js';
import { testProgress } from './progress.js';

/* o: { items, profile, program, tests, runs: hány elemzés kerüljön bele } → adatlap */
export function reportData({ items = [], profile = null, program = null, tests = [], runs = 3 } = {}) {
  const snow = items.filter(i => i.kind === 'snow').sort((a, b) => b.date - a.date);
  const issues = {};
  for (const s of snow) {
    const id = s.coach && s.coach.main_issue && s.coach.main_issue.id;
    if (id) issues[id] = (issues[id] || 0) + 1;
  }
  const recurring = Object.entries(issues)
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1])
    .map(([id, n]) => ({ id, n }));
  return {
    weak: profile ? profile.weak : [],
    asym: profile ? profile.asym : [],
    tests: profile ? profile.scores : {},
    testsDone: profile ? profile.done : 0,
    testsTotal: profile ? profile.total : tests.length,
    progress: testProgress(items, tests),
    runs: snow.slice(0, runs).map(s => ({
      date: s.date,
      sport: s.sport,
      view: s.view,
      issue: s.coach.main_issue.what,
      issueId: s.coach.main_issue.id || null,
      cue: s.coach.cue || '',
      metrics: Object.entries(s.analysis.metrics || {})
        .filter(([, m]) => m.usable && m.confidence >= RELIABLE && m.band)
        .map(([id, m]) => ({ id, band: m.band })),
    })),
    snowCount: snow.length,
    recurring,
    workouts: items.filter(i => i.kind === 'workout').length,
    days: items.filter(i => i.kind === 'day').length,
    program: program ? { done: Object.keys(program.done || {}).length, total: program.program.weeks.length * 3 } : null,
  };
}

/* names: { sport, level, ex: id→név, weak: id→név, metric: id→név, band: id→{band→név}, issue: id→rövid név } → sima szöveg */
export function reportText(r, names, today = new Date()) {
  const d = ts => new Date(ts).toLocaleDateString('hu-HU');
  const L = [`Kanyar – összefoglaló (${d(today)})`, `${names.sport}, ${names.level}`, ''];
  L.push(`Mozgásfelmérés: ${r.testsDone}/${r.testsTotal} teszt.`);
  if (r.weak.length) L.push('Fejlesztendő: ' + r.weak.map(w => names.weak[w] || w).join(', ') + '.');
  for (const a of r.asym)
    L.push(
      `Bal–jobb különbség (${names.ex[a.test] || a.test}): a ${a.weaker === 'left' ? 'bal' : 'jobb'} oldal gyengébb, ${a.pct}%.`,
    );
  if (r.progress.length) {
    L.push('', 'Fejlődés (első → utolsó mérés):');
    const T = { better: 'javult', worse: 'romlott', same: 'változatlan' };
    for (const p of r.progress)
      L.push(`- ${names.ex[p.test] || p.test}: ${T[p.trend]} (javítandó pont ${p.first.fixes} → ${p.last.fixes})`);
  }
  if (r.program) L.push('', `Felkészülési program: ${r.program.done}/${r.program.total} edzés kész.`);
  if (r.runs.length) {
    L.push('', `Havas elemzések (${r.snowCount} db, a legutóbbiak):`);
    for (const s of r.runs) {
      L.push(`- ${d(s.date)}, ${s.view === 'side' ? 'oldalról' : 'szemből/hátulról'}: ${s.issue}`);
      if (s.metrics.length)
        L.push(
          '  ' +
            s.metrics
              .map(m => `${names.metric[m.id] || m.id}: ${(names.band[m.id] && names.band[m.id][m.band]) || m.band}`)
              .join('; '),
        );
    }
  }
  if (r.recurring.length)
    L.push(
      '',
      'Visszatérő fő hiba: ' + r.recurring.map(x => `${names.issue[x.id] || x.id} (${x.n}×)`).join(', ') + '.',
    );
  if (r.days) L.push('', `Pályanapok a naplóban: ${r.days}.`);
  L.push(
    '',
    'A mérés egy kamerából, automatikusan készült, és tévedhet. A határértékeket szakember még nem lektorálta.',
  );
  return L.join('\n');
}

/* Kalibrációs csomag: az összes havas mérés egy fájlban, videó, kép és személyes beállítás nélkül.
   Ebből lehet a határértékeket valódi felvételekhez igazítani. */
export function calibrationExport(items, now = new Date()) {
  const runs = items
    .filter(i => i.kind === 'snow' && i.analysis)
    .sort((a, b) => a.date - b.date)
    .map(i => ({
      date: new Date(i.date).toISOString(),
      sport: i.sport,
      view: i.view,
      level: i.level ?? null,
      aspect: i.aspect ?? null,
      analysis: i.analysis,
      coach: i.coach
        ? {
            main_issue: (i.coach.main_issue && i.coach.main_issue.id) || null,
            confidence: i.coach.confidence ?? null,
            source: i.coach.source || null,
          }
        : null,
      feedback: i.feedback || null,
      frames: i.frames || [],
    }));
  return { app: 'kanyar', kind: 'calibration', version: 1, exported: now.toISOString(), count: runs.length, runs };
}
