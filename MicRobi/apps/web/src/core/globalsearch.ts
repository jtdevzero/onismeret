import { paths } from './academy';
import { entities, entityById } from './content';
import { levenshtein } from './search';
import { stories } from './stories';
import type { Bilingual, Lang } from './types';
import { SIM_TEXTS } from '../lab/texts';

export type HitKind = 'entity' | 'story' | 'lab' | 'path' | 'page';
export interface Hit { kind: HitKind; title: Bilingual; sub: string; route: [string, string?]; keys: string[] }

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const B = (hu: string, en: string): Bilingual => ({ hu, en });

const PAGES: Hit[] = [
  ['home', B('Kezdőlap', 'Home')], ['dex', B('MicroDex', 'MicroDex')], ['zoo', B('MicroZoo', 'MicroZoo')], ['zoom', B('MicroZoom', 'MicroZoom')],
  ['scope', B('MicroScope – mikroszkóp', 'MicroScope – microscope')], ['identify', B('Azonosítsd a mintát', 'Identify the specimen')], ['lab', B('MicroLab', 'MicroLab')], ['immune', B('Immune Nexus – immunrendszer', 'Immune Nexus – immune system')],
  ['stories', B('MicroStories – mesék', 'MicroStories – stories')], ['academy', B('MicroAcademy', 'MicroAcademy')], ['quest', B('MicroQuest – küldetések', 'MicroQuest – quests')],
  ['quiz', B('Kvíz', 'Quiz')], ['review', B('Ismétlés', 'Review')], ['journal', B('Napló', 'Journal')], ['cards', B('Nyomtatható kártyák', 'Printable cards')],
  ['compare', B('Összehasonlítás', 'Compare')], ['settings', B('Beállítások', 'Settings')],
].map(([r, t]) => ({ kind: 'page' as const, title: t as Bilingual, sub: '', route: [r as string], keys: [] }));

let cache: Hit[] | null = null;
export function buildIndex(): Hit[] {
  if (cache) return cache;
  cache = [
    ...entities.map((e): Hit => ({ kind: 'entity', title: e.name, sub: e.scientificName, route: ['dex', e.slug], keys: [e.scientificName, ...e.synonyms.hu, ...e.synonyms.en] })),
    ...stories.map((s): Hit => ({ kind: 'story', title: s.title, sub: '', route: ['stories', s.id], keys: s.entityIds.flatMap((id) => { const e = entityById(id); return e ? [e.name.hu, e.name.en, e.scientificName] : []; }) })),
    ...SIM_TEXTS.map((s): Hit => ({ kind: 'lab', title: s.title, sub: '', route: ['lab', s.id], keys: [s.goal.hu, s.goal.en] })),
    ...paths.map((p): Hit => ({ kind: 'path', title: p.title, sub: '', route: ['academy', p.id], keys: [p.summary.hu, p.summary.en] })),
    ...PAGES,
  ];
  return cache;
}

export function searchAll(query: string, lang: Lang, limit = 12): Hit[] {
  const q = fold(query);
  if (!q) return [];
  const scored: { h: Hit; s: number }[] = [];
  for (const h of buildIndex()) {
    const titles = [h.title.hu, h.title.en].map(fold);
    const keys = h.keys.map(fold);
    let s = 0;
    if (titles.some((t) => t.startsWith(q))) s = 4;
    else if (titles.some((t) => t.split(/[\s()–-]+/).some((w) => w.startsWith(q)))) s = 3;
    else if (titles.some((t) => t.includes(q))) s = 2;
    else if (keys.some((k) => k.includes(q))) s = 1;
    else if (q.length >= 4 && titles.concat(keys).some((t) => t.split(/[\s()–-]+/).some((w) => w && levenshtein(w, q) <= 1))) s = 0.5;
    if (s > 0) scored.push({ h, s });
  }
  return scored.sort((a, b) => b.s - a.s || a.h.title[lang].localeCompare(b.h.title[lang], lang)).slice(0, limit).map((x) => x.h);
}
