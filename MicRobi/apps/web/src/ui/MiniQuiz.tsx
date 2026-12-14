import { useState } from 'react';
import { useStore } from '../core/store';
import type { Bilingual } from '../core/types';

export interface MiniQ { q: Bilingual; options: Bilingual[]; correct: number; why: Bilingual }

/** One question; 5 points once per storage key, so nobody can farm points by repeating it. */
export function MiniQuiz({ qkey, item }: { qkey: string; item: MiniQ }) {
  const { save, update, addXp } = useStore();
  const lang = save.lang;
  const hu = lang === 'hu';
  const [chosen, setChosen] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const check = () => {
    setChecked(true);
    if (chosen === item.correct && !(save.quizBest[qkey] ?? 0)) {
      addXp(5);
      update({ quizBest: { ...save.quizBest, [qkey]: 5 } });
    }
  };
  return (
    <fieldset>
      <legend>{item.q[lang]}</legend>
      {item.options.map((o, i) => (
        <label key={i} className={`opt ${checked ? (i === item.correct ? 'right' : i === chosen ? 'wrong' : '') : ''}`}>
          <input type="radio" name={qkey} checked={chosen === i} disabled={checked} onChange={() => setChosen(i)} />
          {o[lang]}
        </label>
      ))}
      {!checked ? <button type="button" disabled={chosen === null} onClick={check}>{hu ? 'Ellenőrzés' : 'Check'}</button>
        : <p role="status"><strong>{chosen === item.correct ? (hu ? 'Helyes! ' : 'Correct! ') : (hu ? 'Nem egészen. ' : 'Not quite. ')}</strong>{item.why[lang]}</p>}
    </fieldset>
  );
}
