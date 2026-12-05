/* A tartalom (gyakorlatok, leckék, hibakatalógus) betöltése és a közös állapot. */
import { kvGet, kvSet, itemsAll, itemPut } from './store.js';
import { runMigrations } from '../core/migrate.js';

export const D = {
  exercises: null,
  lessons: null,
  faults: null,
  figures: {},
  slope: null,
  safety: null,
  beginner: null,
  ex: {},
  lesson: {},
};
export const S = {
  settings: null,
  schema: null,
}; /* beállítások: { sport, level, stance, health: { pain }, accepted, ai: { url, code } } */

const DATA = new URL('../../data/', import.meta.url);
async function load(name) {
  const r = await fetch(new URL(name, DATA));
  if (!r.ok) throw new Error('Nem tölthető be: ' + name);
  return r.json();
}
export async function loadData() {
  let figures;
  [D.exercises, D.lessons, D.faults, figures, D.slope, D.safety, D.beginner] = await Promise.all([
    load('exercises.json'),
    load('lessons.json'),
    load('faults.json'),
    load('figures.json'),
    load('slope.json'),
    load('safety.json'),
    load('beginner.json'),
  ]);
  D.figures = figures.figures;
  D.ex = Object.fromEntries(D.exercises.exercises.map(e => [e.id, e]));
  D.lesson = Object.fromEntries(D.lessons.lessons.map(l => [l.id, l]));
  /* a tárolt adatok formátumának ellenőrzése és szükség esetén átállítása, mielőtt bármi olvasná őket */
  S.schema = await runMigrations({ kvGet, kvSet, itemsAll, itemPut });
  S.settings = await kvGet('settings', null);
}
export async function saveSettings(patch) {
  S.settings = { ...(S.settings || {}), ...patch };
  await kvSet('settings', S.settings);
  return S.settings;
}
export const sportName = s => (s === 'snowboard' ? 'Snowboard' : 'Sí');
export const levelName = (sport, level) => (D.lessons.levels[sport] || [])[level - 1] || '';
export const lessonsFor = (sport, kind, level) =>
  D.lessons.lessons.filter(
    l => l.kind === kind && (l.sport === sport || l.sport === 'both') && (level == null || l.level === level),
  );

/* Megjelenés: az alap az éjszakai (sötét) téma; a világos erős napfényhez választható. */
export function applyTheme() {
  const light = !!(S.settings && S.settings.theme === 'light');
  if (light) document.documentElement.dataset.theme = 'light';
  else delete document.documentElement.dataset.theme;
}
