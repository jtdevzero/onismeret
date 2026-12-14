import { describe, expect, it } from 'vitest';
import { mulberry32, scoreQuiz, shuffled } from '../core/quiz';
import { quizzes } from '../core/content';

const quiz = quizzes[0]!;

describe('quiz', () => {
  it('is deterministic for a fixed seed', () => {
    expect(mulberry32(42)()).toBe(mulberry32(42)());
    expect(shuffled([1, 2, 3, 4, 5], 7)).toEqual(shuffled([1, 2, 3, 4, 5], 7));
    expect([...shuffled([1, 2, 3, 4, 5], 7)].sort()).toEqual([1, 2, 3, 4, 5]);
  });
  it('scores all-correct with a perfect bonus', () => {
    const r = scoreQuiz(quiz, quiz.questions.map((q) => ({ questionId: q.id, chosen: q.correct })));
    expect(r.correct).toBe(quiz.questions.length);
    expect(r.percent).toBe(100);
    expect(r.xp).toBe(quiz.questions.length * 10 + 5);
  });
  it('scores all-wrong as zero', () => {
    const r = scoreQuiz(quiz, quiz.questions.map((q) => ({ questionId: q.id, chosen: (q.correct + 1) % q.options.length })));
    expect(r).toMatchObject({ correct: 0, percent: 0, xp: 0 });
  });
  it('ignores unknown and duplicate answers and invalid indexes', () => {
    const q = quiz.questions[0]!;
    const r = scoreQuiz(quiz, [
      { questionId: q.id, chosen: q.correct },
      { questionId: q.id, chosen: q.correct },
      { questionId: 'nope', chosen: 0 },
      { questionId: quiz.questions[1]!.id, chosen: 1.5 },
      { questionId: quiz.questions[2]!.id, chosen: -1 },
    ]);
    expect(r.correct).toBe(1);
  });
  it('handles an empty quiz', () => {
    expect(scoreQuiz({ id: 'x', title: { hu: '', en: '' }, questions: [] }, [])).toMatchObject({ total: 0, percent: 0, xp: 0 });
  });
});
