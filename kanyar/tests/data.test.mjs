/* A tartalom és a kód összhangja: minden hivatkozott azonosító létezik, a program és a helyi edző a valódi adatokkal működik. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ANALYZERS, analyzeExercise } from '../js/core/exercise.js';
import {
  TESTS,
  WEAK_ORDER,
  buildProfile,
  buildProgram,
  sessionSteps,
  sessionMinutes,
  nextAdjust,
  adjustSession,
} from '../js/core/program.js';
import { analyzeRun, THRESHOLDS } from '../js/core/snow.js';
import { localSnowCoach, localPrepCoach, validSnowCoach, validPrepCoach, triggeredFaults } from '../js/core/coach.js';
import { weekStart, weeklyActivity, weekStreak, metricTrails, dayPlan } from '../js/core/progress.js';
import { buildIcs, scheduleDates, fold, icsText } from '../js/core/calendar.js';
import { series, wave } from './synth.mjs';

const load = n => JSON.parse(readFileSync(new URL('../data/' + n, import.meta.url), 'utf8'));
const EX = load('exercises.json'),
  LES = load('lessons.json'),
  FA = load('faults.json');
const ex = Object.fromEntries(EX.exercises.map(e => [e.id, e])),
  lesson = Object.fromEntries(LES.lessons.map(l => [l.id, l]));
const squatFlex = t => 55 - 50 * Math.cos((2 * Math.PI * t) / 3);

test('gyakorlatok: egyedi azonosítók, kötelező mezők, https videólinkek, létező könnyítés és nehezítés', () => {
  assert.equal(new Set(EX.exercises.map(e => e.id)).size, EX.exercises.length);
  for (const e of EX.exercises) {
    assert.ok(e.name && e.how && e.onSnow && e.query, e.id);
    assert.equal(e.points.length, 3, e.id);
    assert.ok(EX.typeNames[e.type], e.id);
    assert.ok(e.dose.reps > 0 || e.dose.seconds > 0, e.id);
    for (const v of e.videos) {
      assert.ok(v.title, e.id);
      assert.match(v.url, /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/, e.id);
    }
    for (const k of ['easier', 'harder']) if (e[k]) assert.ok(ex[e[k]], `${e.id}.${k}`);
  }
  for (const list of Object.values(EX.workouts))
    for (const v of list) assert.match(v.url, /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);
  for (const w of WEAK_ORDER) assert.ok(EX.weakNames[w], w);
});

test('minden elemezhető gyakorlathoz van kameratanács és szöveg az összes ellenőrzött ponthoz', () => {
  const produced = {
    squat: ['depth', 'knees_out', 'chest_up', 'tempo'],
    deep_squat: ['depth', 'knees_out', 'chest_up', 'tempo'],
    sl_squat: ['depth', 'knee_line', 'pelvis_level'],
    reverse_lunge: ['depth', 'chest_up', 'tempo'],
    lateral_lunge: ['depth', 'other_leg_straight', 'chest_up'],
    glute_bridge: ['hips_high', 'tempo'],
    lateral_hops: ['rhythm', 'soft_landing'],
    wall_sit: ['knee_angle', 'steady'],
    plank: ['straight_line', 'steady'],
    side_plank: ['straight_line', 'steady'],
    sl_stand: ['still', 'hold_time'],
    trunk_rotation: ['range'],
    ankle_wall: ['ankle_range'],
    drop_landing: ['knees_out', 'soft_landing', 'even_landing'],
  };
  assert.deepEqual(Object.keys(produced).sort(), Object.keys(ANALYZERS).sort());
  for (const [id, checks] of Object.entries(produced)) {
    assert.ok(ex[id], id);
    assert.ok(ex[id].camera, id + ': kameratanács');
    for (const c of checks)
      for (const k of ['good', 'fix', 'cue']) assert.ok(ex[id].checkpoints[c][k], `${id}.${c}.${k}`);
  }
  for (const t of TESTS) assert.ok(ANALYZERS[t] && ex[t], t);
});

test('leckék: egyedi azonosítók, mindkét sportág mind az öt szintjén van lecke', () => {
  assert.equal(new Set(LES.lessons.map(l => l.id)).size, LES.lessons.length);
  for (const l of LES.lessons) {
    assert.ok(l.title && l.body.length, l.id);
    assert.ok(['lesson', 'drill', 'guide'].includes(l.kind), l.id);
  }
  for (const sport of ['ski', 'snowboard']) {
    assert.equal(LES.levels[sport].length, 5);
    for (const lv of [1, 2, 3, 4, 5])
      assert.ok(
        LES.lessons.filter(l => l.sport === sport && l.level === lv && l.kind === 'lesson').length >= 4,
        `${sport} ${lv}. szint`,
      );
    for (const l of LES.lessons.filter(x => x.kind !== 'guide')) {
      assert.ok(l.steps.length >= 3 && l.check.length >= 2, l.id);
    }
  }
  for (const id of ['guide_filming', 'guide_fis', 'guide_limits', 'guide_mountain_routine']) assert.ok(lesson[id], id);
});

test('hibakatalógus: létező mutatók, sávok, gyakorlatok és otthoni gyakorlatok; minden mutatónak van neve', () => {
  assert.equal(new Set(FA.faults.map(f => f.id)).size, FA.faults.length);
  for (const f of FA.faults) {
    assert.ok(f.summary && f.what && f.why && f.cue && f.when.length && f.drills.length, f.id);
    for (const c of f.when) {
      assert.ok(THRESHOLDS[c.metric], `${f.id}: ${c.metric}`);
      assert.ok(THRESHOLDS[c.metric][c.band] != null, `${f.id}: ${c.metric}.${c.band}`);
    }
    for (const d of f.drills) {
      assert.ok(lesson[d] && lesson[d].kind === 'drill', `${f.id}: ${d}`);
      assert.ok(f.sports.includes(lesson[d].sport), `${f.id}: ${d} sportága`);
    }
    for (const hm of f.home) {
      assert.ok(ex[hm.exercise], `${f.id}: ${hm.exercise}`);
      assert.ok(WEAK_ORDER.includes(hm.weak), `${f.id}: ${hm.weak}`);
    }
  }
  for (const m of Object.keys(THRESHOLDS)) {
    assert.ok(FA.metricNames[m], m);
    assert.ok(FA.bandNames[m].ok, m);
    for (const b of Object.keys(THRESHOLDS[m])) assert.ok(FA.bandNames[m][b], `${m}.${b}`);
  }
  for (const s of FA.strengths) assert.ok(THRESHOLDS[s.metric] && s.text, s.metric);
});

test('program: 6 hét × 3 edzés, csak létező gyakorlatokkal; térdgond, fájdalom vagy felmérés hiánya esetén nincs ugrás', () => {
  const jumps = p =>
    p.weeks
      .flatMap(w => w.sessions.flatMap(s => s.blocks.map(b => b.exercise)))
      .filter(id => ['lateral_hops', 'squat_jump'].includes(id));
  for (const sport of ['ski', 'snowboard']) {
    const p = buildProgram({ weak: [], done: 7 }, sport, ex);
    assert.equal(p.weeks.length, 6);
    for (const w of p.weeks) {
      assert.equal(w.sessions.length, 3);
      for (const s of w.sessions) {
        assert.equal(s.blocks[0].exercise, 'warmup_routine');
        assert.equal(new Set(s.blocks.map(b => b.exercise)).size, s.blocks.length, 'nincs ismétlődő gyakorlat');
        assert.ok(s.blocks.length >= 6 && s.blocks.length <= 9);
        for (const b of s.blocks) {
          assert.ok(ex[b.exercise]);
          assert.ok(b.reps > 0 || b.seconds > 0);
        }
      }
    }
    assert.ok(jumps(p).length > 0);
    assert.ok(p.weeks[5].sessions[0].blocks[1].reps > p.weeks[0].sessions[0].blocks[1].reps, 'a terhelés nő');
    assert.ok(p.weeks[2].sessions[0].blocks[1].sets > p.weeks[0].sessions[0].blocks[1].sets);
  }
  assert.equal(jumps(buildProgram({ weak: ['knee_control'], done: 7 }, 'ski', ex)).length, 0);
  assert.equal(jumps(buildProgram({ weak: [], done: 7 }, 'ski', ex, { pain: true })).length, 0);
  assert.equal(jumps(buildProgram(null, 'ski', ex)).length, 0);
  assert.deepEqual(
    buildProgram({ weak: ['power'], done: 7 }, 'ski', ex),
    buildProgram({ weak: ['power'], done: 7 }, 'ski', ex),
    'determinisztikus',
  );
  assert.ok(buildProgram({ weak: ['ankle_mobility'], done: 3 }, 'ski', ex).focus.includes('ankle_wall'));
});

test('profil: a beeső térdű guggolásból térdkontroll-gyengeség lesz, a jó guggolásból nem', () => {
  const run = kneeW =>
    analyzeExercise(
      series(15.5, t => ({ flex: squatFlex(t), stance: 0.2, kneeW: kneeW(t) })),
      { aspect: 1, exercise: 'deep_squat' },
    );
  const bad = buildProfile({ deep_squat: run(t => 0.24 - 0.12 * (squatFlex(t) / 105)) });
  assert.ok(bad.weak.includes('knee_control'));
  assert.equal(bad.scores.deep_squat, 'weak');
  assert.equal(bad.done, 1);
  const good = buildProfile({ deep_squat: run(() => 0.24) });
  assert.deepEqual(good.weak, []);
  assert.equal(buildProfile({}).done, 0);
  assert.equal(buildProfile({ deep_squat: { ok: false } }).done, 0);
});

test('helyi edző a hóra: hátraülésnél azt nevezi meg, érvényes formában; ismétlődő hibánál másik gyakorlatot ad', () => {
  const a = analyzeRun(
    series(10, () => ({ view: 'side', shin: 5, thigh: 60, torso: 30 })),
    { aspect: 1, sport: 'ski', view: 'side' },
  );
  const ids = {
    faults: FA.faults.map(f => f.id),
    drills: LES.lessons.filter(l => l.kind === 'drill').map(l => l.id),
    homeDrills: EX.exercises.map(e => e.id),
  };
  const c = localSnowCoach(a, { level: 2, catalog: FA, profile: { weak: ['ankle_mobility'] }, history: null });
  assert.equal(c.main_issue.id, 'backseat');
  assert.equal(c.drill_id, 'drill_shin_pressure');
  assert.equal(c.home_drill_id, 'ankle_wall', 'a gyenge bokához otthoni gyakorlat jár');
  assert.ok(validSnowCoach(c, ids));
  assert.equal(localSnowCoach(a, { level: 2, catalog: FA, profile: null, history: null }).home_drill_id, null);
  const again = localSnowCoach(a, {
    level: 2,
    catalog: FA,
    profile: null,
    history: { faultId: 'backseat', drillId: 'drill_shin_pressure' },
  });
  assert.equal(again.drill_id, 'drill_hands_forward');
  assert.ok(again.progress);
  assert.equal(triggeredFaults(a, FA, 2)[0].id, 'backseat', 'több hiba közül az alapvetőbb az első');
});

test('helyi edző a hóra: a befelé dőlés 1. szinten még nem hiba; bizonytalan felvételnél nem találgat', () => {
  const bank = analyzeRun(
    series(15, t => ({ legTilt: 15 * wave(t, 3), torsoTilt: 15 * wave(t, 3) })),
    { aspect: 1, sport: 'ski', view: 'front' },
  );
  assert.equal(localSnowCoach(bank, { level: 3, catalog: FA }).main_issue.id, 'banking');
  assert.notEqual(localSnowCoach(bank, { level: 1, catalog: FA }).main_issue.id, 'banking');
  const far = analyzeRun(
    series(15, t => ({ legTilt: 15 * wave(t, 3), scale: 0.15, footY: 0.6 }), { noise: 0 }),
    { aspect: 1, sport: 'ski', view: 'front' },
  );
  const c = localSnowCoach(far, { level: 3, catalog: FA });
  assert.equal(c.main_issue.id, null);
  assert.equal(c.confidence, 'low');
  assert.ok(c.reshoot_tip);
  assert.equal(c.drill_id, null);
});

test('helyi edző otthonra: érvényes forma; fájdalomnál nem nehezít; két hibánál könnyít', () => {
  const T = {
    count_hold: '{n}',
    count_reps: '{n}',
    sum_fix: 'f',
    sum_ok: 'o',
    pain_summary: 'p',
    good_fallback: 'g',
    nofix_what: 'n',
    nofix_cue: 'c',
    asym: '{side} {pct}',
    left: 'bal',
    right: 'jobb',
    reshoot: 'r',
  };
  const good = analyzeExercise(
    series(15.5, t => ({ flex: squatFlex(t), stance: 0.2, kneeW: 0.24 })),
    { aspect: 1, exercise: 'squat' },
  );
  const c = localPrepCoach(good, ex.squat, { texts: T });
  assert.equal(c.next, 'harder');
  assert.equal(c.option_id, 'sl_squat');
  assert.ok(validPrepCoach(c, ['sl_squat']));
  assert.equal(
    localPrepCoach(good, ex.squat, { texts: T, health: { pain: true } }).next,
    'keep',
    'fájdalomnál nincs nehezítés (a guggolásnak nincs könnyebb változata)',
  );
  assert.equal(localPrepCoach(good, ex.sl_squat, { texts: T, health: { pain: true } }).option_id, 'squat');
});

test('érvényesítő: hiányzó mező, ismeretlen azonosító, túl hosszú szöveg és rossz típus elbukik', () => {
  const ids = { faults: ['backseat'], drills: ['d1'], homeDrills: ['h1'] };
  const ok = {
    summary: 's',
    strength: 's',
    main_issue: { id: 'backseat', what: 'w', why: 'y', evidence: ['foreAft'] },
    drill_id: 'd1',
    home_drill_id: null,
    cue: null,
    progress: null,
    confidence: 'high',
    reshoot_tip: null,
  };
  assert.ok(validSnowCoach(ok, ids));
  for (const bad of [
    null,
    [],
    'x',
    { ...ok, drill_id: 'zzz' },
    { ...ok, home_drill_id: 'zzz' },
    { ...ok, confidence: 'biztos' },
    { ...ok, summary: 'x'.repeat(401) },
    { ...ok, summary: { toString: () => 'x' } },
    { ...ok, main_issue: { ...ok.main_issue, id: 'zzz' } },
    { ...ok, main_issue: { ...ok.main_issue, evidence: 'foreAft' } },
    { ...ok, main_issue: null },
  ])
    assert.equal(validSnowCoach(bad, ids), false);
  const p = {
    summary: 's',
    good: 'g',
    fix: { what: 'w', cue: 'c', evidence: [] },
    on_snow: 'o',
    next: 'keep',
    option_id: null,
    asymmetry: null,
    confidence: 'low',
    reshoot_tip: null,
  };
  assert.ok(validPrepCoach(p, []));
  for (const bad of [
    { ...p, next: 'jump' },
    { ...p, option_id: 'x' },
    { ...p, fix: null },
    { ...p, good: '' },
  ])
    assert.equal(validPrepCoach(bad, []), false);
});

test('build: az index.html és az sw.js friss, a gyorsítótár-lista minden fájlja létezik, a CSP szigorú', async () => {
  const { execFileSync } = await import('node:child_process');
  const { existsSync } = await import('node:fs');
  const root = new URL('../', import.meta.url);
  const read = n => readFileSync(new URL(n, root), 'utf8');
  const before = [read('index.html'), read('sw.js')];
  execFileSync('python3', [new URL('build.py', root).pathname]);
  assert.deepEqual([read('index.html'), read('sw.js')], before, 'futtasd: python3 kanyar/build.py');
  const list = JSON.parse(/const PRECACHE = (\[[\s\S]*?\]);/.exec(before[1])[1]);
  for (const f of list) if (f !== './') assert.ok(existsSync(new URL(f, root)), f);
  assert.ok(list.includes('js/ui/app.js') && list.includes('data/faults.json'));
  assert.ok(!list.some(f => f.includes('vendor/')), 'a 16 MB-os pózbecslő nem a telepítéskor töltődik');
  const csp = /Content-Security-Policy" content="([^"]+)"/.exec(before[0])[1];
  /* a kimenő kapcsolatok engedélylistája pontosan ennyi: a saját AI-szerver és az időjárás két gépneve */
  assert.equal(
    /connect-src ([^;]+);/.exec(csp)[1],
    "'self' https://*.workers.dev https://api.open-meteo.com https://geocoding-api.open-meteo.com",
  );
  assert.match(csp, /script-src 'self' 'wasm-unsafe-eval';/);
  assert.match(csp, /style-src 'self';/);
  assert.doesNotMatch(csp, /unsafe-inline|(?<!wasm-)unsafe-eval|\*(?!\.workers\.dev)/);
  assert.doesNotMatch(
    before[0],
    /<script(?![^>]*\bsrc=)|\son\w+=|style="/,
    'nincs beágyazott szkript, eseménykezelő vagy stílus',
  );
});

