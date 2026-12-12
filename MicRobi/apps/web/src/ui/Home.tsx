import { characters, entities, entityById } from '../core/content';
import { rankForXp, nextRank } from '../core/progress';
import { PLANNED_MODULES, type MsgKey } from '../i18n';
import { useStore } from '../core/store';
import { Creature } from '../characters/Creature';
import { dailyIndex } from '../core/daily';
import { HeroField } from './Art';
import { href } from './useHashRoute';

const MODULES: { page: string; key: MsgKey; desc: MsgKey }[] = [
  { page: 'dex', key: 'nav.dex', desc: 'mod.dex' },
  { page: 'zoo', key: 'nav.zoo', desc: 'mod.zoo' },
  { page: 'zoom', key: 'nav.zoom', desc: 'mod.zoom' },
  { page: 'scope', key: 'nav.scope', desc: 'mod.scope' },
  { page: 'lab', key: 'nav.lab', desc: 'mod.lab' },
  { page: 'immune', key: 'nav.immune', desc: 'mod.immune' },
  { page: 'stories', key: 'nav.stories', desc: 'mod.stories' },
  { page: 'academy', key: 'nav.academy', desc: 'mod.academy' },
  { page: 'quest', key: 'nav.quest', desc: 'mod.quest' },
  { page: 'cards', key: 'nav.cards', desc: 'mod.cards' },
  { page: 'journal', key: 'nav.journal', desc: 'mod.journal' },
  { page: 'quiz', key: 'nav.quiz', desc: 'mod.quiz' },
  { page: 'settings', key: 'nav.settings', desc: 'mod.settings' },
];

export function Home() {
  const { t, save } = useStore();
  const rank = rankForXp(save.xp);
  const nxt = nextRank(save.xp);
  const start = dailyIndex(new Date(), characters.length);
  const shown = Array.from({ length: Math.min(8, characters.length) }, (_, i) => characters[(start + i) % characters.length]!);
  const daily = entities[dailyIndex(new Date(), entities.length)];
  const dailyFact = daily?.facts.find((f) => f.kind === 'fact');
  return (
    <section aria-labelledby="home-h">
      <div className="hero">
        <HeroField />
        <h1 id="home-h">{t('tagline')}</h1>
        <p className="lead">{t('home.intro')}</p>
      </div>

      <h2>{t('home.bubbles')}</h2>
      <ul className="microcosm" aria-label={t('home.bubbles')}>
        {shown.map((c, i) => {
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

      {daily && dailyFact && (
        <aside className="daily" aria-labelledby="daily-h" data-testid="daily">
          <h2 id="daily-h">{t('home.daily')}</h2>
          <p><span className="badge kind-fact">{save.lang === 'hu' ? 'Tudomány' : 'Science'}</span> <strong><a href={href('dex', daily.slug)}>{daily.name[save.lang]}</a></strong>: {dailyFact.text[save.lang]}</p>
        </aside>
      )}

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

      <details className="adv">
        <summary>{t('home.planned')}</summary>
        <p className="muted">{t('planned.note')}</p>
        <ul className="planned">
          {PLANNED_MODULES.map((m) => (
            <li key={m.id}>{m[save.lang]}</li>
          ))}
        </ul>
      </details>
    </section>
  );
}
