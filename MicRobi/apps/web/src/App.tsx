import { StoreProvider, useStore } from './core/store';
import type { StorageLike } from './core/save';
import { Home } from './ui/Home';
import { Dex } from './ui/Dex';
import { Zoo } from './ui/Zoo';
import { Zoom } from './ui/Zoom';
import { Quiz } from './ui/Quiz';
import { Settings } from './ui/Settings';
import { Compare } from './ui/Compare';
import { Scope } from './scope/Scope';
import { Lab } from './lab/Lab';
import { Logo } from './ui/Art';
import { Journal } from './ui/Journal';
import { Cards } from './ui/Cards';
import { Quest } from './ui/Quest';
import { Academy } from './ui/Academy';
import { Immune } from './ui/Immune';
import { Stories } from './ui/Stories';
import { href, useHashRoute } from './ui/useHashRoute';
import type { MsgKey } from './i18n';

const NAV: { page: string; key: MsgKey }[] = [
  { page: 'home', key: 'nav.home' },
  { page: 'dex', key: 'nav.dex' },
  { page: 'zoo', key: 'nav.zoo' },
  { page: 'zoom', key: 'nav.zoom' },
  { page: 'scope', key: 'nav.scope' },
  { page: 'lab', key: 'nav.lab' },
  { page: 'immune', key: 'nav.immune' },
  { page: 'stories', key: 'nav.stories' },
  { page: 'academy', key: 'nav.academy' },
  { page: 'quest', key: 'nav.quest' },
  { page: 'cards', key: 'nav.cards' },
  { page: 'journal', key: 'nav.journal' },
  { page: 'quiz', key: 'nav.quiz' },
  { page: 'settings', key: 'nav.settings' },
];

function Shell() {
  const { t } = useStore();
  const route = useHashRoute();
  return (
    <>
      <a className="skip" href="#main">{t('skip')}</a>
      <header className="top">
        <a className="brand" href={href('home')}><Logo /> <span>{t('appName')}</span></a>
        <nav aria-label="Main">
          <ul>
            {NAV.map((n) => (
              <li key={n.page}>
                <a href={href(n.page)} aria-current={route.page === n.page ? 'page' : undefined}>{t(n.key)}</a>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="main" tabIndex={-1}>
        {route.page === 'home' && <Home />}
        {route.page === 'dex' && <Dex slug={route.arg} />}
        {route.page === 'zoo' && <Zoo key={route.arg ?? ''} id={route.arg} />}
        {route.page === 'zoom' && <Zoom />}
        {route.page === 'quiz' && <Quiz />}
        {route.page === 'scope' && <Scope />}
        {route.page === 'lab' && <Lab id={route.arg} />}
        {route.page === 'immune' && <Immune />}
        {route.page === 'quest' && <Quest />}
        {route.page === 'journal' && <Journal />}
        {route.page === 'cards' && <Cards />}
        {route.page === 'academy' && <Academy id={route.arg} />}
        {route.page === 'stories' && <Stories id={route.arg} />}
        {route.page === 'compare' && <Compare />}
        {route.page === 'settings' && <Settings />}
      </main>
      <footer>{t('disclaimer')}</footer>
    </>
  );
}

export function App({ storage }: { storage?: StorageLike }) {
  return (
    <StoreProvider storage={storage}>
      <Shell />
    </StoreProvider>
  );
}
