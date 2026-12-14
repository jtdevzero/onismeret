import { useMemo, useState } from 'react';
import { quizzes } from '../core/content';
import { isCorrect } from '../core/quiz';
import { dailyPick, dayKey, dueIds, record } from '../core/review';
import { useStore } from '../core/store';

/** Spaced review of missed questions; with nothing due, three daily questions. No XP here, so it cannot be farmed. */
export function Review() {
  const { save, update } = useStore();
  const lang = save.lang;
  const hu = lang === 'hu';
  const today = dayKey(new Date());
  const all = useMemo(() => quizzes.flatMap((q) => q.questions), []);
  const [queue] = useState<string[]>(() => {
    const due = dueIds(save.review, today);
    return due.length ? due : dailyPick(all, today, 3).map((q) => q.id);
  });
  const [idx, setIdx] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [right, setRight] = useState(0);
  const wasDue = useMemo(() => dueIds(save.review, today).length > 0, []); // eslint-disable-line react-hooks/exhaustive-deps
  const q = all.find((x) => x.id === queue[idx]);
  const finished = idx >= queue.length;

  const check = () => {
    if (!q || chosen === null) return;
    setChecked(true);
    const ok = isCorrect(q, chosen);
    if (ok) setRight((r) => r + 1);
    update({ review: record(save.review, q.id, ok, today) });
  };
  const next = () => { setIdx(idx + 1); setChosen(null); setChecked(false); };

  return (
    <section aria-labelledby="rv-h">
      <h1 id="rv-h">{hu ? 'Ismétlés' : 'Review'}</h1>
      <p className="muted">
        {wasDue
          ? (hu ? 'Ezeket a kérdéseket korábban elrontottad; az ismétlésük most esedékes.' : 'You missed these questions earlier; they are due for review now.')
          : (hu ? 'Nincs esedékes ismétlés, ezért a mai 3 kérdés jön. Az elrontottak később visszatérnek.' : 'Nothing is due, so here are today’s 3 questions. Missed ones will come back later.')}
      </p>
      <p role="status" data-testid="review-left">{hu ? 'Tanulandó (visszatérő) kérdés' : 'Questions in your review list'}: <strong>{Object.keys(save.review).length}</strong></p>
      {finished ? (
        <div role="status"><h2>{hu ? 'Kész!' : 'Done!'}</h2><p>{right} / {queue.length}</p></div>
      ) : q ? (
        <form onSubmit={(e) => e.preventDefault()}>
          <p className="muted">{idx + 1} / {queue.length}</p>
          <fieldset>
            <legend>{q.text[lang]}</legend>
            {q.options.map((o, i) => (
              <label key={i} className={`opt ${checked ? (i === q.correct ? 'right' : i === chosen ? 'wrong' : '') : ''}`}>
                <input type="radio" name={`rv-${q.id}`} checked={chosen === i} disabled={checked} onChange={() => setChosen(i)} />
                {o[lang]}
              </label>
            ))}
          </fieldset>
          {checked && chosen !== null && <p role="status"><strong>{isCorrect(q, chosen) ? (hu ? 'Helyes! ' : 'Correct! ') : (hu ? 'Nem egészen. ' : 'Not quite. ')}</strong>{q.explanation[lang]}</p>}
          {!checked ? <button type="button" disabled={chosen === null} onClick={check}>{hu ? 'Ellenőrzés' : 'Check'}</button> : <button type="button" onClick={next}>{hu ? 'Tovább' : 'Next'}</button>}
        </form>
      ) : null}
    </section>
  );
}