test('vezetett edzés: a lépések a program szerint következnek, oldalanként és körönként, pihenővel', () => {
  const p = buildProgram({ weak: [], done: 7 }, 'ski', ex);
  for (const w of p.weeks)
    for (const s of w.sessions) {
      const steps = sessionSteps(s, ex);
      const work = steps.filter(x => x.type === 'work');
      assert.equal(steps[0].exercise, 'warmup_routine');
      assert.notEqual(steps[steps.length - 1].type, 'rest', 'az edzés nem pihenővel ér véget');
      assert.ok(
        steps.every((x, i) => x.type !== 'rest' || steps[i - 1].type === 'work'),
        'nincs két pihenő egymás után',
      );
      for (const b of s.blocks) {
        const mine = work.filter(x => x.exercise === b.exercise);
        assert.equal(mine.length, b.sets * (b.seconds && b.perSide ? 2 : 1), b.exercise);
        assert.ok(mine.every(x => (b.seconds ? x.seconds === b.seconds : x.reps === b.reps)));
      }
      const min = sessionMinutes(steps);
      assert.ok(min >= 12 && min <= 45, `az edzés hossza ésszerű: ${min} perc`);
    }
  /* időre menő, oldalankénti gyakorlat: bal, majd jobb; nyújtás után nincs pihenő */
  const steps = sessionSteps(
    {
      blocks: [
        { exercise: 'side_plank', sets: 2, seconds: 20, perSide: true },
        { exercise: 'stretch_calf', sets: 1, seconds: 30, perSide: true },
      ],
    },
    ex,
    15,
  );
  assert.deepEqual(
    steps.map(x => (x.type === 'rest' ? 'rest' + x.seconds : x.exercise + ':' + x.side)),
    [
      'side_plank:left',
      'side_plank:right',
      'rest15',
      'side_plank:left',
      'side_plank:right',
      'rest15',
      'stretch_calf:left',
      'stretch_calf:right',
    ],
  );
  assert.throws(() => sessionSteps({ blocks: [{ exercise: 'nincs', sets: 1, reps: 5 }] }, ex));
});

