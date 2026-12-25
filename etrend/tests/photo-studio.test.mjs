import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { isGeneratedImage, validImageCredit } from '../js/core/credit.js';

const generated = {
  file: 'sample.webp', origin: 'ai-generated', provider: 'ChatGPT Image Generation',
  style: 'sparhelt-editorial-v1', generatedOn: '2026-12-10', recipeFingerprint: 'a'.repeat(64),
  alt: 'Egy tál sült csiperkegomba.',
};

test('a generált képek eredete külön áll a Commons jóváírástól', () => {
  assert.ok(validImageCredit(generated, 'sample.webp'));
  assert.ok(!validImageCredit(generated, 'other.webp'));
  assert.ok(!validImageCredit({ ...generated, license: 'CC BY 4.0' }, 'sample.webp'));
  assert.ok(!validImageCredit({ ...generated, source: 'https://commons.wikimedia.org/' }, 'sample.webp'));
  assert.ok(!validImageCredit({ ...generated, alt: '<b>rossz</b>' }, 'sample.webp'));
  assert.ok(!validImageCredit({ ...generated, file: '../sample.webp' }, '../sample.webp'));
  assert.ok(validImageCredit({ file: 'other.webp', license: 'CC BY 4.0', author: 'Készítő', source: 'https://commons.wikimedia.org/wiki/File:Other.jpg' }));
});

test('a korábbi AI-jelölés látható, az új nem állít kitalált forrást', () => {
  const legacy = { file: 'sample.webp', ai: true, author: 'AI-generált illusztráció',
    license: 'AI-illusztráció', source: '' };
  assert.ok(isGeneratedImage(legacy));
  assert.ok(validImageCredit(legacy, 'sample.webp'));
  assert.ok(!validImageCredit({ ...legacy, source: 'https://commons.wikimedia.org/' }, 'sample.webp'));
  assert.ok(!validImageCredit({ ...generated, ai: true }, 'sample.webp'));
});

test('minden importált AI-illusztrációhoz valódi WebP és külön bélyeg tartozik', () => {
  for (const name of ['recipes', 'recipes-extra', 'drinks', 'drinks-extra']) {
    const rows = JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));
    for (const row of rows.filter(r => r.img?.origin === 'ai-generated')) {
      for (const [prefix, limit] of [['', 200_000], ['t/', 70_000]]) {
        const image = new URL(`../assets/img/${prefix}${row.img.file}`, import.meta.url);
        assert.ok(existsSync(image), row.id);
        const bytes = readFileSync(image);
        assert.equal(bytes.subarray(0, 4).toString(), 'RIFF');
        assert.equal(bytes.subarray(8, 12).toString(), 'WEBP');
        assert.ok(bytes.length <= limit);
      }
    }
  }
});

test('a saját fotó névvel, AI- és licencjelölés nélkül érvényes', () => {
  const own = { file: 'sample.webp', origin: 'own-photo', author: 'JT', addedOn: '2026-12-25', alt: 'Egy tál sült csiperkegomba.' };
  assert.ok(validImageCredit(own, 'sample.webp'));
  assert.ok(!isGeneratedImage(own));
  assert.ok(!validImageCredit(own, 'other.webp'));
  assert.ok(!validImageCredit({ ...own, author: '' }, 'sample.webp'));
  assert.ok(!validImageCredit({ ...own, provider: 'ChatGPT Image Generation' }, 'sample.webp'));
});
