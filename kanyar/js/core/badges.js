/* Célok és jelvények: a naplóból számolt, determinisztikus eredmények. Nem kell hozzá külön tárolás,
   csak a heti célnak és a hibátlan kvíznek. */
import { weeklyActivity, weekStreak, testProgress } from './progress.js';

/* o: { items, profile, program, tests, quizPerfect, now } → [{ id, title, desc, earned, have, need }] */
export function badges({
  items = [],
  profile = null,
  program = null,
  tests = [],
  quizPerfect = false,
  now = Date.now(),
} = {}) {
  const count = k => items.filter(i => i.kind === k).length;
  const testsDone = profile ? profile.done : 0,
    testsTotal = profile ? profile.total : tests.length;
  const workouts = count('workout'),
    runs = count('snow'),
    days = count('day');
  const done = program ? Object.keys(program.done || {}).length : 0,
    total = program ? program.program.weeks.length * 3 : 18;
  const streak = weekStreak(items, now);
  const improved = testProgress(items, tests).filter(p => p.trend === 'better').length;
  const kneeTested = !!(profile && profile.scores && (profile.scores.drop_landing || profile.scores.sl_squat));
  const kneeOk = kneeTested && !profile.weak.includes('knee_control');
  const B = (id, title, desc, have, need) => ({
    id,
    title,
    desc,
    have: Math.min(have, need),
    need,
    earned: have >= need,
  });
  return [
    B('first_test', 'Első lépés', 'Az első felmérő teszt megvan.', testsDone, 1),
    B('assessment', 'Teljes felmérés', 'Mind a nyolc felmérő teszt kész.', testsDone, testsTotal || 8),
    B(
      'knee_ok',
      'Stabil térd',
      'A térdkontroll rendben van a felmérés szerint (leérkezés vagy egylábas guggolás).',
      kneeOk ? 1 : 0,
      1,
    ),
    B('improved', 'Fejlődés', 'Egy újramért teszt jobb lett, mint az első.', improved, 1),
    B('first_workout', 'Elindultál', 'Az első vezetett edzés kész.', workouts, 1),
    B('program_half', 'Félúton', 'A 6 hetes program fele kész.', done, Math.ceil(total / 2)),
    B('program_done', 'Szezonra kész', 'A teljes 6 hetes program kész.', done, total),
    B('streak_3', 'Kitartó', 'Három egymást követő héten volt edzésed, elemzésed vagy pályanapod.', streak, 3),
    B('streak_6', 'Megszakítás nélkül', 'Hat egymást követő héten volt edzésed, elemzésed vagy pályanapod.', streak, 6),
    B('first_run', 'Első videó', 'Az első havas elemzés kész.', runs, 1),
    B('runs_5', 'Öt elemzés', 'Öt havas elemzés: már látszik a változás.', runs, 5),
    B('slope_day', 'Pályán', 'Az első pályanap bekerült a naplóba.', days, 1),
    B('safety', 'Szabálytudó', 'Hibátlan biztonsági kvíz.', quizPerfect ? 1 : 0, 1),
  ];
}

/* Heti cél: hány edzés a héten (1–5). → { goal, have, met } */
export function weeklyGoal(items, goal, now = Date.now()) {
  const g = Number.isInteger(goal) && goal >= 1 && goal <= 5 ? goal : 3;
  const wk = weeklyActivity(items, now, 1)[0];
  return { goal: g, have: wk.workouts, met: wk.workouts >= g };
}
/* Újonnan megszerzett jelvények a legutóbb látotthoz képest. */
export const newlyEarned = (list, seen = []) => list.filter(b => b.earned && !seen.includes(b.id)).map(b => b.id);
