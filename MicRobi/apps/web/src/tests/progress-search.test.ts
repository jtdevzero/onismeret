import { describe, expect, it } from 'vitest';
import { levelForXp, nextRank, rankForXp } from '../core/progress';
import { levenshtein, searchEntities } from '../core/search';
import { entities } from '../core/content';

describe('progress', () => {
  it('maps xp to ranks and levels', () => {
    expect(rankForXp(0).id).toBe('curious-explorer');
    expect(rankForXp(40).id).toBe('micro-scout');
    expect(rankForXp(10_000).id).toBe('microbiologist');
    expect(rankForXp(-5).id).toBe('curious-explorer');
    expect(rankForXp(NaN).id).toBe('curious-explorer');
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(40)).toBe(3);
    expect(nextRank(0)?.id).toBe('micro-scout');
    expect(nextRank(500)).toBeNull();
  });
});

describe('search', () => {
  it('finds by name, scientific name, synonym and ignores accents', () => {
    expect(searchEntities(entities, 'coli', 'en').map((e) => e.slug)).toContain('escherichia-coli');
    expect(searchEntities(entities, 'vizimedve', 'hu').map((e) => e.slug)).toEqual(['tardigrade']);
    expect(searchEntities(entities, 'EritroCITA', 'hu').map((e) => e.slug)).toEqual(['red-blood-cell']);
  });
  it('tolerates a typo for longer words only', () => {
    expect(searchEntities(entities, 'tardigade', 'en').map((e) => e.slug)).toEqual(['tardigrade']);
    expect(searchEntities(entities, 'xyz', 'en')).toEqual([]);
  });
  it('returns everything for an empty query', () => {
    expect(searchEntities(entities, '  ', 'en')).toHaveLength(entities.length);
  });
  it('computes edit distance with early exit', () => {
    expect(levenshtein('kitten', 'sitten', 2)).toBe(1);
    expect(levenshtein('abc', 'abcdefgh', 2)).toBeGreaterThan(2);
  });
});