test('filmező mód: a telefon dőlése álló és fekvő tartásban is helyesen számolódik', async () => {
  globalThis.document = globalThis.document || {};
  const src = readFileSync(new URL('../js/ui/recorder.js', import.meta.url), 'utf8');
  /* a rollFrom tiszta függvény; a modul többi része DOM-ot igényel, ezért kiemelve próbáljuk ki */
  const body = /export function rollFrom\(beta, gamma, angle\) \{([\s\S]*?)\n\}/.exec(src)[1];
  const rollFrom = new Function('beta', 'gamma', 'angle', body);
  assert.equal(rollFrom(80, 0, 0), 0, 'álló, egyenes');
  assert.equal(rollFrom(80, 7, 0), 7, 'álló, jobbra dől');
  assert.equal(rollFrom(5, 80, 90), -5, 'fekvő, dől');
  assert.equal(rollFrom(-4, 80, 270), -4);
  assert.equal(rollFrom(0, -6, 180), 6);
  assert.equal(rollFrom(null, 3, 0), null);
  assert.equal(rollFrom(0, 170, 0), 90, 'korlátozva');
});

test('haladás: heti bontás, sorozat és a mutatók alakulása', () => {
  const now = new Date(2026, 10, 18, 12).getTime(); /* szerda */
  const day = 24 * 3600 * 1000;
  assert.equal(new Date(weekStart(now)).getDay(), 1, 'a hét hétfővel kezdődik');
  const items = [
    { kind: 'workout', date: now },
    { kind: 'exercise', date: now - day },
    { kind: 'snow', date: now - 8 * day },
    { kind: 'workout', date: now - 15 * day },
    { kind: 'workout', date: now - 40 * day },
    { kind: 'egyéb', date: now },
  ];
  const w = weeklyActivity(items, now);
  assert.equal(w.length, 8);
  assert.deepEqual(
    w.slice(-3).map(x => x.total),
    [1, 1, 2],
  );
  assert.deepEqual([w[7].workouts, w[7].exercises, w[7].snow], [1, 1, 0]);
  assert.equal(weekStreak(items, now), 3);
  assert.equal(
    weekStreak([{ kind: 'workout', date: now - 7 * day }], now),
    1,
    'az üres folyó hét nem töri meg a sorozatot',
  );
  assert.equal(weekStreak([], now), 0);
  const run = (date, band, conf = 0.9) => ({
    kind: 'snow',
    sport: 'ski',
    date,
    analysis: {
      ok: true,
      metrics: {
        foreAft: { usable: true, confidence: conf, band },
        hands: { usable: false, confidence: 0, band: null },
      },
    },
  });
  const t = metricTrails(
    [
      run(3, 'ok'),
      run(1, 'low'),
      run(2, 'low'),
      run(4, 'low', 0.3),
      { kind: 'snow', sport: 'snowboard', date: 5, analysis: run(5, 'low').analysis },
    ],
    'ski',
  );
  assert.equal(t.length, 1);
  assert.deepEqual(
    t[0].points.map(p => p.band),
    ['low', 'low', 'ok'],
    'időrendben, a bizonytalan és a más sportágú mérés nélkül',
  );
  assert.equal(t[0].trend, 'better');
  assert.deepEqual(metricTrails([run(1, 'low')], 'ski'), [], 'egy mérésből nincs alakulás');
});

