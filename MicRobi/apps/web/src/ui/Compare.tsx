import { useState } from 'react';
import { entities } from '../core/content';
import { describeRatio, formatLength } from '../core/scale';
import { useStore } from '../core/store';
import { ageKey } from './common';
import { href } from './useHashRoute';

export function Compare() {
  const { t, save } = useStore();
  const lang = save.lang;
  const [aId, setAId] = useState(entities[0]?.id ?? '');
  const [bId, setBId] = useState(entities[1]?.id ?? '');
  const a = entities.find((e) => e.id === aId);
  const b = entities.find((e) => e.id === bId);
  const mid = (e: { sizeMeters: { min: number; max: number } }) => Math.sqrt(e.sizeMeters.min * e.sizeMeters.max);
  const Pick = ({ value, set, label }: { value: string; set: (v: string) => void; label: string }) => (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(e) => set(e.target.value)}>
        {entities.map((e) => <option key={e.id} value={e.id}>{e.name[lang]}</option>)}
      </select>
    </label>
  );
  const rows: [string, (e: NonNullable<typeof a>) => string][] = [
    [t('dex.size'), (e) => `${formatLength(e.sizeMeters.min, lang)} – ${formatLength(e.sizeMeters.max, lang)} (${e.sizeMeters.dimension[lang]})`],
    [t('dex.habitat'), (e) => e.habitat[lang]],
    [t('dex.role'), (e) => e.ecologicalRole[lang]],
    [t('dex.taxonomy'), (e) => e.taxonomy.map((x) => x.name).join(' › ') || '–'],
    [t('dex.uncertainty'), (e) => e.uncertainty[lang]],
    [t('set.age'), (e) => e.explain[ageKey(save.ageMode)][lang]],
  ];
  return (
    <section aria-labelledby="cmp-h">
      <p><a href={href('dex')}>← {t('dex.back')}</a></p>
      <h1 id="cmp-h">{t('cmp.title')}</h1>
      <p className="muted">{t('cmp.pick')}</p>
      <div className="row">
        <Pick value={aId} set={setAId} label={t('zoom.a')} />
        <Pick value={bId} set={setBId} label={t('zoom.b')} />
      </div>
      {a && b && aId === bId && <p role="status">{t('cmp.same')}</p>}
      {a && b && (
        <>
          <p role="status" data-testid="cmp-ratio"><strong>{t('cmp.ratio')}:</strong> {a.name[lang]} ↔ {b.name[lang]}: {describeRatio(mid(a), mid(b), lang)}</p>
          <div className="table-wrap" tabIndex={0} role="region" aria-label={t('cmp.title')}>
            <table className="cmp">
              <thead><tr><th scope="col">{t('cmp.field')}</th><th scope="col">{a.name[lang]}</th><th scope="col">{b.name[lang]}</th></tr></thead>
              <tbody>
                {rows.map(([label, fn]) => (
                  <tr key={label}><th scope="row">{label}</th><td>{fn(a)}</td><td>{fn(b)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
