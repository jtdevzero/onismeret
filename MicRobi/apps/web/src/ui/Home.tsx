import { characters, entities, entityById } from '../core/content';
import { rankForXp, nextRank } from '../core/progress';
import { PLANNED_MODULES, type MsgKey } from '../i18n';
import { useStore } from '../core/store';
import { Creature } from '../characters/Creature';
import { href } from './useHashRoute';

const MODULES: { page: string; key: MsgKey; desc: MsgKey }[] = [
  { page: 'dex', key: 'nav.dex', desc: 'mod.dex' },
  { page: 'zoo', key: 'nav.zoo', desc: 'mod.zoo' },
  { page: 'zoom', key: 'nav.zoom', desc: 'mod.zoom' },
  { page: 'scope', key: 'nav.scope', desc: 'mod.scope' },
  { page: 'lab', key: 'nav.lab', desc: 'mod.lab' },
  { page: 'immune', key: 'nav.immune', desc: 'mod.immune' },
  { page: 'stories', key: 'nav.stories', desc: 'mod.stories' },
  { page: 'quiz', key: 'nav.quiz', desc: 'mod.quiz' },
  { page: 'settings', key: 'nav.settings', desc: 'mod.settings' },
];

export function Home() {
  const { t, save } = useStore();
  const rank = rankForXp(save.xp);
  const nxt = nextRank(save.xp);
  return (
    <section aria-labelledby="home-h">
      <h1 id="home-h">{t('tagline')}</h1>
      <p className="lead">{t('home.intro')}</p>

      <h2>{t('home.bubbles')}</h2>
      <ul className="microcosm" aria-label={t('home.bubbles')}>
        {characters.map((c, i) => {
          const e = entityById(c.entityId);
          if (!e) return null;
          return (
            <li key={c.id} style={{ animationDelay: `${i * -2.1}s` }}>
              <a href={href('dex', e.slug)} className="bubble">
                <Creature character={c} state="idle" size={130} title={e.name[save.lang]} />
                <span>{e.name[save.lang]}</span>
              </a>
            </li>
          );
        })}
      </ul>

      <dl className="stats">
        <div><dt>{t('home.xp')}</dt><dd>{save.xp}</dd></div>
        <div><dt>{t('home.rank')}</dt><dd>{rank[save.lang]}{nxt ? ` → ${nxt.minXp}` : ''}</dd></div>
        <div><dt>{t('home.discovered')}</dt><dd>{save.discovered.length} / {entities.length}</dd></div>
      </dl>

      <h2>{t('home.modules')}</h2>
      <ul className="tiles">
        {MODULES.map((m) => (
          <li key={m.page}>
            <a className="tile" href={href(m.page)}>
              <strong>{t(m.key)}</strong>
              <span>{t(m.desc)}</span>
            </a>
          </li>
        ))}
      </ul>

      <h2>{t('home.planned')}</h2>
      <p className="muted">{t('planned.note')}</p>
      <ul className="planned">
        {PLANNED_MODULES.map((m) => (
          <li key={m.id}>{m[save.lang]}</li>
        ))}
      </ul>
    </section>
  );
}
