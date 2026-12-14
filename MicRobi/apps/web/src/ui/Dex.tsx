import { useEffect, useMemo, useState } from 'react';
import { characterById, entities, entityById, sourceById } from '../core/content';
import { searchEntities } from '../core/search';
import { formatLength } from '../core/scale';
import { XP_PER_DISCOVERY } from '../core/progress';
import { useStore } from '../core/store';
import { Creature } from '../characters/Creature';
import { ageKey } from './common';
import { href } from './useHashRoute';
import type { Entity } from '../core/types';
import type { MsgKey } from '../i18n';
type MsgKeyLike = MsgKey;

export function Dex({ slug }: { slug?: string }) {
  const entity = slug ? entities.find((e) => e.slug === slug) : undefined;
  return entity ? <Detail key={entity.id} entity={entity} /> : <List />;
}

function List() {
  const { t, save } = useStore();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const cats = useMemo(() => [...new Set(entities.map((e) => e.category))], []);
  const found = useMemo(
    () => searchEntities(entities, q, save.lang).filter((e) => cat === 'all' || e.category === cat),
    [q, cat, save.lang],
  );
  return (
    <section aria-labelledby="dex-h">
      <h1 id="dex-h">{t('dex.title')}</h1>
      <label className="field">
        <span>{t('dex.search')}</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} maxLength={80} />
      </label>
      <label className="field">
        <span>{t('dex.category')}</span>
        <select value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="all">{t('cat.all')}</option>
          {cats.map((c) => <option key={c} value={c}>{t(`cat.${c}` as MsgKeyLike)}</option>)}
        </select>
      </label>
      <p><a className="btn" href={href('compare')}>{t('dex.compare')}</a></p>
      <p className="muted" role="status">{found.length} {t('dex.count')}</p>
      {found.length === 0 ? (
        <p>{t('dex.none')}</p>
      ) : (
        <ul className="cards">
          {found.map((e) => (
            <li key={e.id}>
              <a className="card" href={href('dex', e.slug)}>
                {e.characterId && characterById(e.characterId) && <span className="thumb"><Creature character={characterById(e.characterId)!} state="idle" size={72} title="" decorative /></span>}
                <strong>{e.name[save.lang]}</strong>
                <em>{e.scientificName}</em>
                <span>
                  {formatLength(e.sizeMeters.min, save.lang)} – {formatLength(e.sizeMeters.max, save.lang)}
                </span>
                <span className="badge">{t(`cat.${e.category}` as MsgKeyLike)}</span>
                {save.discovered.includes(e.id) && <span className="badge ok">✓</span>}
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Detail({ entity }: { entity: Entity }) {
  const { t, save, discover, update } = useStore();
  const lang = save.lang;
  const [isNew] = useState(() => !save.discovered.includes(entity.id));
  const [speaking, setSpeaking] = useState(false);
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const character = entity.characterId ? characterById(entity.characterId) : undefined;
  const fav = save.favorites.includes(entity.id);
  const age = ageKey(save.ageMode);

  useEffect(() => {
    discover(entity.id);
    return () => {
      if (canSpeak) window.speechSynthesis.cancel();
    };
  }, [entity.id, discover, canSpeak]);

  const text = entity.explain[age][lang];

  const speak = () => {
    if (!canSpeak) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(`${entity.name[lang]}. ${text}`);
    u.lang = lang === 'hu' ? 'hu-HU' : 'en-US';
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(u);
  };

  const toggleFav = () =>
    update({ favorites: fav ? save.favorites.filter((x) => x !== entity.id) : [...save.favorites, entity.id] });

  const usedSources = [...new Set(entity.facts.flatMap((f) => f.sourceIds))]
    .map((id) => sourceById(id))
    .filter((s): s is NonNullable<typeof s> => !!s);

  return (
    <article aria-labelledby="ent-h">
      <p><a href={href('dex')}>← {t('dex.back')}</a></p>
      <div className={`review review-${entity.review.status}`} role="note">
        {t(`review.${entity.review.status}` as MsgKeyLike)}
      </div>
      {isNew && <p className="toast" role="status">{t('dex.discovered', { xp: XP_PER_DISCOVERY })}</p>}

      <header className="ent-head">
        {character && <Creature character={character} state="idle" size={140} title={entity.name[lang]} />}
        <div>
          <h1 id="ent-h">{entity.name[lang]}</h1>
          <p><em>{entity.scientificName}</em></p>
          <div className="row">
            <button type="button" onClick={speak} disabled={!canSpeak} aria-pressed={speaking}>
              {speaking ? t('dex.stop') : t('dex.listen')}
            </button>
            <button type="button" onClick={toggleFav} aria-pressed={fav}>
              {fav ? t('dex.unfavorite') : t('dex.favorite')}
            </button>
            {character && <a className="btn" href={href('zoo', character.id)}>{t('dex.character')}</a>}
          </div>
          {!canSpeak && <p className="muted">{t('dex.nolisten')}</p>}
        </div>
      </header>

      <p className="lead">{text}</p>

      <dl className="props">
        <dt>{t('dex.size')} ({entity.sizeMeters.dimension[lang]})</dt>
        <dd>{formatLength(entity.sizeMeters.min, lang)} – {formatLength(entity.sizeMeters.max, lang)}</dd>
        <dt>{t('dex.habitat')}</dt><dd>{entity.habitat[lang]}</dd>
        <dt>{t('dex.role')}</dt><dd>{entity.ecologicalRole[lang]}</dd>
        <dt>{t('dex.human')}</dt><dd>{entity.humanRelevance[lang]}</dd>
        {entity.taxonomy.length > 0 && (
          <>
            <dt>{t('dex.taxonomy')}</dt>
            <dd>{entity.taxonomy.map((x) => `${x.rank}: ${x.name}`).join(' › ')}</dd>
          </>
        )}
        <dt>{t('dex.uncertainty')}</dt><dd>{entity.uncertainty[lang]}</dd>
      </dl>

      <h2>{t('dex.facts')}</h2>
      <ul className="facts">
        {entity.facts.map((f, i) => (
          <li key={i}>
            <span className={`badge kind-${f.kind}`}>{t(`kind.${f.kind}` as MsgKeyLike)}</span> {f.text[lang]}
            {f.sourceIds.length === 0 && f.kind === 'fact' && <small className="muted"> ({t('src.none')})</small>}
          </li>
        ))}
      </ul>

      <h2>{t('dex.sources')}</h2>
      <ul className="sources">
        {usedSources.map((s) => (
          <li key={s.id}>
            <a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a> — {s.publisher}.{' '}
            {t('src.license')}: {s.license}. {s.accessed === null && <small className="muted">({t('src.unverified')})</small>}
          </li>
        ))}
      </ul>

      {entity.related.length > 0 && (
        <>
          <h2>{t('dex.related')}</h2>
          <ul className="inline">
            {entity.related.map((id) => {
              const r = entityById(id);
              return r ? <li key={id}><a href={href('dex', r.slug)}>{r.name[lang]}</a></li> : null;
            })}
          </ul>
        </>
      )}
      <p className="muted">{t('disclaimer')}</p>
    </article>
  );
}