test('napi terv: az edző gyakorlata az első, a hiba többi gyakorlata követi, a szint leckéi töltik fel; legfeljebb három', () => {
  const coach = { main_issue: { id: 'backseat' }, drill_id: 'drill_hands_forward' };
  const p = dayPlan(coach, FA, LES.lessons, 'ski', 2);
  assert.equal(p.faultId, 'backseat');
  assert.deepEqual(p.drills.slice(0, 2), ['drill_hands_forward', 'drill_shin_pressure']);
  assert.equal(p.drills.length, 3);
  assert.ok(lesson[p.drills[2]].level === 2 && lesson[p.drills[2]].sport === 'ski');
  /* nincs megnevezett hiba: a szint leckéiből áll össze */
  const none = dayPlan({ main_issue: { id: null }, drill_id: null }, FA, LES.lessons, 'snowboard', 1);
  assert.equal(none.faultId, null);
  assert.equal(none.drills.length, 3);
  assert.ok(none.drills.every(id => lesson[id].sport === 'snowboard' && lesson[id].level === 1));
  /* ismeretlen azonosító nem kerül a tervbe */
  assert.ok(
    !dayPlan({ main_issue: { id: 'backseat' }, drill_id: 'nincs_ilyen' }, FA, LES.lessons, 'ski', 2).drills.includes(
      'nincs_ilyen',
    ),
  );
  for (const f of FA.faults)
    for (const lv of [1, 3, 5])
      assert.equal(
        dayPlan({ main_issue: { id: f.id }, drill_id: f.drills[0] }, FA, LES.lessons, f.sports[0], lv).drills.length,
        3,
        f.id,
      );
});

test('naptárfájl: 18 edzés a választott napokon, emlékeztetővel, szabályos iCalendar formában', () => {
  const p = buildProgram({ weak: [], done: 7 }, 'ski', ex);
  const start = new Date(2026, 10, 18); /* szerda */
  const dates = scheduleDates(6, start, [5, 1, 3]);
  assert.equal(dates.length, 18);
  assert.ok(
    dates.every((d, i) => i === 0 || d.date > dates[i - 1].date),
    'időrendben',
  );
  assert.ok(
    dates.every(d => d.date >= new Date(2026, 10, 18)),
    'nincs edzés a kezdőnap előtt',
  );
  assert.ok(
    dates.every(d => [1, 3, 5].includes(d.date.getDay())),
    'csak a választott napokon',
  );
  assert.equal(dates[0].date.getDate(), 18, 'az első edzés a kezdőnap (szerda)');
  assert.throws(() => scheduleDates(6, start, [1, 1, 3]));
  const ics = buildIcs(p, {
    start,
    weekdays: [1, 3, 5],
    time: '07:30',
    minutes: 30,
    now: new Date(Date.UTC(2026, 10, 17, 8)),
    title: (w, i) => `Kanyar: ${w}. hét, ${i + 1}. edzés`,
    body: (w, i) => 'Guggolás: 12 ism.; Plank, 30 mp\nnyújtás',
    url: 'https://example.com/kanyar/#/program',
  });
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /END:VCALENDAR\r\n$/);
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 18);
  assert.equal((ics.match(/TRIGGER:-PT15M/g) || []).length, 18);
  assert.match(ics, /DTSTART:20261118T073000\r\nDTEND:20261118T080000/);
  assert.match(ics, /DTSTAMP:20261117T080000Z/);
  assert.match(ics, /DESCRIPTION:Guggolás: 12 ism\.\\; Plank\\, 30 mp\\nnyújtás/, 'a különleges karakterek védve');
  assert.equal(new Set(ics.match(/^UID:.*$/gm)).size, 18, 'egyedi azonosítók');
  for (const line of ics.split('\r\n'))
    assert.ok(new TextEncoder().encode(line).length <= 75, 'legfeljebb 75 bájtos sorok: ' + line);
  assert.equal(fold('a'.repeat(80)), 'a'.repeat(75) + '\r\n ' + 'a'.repeat(5));
  assert.equal(icsText('a,b;c\\d\ne'), 'a\\,b\\;c\\\\d\\ne');
});

test('magától igazodó adag: könnyű emel, nehéz csökkent, fájdalomnál nincs emelés, korlátok között', () => {
  let a = nextAdjust({}, { squat: 'easy', plank: 'hard', glute_bridge: 'ok' });
  assert.deepEqual(a, { squat: 1, plank: -1 });
  a = nextAdjust(a, { squat: 'easy', plank: 'easy' });
  assert.deepEqual(a, { squat: 2 }, 'a nullára visszaálló lépcső eltűnik');
  for (let k = 0; k < 5; k++) a = nextAdjust(a, { squat: 'easy' });
  assert.equal(a.squat, 3, 'legfeljebb +3');
  assert.equal(nextAdjust({ squat: 1 }, { squat: 'easy' }, true).squat, 1, 'fájdalomnál nem emel');
  assert.equal(nextAdjust({ squat: 1 }, { squat: 'hard' }, true).squat, undefined, 'fájdalomnál csökkenteni lehet');
  assert.equal(nextAdjust({}, { squat: 'bogus' }).squat, undefined);
  const s = {
    key: 'strength',
    blocks: [
      { exercise: 'squat', sets: 3, reps: 12 },
      { exercise: 'plank', sets: 3, seconds: 30 },
      { exercise: 'sl_stand', sets: 2, seconds: 30 },
    ],
  };
  const adj = adjustSession(s, { squat: 2, plank: -2 });
  assert.equal(adj.blocks[0].reps, 14);
  assert.equal(adj.blocks[0].adjusted, 2);
  assert.equal(adj.blocks[1].seconds, 25);
  assert.deepEqual(adj.blocks[2], s.blocks[2], 'a nem igazított blokk változatlan');
  assert.equal(s.blocks[0].reps, 12, 'az eredeti program nem módosul');
  assert.deepEqual(adjustSession(s, undefined), s);
});

test('pályanap: a napló mezői ellenőrizve, a nap elemzései dátum szerint', async () => {
  const { cleanDay, runsOfDay, sameDay } = await import('../js/core/progress.js');
  const lists = JSON.parse(readFileSync(new URL('../data/slope.json', import.meta.url)));
  assert.deepEqual(cleanDay({ snow: 2, vis: 0, tired: 4, runs: 12, note: '  jó nap  ' }, lists), {
    snow: 2,
    vis: 0,
    tired: 4,
    runs: 12,
    note: 'jó nap',
  });
  assert.deepEqual(cleanDay({ snow: 9, vis: -1, tired: '2', runs: 1000, note: 5 }, lists), {
    snow: null,
    vis: null,
    tired: null,
    runs: null,
    note: '',
  });
  assert.equal(cleanDay({ note: 'x'.repeat(500) }, lists).note.length, 300);
  assert.equal(cleanDay(null, lists), null);
  for (const sport of ['ski', 'snowboard']) {
    const w = lists.warmup[sport];
    assert.ok(w.length >= 5 && w.every(s => s.name && s.cue && s.seconds >= 20 && s.seconds <= 60), sport);
  }
  const day = new Date(2026, 11, 20, 9).getTime();
  const items = [
    { kind: 'snow', date: day + 3600e3 },
    { kind: 'snow', date: day - 24 * 3600e3 },
    { kind: 'exercise', date: day },
  ];
  assert.equal(runsOfDay(items, { date: day }).length, 1);
  assert.ok(sameDay(day, day + 3600e3) && !sameDay(day, day + 24 * 3600e3));
});

