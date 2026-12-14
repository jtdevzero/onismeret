import { mulberry32 } from './quiz';

/** Simple spaced repetition: a missed question returns after 1, 3, 7 and 14 days, then counts as learned. */
export const INTERVALS = [1, 3, 7, 14];
export interface ReviewItem { box: number; due: string }
export type ReviewState = Record<string, ReviewItem>;

const pad = (n: number) => String(n).padStart(2, '0');
export const dayKey = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return dayKey(new Date(y, m - 1, d + n));
}
export const isDayKey = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);

export function record(state: ReviewState, qid: string, correct: boolean, today: string): ReviewState {
  const cur = state[qid];
  if (!correct) return { ...state, [qid]: { box: 0, due: addDays(today, INTERVALS[0]!) } };
  if (!cur) return state;
  const box = cur.box + 1;
  if (box >= INTERVALS.length) {
    const rest = { ...state };
    delete rest[qid];
    return rest;
  }
  return { ...state, [qid]: { box, due: addDays(today, INTERVALS[box]!) } };
}

export const dueIds = (state: ReviewState, today: string): string[] =>
  Object.entries(state).filter(([, v]) => v.due <= today).sort((a, b) => a[1].due.localeCompare(b[1].due) || a[0].localeCompare(b[0])).map(([k]) => k);

/** The same few questions for everyone on a given day. */
export function dailyPick<T>(items: T[], today: string, n = 3): T[] {
  const rnd = mulberry32([...today].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7));
  const pool = [...items];
  const out: T[] = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]!);
  return out;
}
