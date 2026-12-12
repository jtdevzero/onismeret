import { describe, expect, it } from 'vitest';
import { STORAGE_KEY, checksum, defaultSave, eraseAll, loadSave, migrate, parseSave, persist, sanitize, serialize, type StorageLike } from '../core/save';

const mem = (): StorageLike & { map: Map<string, string> } => {
  const map = new Map<string, string>();
  return { map, getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v), removeItem: (k) => void map.delete(k) };
};

describe('save', () => {
  it('round-trips', () => {
    const d = { ...defaultSave(), xp: 42, lang: 'en' as const, discovered: ['a'] };
    const r = parseSave(serialize(d));
    expect(r.ok && r.data).toEqual(d);
  });
  it('detects tampering/corruption by checksum', () => {
    const text = serialize({ ...defaultSave(), xp: 10 }).replace('"xp":10', '"xp":9999');
    expect(parseSave(text)).toEqual({ ok: false, reason: 'corrupt' });
  });
  it('rejects garbage, wrong shapes, oversize and future versions', () => {
    expect(parseSave('not json')).toEqual({ ok: false, reason: 'invalid' });
    expect(parseSave('null')).toEqual({ ok: false, reason: 'invalid' });
    expect(parseSave('{}')).toEqual({ ok: false, reason: 'invalid' });
    expect(parseSave('x'.repeat(2_000_001))).toEqual({ ok: false, reason: 'invalid' });
    const future = JSON.stringify({ version: 99, data: {}, checksum: 'x' });
    expect(parseSave(future)).toEqual({ ok: false, reason: 'unsupported' });
  });
  it('sanitizes hostile values', () => {
    const d = sanitize({ lang: 'xx', theme: '<script>', ageMode: 5, xp: -5, discovered: [1, 'a'], favorites: ['a', 'a'], quizBest: { q: 5, bad: 'x', big: 1e9 }, journal: [{ at: 1 }, { at: 't', entityId: 'e' }] })!;
    expect(d.lang).toBe('hu');
    expect(d.theme).toBe('wonder');
    expect(d.ageMode).toBe('junior');
    expect(d.xp).toBe(0);
    expect(d.discovered).toEqual([]);
    expect(d.favorites).toEqual(['a']);
    expect(d.quizBest).toEqual({ q: 5 });
    expect(d.journal).toEqual([{ at: 't', entityId: 'e' }]);
    expect(sanitize(null)).toBeNull();
    expect(sanitize([])).not.toBeNull();
  });
  it('caps absurd xp', () => {
    expect(sanitize({ xp: 1e12 })!.xp).toBe(1_000_000);
  });
  it('migrates v1 saves (level -> ageMode)', () => {
    const v1 = { lang: 'en', theme: 'nexus', level: 'young', xp: 12 };
    const text = JSON.stringify({ version: 1, data: v1, checksum: checksum(JSON.stringify(v1)) });
    const r = parseSave(text);
    expect(r.ok && r.migrated).toBe(true);
    expect(r.ok && r.data.ageMode).toBe('young');
    expect(r.ok && r.data.xp).toBe(12);
    expect(migrate(0, {})).toBeNull();
    expect(migrate(1.5, {})).toBeNull();
    expect(migrate(1, 'str')).toBeNull();
  });
  it('loads defaults and flags recovery on a damaged stored save', () => {
    const s = mem();
    expect(loadSave(s)).toEqual({ data: defaultSave(), recovered: false });
    s.setItem(STORAGE_KEY, '{broken');
    expect(loadSave(s)).toEqual({ data: defaultSave(), recovered: true });
  });
  it('persists and erases', () => {
    const s = mem();
    expect(persist(s, { ...defaultSave(), xp: 3 })).toBe(true);
    expect(loadSave(s).data.xp).toBe(3);
    eraseAll(s);
    expect(s.map.size).toBe(0);
  });
  it('survives a throwing storage (quota/private mode)', () => {
    const bad: StorageLike = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); }, removeItem: () => { throw new Error('x'); } };
    expect(persist(bad, defaultSave())).toBe(false);
    expect(loadSave(bad).data).toEqual(defaultSave());
    expect(() => eraseAll(bad)).not.toThrow();
  });
});