test('biztonság: tíz szabály, a kvíz válaszai érvényesek', () => {
  const s = JSON.parse(readFileSync(new URL('../data/safety.json', import.meta.url)));
  assert.equal(s.rules.length, 10);
  assert.ok(s.rules.every(r => r.title && r.text));
  assert.ok(s.quiz.length >= 5);
  for (const q of s.quiz)
    assert.ok(
      q.q &&
        q.why &&
        q.options.length >= 2 &&
        Number.isInteger(q.answer) &&
        q.answer >= 0 &&
        q.answer < q.options.length,
      q.q,
    );
  assert.ok(s.offpiste.length && s.gear.length);
});

test('snowboard beállítás: szélesség a magassággal nő, stílusonként más szög, hibás bemenetre hiba', async () => {
  const { stanceAdvice, fmtAngle, STYLES } = await import('../js/core/stance.js');
  const a = stanceAdvice({ height: 175, style: 'allmountain' });
  assert.equal(a.width, 52);
  assert.deepEqual([a.min, a.max, a.front, a.back], [50, 54, 15, -6]);
  assert.equal(a.wide, null, 'cipőméret nélkül nincs vélemény');
  assert.ok(
    stanceAdvice({ height: 190, style: 'beginner' }).width > stanceAdvice({ height: 160, style: 'beginner' }).width,
  );
  assert.equal(stanceAdvice({ height: 180, boot: 46, style: 'carving' }).wide, true);
  assert.equal(stanceAdvice({ height: 180, boot: 42, style: 'carving' }).wide, false);
  assert.equal(stanceAdvice({ height: 80, style: 'beginner' }).error, 'height');
  assert.equal(stanceAdvice({ height: 'abc', style: 'beginner' }).error, 'height');
  assert.equal(stanceAdvice({ height: 175, style: 'nincs' }).error, 'style');
  assert.ok(Object.values(STYLES).every(s => s.front >= s.back));
  assert.deepEqual([fmtAngle(15), fmtAngle(-6), fmtAngle(0)], ['+15°', '−6°', '0°']);
});

test('előtte–utána: első és utolsó mérés tesztenként, kevesebb javítandó pont = javult', async () => {
  const { testProgress } = await import('../js/core/progress.js');
  const r = (fix, extra = {}) => ({
    ok: true,
    checks: [
      { id: 'depth', band: 'ok' },
      { id: 'knees_out', band: fix ? 'fix' : 'ok' },
    ],
    ...extra,
  });
  const items = [
    { kind: 'exercise', exercise: 'deep_squat', date: 1000, result: r(true) },
    { kind: 'exercise', exercise: 'deep_squat', date: 3000, result: r(false) },
    { kind: 'exercise', exercise: 'deep_squat', date: 2000, result: { ok: false, checks: [] } },
    { kind: 'exercise', exercise: 'wall_sit', date: 1000, result: { ok: true, checks: [], holdSeconds: 30 } },
    { kind: 'exercise', exercise: 'wall_sit', date: 2000, result: { ok: true, checks: [], holdSeconds: 45 } },
    { kind: 'exercise', exercise: 'sl_stand', date: 1000, result: { ok: true, checks: [] } },
  ];
  const tp = testProgress(items, ['deep_squat', 'wall_sit', 'sl_stand']);
  assert.equal(tp.length, 2, 'egy mérésnél nincs összevetés');
  assert.deepEqual(tp[0].changed, [{ id: 'knees_out', from: 'fix', to: 'ok' }]);
  assert.equal(tp[0].trend, 'better');
  assert.equal(tp[0].count, 2, 'a sikertelen mérés nem számít');
  assert.equal(tp[1].trend, 'better', 'hosszabb tartás döntetlennél javulás');
  const worse = testProgress(
    [
      { kind: 'exercise', exercise: 'squat', date: 1, result: r(false) },
      { kind: 'exercise', exercise: 'squat', date: 2, result: r(true) },
    ],
    ['squat'],
  );
  assert.equal(worse[0].trend, 'worse');
});

test('videó-összevetés: kanyarkezdetre igazított közös óra, vonal dőlésszöge', async () => {
  const { syncPlan, firstTurnStart, lineAngle } = await import('../js/core/compare.js');
  assert.equal(firstTurnStart({ turns: [{ t0: 2.5 }, { t0: 4 }] }), 2.5);
  assert.equal(firstTurnStart({ turns: [] }), 0);
  const p = syncPlan([10, 8], [3, 1]);
  assert.equal(p.M, 3);
  assert.equal(p.clipTime(0, 3), 3, 't = M-nél az első a kanyar elején');
  assert.equal(p.clipTime(1, 3), 1, 't = M-nél a második is a kanyar elején');
  assert.equal(p.clipTime(1, 0), 0, 'a negatív saját idő nullára vágva');
  assert.equal(p.total, 10, 'a hosszabbik végéig tart');
  assert.equal(p.clipTime(1, 100), 8, 'a vége után az utolsó képkockán áll');
  const flat = syncPlan([5, 7], [0, 0]);
  assert.equal(flat.total, 7);
  assert.equal(lineAngle({ x: 0, y: 0 }, { x: 0, y: 10 }), 0);
  assert.equal(lineAngle({ x: 0, y: 0 }, { x: 10, y: 0 }), 90);
  assert.equal(lineAngle({ x: 0, y: 10 }, { x: 10, y: 0 }), 45);
  assert.equal(lineAngle({ x: 1, y: 1 }, { x: 1, y: 1 }), null);
});

test('összefoglaló az oktatónak: adatlap és sima szöveg, visszatérő hiba', async () => {
  const { reportData, reportText } = await import('../js/core/report.js');
  const snow = (date, id) => ({
    kind: 'snow',
    date,
    sport: 'ski',
    view: 'side',
    coach: { main_issue: { id, what: 'Hátraülsz: a csípőd a sarkad mögött van.' }, cue: 'Előre!' },
    analysis: {
      metrics: {
        foreAft: { usable: true, confidence: 0.9, band: 'low' },
        kneeFlex: { usable: true, confidence: 0.2, band: 'ok' },
      },
    },
  });
  const items = [
    snow(1, 'backseat'),
    snow(3, 'backseat'),
    snow(2, 'stiff'),
    { kind: 'workout', date: 1 },
    { kind: 'day', date: 1 },
  ];
  const profile = {
    weak: ['knee_control'],
    asym: [{ test: 'sl_squat', weaker: 'left', pct: 22 }],
    scores: {},
    done: 3,
    total: 8,
  };
  const program = { done: { '1-0': 1, '1-1': 2 }, program: { weeks: [{}, {}, {}, {}, {}, {}] } };
  const r = reportData({ items, profile, program, tests: ['deep_squat'], runs: 2 });
  assert.equal(r.runs.length, 2);
  assert.equal(r.runs[0].date, 3, 'a legújabb elöl');
  assert.deepEqual(r.runs[0].metrics, [{ id: 'foreAft', band: 'low' }], 'csak a megbízható mutató');
  assert.deepEqual(r.recurring, [{ id: 'backseat', n: 2 }]);
  assert.deepEqual(r.program, { done: 2, total: 18 });
  assert.equal(r.workouts, 1);
  assert.equal(r.days, 1);
  const txt = reportText(
    r,
    {
      sport: 'Sí',
      level: '2. szint',
      ex: { sl_squat: 'Egylábas guggolás' },
      weak: { knee_control: 'térdkontroll' },
      metric: { foreAft: 'Súlypont' },
      band: { foreAft: { low: 'hátul' } },
      issue: { backseat: 'Hátraülsz' },
    },
    new Date(2026, 11, 1),
  );
  for (const want of [
    'Fejlesztendő: térdkontroll.',
    'a bal oldal gyengébb, 22%',
    '2/18 edzés',
    'Súlypont: hátul',
    'Visszatérő fő hiba: Hátraülsz (2×)',
    'Pályanapok a naplóban: 1',
  ])
    assert.ok(txt.includes(want), want);
  assert.ok(!/[<>]/.test(txt), 'sima szöveg');
  const none = reportData({});
  assert.equal(none.runs.length, 0);
  assert.equal(none.program, null);
});

