import data from '../../../../content/academy/paths.json';
import type { Bilingual } from './types';
import type { SaveData } from './save';

export type StepType = 'entity' | 'story' | 'lab' | 'immune';
export interface Step { type: StepType; ref: string }
export interface LearningPath { id: string; title: Bilingual; summary: Bilingual; steps: Step[] }
export const paths = data as unknown as LearningPath[];

/** Completion is derived from the save; nothing extra is stored or tracked. */
export function stepDone(s: Step, save: SaveData): boolean {
  switch (s.type) {
    case 'entity': return save.discovered.includes(s.ref);
    case 'story': return save.storiesDone.includes(s.ref);
    case 'lab': return (save.quizBest[`lab_${s.ref}_0`] ?? 0) > 0;
    case 'immune': return [0, 1, 2, 3].some((i) => (save.quizBest[`immune_${i}`] ?? 0) > 0);
  }
}
export function pathProgress(p: LearningPath, save: SaveData): { done: number; total: number } {
  return { done: p.steps.filter((s) => stepDone(s, save)).length, total: p.steps.length };
}
