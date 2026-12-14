import type { Character, Entity, Quiz, ReferenceObject, Source } from './types';

const entityModules = import.meta.glob<Entity>('../../../../content/entities/*.json', {
  eager: true,
  import: 'default',
});
const characterModules = import.meta.glob<Character[]>('../../../../content/characters/*.json', {
  eager: true,
  import: 'default',
});
const quizModules = import.meta.glob<Quiz>('../../../../content/quizzes/*.json', {
  eager: true,
  import: 'default',
});
const sourceModules = import.meta.glob<Source[]>('../../../../content/sources/*.json', {
  eager: true,
  import: 'default',
});
const refModules = import.meta.glob<ReferenceObject[]>('../../../../content/scale/*.json', {
  eager: true,
  import: 'default',
});

export const entities: Entity[] = Object.values(entityModules).sort((a, b) =>
  a.slug.localeCompare(b.slug),
);
export const characters: Character[] = Object.values(characterModules).flat();
export const quizzes: Quiz[] = Object.values(quizModules);
export const sources: Source[] = Object.values(sourceModules).flat();
export const referenceObjects: ReferenceObject[] = Object.values(refModules).flat();

export const entityById = (id: string): Entity | undefined => entities.find((e) => e.id === id);
export const characterById = (id: string): Character | undefined =>
  characters.find((c) => c.id === id);
export const sourceById = (id: string): Source | undefined => sources.find((s) => s.id === id);
