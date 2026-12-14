import { describe, expect, it } from 'vitest';
import { entityById } from '../core/content';
import { isEnd, nextNode, reachable, stories } from '../core/stories';
import { PRIMARY, SECONDARY, antibodyLevel, antibodySeries, peakOf } from '../core/immune';
import {
  crystalSizeIndex, crystalYield, cycleSeries, diversity, enzymeRate, gasSeries, logistic, logisticSeries, organellesFor,
  poolTotal, remainingFraction, selectionSeries, solubility,
} from '../lab/sims2';

describe('stories', () => {
  it('are valid, bilingual graphs with an ending question', () => {
    expect(stories.length).toBeGreaterThanOrEqual(6);
    for (const s of stories) {
      expect(s.nodes.start).toBeDefined();
      const r = reachable(s);
      expect(r.size).toBe(Object.keys(s.nodes).length);
      for (const [id, n] of Object.entries(s.nodes)) {
        expect(n.text.hu.length, `${s.id}/${id}`).toBeGreaterThan(3);
        expect(n.text.en.length).toBeGreaterThan(3);
        for (const c of n.choices ?? []) expect(s.nodes[c.next], `${s.id}/${id}->${c.next}`).toBeDefined();
        if (isEnd(s, id)) expect(n.question).toBeDefined();
        if (n.question) expect(n.question.options[n.question.correct]).toBeDefined();
      }
      for (const e of s.entityIds) expect(entityById(e), e).toBeDefined();
    }
  });
  it('navigates by choice and rejects bad input', () => {
    const s = stories[0]!;
    const first = s.nodes.start!.choices![0]!.next;
    expect(nextNode(s, 'start', 0)).toBe(first);
    expect(nextNode(s, 'start', 99)).toBeNull();
    expect(nextNode(s, 'nope', 0)).toBeNull();
  });
});

describe('immune model', () => {
  it('secondary response is faster and larger', () => {
    expect(SECONDARY.lag).toBeLessThan(PRIMARY.lag);
    const one = antibodySeries([0], 120);
    const two = antibodySeries([0, 40], 120);
    expect(peakOf(two, 40)).toBeGreaterThan(peakOf(one) * 2);
    expect(antibodyLevel(-1, [0])).toBe(0);
    expect(antibodyLevel(PRIMARY.lag + PRIMARY.rise, [0])).toBeCloseTo(PRIMARY.peak);
    expect(peakOf([])).toBe(0);
  });
});

describe('lab sims 2', () => {
  it('logistic growth is bounded by capacity', () => {
    expect(logistic(5, 1000, 3, 0)).toBeCloseTo(5);
    expect(logistic(5, 1000, 3, 500)).toBeCloseTo(1000, 0);
    expect(logistic(0, 1000, 3, 5)).toBe(0);
    expect(logisticSeries(5, 1000, 3, 60)).toHaveLength(61);
  });
  it('organelles differ by cell kind', () => {
    const ids = (k: 'plant' | 'animal') => organellesFor(k).map((o) => o.id);
    expect(ids('plant')).toContain('chloroplast');
    expect(ids('animal')).not.toContain('chloroplast');
    expect(ids('animal')).toContain('lysosome');
  });
  it('enzyme rate peaks at the optimum and falls faster when hot', () => {
    expect(enzymeRate(38)).toBeCloseTo(1);
    expect(enzymeRate(55)).toBeLessThan(enzymeRate(21));
    expect(enzymeRate(NaN)).toBe(0);
    const g = gasSeries(38, 2);
    expect(g[g.length - 1]!.y).toBeLessThanOrEqual(20);
    expect(gasSeries(38, 0)[60]!.y).toBe(0);
  });
  it('washing removes more with soap and time', () => {
    expect(remainingFraction(0, 1, true)).toBe(1);
    expect(remainingFraction(10, 0.8, true)).toBeLessThan(remainingFraction(10, 0.8, false));
    expect(remainingFraction(20, 0.8, true)).toBeLessThan(remainingFraction(5, 0.8, true));
  });
  it('selection raises a favourable trait and costs can drive it down', () => {
    const up = selectionSeries(0.01, 0.5, 0.05, 40);
    expect(up[40]!.y).toBeGreaterThan(up[0]!.y * 5);
    const down = selectionSeries(0.5, 0, 0.2, 40);
    expect(down[40]!.y).toBeLessThan(down[0]!.y);
    expect(selectionSeries(0, 0.5, 0, 10)[10]!.y).toBe(0);
  });
  it('diversity indices', () => {
    expect(diversity([0, 0]).richness).toBe(0);
    expect(diversity([10, 0, 0]).shannon).toBe(0);
    const even = diversity([25, 25, 25, 25]);
    expect(even.evenness).toBeCloseTo(1);
    expect(even.shannon).toBeCloseTo(Math.log(4));
    expect(diversity([97, 1, 1, 1]).shannon).toBeLessThan(even.shannon);
  });
  it('nutrient cycle conserves the total and needs decomposers', () => {
    const start = { soil: 80, producers: 10, consumers: 5, decomposers: 5 };
    const k = { uptake: 0.3, feeding: 0.2, death: 0.1, consumerDeath: 0.2, mineralise: 0.6 };
    const s = cycleSeries(start, k, 800);
    expect(poolTotal(s[800]!.pools)).toBeCloseTo(100, 6);
    const none = cycleSeries(start, { ...k, mineralise: 0 }, 800);
    expect(none[800]!.pools.soil).toBeLessThan(s[800]!.pools.soil);
  });
  it('crystals', () => {
    expect(solubility(80)).toBeGreaterThan(solubility(20));
    expect(crystalYield(solubility(80), 80)).toBe(0);
    expect(crystalYield(solubility(80), 20)).toBeGreaterThan(0);
    expect(crystalSizeIndex(1)).toBeGreaterThan(crystalSizeIndex(5));
    expect(crystalSizeIndex(0)).toBe(0);
  });
});

