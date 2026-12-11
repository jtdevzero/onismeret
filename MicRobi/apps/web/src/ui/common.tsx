import type { Entity, ContentAge } from '../core/types';
import type { AgeMode } from '../core/types';

export const ageKey = (m: AgeMode): ContentAge => (m === 'teacher' ? 'adult' : m);
export const entityName = (e: Entity, lang: 'hu' | 'en') => e.name[lang];
