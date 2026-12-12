import { Suspense, lazy, useEffect, useState } from 'react';
import { StoreProvider, useStore } from './core/store';
import type { StorageLike } from './core/save';
import { Home } from './ui/Home';
import { Dex } from './ui/Dex';
const Zoo = lazy(() => import('./ui/Zoo').then((m) => ({ default: m.Zoo })));
const Zoom = lazy(() => import('./ui/Zoom').then((m) => ({ default: m.Zoom })));
const Quiz = lazy(() => import('./ui/Quiz').then((m) => ({ default: m.Quiz })));
const Settings = lazy(() => import('./ui/Settings').then((m) => ({ default: m.Settings })));
const Compare = lazy(() => import('./ui/Compare').then((m) => ({ default: m.Compare })));
import { ChunkGuard, UpdateBanner } from './ui/UpdateBanner';
const SearchDialog = lazy(() => import('./ui/SearchDialog'));
const Review = lazy(() => import('./ui/Review').then((m) => ({ default: m.Review })));
const Scope = lazy(() => import('./scope/Scope').then((m) => ({ default: m.Scope })));
const Identify = lazy(() => import('./scope/Identify').then((m) => ({ default: m.Identify })));
const Lab = lazy(() => import('./lab/Lab').then((m) => ({ default: m.Lab })));
import { Logo } from './ui/Art';
const Journal = lazy(() => import('./ui/Journal').then((m) => ({ default: m.Journal })));
const Cards = lazy(() => import('./ui/Cards').then((m) => ({ default: m.Cards })));
const Quest = lazy(() => import('./ui/Quest').then((m) => ({ default: m.Quest })));
const Academy = lazy(() => import('./ui/Academy').then((m) => ({ default: m.Academy })));
const Immune = lazy(() => import('./ui/Immune').then((m) => ({ default: m.Immune })));
const Stories = lazy(() => import('./ui/Stories').then((m) => ({ default: m.Stories })));
import { href, useHashRoute } from './ui/useHashRoute';
import type { MsgKey } from './i18n';

const PRIMARY: { page: string; key: MsgKey }[] = [
  { page: 'home', key: 'nav.home' },
  { page: 'dex', key: 'nav.dex' },
  { page: 'scope', key: 'nav.scope' },
  { page: 'lab', key: 'nav.lab' },
];
const GROUPS: { title: MsgKey; items: { page: string; key: MsgKey }[] }[] = [
  { title: 'navg.explore', items: [{ page: 'zoo', key: 'nav.zoo' }, { page: 'zoom', key: 'nav.zoom' }, { page: 'identify', key: 'nav.identify' }, { page: 'stories', key: 'nav.stories' }] },
  { title: 'navg.science', items: [{ page: 'immune', key: 'nav.immune' }, { page: 'academy', key: 'nav.academy' }, { page: 'quiz', key: 'nav.quiz' }, { page: 'review', key: 'nav.review' }] },
  { title: 'navg.mine', items: [{ page: 'quest', key: 'nav.quest' }, { page: 'journal', key: 'nav.journal' }, { page: 'cards', key: 'nav.cards' }, { page: 'settings', key: 'nav.settings' }] },
];

function FullscreenButton() {
  const { t } = useStore();
  const supported = typeof document !== 'undefined' && !!document.documentElement.requestFullscreen && document.fullscreenEnabled !== false;
  const [on, setOn] = useState(false);
  useEffect(() => {
    const h = () => setOn(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', h);
    return () => document.removeEventListener('fullscreenchange', h);
  }, []);
  if (!supported) return null;
  const toggle = () => {
    const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    p.catch(() => undefined); // blocked (for example inside an embedding frame): stay as we are
  };
  return (
    <button type="button" className="fs-btn" aria-pressed={on} aria-label={on ? t('nav.exitfs') : t('nav.fullscreen')} title={on ? t('nav.exitfs') : t('nav.fullscreen')} onClick={toggle}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        {on ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}
      </svg>{' '}
      <span className="fs-label">{on ? t('nav.exitfs') : t('nav.fullscreen')}</span>
    </button>
  );
}

function Shell() {
  const { t } = useStore();
  const route = useHashRoute();
  const [open, setOpen] = useState(false);
  const [finder, setFinder] = useState(false);
  useEffect(() => { setOpen(false); setFinder(false); }, [route.page, route.arg]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
      const typing = e.target instanceof HTMLElement && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT' || e.target.isContentEditable);
      if ((e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) { e.preventDefault(); setFinder(true); }
    };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, []);
  return (
    <>
      <a className="skip" href="#main">{t('skip')}</a>
      <UpdateBanner />
      <header className="top">
        <a className="brand" href={href('home')}><Logo /> <span>{t('appName')}</span></a>
        <nav aria-label="Main">
          <ul>
            {PRIMARY.map((n) => (
              <li key={n.page}>
                <a href={href(n.page)} aria-current={route.page === n.page ? 'page' : undefined}>{t(n.key)}</a>
              </li>
            ))}
            <li>
              <button type="button" className="menu-btn" aria-expanded={open} aria-controls="more-menu" onClick={() => setOpen(!open)}>
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>{' '}{t('nav.menu')}
              </button>
            </li>
            <li>
              <button type="button" className="fs-btn" onClick={() => setFinder(true)} aria-haspopup="dialog">
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5L21 21" /></svg>{' '}
                <span className="fs-label">{t('nav.search')}</span>
              </button>
            </li>
            <li><FullscreenButton /></li>
          </ul>
          <div id="more-menu" className={open ? 'more' : 'more more-closed'}>
            {GROUPS.map((g) => (
              <div key={g.title} className="more-group">
                <h2>{t(g.title)}</h2>
                <ul>
                  {g.items.map((n) => (
                    <li key={n.page}>
                      <a href={href(n.page)} aria-current={route.page === n.page ? 'page' : undefined}>{t(n.key)}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </nav>
      </header>
      <main id="main" tabIndex={-1}>
        <ChunkGuard label={t('err.chunk')} reload={t('err.reload')}>
        <Suspense fallback={<p role="status" className="muted">…</p>}>
        {route.page === 'home' && <Home />}
        {route.page === 'dex' && <Dex slug={route.arg} />}
        {route.page === 'zoo' && <Zoo key={route.arg ?? ''} id={route.arg} />}
        {route.page === 'zoom' && <Zoom />}
        {route.page === 'quiz' && <Quiz />}
        {route.page === 'scope' && <Scope />}
        {route.page === 'identify' && <Identify />}
        {route.page === 'lab' && <Lab id={route.arg} />}
        {route.page === 'immune' && <Immune />}
        {route.page === 'quest' && <Quest />}
        {route.page === 'review' && <Review />}
        {route.page === 'journal' && <Journal />}
        {route.page === 'cards' && <Cards />}
        {route.page === 'academy' && <Academy id={route.arg} />}
        {route.page === 'stories' && <Stories id={route.arg} />}
        {route.page === 'compare' && <Compare />}
        {route.page === 'settings' && <Settings />}
        </Suspense>
        </ChunkGuard>
      </main>
      {finder && <Suspense fallback={null}><SearchDialog onClose={() => setFinder(false)} /></Suspense>}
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
