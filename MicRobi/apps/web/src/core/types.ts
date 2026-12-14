export type Lang = 'hu' | 'en';
export type Bilingual = Record<Lang, string>;
export type ThemeId = 'wonder' | 'science' | 'nexus';
export type ColorMode = 'auto' | 'light' | 'dark';
export type FontScale = 'normal' | 'large' | 'xlarge';
export type ContrastMode = 'normal' | 'high';
export type AgeMode = 'little' | 'junior' | 'young' | 'adult' | 'expert' | 'teacher';
export type ContentAge = 'little' | 'junior' | 'young' | 'adult' | 'expert';
export type ClaimKind = 'fact' | 'hypothesis' | 'model' | 'artistic' | 'fiction';
export type ReviewStatus = 'draft' | 'in_review' | 'approved';

export interface Source {
  id: string;
  title: string;
  publisher: string;
  url: string;
  license: string;
  accessed: string | null;
}

export interface Fact {
  kind: ClaimKind;
  text: Bilingual;
  sourceIds: string[];
}

export interface Entity {
  id: string;
  slug: string;
  type: 'organism' | 'cell' | 'virus' | 'molecule' | 'mineral' | 'concept';
  category: string;
  name: Bilingual;
  scientificName: string;
  synonyms: Record<Lang, string[]>;
  taxonomy: { rank: string; name: string }[];
  sizeMeters: { min: number; max: number; dimension: Bilingual };
  habitat: Bilingual;
  ecologicalRole: Bilingual;
  humanRelevance: Bilingual;
  explain: Record<ContentAge, Bilingual>;
  facts: Fact[];
  uncertainty: Bilingual;
  related: string[];
  characterId?: string;
  review: { status: ReviewStatus; lastVerified: string | null; contentVersion: string };
}

export interface Character {
  id: string;
  entityId: string;
  shape: 'rod' | 'bear' | 'disc' | 'blob' | 'virus' | 'slipper' | 'sphere' | 'worm' | 'chain' | 'tree' | 'helix' | 'ybody' | 'bean' | 'spiky' | 'bug' | 'star' | 'phage' | 'bell' | 'comma' | 'cluster' | 'crystal';
  colors: { body: string; accent: string };
  lines: Record<Lang, string[]>;
  behaviourNote: Bilingual;
}

export interface QuizQuestion {
  id: string;
  entityId: string;
  text: Bilingual;
  options: Bilingual[];
  correct: number;
  explanation: Bilingual;
}

export interface Quiz {
  id: string;
  title: Bilingual;
  questions: QuizQuestion[];
}

export interface ReferenceObject {
  id: string;
  name: Bilingual;
  sizeMeters: number;
  approximate: boolean;
  schematic: boolean;
}
