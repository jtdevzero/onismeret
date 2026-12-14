import { isDayKey, type ReviewState } from './review';
import type { AgeMode, ColorMode, ContrastMode, FontScale, Lang, ThemeId } from './types';

export const SAVE_VERSION = 2;
export const STORAGE_KEY = 'microvita.save';

export interface SaveData {
  lang: Lang;
  theme: ThemeId;
  mode: ColorMode;
  fontScale: FontScale;
  readable: boolean;
  contrast: ContrastMode;
  review: ReviewState;
  ageMode: AgeMode;
  xp: number;
  discovered: string[];
  favorites: string[];
  quizBest: Record<string, number>;
  journal: { at: string; entityId: string }[];
  storiesDone: string[];
}

export interface SaveFile {
  version: number;
  data: SaveData;
  checksum: string;
}

export const defaultSave = (): SaveData => ({
  lang: 'hu',
  theme: 'wonder',
  mode: 'auto',
  fontScale: 'normal',
  readable: false,
  contrast: 'normal',
  review: {},
  ageMode: 'junior',
  xp: 0,
  discovered: [],
  favorites: [],
  quizBest: {},
  journal: [],
  storiesDone: [],
});

/** FNV-1a over the JSON text. Detects accidental corruption; it is NOT a security measure. */
export function checksum(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

const LANGS: Lang[] = ['hu', 'en'];
const THEMES: ThemeId[] = ['wonder', 'science', 'nexus'];
const MODES: ColorMode[] = ['auto', 'light', 'dark'];
const AGES: AgeMode[] = ['little', 'junior', 'young', 'adult', 'expert', 'teacher'];

const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string');

/** Validates and normalises untrusted data; returns null when unusable. */
export function sanitize(raw: unknown): SaveData | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const d = defaultSave();
  if (LANGS.includes(r.lang as Lang)) d.lang = r.lang as Lang;
  if (THEMES.includes(r.theme as ThemeId)) d.theme = r.theme as ThemeId;
  if (MODES.includes(r.mode as ColorMode)) d.mode = r.mode as ColorMode;
  if (r.fontScale === 'normal' || r.fontScale === 'large' || r.fontScale === 'xlarge') d.fontScale = r.fontScale;
  if (typeof r.readable === 'boolean') d.readable = r.readable;
  if (r.contrast === 'normal' || r.contrast === 'high') d.contrast = r.contrast;
  if (typeof r.review === 'object' && r.review !== null && !Array.isArray(r.review)) {
    for (const [k, v] of Object.entries(r.review).slice(0, 500)) {
      const it = v as { box?: unknown; due?: unknown };
      if (typeof it === 'object' && it !== null && Number.isInteger(it.box) && (it.box as number) >= 0 && (it.box as number) < 4 && isDayKey(it.due)) d.review[k] = { box: it.box as number, due: it.due };
    }
  }
  if (AGES.includes(r.ageMode as AgeMode)) d.ageMode = r.ageMode as AgeMode;
  if (typeof r.xp === 'number' && Number.isFinite(r.xp) && r.xp >= 0)
    d.xp = Math.min(Math.floor(r.xp), 1_000_000);
  if (isStringArray(r.discovered)) d.discovered = [...new Set(r.discovered)].slice(0, 1000);
  if (isStringArray(r.favorites)) d.favorites = [...new Set(r.favorites)].slice(0, 1000);
  if (isStringArray(r.storiesDone)) d.storiesDone = [...new Set(r.storiesDone)].slice(0, 200);
  if (typeof r.quizBest === 'object' && r.quizBest !== null && !Array.isArray(r.quizBest)) {
    for (const [k, v] of Object.entries(r.quizBest)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 10000) d.quizBest[k] = v;
    }
  }
  if (Array.isArray(r.journal)) {
    d.journal = r.journal
      .filter(
        (j): j is { at: string; entityId: string } =>
          typeof j === 'object' &&
          j !== null &&
          typeof (j as { at?: unknown }).at === 'string' &&
          typeof (j as { entityId?: unknown }).entityId === 'string',
      )
      .slice(-500);
  }
  return d;
}

/** Migrates older save payloads to the current shape. */
export function migrate(version: number, data: unknown): SaveData | null {
  if (!Number.isInteger(version) || version < 1 || version > SAVE_VERSION) return null;
  if (version === 1 && typeof data === 'object' && data !== null) {
    // v1 stored `level` as a string and had no journal / ageMode.
    const d = { ...(data as Record<string, unknown>) };
    if (typeof d.level === 'string' && (AGES as string[]).includes(d.level)) d.ageMode = d.level;
    delete d.level;
    return sanitize(d);
  }
  return sanitize(data);
}

export function serialize(data: SaveData): string {
  const body = JSON.stringify(data);
  const file: SaveFile = { version: SAVE_VERSION, data, checksum: checksum(body) };
  return JSON.stringify(file);
}

export type ParseResult =
  | { ok: true; data: SaveData; migrated: boolean }
  | { ok: false; reason: 'invalid' | 'corrupt' | 'unsupported' };

export function parseSave(text: string): ParseResult {
  if (typeof text !== 'string' || text.length > 2_000_000) return { ok: false, reason: 'invalid' };
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  if (typeof file !== 'object' || file === null) return { ok: false, reason: 'invalid' };
  const f = file as Partial<SaveFile>;
  if (typeof f.version !== 'number' || typeof f.checksum !== 'string' || f.data === undefined)
    return { ok: false, reason: 'invalid' };
  if (f.version > SAVE_VERSION || f.version < 1) return { ok: false, reason: 'unsupported' };
  if (checksum(JSON.stringify(f.data)) !== f.checksum) return { ok: false, reason: 'corrupt' };
  const data = migrate(f.version, f.data);
  if (!data) return { ok: false, reason: 'invalid' };
  return { ok: true, data, migrated: f.version !== SAVE_VERSION };
}

export interface StorageLike {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

export function loadSave(storage: StorageLike): { data: SaveData; recovered: boolean } {
  let text: string | null = null;
  try {
    text = storage.getItem(STORAGE_KEY);
  } catch {
    return { data: defaultSave(), recovered: false };
  }
  if (text === null) return { data: defaultSave(), recovered: false };
  const res = parseSave(text);
  if (res.ok) return { data: res.data, recovered: false };
  return { data: defaultSave(), recovered: true };
}

export function persist(storage: StorageLike, data: SaveData): boolean {
  try {
    storage.setItem(STORAGE_KEY, serialize(data));
    return true;
  } catch {
    return false; // quota or private mode: app keeps working in memory
  }
}

export function eraseAll(storage: StorageLike): void {
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    /* nothing to erase */
  }
}
