import { useEffect, useMemo, useRef, useState } from 'react';
import { entityById } from '../core/content';
import { OBJECTIVES, fovWidthM } from '../core/optics';
import { mulberry32 } from '../core/quiz';
import { useStore } from '../core/store';
import { href } from '../ui/useHashRoute';
import { drawScope } from './draw';
import { buildSpecimens, slides } from './slides';

const SIZE = 360;
const OBJ = OBJECTIVES[2]!; // 40×: enough to see shape, small enough to need a guess

export interface Round { slideIdx: number; specimenIdx: number; options: string[]; answer: string }

/** Deterministic round: a specimen from a slide plus 3 other organisms as choices. */
export function makeRound(seed: number): Round {
  const rnd = mulberry32(seed);
  const slideIdx = Math.floor(rnd() * slides.length);
  const specimens = buildSpecimens(slides[slideIdx]!);
  const specimenIdx = Math.floor(rnd() * specimens.length);
  const answer = specimens[specimenIdx]!.entityId;
  const pool = [...new Set(slides.flatMap((s) => s.items.map((i) => i.entityId)))].filter((id) => id !== answer && entityById(id));
  const options = [answer];
  while (options.length < 4 && pool.length) options.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]!);
  options.sort(() => rnd() - 0.5);
  return { slideIdx, specimenIdx, options, answer };
}

export function Identify() {
  const { save, addXp } = useStore();
  const hu = save.lang === 'hu';
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e6));
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState({ ok: 0, n: 0 });
  const round = useMemo(() => makeRound(seed), [seed]);
  const slide = slides[round.slideIdx]!;
  const specimens = useMemo(() => buildSpecimens(slide), [slide]);
  const sp = specimens[round.specimenIdx]!;
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    drawScope(ctx, slide, specimens, { size: SIZE, centerX: sp.x, centerY: sp.y, focusZ: sp.z, objective: OBJ, fov: fovWidthM(OBJ), mode: 'brightfield', contrast: 0.6 });
  }, [slide, specimens, sp]);

  const choose = (id: string) => {
    if (picked) return;
    setPicked(id);
    setScore((s) => ({ ok: s.ok + (id === round.answer ? 1 : 0), n: s.n + 1 }));
    if (id === round.answer) addXp(2);
  };
  const next = () => { setPicked(null); setSeed(Math.floor(Math.random() * 1e6)); };
  const ans = entityById(round.answer);

  return (
    <section aria-labelledby="idf-h">
      <h1 id="idf-h">{hu ? 'Azonosítsd a mintát' : 'Identify the specimen'}</h1>
      <p className="muted">{hu ? 'Szimulált látómező, 40× nagyítás. Melyik élőlény van a közepén? (Játék, nem diagnosztika.)' : 'Simulated view at 40×. Which organism is in the centre? (A game, not diagnostics.)'}</p>
      <div className="scope-view" style={{ maxWidth: SIZE }}>
        <canvas ref={canvas} width={SIZE} height={SIZE} role="img" aria-label={hu ? 'Ismeretlen minta a látómező közepén' : 'Unknown specimen at the centre of the view'} style={{ width: '100%', height: 'auto' }} />
      </div>
      <div className="row" role="group" aria-label={hu ? 'Válaszok' : 'Choices'}>
        {round.options.map((id) => {
          const e = entityById(id);
          const state = picked ? (id === round.answer ? 'ok' : id === picked ? 'bad' : '') : '';
          return <button key={id} type="button" disabled={!!picked} data-state={state} aria-pressed={picked === id} onClick={() => choose(id)}>{e?.name[save.lang] ?? id}</button>;
        })}
      </div>
      <p role="status" data-testid="identify-status">
        {picked && (picked === round.answer ? (hu ? 'Helyes! +2 XP ' : 'Correct! +2 XP ') : (hu ? `Nem ez. A helyes: ${ans?.name[save.lang]}. ` : `Not this one. Answer: ${ans?.name[save.lang]}. `))}
        {score.n > 0 && `${score.ok} / ${score.n}`}
      </p>
      <div className="row">
        {picked && <button type="button" onClick={next}>{hu ? 'Következő' : 'Next'}</button>}
        {picked && ans && <a href={href('dex', ans.slug)}>{hu ? 'Adatlap' : 'Datasheet'}</a>}
      </div>
    </section>
  );
}
