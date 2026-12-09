import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sanitize } from '../js/ui/store.js';

test('Academy lessons have unique IDs, practical exercises and a correct quiz answer', () => {
  const lessons = JSON.parse(readFileSync(new URL('../data/academy.json', import.meta.url), 'utf8'));
  const known = new Set(lessons.map(({ id }) => id));
  assert.equal(known.size, lessons.length);
  assert.ok(lessons.length >= 10);
  for (const lesson of lessons) {
    for (const key of ['section', 'title', 'body', 'practice', 'question']) assert.ok(lesson[key].length, lesson.id);
    assert.ok(lesson.answers[lesson.correct], lesson.id);
    assert.equal(new Set(lesson.answers).size, lesson.answers.length);
  }
  assert.deepEqual(sanitize({ academy: [lessons[0].id, lessons[0].id, '<invalid>'] }, new Set(), new Set()).academy, [lessons[0].id]);
});