test('jelvények és heti cél: a naplóból számolva, határon belül', async () => {
  const { badges, weeklyGoal, newlyEarned } = await import('../js/core/badges.js');
  const none = badges({ tests: ['a', 'b'] });
  assert.ok(none.length >= 10 && none.every(b => !b.earned && b.have === 0 && b.need >= 1));
  const now = new Date(2026, 11, 3, 12).getTime(),
    day = 24 * 3600e3;
  const items = [
    ...[0, 7, 14].map(k => ({ kind: 'workout', date: now - k * day })),
    { kind: 'snow', date: now },
    { kind: 'day', date: now },
  ];
  const profile = { weak: [], asym: [], scores: { drop_landing: 'ok' }, done: 8, total: 8 };
  const program = {
    done: Object.fromEntries([...Array(9)].map((_, i) => ['k' + i, 1])),
    program: { weeks: [1, 2, 3, 4, 5, 6] },
  };
  const b = Object.fromEntries(
    badges({ items, profile, program, tests: [], quizPerfect: true, now }).map(x => [x.id, x]),
  );
  for (const id of [
    'first_test',
    'assessment',
    'knee_ok',
    'first_workout',
    'program_half',
    'streak_3',
    'first_run',
    'slope_day',
    'safety',
  ])
    assert.ok(b[id].earned, id);
  for (const id of ['program_done', 'streak_6', 'runs_5', 'improved']) assert.ok(!b[id].earned, id);
  assert.deepEqual([b.program_done.have, b.program_done.need], [9, 18]);
  const weak = badges({ items, profile: { ...profile, weak: ['knee_control'] }, now });
  assert.ok(!weak.find(x => x.id === 'knee_ok').earned, 'gyenge térdkontrollnál nincs jelvény');
  assert.deepEqual(weeklyGoal(items, 2, now), { goal: 2, have: 1, met: false });
  assert.equal(weeklyGoal(items, 99, now).goal, 3, 'érvénytelen cél helyett 3');
  assert.deepEqual(
    newlyEarned(
      [
        { id: 'a', earned: true },
        { id: 'b', earned: true },
        { id: 'c', earned: false },
      ],
      ['a'],
    ),
    ['b'],
  );
});

test('kalibrációs csomag: minden havas mérés, videó, kép és beállítás nélkül', async () => {
  const { calibrationExport } = await import('../js/core/report.js');
  const items = [
    {
      kind: 'snow',
      id: 'x',
      date: 2000,
      sport: 'ski',
      view: 'side',
      level: 2,
      aspect: 1.77,
      analysis: { ok: true },
      coach: { main_issue: { id: 'backseat', what: 'szöveg' }, confidence: 'high', source: 'local' },
      frames: [{ t: 0, lm: null }],
      thumb: 'data:image/jpeg;base64,AAAA',
      hasVideo: true,
      feedback: 'up',
    },
    { kind: 'snow', id: 'y', date: 1000, sport: 'snowboard', view: 'front', analysis: { ok: false } },
    { kind: 'workout', date: 1 },
    { kind: 'snow', date: 3 },
  ];
  const d = calibrationExport(items, new Date(Date.UTC(2026, 10, 29)));
  assert.equal(d.count, 2);
  assert.equal(d.runs[0].sport, 'snowboard', 'időrendben');
  assert.deepEqual(d.runs[1].coach, { main_issue: 'backseat', confidence: 'high', source: 'local' });
  const txt = JSON.stringify(d);
  assert.ok(
    !txt.includes('base64') && !txt.includes('hasVideo') && !txt.includes('szöveg'),
    'nincs kép, videójelzés és szabad szöveg',
  );
  assert.equal(calibrationExport([]).count, 0);
});

test('kódátnézés javításai: csonka első kanyar, igazítás korlátja', async () => {
  const { firstTurnStart } = await import('../js/core/compare.js');
  assert.equal(
    firstTurnStart({ turns: [{ t0: 0, partial: true }, { t0: 2.1 }, { t0: 3.4 }] }),
    2.1,
    'a csonka első kanyar kimarad',
  );
  assert.equal(firstTurnStart({ turns: [{ t0: 0.4, partial: true }] }), 0.4, 'ha csak csonka van, az számít');
  const s = { blocks: [{ exercise: 'squat', sets: 3, reps: 10 }] };
  assert.equal(adjustSession(s, { squat: 1000 }).blocks[0].reps, 13, 'a lépcső legfeljebb +3');
  assert.equal(adjustSession(s, { squat: -50 }).blocks[0].reps, 8, 'a lépcső legalább −2');
  assert.deepEqual(adjustSession(s, { squat: 'x' }), s, 'érvénytelen érték: változatlan');
});

