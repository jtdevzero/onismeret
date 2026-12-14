import storyData from '../../../../content/stories/stories.json';
import type { Bilingual } from './types';

export interface StoryQuestion { q: Bilingual; options: Bilingual[]; correct: number; why: Bilingual }
export interface StoryNode {
  text: Bilingual;
  fact?: Bilingual;
  choices?: { label: Bilingual; next: string }[];
  question?: StoryQuestion;
  entityId?: string;
}
export interface Story {
  id: string;
  title: Bilingual;
  entityIds: string[];
  characterId: string | null;
  nodes: Record<string, StoryNode>;
}

export const stories = storyData as unknown as Story[];
export const STORY_XP = 10;

export function nextNode(story: Story, current: string, choice: number): string | null {
  const node = story.nodes[current];
  const c = node?.choices?.[choice];
  if (!c || !story.nodes[c.next]) return null;
  return c.next;
}
export const isEnd = (story: Story, id: string): boolean => !story.nodes[id]?.choices;

/** All node ids reachable from "start". */
export function reachable(story: Story): Set<string> {
  const seen = new Set<string>();
  const stack = ['start'];
  while (stack.length) {
    const id = stack.pop()!;
    if (seen.has(id) || !story.nodes[id]) continue;
    seen.add(id);
    for (const c of story.nodes[id]!.choices ?? []) stack.push(c.next);
  }
  return seen;
}
