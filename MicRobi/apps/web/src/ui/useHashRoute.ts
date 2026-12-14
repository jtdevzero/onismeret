import { useEffect, useState } from 'react';

export type Route = { page: string; arg?: string };

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const page = parts[0] ?? 'home';
  const known = ['home', 'dex', 'zoo', 'zoom', 'quiz', 'settings', 'compare', 'scope', 'lab', 'immune', 'stories', 'academy', 'quest', 'cards', 'journal', 'review', 'identify'];
  if (!known.includes(page)) return { page: 'home' };
  const arg = parts[1] ? decodeURIComponent(parts[1]) : undefined;
  return arg ? { page, arg } : { page };
}

export function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const on = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export const href = (page: string, arg?: string) => `#/${page}${arg ? `/${encodeURIComponent(arg)}` : ''}`;