test('visszatöltés: a mentés mezőnként ellenőrizve, a hibás rész kimarad', async () => {
  const { sanitizeBackup } = await import('../js/core/backup.js');
  const slope = JSON.parse(readFileSync(new URL('../data/slope.json', import.meta.url)));
  const ctx = { exerciseIds: ['squat', 'deep_squat'], tests: ['deep_squat'], slope, now: Date.UTC(2026, 10, 29) };
  const d = Date.UTC(2026, 10, 1);
  const good = {
    app: 'kanyar',
    version: 1,
    settings: { sport: 'snowboard', level: 3, stance: 'goofy', health: { pain: true }, accepted: d, ai: { code: 'x' } },
    profileResults: {
      deep_squat: { ok: true, reps: 6, checks: [{ id: 'depth', band: 'ok' }] },
      bogus: { ok: true, checks: [] },
    },
    program: {
      created: d,
      program: {
        weeks: [{ week: 1, sessions: [{ key: 'strength', blocks: [{ exercise: 'squat', sets: 2, reps: 12 }] }] }],
      },
      done: { '1-0': d, x: 5 },
      adjust: { squat: 2, nope: 1, deep_squat: 99 },
    },
    items: [
      {
        id: 'a1',
        kind: 'snow',
        date: d,
        sport: 'ski',
        analysis: { metrics: {} },
        coach: { main_issue: { what: 'x' } },
        hasVideo: true,
        thumb: 'javascript:alert(1)',
      },
      { id: 'a2', kind: 'exercise', date: d, exercise: 'squat', result: { ok: true, reps: 5, checks: [] } },
      { id: 'a3', kind: 'exercise', date: d, exercise: 'unknown', result: { ok: true, reps: 5, checks: [] } },
      { id: 'a4', kind: 'workout', date: d, week: 1, session: 0, name: 'Erő', minutes: 20, steps: 10, extra: '<b>' },
      { id: 'a5', kind: 'day', date: d, snow: 1, vis: 99, tired: 2, note: '<i>x</i>' },
      { id: '../evil', kind: 'day', date: d },
      { id: 'a6', kind: 'virus', date: d },
      { id: 'a7', kind: 'day', date: 5 },
    ],
    extra: { goal: 4, safetyQuiz: { perfect: d } },
  };
  const c = sanitizeBackup(good, ctx);
  assert.deepEqual(
    c.settings,
    { sport: 'snowboard', level: 3, stance: 'goofy', health: { pain: true }, theme: 'dark', accepted: d },
    'az AI-kód nem jön át, a téma érvényes értéket kap',
  );
  assert.deepEqual(Object.keys(c.assessment), ['deep_squat']);
  assert.deepEqual(c.program.done, { '1-0': d });
  assert.deepEqual(c.program.adjust, { squat: 2 });
  assert.deepEqual(
    c.items.map(i => i.id),
    ['a1', 'a2', 'a4', 'a5'],
  );
  assert.equal(c.items[0].hasVideo, false, 'a videó nincs a mentésben');
  assert.equal(c.items[0].thumb, null, 'csak data:image kép marad');
  assert.equal(c.items[2].extra, undefined, 'az edzésbejegyzés csak ismert mezőket kap');
  assert.equal(c.items[3].vis, null);
  assert.equal(c.skipped, 4);
  assert.deepEqual(c.extra, { goal: 4, safetyQuiz: { perfect: d } });
  assert.equal(sanitizeBackup({ app: 'mas' }, ctx).error, 'format');
  assert.equal(sanitizeBackup(null, ctx).error, 'format');
  assert.equal(sanitizeBackup({ app: 'kanyar', version: 1, items: 'x' }, ctx).error, 'items');
  const badProg = sanitizeBackup(
    {
      ...good,
      program: {
        program: { weeks: [{ week: 1, sessions: [{ key: 's', blocks: [{ exercise: 'rm -rf', sets: 1, reps: 1 }] }] }] },
      },
    },
    ctx,
  );
  assert.equal(badProg.program, null, 'ismeretlen gyakorlatú program kimarad');
  assert.equal(sanitizeBackup({ ...good, settings: { sport: 'golf', level: 2 } }, ctx).settings, null);
  assert.equal(
    sanitizeBackup({ ...good, settings: { ...good.settings, theme: 'light' } }, ctx).settings.theme,
    'light',
  );
  assert.equal(sanitizeBackup({ ...good, settings: { ...good.settings, theme: '<b>' } }, ctx).settings.theme, 'dark');
});

test('felszerelésajánló: rétegek, kabát, lencse és hossz az időjárás, a sportág és a szint szerint', async () => {
  const { gearAdvice, packingList } = await import('../js/core/gear.js');
  assert.equal(gearAdvice({ sport: 'ski', temp: 'x', weather: 'sunny' }).error, 'input');
  const sunny = gearAdvice({ sport: 'ski', level: 3, temp: 'mild', weather: 'sunny', height: 180 });
  assert.equal(sunny.lens.cat, 'S3');
  assert.equal(gearAdvice({ sport: 'ski', level: 3, temp: 'mild', weather: 'mixed' }).lens.cat, 'S2');
  assert.equal(gearAdvice({ sport: 'ski', level: 3, temp: 'mild', weather: 'snow' }).lens.cat, 'S1');
  assert.deepEqual(
    [sunny.hardware.length.min, sunny.hardware.length.max],
    [165, 175],
    'középhaladó: magasság −15…−5 cm',
  );
  assert.equal(
    gearAdvice({ sport: 'ski', level: 1, temp: 'mild', weather: 'sunny', height: 180 }).hardware.length.max,
    170,
    'kezdőnek rövidebb',
  );
  assert.equal(
    gearAdvice({ sport: 'ski', level: 1, temp: 'mild', weather: 'sunny' }).hardware.length,
    null,
    'magasság nélkül nincs hossz',
  );
  const wet = gearAdvice({ sport: 'ski', level: 2, temp: 'mild', weather: 'wet' });
  assert.match(wet.jacket.find(j => j.id === 'waterproof').value, /15–20 000/);
  assert.match(wet.layers.find(l => l.id === 'shell').pick, /Vízálló héjkabát/);
  assert.match(gearAdvice({ sport: 'ski', level: 2, temp: 'arctic', weather: 'sunny' }).hands, /Ujjatlan/);
  assert.match(
    gearAdvice({ sport: 'ski', level: 2, temp: 'cold', weather: 'sunny', runsCold: true }).hands,
    /Ujjatlan/,
    'aki hamar fázik, melegebbet kap',
  );
  const sb = gearAdvice({ sport: 'snowboard', level: 1, temp: 'cold', weather: 'mixed', height: 175 });
  assert.ok(sb.protection.some(x => x.id === 'wrist' && /erősen ajánlott/.test(x.text)));
  assert.ok(
    sb.jacket.some(j => j.id === 'length'),
    'snowboardon hosszabb kabát',
  );
  assert.deepEqual([sb.hardware.length.min, sb.hardware.length.max], [155, 163]);
  assert.ok(
    !gearAdvice({ sport: 'ski', level: 2, temp: 'cold', weather: 'mixed' }).protection.some(x => x.id === 'wrist'),
  );
  assert.ok(packingList('snowboard').includes('Csuklóvédő') && packingList('ski').includes('Léc, bot és sícipő'));
  const all = JSON.stringify([sunny, wet, sb]);
  assert.ok(!/undefined|NaN/.test(all));
});

test('kezdő mód: tartalom mindkét sportágra, pályaválasztás, napi haladás, tippkártya', async () => {
  const B = JSON.parse(readFileSync(new URL('../data/beginner.json', import.meta.url)));
  const { pisteAdvice, dayProgress, levelUpSuggestion, tipDeck, isBeginner } = await import('../js/core/beginner.js');
  for (const sp of ['ski', 'snowboard']) {
    assert.ok(B.firstDay[sp].length >= 6 && B.firstDay[sp].every(s => s.title && s.text), sp + ' első nap');
    assert.ok(B.falling[sp].fall.length >= 3 && B.falling[sp].getup.length >= 3, sp + ' esés');
    assert.deepEqual(
      B.days[sp].map(d => d.day),
      [1, 2, 3, 4, 5],
      sp + ' 5 nap',
    );
    assert.ok(B.days[sp].every(d => d.goal && d.steps.length && d.check));
    assert.ok(B.tips[sp].length >= 5);
  }
  assert.ok(B.lifts.length >= 3 && B.lifts.every(l => l.title && l.up.length && l.dont.length));
  assert.ok(B.glossary.length >= 12 && B.glossary.every(g => g.term && g.def));
  assert.ok(B.rental.length >= 6 && B.fear.length >= 5 && B.pistes.colors.length === 4);
  assert.deepEqual(pisteAdvice(1), { ok: ['learn'], stretch: 'blue' });
  assert.ok(pisteAdvice(5).ok.includes('black') && !pisteAdvice(3).ok.includes('red'));
  assert.deepEqual(pisteAdvice(99), pisteAdvice(5));
  const days = B.days.ski;
  assert.deepEqual(dayProgress({ 1: true, 2: true }, days), { done: 2, next: 3, all: false });
  const all = dayProgress({ 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }, days);
  assert.ok(all.all && all.next === null);
  assert.equal(levelUpSuggestion(all, 1), 2);
  assert.equal(levelUpSuggestion(all, 3), null, 'haladónak nem javasol');
  assert.equal(levelUpSuggestion(dayProgress({}, days), 1), null);
  assert.deepEqual(tipDeck(['a', 'b'], 'b'), ['b', 'a'], 'az elemzés tippje elöl, duplán nem');
  assert.deepEqual(tipDeck(['a'], null), ['a']);
  assert.ok(isBeginner(1) && isBeginner(2) && !isBeginner(3));
});

