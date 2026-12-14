import { entityById } from '../core/content';
import { paths, pathProgress, stepDone, type Step } from '../core/academy';
import { stories } from '../core/stories';
import { useStore } from '../core/store';
import { SIM_TEXTS } from '../lab/texts';
import { href } from './useHashRoute';

function describe(s: Step, lang: 'hu' | 'en'): { label: string; kind: string; link: string } {
  const hu = lang === 'hu';
  switch (s.type) {
    case 'entity': {
      const e = entityById(s.ref);
      return { label: e?.name[lang] ?? s.ref, kind: 'MicroDex', link: href('dex', e?.slug) };
    }
    case 'story': return { label: stories.find((x) => x.id === s.ref)?.title[lang] ?? s.ref, kind: 'MicroStories', link: href('stories', s.ref) };
    case 'lab': return { label: SIM_TEXTS.find((x) => x.id === s.ref)?.title[lang] ?? s.ref, kind: 'MicroLab', link: href('lab', s.ref) };
    case 'immune': return { label: hu ? 'Immunválasz és kvíz' : 'Immune response and quiz', kind: 'Immune Nexus', link: href('immune') };
  }
}

export function Academy({ id }: { id?: string }) {
  const { save } = useStore();
  const lang = save.lang;
  const hu = lang === 'hu';
  const path = paths.find((p) => p.id === id);
  if (path) {
    const pr = pathProgress(path, save);
    return (
      <section aria-labelledby="ac-h">
        <p><a href={href('academy')}>← {hu ? 'Vissza az útvonalakhoz' : 'Back to paths'}</a></p>
        <h1 id="ac-h">{path.title[lang]}</h1>
        <p>{path.summary[lang]}</p>
        <p role="status" data-testid="path-progress">{hu ? 'Haladás' : 'Progress'}: <strong>{pr.done}/{pr.total}</strong></p>
        <progress max={pr.total} value={pr.done} aria-label={hu ? 'Haladás' : 'Progress'} />
        <ol className="steps">
          {path.steps.map((s, i) => {
            const d = describe(s, lang);
            const done = stepDone(s, save);
            return (
              <li key={i}>
                <a href={d.link}>{d.label}</a> <span className="muted">({d.kind})</span>{' '}
                {done ? <span className="badge ok">✓ {hu ? 'kész' : 'done'}</span> : <span className="muted">{hu ? 'még hátra' : 'to do'}</span>}
              </li>
            );
          })}
        </ol>
        <p className="muted">{hu ? 'Lépés teljesítése: MicroDex – megnyitás; mese – végigolvasás és kérdés; labor és immun – a kvíz helyes megoldása.' : 'Completing a step: MicroDex – open it; story – read to the end and answer; lab and immune – answer the quiz correctly.'}</p>
      </section>
    );
  }
  return (
    <section aria-labelledby="ac-h">
      <h1 id="ac-h">MicroAcademy</h1>
      <p className="muted">{hu ? 'Tanulási útvonalak a meglévő modulokból. A haladás csak ezen az eszközön, a mentésedben él.' : 'Learning paths built from the existing modules. Progress lives only on this device, in your save.'}</p>
      <ul className="cards">
        {paths.map((p) => {
          const pr = pathProgress(p, save);
          return (
            <li key={p.id}>
              <a className="card" href={href('academy', p.id)}>
                <strong>{p.title[lang]}</strong>
                <span>{p.summary[lang]}</span>
                <span className="badge">{pr.done}/{pr.total}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