import { defaultSave, sanitize } from '../core/save';
describe('color mode', () => {
  it('defaults to auto and rejects unknown values', () => {
    expect(defaultSave().mode).toBe('auto');
    expect(sanitize({ ...defaultSave(), mode: 'dark' })!.mode).toBe('dark');
    expect(sanitize({ ...defaultSave(), mode: 'neon' })!.mode).toBe('auto');
  });
});

import { paths, pathProgress, stepDone } from '../core/academy';
import { dailyIndex } from '../core/daily';
import { SIM_TEXTS } from '../lab/texts';
describe('academy and daily', () => {
  it('every path step points at real content and progress is derived', () => {
    expect(paths.length).toBeGreaterThanOrEqual(5);
    for (const p of paths) for (const s of p.steps) {
      if (s.type === 'entity') expect(entityById(s.ref), s.ref).toBeDefined();
      if (s.type === 'story') expect(stories.find((x) => x.id === s.ref), s.ref).toBeDefined();
      if (s.type === 'lab') expect(SIM_TEXTS.find((x) => x.id === s.ref), s.ref).toBeDefined();
    }
    const save = defaultSave();
    expect(pathProgress(paths[0]!, save).done).toBe(0);
    save.discovered = ['ent_escherichia_coli'];
    save.quizBest = { lab_division_0: 5 };
    expect(stepDone({ type: 'entity', ref: 'ent_escherichia_coli' }, save)).toBe(true);
    expect(stepDone({ type: 'lab', ref: 'division' }, save)).toBe(true);
    expect(stepDone({ type: 'immune', ref: '0' }, save)).toBe(false);
    expect(pathProgress(paths[0]!, save).done).toBe(2);
  });
  it('daily index is stable within a day and in range', () => {
    const d = new Date(2026, 5, 1, 3);
    expect(dailyIndex(d, 25)).toBe(dailyIndex(new Date(2026, 5, 1, 22), 25));
    expect(dailyIndex(d, 25)).toBeGreaterThanOrEqual(0);
    expect(dailyIndex(d, 25)).toBeLessThan(25);
    expect(dailyIndex(d, 0)).toBe(0);
  });
});

import { QUESTS, isDone, treeProgress } from '../core/quests';
describe('quests', () => {
  it('are derived from the save and never exceed their goal', () => {
    const s = defaultSave();
    expect(QUESTS.every((q) => !isDone(q, s))).toBe(true);
    s.discovered = entityIds();
    s.xp = 150;
    expect(isDone(QUESTS.find((q) => q.id === 'exall')!, s)).toBe(true);
    expect(isDone(QUESTS.find((q) => q.id === 'xp100')!, s)).toBe(true);
    expect(treeProgress('explorer', s).done).toBeGreaterThanOrEqual(3);
    expect(new Set(QUESTS.map((q) => q.id)).size).toBe(QUESTS.length);
  });
});
import { entities } from '../core/content';
const entityIds = () => entities.map((e) => e.id);

