import { useState } from 'react';
import { characterById, characters, entityById } from '../core/content';
import { useStore } from '../core/store';
import { Creature, CREATURE_STATES, type CreatureState } from '../characters/Creature';
import type { MsgKey } from '../i18n';
import { href } from './useHashRoute';

export function Zoo({ id }: { id?: string }) {
  const { t, save } = useStore();
  const lang = save.lang;
  const initial = (id && characterById(id)) || characters[0];
  const [curId, setCurId] = useState(initial?.id ?? '');
  const [state, setState] = useState<CreatureState>('idle');
  const [lineIdx, setLineIdx] = useState(0);
  const [line, setLine] = useState('');
  const [cat, setCat] = useState('');
  const ch = characterById(curId);
  const ent = ch ? entityById(ch.entityId) : undefined;
  if (!ch || !ent) return null;

  const pool = characters.filter((c) => !cat || c.id === curId || entityById(c.entityId)?.category === cat);
  const step = (d: number) => {
    const i = pool.findIndex((c) => c.id === curId);
    const n = pool[(i + d + pool.length) % pool.length];
    if (n) { setCurId(n.id); setState('idle'); setLine(''); }
  };
  const say = () => {
    const lines = ch.lines[lang];
    setLine(lines[lineIdx % lines.length] ?? '');
    setLineIdx(lineIdx + 1);
    setState('talking');
  };
  const poke = () => {
    // Touch/click reaction: cycle through friendly states.
    const order: CreatureState[] = ['happy', 'surprised', 'dancing', 'curious'];
    const next = order[(order.indexOf(state) + 1) % order.length] ?? 'happy';
    setState(next);
  };

  return (
    <section aria-labelledby="zoo-h">
      <h1 id="zoo-h">{t('zoo.title')}</h1>
      <p className="lead">{t('zoo.hint')}</p>
      <label className="field">
        <span>{t('dex.category')}</span>
        <select value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">{t('cat.all')}</option>
          {[...new Set(characters.map((c) => entityById(c.entityId)?.category).filter((x): x is string => !!x))].map((c) => (
            <option key={c} value={c}>{t(`cat.${c}` as MsgKey)}</option>
          ))}
        </select>
      </label>
      <div className="stage">
        <button type="button" className="creature-btn" onClick={poke} aria-label={ent.name[lang]}>
          <Creature character={ch} state={state} size={260} title={ent.name[lang]} />
        </button>
        <p className="speech" role="status" aria-live="polite">{line}</p>
      </div>

      <div className="row">
        <button type="button" onClick={() => step(-1)} aria-label={lang === 'hu' ? 'Előző karakter' : 'Previous character'}>←</button>
        <button type="button" onClick={() => step(1)} aria-label={lang === 'hu' ? 'Következő karakter' : 'Next character'}>→</button>
      </div>
      <fieldset>
        <legend>{t('zoo.state')}</legend>
        <div className="row">
          {CREATURE_STATES.map((s) => (
            <button key={s} type="button" aria-pressed={s === state} onClick={() => setState(s)}>
              {t(`st.${s}` as MsgKey)}
            </button>
          ))}
          <button type="button" onClick={say}>{t('zoo.say')}</button>
        </div>
      </fieldset>

      <div className="row chip-scroll" role="group" aria-label={t('nav.zoo')}>
        {characters.filter((c) => !cat || c.id === curId || entityById(c.entityId)?.category === cat).map((c) => {
          const e = entityById(c.entityId);
          return (
            <button key={c.id} type="button" aria-pressed={c.id === curId} onClick={() => { setCurId(c.id); setState('idle'); setLine(''); }}>
              <Creature character={c} state="idle" size={28} title="" decorative /> {e?.name[lang] ?? c.id}
            </button>
          );
        })}
      </div>

      <p className="muted"><strong>{t('zoo.fairy')}:</strong> {ch.behaviourNote[lang]}</p>
      <p className="muted">{t('zoo.illustration')}</p>
      <p><a href={href('dex', ent.slug)}>{ent.name[lang]} →</a></p>
    </section>
  );
}
