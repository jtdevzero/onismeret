import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorker, Household } from '../worker/index.mjs';

const origin = 'https://jtdevzero.github.io';

function fixture() {
  const namespaces = new Map();
  const house = (name) => {
    if (!namespaces.has(name)) {
      const values = new Map();
      const storage = {
        get: (key) => structuredClone(values.get(key)),
        put: (key, value) => values.set(key, structuredClone(value)),
        transaction: (callback) => callback(storage),
      };
      namespaces.set(name, new Household({ storage }));
    }
    return namespaces.get(name);
  };
  const env = {
    HOUSEHOLDS: { idFromName: (name) => name, get: house }, ALLOWED_ORIGINS: origin, APP_ACCESS_KEY: 'test-creator-key',
    LIMITER: { limit: async () => ({ success: true }) },
  };
  const worker = createWorker();
  const call = (path, token, body) => worker.fetch(new Request('https://worker.example/v1/groups' + path, {
    method: body ? 'POST' : 'GET', headers: { Origin: origin, Authorization: 'Bearer ' + token },
    ...(body ? { body: JSON.stringify(body) } : {}),
  }), env);
  return { call, namespaces };
}

test('group membership isolates rooms, invites are single-use, and access is revocable', async () => {
  const { call, namespaces } = fixture();
  assert.equal((await call('', 'wrong', { group: 'A', name: 'Owner' })).status, 401);
  const a = await (await call('', 'test-creator-key', { group: 'A', name: 'Owner' })).json();
  const b = await (await call('', 'test-creator-key', { group: 'B', name: 'Other' })).json();
  assert.equal((await call('/' + b.id, a.token)).status, 403);
  const act = (token, body) => call('/' + a.id + '/action', token, body);
  const invitation = await (await act(a.token, { type: 'invite' })).json();
  assert.match(invitation.invite, /^[0-9a-f]{64}$/);
  assert.equal((await call('/' + a.id, invitation.invite)).status, 403);
  const join = () => call('/' + a.id + '/join', invitation.invite, { name: 'Guest', log: 'private' });
  const guest = await (await join()).json();
  assert.equal(guest.snapshot.me.role, 'member');
  assert.equal(guest.snapshot.invites.length, 0);
  assert.equal(JSON.stringify(guest).includes('private'), false);
  assert.equal((await join()).status, 403);
  assert.equal((await act(guest.token, { type: 'invite' })).status, 403);
  assert.equal((await act(a.token, { type: 'revoke-member', id: guest.snapshot.me.id })).status, 200);
  assert.equal((await call('/' + a.id, guest.token)).status, 403);
  const unused = await (await act(a.token, { type: 'invite' })).json();
  await act(a.token, { type: 'revoke-invite', id: unused.snapshot.invites[0].id });
  assert.equal((await call('/' + a.id + '/join', unused.invite, { name: 'Guest' })).status, 403);
  assert.deepEqual([...namespaces.keys()], ['group:' + a.id, 'group:' + b.id]);
});

test('group writes preserve revisions, replay an operation once, and replace a member ballot', async () => {
  const { call } = fixture();
  const { id, token, snapshot } = await (await call('', 'test-creator-key', { group: 'A', name: 'Owner' })).json();
  const act = (body) => call('/' + id + '/action', token, body);
  const shopping = { type: 'shopping-add', id: crypto.randomUUID(), opId: crypto.randomUUID(), revision: snapshot.revision, name: 'Citrom' };
  const first = await (await act(shopping)).json();
  assert.equal(first.snapshot.shopping.length, 1);
  assert.equal((await (await act(shopping)).json()).snapshot.revision, first.snapshot.revision);
  const conflicting = await act({ ...shopping, opId: crypto.randomUUID(), name: 'Másik' });
  assert.equal(conflicting.status, 409);
  assert.equal((await conflicting.json()).snapshot.revision, first.snapshot.revision);
  const poll = { type: 'poll-add', id: crypto.randomUUID(), opId: crypto.randomUUID(),
    revision: first.snapshot.revision, name: 'Vacsora', options: ['leves', 'salata'] };
  let state = (await (await act(poll)).json()).snapshot;
  for (const recipe of ['leves', 'salata', 'salata']) {
    state = (await (await act({ type: 'poll-vote', id: poll.id, opId: crypto.randomUUID(), revision: state.revision, recipe })).json()).snapshot;
  }
  assert.deepEqual(state.polls[0].totals, [0, 1]);
  assert.equal(state.polls[0].myVote, 'salata');
  assert.equal(Object.hasOwn(state.polls[0], 'ballots'), false);
  const ownRecipe = await act({ ...poll, opId: crypto.randomUUID(), revision: state.revision, options: ['sajat-1', 'leves'] });
  assert.equal(ownRecipe.status, 400);
});
