import type { Quiz, QuizQuestion } from './types';

/** Small deterministic PRNG so tests (and "deterministic mode") are reproducible. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled<T>(items: readonly T[], seed: number): T[] {
  const out = [...items];
  const rnd = mulberry32(seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export interface Answered {
  questionId: string;
  chosen: number;
}

export function isCorrect(q: QuizQuestion, chosen: number): boolean {
  return Number.isInteger(chosen) && chosen === q.correct;
}

export interface QuizResult {
  total: number;
  correct: number;
  percent: number;
  xp: number;
}

export const XP_PER_CORRECT = 10;
export const XP_PERFECT_BONUS = 5;

export function scoreQuiz(quiz: Quiz, answers: Answered[]): QuizResult {
  const byId = new Map(quiz.questions.map((q) => [q.id, q]));
  const seen = new Set<string>();
  let correct = 0;
  for (const a of answers) {
    const q = byId.get(a.questionId);
    if (!q || seen.has(a.questionId)) continue; // unknown or duplicate answers are ignored
    seen.add(a.questionId);
    if (isCorrect(q, a.chosen)) correct++;
  }
  const total = quiz.questions.length;
  const percent = total === 0 ? 0 : Math.round((correct / total) * 100);
  const xp = correct * XP_PER_CORRECT + (total > 0 && correct === total ? XP_PERFECT_BONUS : 0);
  return { total, correct, percent, xp };
}
