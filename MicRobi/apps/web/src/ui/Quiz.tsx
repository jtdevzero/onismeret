import { useMemo, useState } from 'react';
import { quizzes } from '../core/content';
import { isCorrect, scoreQuiz, shuffled, type Answered } from '../core/quiz';
import { dayKey, record } from '../core/review';
import { useStore } from '../core/store';

export function Quiz() {
  const { t, save, update, addXp } = useStore();
  const lang = save.lang;
  const quiz = quizzes[0];
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9));
  const questions = useMemo(() => (quiz ? shuffled(quiz.questions, seed) : []), [quiz, seed]);
  const [started, setStarted] = useState(false);
  const [idx, setIdx] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [answers, setAnswers] = useState<Answered[]>([]);
  const [done, setDone] = useState<ReturnType<typeof scoreQuiz> | null>(null);
  if (!quiz) return null;
  const best = save.quizBest[quiz.id] ?? 0;
  const q = questions[idx];

  const restart = () => {
    setSeed(Math.floor(Math.random() * 1e9));
    setStarted(true); setIdx(0); setChosen(null); setChecked(false); setAnswers([]); setDone(null);
  };

  const finish = (all: Answered[]) => {
    const res = scoreQuiz(quiz, all);
    const gain = Math.max(0, res.xp - best); // only improvements earn points: no farming
    if (gain > 0) {
      addXp(gain);
      update({ quizBest: { ...save.quizBest, [quiz.id]: res.xp } });
    }
    setDone({ ...res, xp: gain });
  };

  const next = () => {
    if (!q || chosen === null) return;
    update({ review: record(save.review, q.id, isCorrect(q, chosen), dayKey(new Date())) });
    const all = [...answers, { questionId: q.id, chosen }];
    setAnswers(all);
    setChosen(null);
    setChecked(false);
    if (idx + 1 >= questions.length) finish(all);
    else setIdx(idx + 1);
  };

  return (
    <section aria-labelledby="quiz-h">
      <h1 id="quiz-h">{t('quiz.title')}: {quiz.title[lang]}</h1>
      {!started && (
        <>
          <p className="muted">{t('quiz.best')}: {best}</p>
          <button type="button" onClick={restart}>{t('quiz.start')}</button>
        </>
      )}
      {started && done && (
        <div role="status">
          <h2>{t('quiz.result')}</h2>
          <p>{done.correct} / {done.total} ({done.percent}%)</p>
          <p>{t('quiz.xp')}: {done.xp}</p>
          <button type="button" onClick={restart}>{t('quiz.again')}</button>
        </div>
      )}
      {started && !done && q && (
        <form onSubmit={(e) => e.preventDefault()}>
          <p className="muted">{t('quiz.question')} {idx + 1} / {questions.length}</p>
          <fieldset>
            <legend>{q.text[lang]}</legend>
            {q.options.map((o, i) => (
              <label key={i} className={`opt ${checked ? (i === q.correct ? 'right' : i === chosen ? 'wrong' : '') : ''}`}>
                <input type="radio" name={q.id} checked={chosen === i} disabled={checked} onChange={() => setChosen(i)} />
                {o[lang]}
              </label>
            ))}
          </fieldset>
          {checked && chosen !== null && (
            <p role="status">
              <strong>{isCorrect(q, chosen) ? t('quiz.right') : t('quiz.wrong')}</strong> {q.explanation[lang]}
            </p>
          )}
          {!checked ? (
            <button type="button" disabled={chosen === null} onClick={() => setChecked(true)}>{t('quiz.check')}</button>
          ) : (
            <button type="button" onClick={next}>{idx + 1 >= questions.length ? t('quiz.finish') : t('quiz.next')}</button>
          )}
        </form>
      )}
    </section>
  );
}
