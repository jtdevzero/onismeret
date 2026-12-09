import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { experiences, experienceCourses, validExperienceMenu } from '../js/core/experiences.js';

test('each menu format can compose distinct real recipes and rejects duplicate courses', () => {
  const sources = ['recipes', 'recipes-extra'].flatMap((file) => JSON.parse(readFileSync(new URL('../data/' + file + '.json', import.meta.url), 'utf8')));
  const catalogue = Object.fromEntries(sources.map((recipe) => [recipe.id, recipe]));
  for (const [mode, definition] of Object.entries(experiences)) {
    for (const count of definition.counts) {
      const chosen = [];
      for (const [, matches] of experienceCourses(mode, count)) {
        const candidate = sources.find((recipe) => matches(recipe) && !chosen.includes(recipe.id));
        assert.ok(candidate, mode);
        chosen.push(candidate.id);
      }
      assert.equal(validExperienceMenu(mode, chosen, 6, definition.scale || 1, catalogue), true);
      assert.equal(validExperienceMenu(mode, chosen, -3, 1, catalogue), false);
      chosen[1] = chosen[0];
      assert.equal(validExperienceMenu(mode, chosen, 6, 1, catalogue), false);
    }
  }
});