import { characters } from '../core/content';
describe('graphics', () => {
  it('every entity has a character with a drawable shape', () => {
    const shapes = new Set(['rod','bear','disc','blob','virus','slipper','sphere','worm','chain','tree','helix','ybody','bean','spiky','bug','star','phage','bell','comma','cluster','crystal']);
    for (const e of entities) expect(e.characterId, e.id).toBeDefined();
    for (const c of characters) expect(shapes.has(c.shape), c.id).toBe(true);
  });
});

import { INTERVALS, addDays, dailyPick, dayKey, dueIds, record } from '../core/review';
import { searchAll } from '../core/globalsearch';
describe('spaced review', () => {
  it('schedules a missed question and retires it after the last interval', () => {
    let s = record({}, 'q1', false, '2026-03-30');
    expect(s.q1).toEqual({ box: 0, due: '2026-03-31' });
    expect(dueIds(s, '2026-03-30')).toEqual([]);
    expect(dueIds(s, '2026-03-31')).toEqual(['q1']);
    s = record(s, 'q1', true, '2026-03-31');
    expect(s.q1).toEqual({ box: 1, due: addDays('2026-03-31', INTERVALS[1]!) });
    s = record(s, 'q1', true, '2026-04-10');
    s = record(s, 'q1', true, '2026-04-20');
    expect(s.q1!.box).toBe(3);
    s = record(s, 'q1', true, '2026-05-04');
    expect(s.q1).toBeUndefined();
    expect(record({}, 'x', true, '2026-01-01')).toEqual({});
    expect(record({ q1: { box: 2, due: '2026-04-20' } }, 'q1', false, '2026-04-20').q1!.box).toBe(0);
  });
  it('date helpers and the daily pick are stable', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(dayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    const items = [1, 2, 3, 4, 5, 6, 7, 8];
    expect(dailyPick(items, '2026-05-05')).toEqual(dailyPick(items, '2026-05-05'));
    expect(new Set(dailyPick(items, '2026-05-05', 3)).size).toBe(3);
    expect(dailyPick([1], '2026-05-05', 3)).toEqual([1]);
  });
  it('sanitize keeps only valid review items and new settings', () => {
    const base = defaultSave();
    const clean = sanitize({ ...base, review: { a: { box: 1, due: '2026-01-02' }, b: { box: 9, due: '2026-01-02' }, c: { box: 0, due: 'soon' } }, fontScale: 'huge', contrast: 'high', readable: true })!;
    expect(Object.keys(clean.review)).toEqual(['a']);
    expect(clean.fontScale).toBe('normal');
    expect(clean.contrast).toBe('high');
    expect(clean.readable).toBe(true);
  });
});
describe('global search', () => {
  it('finds datasheets, labs, stories and pages, with typo tolerance', () => {
    expect(searchAll('kolibakt', 'hu')[0]?.route).toEqual(['dex', 'escherichia-coli']);
    expect(searchAll('fermentacio', 'hu').some((h) => h.route[0] === 'lab' && h.route[1] === 'fermentation')).toBe(true);
    expect(searchAll('tardigrade', 'en').some((h) => h.kind === 'story')).toBe(true);
    expect(searchAll('quest', 'en')[0]?.kind).toBe('page');
    expect(searchAll('paramecum', 'en').some((h) => h.route[1] === 'paramecium')).toBe(true);
    expect(searchAll('', 'hu')).toEqual([]);
    expect(searchAll('zzzzqqqq', 'hu')).toEqual([]);
  });
});

import { makeRound } from '../scope/Identify';
describe('identify game', () => {
  it('builds deterministic rounds with 4 distinct options including the answer', () => {
    for (const seed of [1, 7, 42, 999, 123456]) {
      const r = makeRound(seed);
      expect(r).toEqual(makeRound(seed));
      expect(new Set(r.options).size).toBe(4);
      expect(r.options).toContain(r.answer);
      for (const id of r.options) expect(entityById(id), id).toBeDefined();
    }
  });
});
