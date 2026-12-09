import test from 'node:test';
import assert from 'node:assert/strict';
import { inviteHref, inviteText, parseInvitation, sanitizeInvitation } from '../js/core/social-events.js';

test('a guest link round-trips the Hungarian menu in its fragment and preserves line breaks', () => {
  const invite = sanitizeInvitation({ title: 'Vacsora & ünnep', when: '2026-12-20T18:00', where: 'Fő tér',
    note: 'Első sor\nMásodik sor', names: ['Gulyásleves', 'Túrógombóc'] });
  const url = new URL(inviteHref(invite, 'https://example.test/etrend/'));
  assert.equal(url.search, '');
  assert.deepEqual(parseInvitation(url.hash.split('?')[1]), invite);
  assert.match(inviteText(invite), /2026-12-20 18:00\nFő tér\nElső sor\nMásodik sor\nMenü/);
  assert.equal(sanitizeInvitation({ title: 'Érvénytelen', when: '2026-02-31T12:00' }), null);
  assert.equal(parseInvitation('title=Túl+hosszú&note=' + 'x'.repeat(32_000)), null);
});
