import { entities } from '../core/content';
import { useStore } from '../core/store';

/** Printable cards: one per datasheet. Only the name, size and a short note are printed. */
export function Cards() {
  const { save } = useStore();
  const lang = save.lang;
  const hu = lang === 'hu';
  const mm = (e: (typeof entities)[number]) => {
    const f = (m: number) => (m >= 1e-3 ? `${+(m * 1e3).toPrecision(2)} mm` : m >= 1e-6 ? `${+(m * 1e6).toPrecision(2)} µm` : `${+(m * 1e9).toPrecision(2)} nm`);
    return e.sizeMeters.min === e.sizeMeters.max ? f(e.sizeMeters.min) : `${f(e.sizeMeters.min)} – ${f(e.sizeMeters.max)}`;
  };
  return (
    <section aria-labelledby="c-h">
      <h1 id="c-h">{hu ? 'Nyomtatható kártyák' : 'Printable cards'}</h1>
      <p className="muted no-print">{hu ? 'Nyomtatás: a böngésző nyomtatás funkciójával. Minden kártya egy rövid, egyszerű összefoglaló (draft tartalom).' : 'Print with your browser’s print function. Each card is a short, simple summary (draft content).'}</p>
      <p className="no-print"><button type="button" onClick={() => window.print()}>{hu ? 'Nyomtatás' : 'Print'}</button></p>
      <ul className="cardsheet">
        {entities.map((e) => (
          <li key={e.id} className="printcard">
            <h2>{e.name[lang]}</h2>
            <p className="muted"><em>{e.scientificName}</em> · {mm(e)}</p>
            <p>{e.explain.junior[lang]}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