test('tárolt adatok verziója: lépések sorban, hiba esetén megáll, újabb adatnál nem ír', async () => {
  const { planMigrations, runMigrations, DATA_VERSION, MIGRATIONS } = await import('../js/core/migrate.js');
  assert.ok(Number.isInteger(DATA_VERSION) && DATA_VERSION >= 1);
  assert.ok(MIGRATIONS.every(m => Number.isInteger(m.to) && m.to <= DATA_VERSION && typeof m.run === 'function'));
  assert.deepEqual(planMigrations(null, 1, []), { from: 1, steps: [], newer: false }, 'verzió nélküli adat 1-es');
  assert.equal(planMigrations(5, 3, []).newer, true);
  const log = [],
    list = [
      {
        to: 3,
        run: async () => {
          log.push(3);
        },
      },
      {
        to: 2,
        run: async () => {
          log.push(2);
        },
      },
    ];
  assert.deepEqual(
    planMigrations(1, 3, list).steps.map(s => s.to),
    [2, 3],
  );
  const store = new Map();
  const api = {
    kvGet: async (k, f) => (store.has(k) ? store.get(k) : f),
    kvSet: async (k, v) => {
      store.set(k, v);
    },
  };
  assert.deepEqual(await runMigrations(api, 3, list), { version: 3, newer: false, failed: null });
  assert.deepEqual(log, [2, 3]);
  assert.equal(store.get('dataVersion'), 3);
  assert.deepEqual(await runMigrations(api, 3, list), { version: 3, newer: false, failed: null });
  assert.deepEqual(log, [2, 3], 'másodszor nem fut újra');
  const bad = new Map(),
    api2 = {
      kvGet: async (k, f) => (bad.has(k) ? bad.get(k) : f),
      kvSet: async (k, v) => {
        bad.set(k, v);
      },
    };
  const r = await runMigrations(api2, 3, [
    { to: 2, run: async () => {} },
    {
      to: 3,
      run: async () => {
        throw new Error('x');
      },
    },
  ]);
  assert.deepEqual(r, { version: 2, newer: false, failed: 3 });
  assert.equal(bad.get('dataVersion'), 2, 'az utolsó sikeres lépésnél marad');
  const newer = new Map([['dataVersion', 9]]),
    api3 = {
      kvGet: async (k, f) => (newer.has(k) ? newer.get(k) : f),
      kvSet: async () => {
        throw new Error('nem írhat');
      },
    };
  assert.deepEqual(await runMigrations(api3, 3, list), { version: 9, newer: true, failed: null });
});

test('időjárás: a szolgáltatás válasza ellenőrizve, kódok és jelzések, felszerelés-bemenet', async () => {
  const W = await import('../js/core/weather.js');
  assert.equal(W.geoUrl('a'), null, 'egy betűre nem keres');
  assert.match(W.geoUrl('  Schladming & Co  '), /name=Schladming%20%26%20Co&count=6&language=hu/);
  assert.equal(W.geoUrl('x'.repeat(200)).includes('x'.repeat(61)), false, 'a keresett szöveg legfeljebb 60 karakter');
  assert.equal(W.forecastUrl({ lat: 999, lon: 1 }), null);
  assert.match(
    W.forecastUrl({ lat: 47.39, lon: 13.69 }, 1800),
    /latitude=47\.3900&longitude=13\.6900&elevation=1800&daily=weather_code,/,
  );
  assert.doesNotMatch(W.forecastUrl({ lat: 47.39, lon: 13.69 }, 99999), /elevation=/, 'képtelen magasság kimarad');
  const places = W.parsePlaces({
    results: [
      {
        name: 'Schladming',
        admin1: 'Steiermark',
        country: 'Ausztria',
        latitude: 47.39,
        longitude: 13.69,
        elevation: 745,
      },
      { name: '<img src=x>', latitude: 'x', longitude: 1 },
      null,
      { name: '', latitude: 1, longitude: 1 },
    ],
  });
  assert.deepEqual(places, [
    { name: 'Schladming', region: 'Steiermark', country: 'Ausztria', lat: 47.39, lon: 13.69, elevation: 745 },
  ]);
  assert.deepEqual(W.parsePlaces({}), []);
  assert.deepEqual(W.parsePlaces(null), []);
  const f = W.parseForecast({
    elevation: 1800,
    daily: {
      time: ['2026-12-20', 'rossz', '2026-12-22'],
      weather_code: [71, 0, 3],
      temperature_2m_max: [-4, 1, 'x'],
      temperature_2m_min: [-9, -3, -5],
      snowfall_sum: [12.5, 0, 0],
      precipitation_sum: [10, 0, 0],
      wind_speed_10m_max: [20, 5, 5],
      wind_gusts_10m_max: [75, 10, 10],
      uv_index_max: [2, 7, 1],
    },
  });
  assert.equal(f.elevation, 1800);
  assert.equal(f.days.length, 1, 'a hibás dátumú és a hiányos nap kimarad');
  assert.deepEqual(f.days[0], {
    date: '2026-12-20',
    code: 71,
    tmax: -4,
    tmin: -9,
    snow: 12.5,
    precip: 10,
    wind: 20,
    gust: 75,
    uv: 2,
  });
  assert.equal(W.parseForecast({ daily: { time: [] } }), null);
  assert.equal(W.parseForecast({ error: true, reason: 'x' }), null);
  assert.deepEqual(W.gearInputs(f.days[0]), { temp: 'cold', weather: 'snow' });
  assert.deepEqual(W.gearInputs({ tmax: 8, tmin: 2, code: 0 }), { temp: 'spring', weather: 'sunny' });
  assert.deepEqual(W.gearInputs({ tmax: -12, tmin: -20, code: 63 }), { temp: 'arctic', weather: 'wet' });
  assert.deepEqual(
    W.dayNotes(f.days[0]).map(n => [n.id, n.level]),
    [
      ['wind', 'warn'],
      ['snow', 'info'],
    ],
  );
  assert.ok(W.dayNotes({ tmax: -10, tmin: -18, code: 0, uv: 7 }).some(n => n.id === 'cold' && n.level === 'warn'));
  assert.deepEqual(W.dayNotes({ tmax: 0, tmin: -3, code: 2, gust: 10, snow: 0, uv: 2 }), []);
  for (let c = 0; c <= 99; c++) assert.ok(W.codeInfo(c).label && W.codeInfo(c).kind);
  assert.equal(W.codeInfo(null).label, 'Nincs adat');
  assert.equal(W.ageHours(0, 5 * 3600000), 5);
  const now = new Date(2026, 11, 20, 23, 30);
  assert.deepEqual(
    ['2026-12-20', '2026-12-21', '2026-12-19', '2027-01-01'].map(d => W.dayOffset(d, now)),
    [0, 1, -1, 12],
  );
});
