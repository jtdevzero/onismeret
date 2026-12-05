/* Visszatöltés mentésfájlból: a beolvasott adat idegen adat, ezért mezőnként ellenőrizzük és szűrjük.
   Ami nem felel meg, kimarad (nem dől el tőle az app). A megjelenítés mindenhol szövegként történik. */
import { cleanDay } from './progress.js';

const KINDS = ['snow', 'exercise', 'workout', 'day'];
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const MIN_DATE = Date.UTC(2020, 0, 1);

function cleanSettings(s) {
  if (!isObj(s) || !['ski', 'snowboard'].includes(s.sport) || !int(s.level, 1, 5)) return null;
  return {
    sport: s.sport,
    level: s.level,
    stance: s.sport === 'snowboard' && ['regular', 'goofy'].includes(s.stance) ? s.stance : null,
    health: { pain: !!(isObj(s.health) && s.health.pain === true) },
    theme: s.theme === 'light' ? 'light' : 'dark',
    accepted: num(s.accepted, MIN_DATE, 8.64e15) ? s.accepted : Date.now(),
  };
}
function cleanResult(r) {
  return (
    isObj(r) &&
    typeof r.ok === 'boolean' &&
    (num(r.reps, 0, 1000) || num(r.holdSeconds, 0, 3600)) &&
    Array.isArray(r.checks) &&
    r.checks.every(c => isObj(c) && typeof c.id === 'string' && ['ok', 'fix'].includes(c.band))
  );
}
function cleanAssessment(a, tests) {
  if (!isObj(a)) return {};
  return Object.fromEntries(tests.filter(t => cleanResult(a[t])).map(t => [t, a[t]]));
}
function cleanProgram(p, ids) {
  if (
    !isObj(p) ||
    !isObj(p.program) ||
    !Array.isArray(p.program.weeks) ||
    !p.program.weeks.length ||
    p.program.weeks.length > 12
  )
    return null;
  const okBlock = b =>
    isObj(b) &&
    ids.has(b.exercise) &&
    int(b.sets, 1, 6) &&
    (b.reps == null || int(b.reps, 1, 200)) &&
    (b.seconds == null || int(b.seconds, 1, 900));
  const okWeek = w =>
    isObj(w) &&
    int(w.week, 1, 12) &&
    Array.isArray(w.sessions) &&
    w.sessions.every(s => isObj(s) && typeof s.key === 'string' && Array.isArray(s.blocks) && s.blocks.every(okBlock));
  if (!p.program.weeks.every(okWeek)) return null;
  const done = isObj(p.done)
    ? Object.fromEntries(Object.entries(p.done).filter(([k, v]) => /^\d{1,2}-\d$/.test(k) && num(v, MIN_DATE, 8.64e15)))
    : {};
  const adjust = isObj(p.adjust)
    ? Object.fromEntries(Object.entries(p.adjust).filter(([k, v]) => ids.has(k) && int(v, -2, 3) && v))
    : {};
  return { ...p, done, adjust };
}
function cleanItem(it, ctx) {
  if (
    !isObj(it) ||
    typeof it.id !== 'string' ||
    !/^[\w-]{1,64}$/.test(it.id) ||
    !KINDS.includes(it.kind) ||
    !num(it.date, MIN_DATE, ctx.now + 366 * 864e5)
  )
    return null;
  if (it.kind === 'snow') {
    if (
      !isObj(it.analysis) ||
      !isObj(it.analysis.metrics) ||
      !isObj(it.coach) ||
      !isObj(it.coach.main_issue) ||
      typeof it.coach.main_issue.what !== 'string' ||
      !['ski', 'snowboard'].includes(it.sport)
    )
      return null;
    const thumb =
      typeof it.thumb === 'string' &&
      /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(it.thumb) &&
      it.thumb.length < 400000
        ? it.thumb
        : null;
    return { ...it, hasVideo: false, thumb, frames: Array.isArray(it.frames) ? it.frames : [] };
  }
  if (it.kind === 'exercise') return ctx.ids.has(it.exercise) && cleanResult(it.result) ? it : null;
  if (it.kind === 'workout')
    return int(it.week, 1, 12) && int(it.session, 0, 9) && typeof it.name === 'string'
      ? {
          id: it.id,
          kind: 'workout',
          date: it.date,
          week: it.week,
          session: it.session,
          name: it.name.slice(0, 80),
          minutes: int(it.minutes, 0, 600) ? it.minutes : 0,
          steps: int(it.steps, 0, 999) ? it.steps : 0,
        }
      : null;
  const day = cleanDay(it, ctx.slope);
  return (
    day && {
      id: it.id,
      kind: 'day',
      date: it.date,
      sport: ['ski', 'snowboard'].includes(it.sport) ? it.sport : null,
      ...day,
    }
  );
}

/* data: a beolvasott JSON · ctx: { exerciseIds, tests, slope, now } → { settings, assessment, program, items, extra, skipped } vagy { error } */
export function sanitizeBackup(data, { exerciseIds = [], tests = [], slope, now = Date.now() } = {}) {
  if (!isObj(data) || data.app !== 'kanyar' || data.version !== 1) return { error: 'format' };
  if (!Array.isArray(data.items) || data.items.length > 5000) return { error: 'items' };
  const ctx = { ids: new Set(exerciseIds), slope, now };
  const items = data.items.map(it => cleanItem(it, ctx)).filter(Boolean);
  const ex = isObj(data.extra) ? data.extra : {};
  return {
    settings: cleanSettings(data.settings),
    assessment: cleanAssessment(data.profileResults, tests),
    program: cleanProgram(data.program, ctx.ids),
    items,
    extra: {
      goal: int(ex.goal, 1, 5) ? ex.goal : null,
      safetyQuiz:
        isObj(ex.safetyQuiz) && num(ex.safetyQuiz.perfect, MIN_DATE, 8.64e15)
          ? { perfect: ex.safetyQuiz.perfect }
          : null,
    },
    skipped: data.items.length - items.length,
  };
}
