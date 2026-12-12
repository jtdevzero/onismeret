import { useEffect, useRef, useState } from 'react';
import { searchAll, type HitKind } from '../core/globalsearch';
import { useStore } from '../core/store';
import { href } from './useHashRoute';

const KIND: Record<HitKind, [string, string]> = {
  entity: ['Adatlap', 'Datasheet'], story: ['Mese', 'Story'], lab: ['Labor', 'Lab'], path: ['Útvonal', 'Path'], page: ['Oldal', 'Page'],
};

/** Quick finder across datasheets, stories, labs, paths and pages. Index is built on first open. */
export default function SearchDialog({ onClose }: { onClose: () => void }) {
  const { save } = useStore();
  const lang = save.lang;
  const hu = lang === 'hu';
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const ref = useRef<HTMLInputElement>(null);
  const hits = searchAll(q, lang);
  useEffect(() => { ref.current?.focus(); }, []);
  useEffect(() => { setSel(0); }, [q]);
  const go = (i: number) => {
    const h = hits[i];
    if (!h) return;
    window.location.hash = href(h.route[0], h.route[1]);
    onClose();
  };
  return (
    <div className="search-back" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="search-box" role="dialog" aria-modal="true" aria-label={hu ? 'Keresés' : 'Search'}>
        <input
          ref={ref}
          type="search"
          value={q}
          placeholder={hu ? 'Keress adatlapot, mesét, labort…' : 'Search datasheets, stories, labs…'}
          aria-label={hu ? 'Keresés' : 'Search'}
          aria-controls="search-results"
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') onClose();
            else if (e.key === 'ArrowDown') { e.preventDefault(); setSel(Math.min(sel + 1, hits.length - 1)); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(Math.max(sel - 1, 0)); }
            else if (e.key === 'Enter') go(sel);
          }}
        />
        <ul id="search-results" aria-label={hu ? 'Találatok' : 'Results'}>
          {hits.map((h, i) => (
            <li key={`${h.kind}-${h.route.join('/')}`}>
              <button type="button" className={i === sel ? 'sel' : ''} aria-current={i === sel ? 'true' : undefined} onClick={() => go(i)}>
                <strong>{h.title[lang]}</strong> <span className="badge">{KIND[h.kind][hu ? 0 : 1]}</span>
                {h.sub && <em className="muted"> {h.sub}</em>}
              </button>
            </li>
          ))}
        </ul>
        {q && hits.length === 0 && <p role="status">{hu ? 'Nincs találat.' : 'No results.'}</p>}
        <p className="muted small">{hu ? 'Nyíl: választás · Enter: megnyitás · Esc: bezárás' : 'Arrows: choose · Enter: open · Esc: close'}</p>
      </div>
    </div>
  );
}
