// UI-modulok tesztjei Node-ban (SPH-0047): navigáció-konzisztencia és kártya-helykitöltő.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AREAS, TAB_AREAS, areaOf, buildTabbar, buildMore, buildSidebar } from '../js/ui/nav.js';
import { media } from '../js/ui/cards.js';

const appSource = readFileSync(new URL('../js/ui/app.js', import.meta.url), 'utf8');
const routesLine = appSource.split('\n').find((l) => l.startsWith('const ROUTES = '));
const routeKeys = new Set([...routesLine.matchAll(/(?:^|[{,]\s*)'?([a-z]*)'?\s*:/g)].map((m) => m[1]));
routeKeys.add('recept');

test('a navigációs területek útvonalai egyediek, és mindegyik létezik a ROUTES-ban', () => {
  const seen = new Map();
  for (const area of AREAS) for (const r of area.routes) {
    assert.ok(!seen.has(r), `a(z) „${r}” útvonal két területen szerepel: ${seen.get(r)}, ${area.id}`);
    seen.set(r, area.id);
    assert.ok(routeKeys.has(r), `a(z) „${r}” útvonalhoz nincs nézet`);
  }
});

test('minden almenü-link az adott terület útvonala', () => {
  for (const area of AREAS) for (const [name, href] of area.sub) {
    const route = href.replace(/^#\//, '').split(/[/?]/)[0];
    assert.ok(area.routes.includes(route), `${area.id}: „${name}” (${href}) nem a terület útvonala`);
    assert.equal(areaOf(route)?.id, area.id);
  }
});

test('alsó sáv: négy fő terület + Még, a Még neve a látható felirattal kezdődik', () => {
  assert.deepEqual(TAB_AREAS.map((a) => a.name), ['Ma', 'Receptek', 'Tervezés', 'Konyha']);
  const html = buildTabbar('ma');
  assert.equal((html.match(/<a /g) || []).length, 4);
  assert.match(html, /aria-label="Még[^"]*"/);
  assert.match(html, /<a [^>]*aria-current="page"/);
});

test('a „Még” lap és az oldalsáv minden nem fő területet tartalmaz', () => {
  const more = buildMore('x'), side = buildSidebar('x', '#/');
  for (const area of AREAS.filter((a) => !a.tab)) assert.ok(more.includes(`data-area="${area.id}"`), area.id);
  for (const area of AREAS) assert.ok(side.includes(`data-area="${area.id}"`), area.id);
});

test('a fotó nélküli recept helykitöltője étkezésnek megfelelő ikont kap, a fotós <img>-et', () => {
  const none = media({ meals: ['reggeli'] });
  assert.match(none, /ph-none/);
  assert.match(none, /aria-hidden="true"/);
  assert.notEqual(media({ meals: ['reggeli'] }), media({ meals: ['ebed'] }));
  const photo = media({ img: { file: 'x.webp' }, meals: ['ebed'] });
  assert.match(photo, /<img /);
  assert.match(photo, /alt=""/);
});
