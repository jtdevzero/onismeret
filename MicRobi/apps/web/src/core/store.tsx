import { createContext, useCallback, useRef, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { defaultSave, eraseAll, loadSave, persist, type SaveData, type StorageLike } from './save';
import { translate, type MsgKey } from '../i18n';
import { XP_PER_DISCOVERY } from './progress';

interface Ctx {
  save: SaveData;
  recovered: boolean;
  update: (patch: Partial<SaveData>) => void;
  replace: (data: SaveData) => void;
  reset: () => void;
  discover: (entityId: string) => void;
  addXp: (xp: number) => void;
  t: (key: MsgKey, vars?: Record<string, string | number>) => string;
}

const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children, storage }: { children: ReactNode; storage?: StorageLike }) {
  const store: StorageLike | undefined = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
  const [{ save, recovered }, setState] = useState(() => {
    const r = store ? loadSave(store) : { data: defaultSave(), recovered: false };
    return { save: r.data, recovered: r.recovered };
  });

  const justErased = useRef(false);
  useEffect(() => {
    if (justErased.current) {
      justErased.current = false; // "erase all" must leave nothing behind
      return;
    }
    if (store) persist(store, save);
  }, [save, store]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = save.theme;
    root.lang = save.lang;
    root.dataset.font = save.fontScale;
    root.dataset.readable = save.readable ? 'on' : 'off';
    root.dataset.contrast = save.contrast;
    root.dataset.age = save.ageMode;
    const mq = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    const apply = () => {
      const dark = save.mode === 'dark' || (save.mode === 'auto' && !!mq?.matches);
      root.dataset.mode = dark ? 'dark' : 'light';
      root.style.colorScheme = dark || save.theme === 'nexus' ? 'dark' : 'light';
    };
    apply();
    mq?.addEventListener?.('change', apply);
    return () => mq?.removeEventListener?.('change', apply);
  }, [save.theme, save.lang, save.mode, save.fontScale, save.readable, save.contrast, save.ageMode]);

  const update = useCallback((patch: Partial<SaveData>) => setState((s) => ({ ...s, save: { ...s.save, ...patch } })), []);
  const replace = useCallback((data: SaveData) => setState({ save: data, recovered: false }), []);
  const reset = useCallback(() => {
    if (store) eraseAll(store);
    justErased.current = true;
    setState({ save: defaultSave(), recovered: false });
  }, [store]);
  const addXp = useCallback((xp: number) => {
    if (xp > 0) setState((s) => ({ ...s, save: { ...s.save, xp: s.save.xp + xp } }));
  }, []);
  const discover = useCallback(
    (entityId: string) => {
      setState((s) => {
        if (s.save.discovered.includes(entityId)) return s;
        return {
          ...s,
          save: {
            ...s.save,
            xp: s.save.xp + XP_PER_DISCOVERY,
            discovered: [...s.save.discovered, entityId],
            journal: [...s.save.journal, { at: new Date().toISOString(), entityId }].slice(-500),
          },
        };
      });
    },
    [],
  );

  const t = useCallback((key: MsgKey, vars?: Record<string, string | number>) => translate(save.lang, key, vars), [save.lang]);
  const value = useMemo(
    () => ({ save, recovered, update, replace, reset, discover, addXp, t }),
    [save, recovered, update, replace, reset, discover, addXp, t],
  );
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore(): Ctx {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('useStore outside StoreProvider');
  return c;
}
