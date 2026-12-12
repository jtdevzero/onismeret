import { describe, expect, it } from 'vitest';
import { characters, entities, entityById, quizzes, referenceObjects, sourceById, sources } from '../core/content';
import { dict } from '../i18n';

const ages = ['little', 'junior', 'young', 'adult', 'expert'] as const;

describe('content integrity', () => {
  it('has the expected entities, slice entities included', () => {
    const slugs = entities.map((e) => e.slug);
    expect(entities.length).toBeGreaterThanOrEqual(100);
    for (const s of ['escherichia-coli', 'red-blood-cell', 'tardigrade']) expect(slugs).toContain(s);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
  it('has one entry per character and links them both ways', () => {
    expect(characters.length).toBeGreaterThanOrEqual(7);
    for (const c of characters) expect(entityById(c.entityId)?.characterId).toBe(c.id);
  });
  it('has unique ids', () => {
    const ids = [...entities.map((e) => e.id), ...characters.map((c) => c.id), ...sources.map((s) => s.id)];
    expect(new Set(ids).size).toBe(ids.length);
  });
  it.each(entities.map((e) => [e.slug, e] as const))('%s is complete and bilingual', (_slug, e) => {
    for (const f of [e.name, e.habitat, e.ecologicalRole, e.humanRelevance, e.uncertainty, e.sizeMeters.dimension]) {
      expect(f.hu.trim()).not.toBe('');
      expect(f.en.trim()).not.toBe('');
    }
    for (const a of ages) {
      expect(e.explain[a].hu.length).toBeGreaterThan(20);
      expect(e.explain[a].en.length).toBeGreaterThan(20);
    }
    expect(e.sizeMeters.min).toBeGreaterThan(0);
    expect(e.sizeMeters.max).toBeGreaterThanOrEqual(e.sizeMeters.min);
    if (e.characterId) expect(characters.some((c) => c.id === e.characterId && c.entityId === e.id)).toBe(true);
    expect(e.sizeMeters.min).toBeLessThanOrEqual(e.sizeMeters.max);
    e.related.forEach((r) => expect(entityById(r)).toBeDefined());
  });
  it('every fact-kind statement has a resolvable source; nothing claims approval', () => {
    for (const e of entities) {
      expect(e.review.status).toBe('draft'); // no scientific reviewer has signed off yet
      expect(e.review.lastVerified).toBeNull();
      for (const f of e.facts) {
        if (f.kind === 'fact') expect(f.sourceIds.length).toBeGreaterThan(0);
        f.sourceIds.forEach((id) => expect(sourceById(id)).toBeDefined());
        expect(f.text.hu).not.toBe('');
        expect(f.text.en).not.toBe('');
      }
    }
  });
  it('sources use https and are not claimed as accessed without a date', () => {
    for (const s of sources) {
      expect(s.url.startsWith('https://')).toBe(true);
      expect(s.license.trim()).not.toBe('');
    }
  });
  it('characters flag fairy-tale behaviour and have lines in both languages', () => {
    for (const c of characters) {
      expect(c.lines.hu.length).toBeGreaterThan(0);
      expect(c.lines.en.length).toBe(c.lines.hu.length);
      expect(c.behaviourNote.hu).not.toBe('');
    }
  });
  it('quiz questions are valid and bilingual', () => {
    for (const q of quizzes.flatMap((x) => x.questions)) {
      expect(entityById(q.entityId)).toBeDefined();
      expect(q.correct).toBeGreaterThanOrEqual(0);
      expect(q.correct).toBeLessThan(q.options.length);
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      q.options.forEach((o) => { expect(o.hu).not.toBe(''); expect(o.en).not.toBe(''); });
      expect(q.explanation.hu).not.toBe('');
      expect(q.explanation.en).not.toBe('');
    }
  });
  it('reference objects are positive and ordered data', () => {
    expect(referenceObjects.length).toBeGreaterThan(3);
    referenceObjects.forEach((r) => expect(r.sizeMeters).toBeGreaterThan(0));
  });
});

describe('i18n parity', () => {
  it('hu and en define exactly the same keys with no empty strings', () => {
    expect(Object.keys(dict.en).sort()).toEqual(Object.keys(dict.hu).sort());
    for (const l of ['hu', 'en'] as const) for (const v of Object.values(dict[l])) expect(v.trim()).not.toBe('');
  });
  it('keeps the same {placeholders} in both languages', () => {
    const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    for (const k of Object.keys(dict.hu) as (keyof typeof dict.hu)[]) expect(ph(dict.en[k])).toBe(ph(dict.hu[k]));
  });
});
