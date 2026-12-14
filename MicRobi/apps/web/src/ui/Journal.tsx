import { entityById } from '../core/content';
import { useStore } from '../core/store';
import { href } from './useHashRoute';

/** Discovery journal: built from the local save only. */
export function Journal() {
  const { save } = useStore();
  const lang = save.lang;
  const hu = lang === 'hu';
  const items = [...save.journal].reverse();
  const fmt = (iso: string) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(lang === 'hu' ? 'hu-HU' : 'en-GB');
  };
  return (
    <section aria-labelledby="j-h">
      <h1 id="j-h">{hu ? 'Felfedezőnapló' : 'Discovery journal'}</h1>
      <p className="muted">{hu ? 'Itt látod, mit nyitottál meg. Az adatok csak ezen az eszközön vannak.' : 'See what you have opened. The data stays on this device only.'}</p>
      {items.length === 0 ? (
        <p>{hu ? 'Még üres. Nyiss meg egy adatlapot a MicroDexben!' : 'Still empty. Open a datasheet in MicroDex!'}</p>
      ) : (
        <ol className="journal" data-testid="journal">
          {items.map((j, i) => {
            const e = entityById(j.entityId);
            return e ? (
              <li key={`${j.at}-${i}`}>
                <a href={href('dex', e.slug)}>{e.name[lang]}</a> <span className="muted">· {fmt(j.at)}</span>
                {save.favorites.includes(e.id) && <span className="badge"> ★</span>}
              </li>
            ) : null;
          })}
        </ol>
      )}
    </section>
  );
}
