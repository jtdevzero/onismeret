import type { SaveData } from './save';
import type { Bilingual } from './types';
import { paths, pathProgress } from './academy';
import { entities } from './content';
import { stories } from './stories';

export type Tree = 'explorer' | 'scientist' | 'storyteller';
export interface Quest { id: string; tree: Tree; title: Bilingual; desc: Bilingual; goal: number; value: (s: SaveData) => number }

const labDone = (s: SaveData) => Object.keys(s.quizBest).filter((k) => k.startsWith('lab_') && (s.quizBest[k] ?? 0) > 0).length;
const immuneDone = (s: SaveData) => Object.keys(s.quizBest).filter((k) => k.startsWith('immune_') && (s.quizBest[k] ?? 0) > 0).length;
const pathsDone = (s: SaveData) => paths.filter((p) => { const r = pathProgress(p, s); return r.done === r.total; }).length;
const B = (hu: string, en: string): Bilingual => ({ hu, en });

export const QUESTS: Quest[] = [
  { id: 'ex5', tree: 'explorer', title: B('Kíváncsi felfedező', 'Curious explorer'), desc: B('Nyiss meg 5 adatlapot a MicroDexben.', 'Open 5 datasheets in MicroDex.'), goal: 5, value: (s) => s.discovered.length },
  { id: 'ex15', tree: 'explorer', title: B('Gyakorlott felfedező', 'Seasoned explorer'), desc: B('Nyiss meg 15 adatlapot.', 'Open 15 datasheets.'), goal: 15, value: (s) => s.discovered.length },
  { id: 'exall', tree: 'explorer', title: B('Teljes gyűjtemény', 'Complete collection'), desc: B('Nyisd meg az összes adatlapot.', 'Open every datasheet.'), goal: entities.length, value: (s) => s.discovered.length },
  { id: 'fav3', tree: 'explorer', title: B('Kedvencek', 'Favourites'), desc: B('Jelölj meg 3 kedvencet.', 'Mark 3 favourites.'), goal: 3, value: (s) => s.favorites.length },
  { id: 'sc3', tree: 'scientist', title: B('Kísérletező', 'Experimenter'), desc: B('Oldj meg helyesen 3 labor-kvízkérdést.', 'Answer 3 lab quiz questions correctly.'), goal: 3, value: labDone },
  { id: 'sc10', tree: 'scientist', title: B('Laborvezető', 'Lab lead'), desc: B('Oldj meg helyesen 10 labor-kvízkérdést.', 'Answer 10 lab quiz questions correctly.'), goal: 10, value: labDone },
  { id: 'imm', tree: 'scientist', title: B('Immunológus-jelölt', 'Budding immunologist'), desc: B('Válaszolj helyesen 3 immun-kérdésre.', 'Answer 3 immune questions correctly.'), goal: 3, value: immuneDone },
  { id: 'path1', tree: 'scientist', title: B('Útvonal teljesítve', 'Path completed'), desc: B('Fejezz be egy MicroAcademy útvonalat.', 'Finish one MicroAcademy path.'), goal: 1, value: pathsDone },
  { id: 'path3', tree: 'scientist', title: B('Tanulmányi mester', 'Study master'), desc: B('Fejezz be 3 útvonalat.', 'Finish 3 paths.'), goal: 3, value: pathsDone },
  { id: 'st1', tree: 'storyteller', title: B('Első mese', 'First story'), desc: B('Olvass el egy mesét a végéig.', 'Read one story to the end.'), goal: 1, value: (s) => s.storiesDone.length },
  { id: 'stall', tree: 'storyteller', title: B('Mesemondó', 'Storyteller'), desc: B('Olvasd el az összes mesét.', 'Read every story.'), goal: stories.length, value: (s) => s.storiesDone.length },
  { id: 'xp100', tree: 'storyteller', title: B('100 XP', '100 XP'), desc: B('Gyűjts 100 XP-t.', 'Collect 100 XP.'), goal: 100, value: (s) => s.xp },
];

export const isDone = (q: Quest, s: SaveData) => q.value(s) >= q.goal;
export const treeProgress = (tree: Tree, s: SaveData) => {
  const list = QUESTS.filter((q) => q.tree === tree);
  return { done: list.filter((q) => isDone(q, s)).length, total: list.length };
};
