const key = 'group';
const lifetime = 7 * 24 * 60 * 60 * 1000;
const tokenPattern = /^[0-9a-f]{64}$/;
const uuidPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const recipePattern = /^(?!sajat-)[a-z0-9][a-z0-9-]{0,100}$/;
const ownerActions = new Set(['invite', 'revoke-member', 'revoke-invite']);
const challengeIds = new Set(['world', 'pantry', 'veg']);
const hex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
const secret = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const hash = async (value) => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))));
const text = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
const error = (message, status = 400) => Response.json({ error: message }, { status });

function snapshot(group, member) {
  return {
    name: group.name, revision: group.revision, me: { id: member.id, role: member.role },
    members: group.members.map(({ id, name, role }) => ({ id, name, role })),
    invites: member.role === 'owner' ? group.invites.map(({ id, expires }) => ({ id, expires })) : [],
    shopping: group.shopping,
    polls: group.polls.map(({ ballots, ...poll }) => ({ ...poll, myVote: ballots[member.id] ?? null,
      totals: poll.options.map((id) => Object.values(ballots).filter((choice) => choice === id).length) })),
    books: group.books, events: group.events,
    challenges: group.challenges,
  };
}

function recipeIds(value, limit) {
  if (!Array.isArray(value) || value.length > limit || value.some((id) => typeof id !== 'string' || !recipePattern.test(id))) return null;
  return [...new Set(value)];
}

/** List operations are applied transactionally and may be replayed by operation ID. */
function change(group, member, op) {
  const entry = text(op.name, 120);
  const id = op.id;
  const validId = typeof id === 'string' && uuidPattern.test(id);
  switch (op.type) {
    case 'shopping-add':
      if (!validId || !entry || group.shopping.length >= 150) break;
      if (!group.shopping.some((item) => item.id === id)) group.shopping.push({ id, name: entry, checked: false });
      return true;
    case 'shopping-check': case 'shopping-remove': {
      const row = group.shopping.find((item) => item.id === id);
      if (!row) return op.type === 'shopping-remove';
      if (op.type === 'shopping-remove') group.shopping = group.shopping.filter((item) => item.id !== id);
      else {
        if (typeof op.checked !== 'boolean') break;
        row.checked = op.checked;
      }
      return true;
    }
    case 'poll-add': {
      const options = recipeIds(op.options, 10);
      if (!validId || !entry || !options || options.length < 2 || group.polls.length >= 20) break;
      if (!group.polls.some((poll) => poll.id === id)) group.polls.push({ id, name: entry, options, ballots: {} });
      return true;
    }
    case 'poll-vote': {
      const poll = group.polls.find((row) => row.id === id);
      if (!poll?.options.includes(op.recipe)) break;
      poll.ballots[member.id] = op.recipe;
      return true;
    }
    case 'book-add':
      if (!validId || !entry || group.books.length >= 30) break;
      if (!group.books.some((book) => book.id === id)) group.books.push({ id, name: entry, recipes: [] });
      return true;
    case 'book-recipe-add': case 'book-recipe-remove': {
      const book = group.books.find((row) => row.id === id);
      if (!book || typeof op.recipe !== 'string' || !recipePattern.test(op.recipe)) break;
      if (op.type === 'book-recipe-remove') book.recipes = book.recipes.filter((recipe) => recipe !== op.recipe);
      else if (book.recipes.length < 80 && !book.recipes.includes(op.recipe)) book.recipes.push(op.recipe);
      return true;
    }
    case 'event-add': {
      const recipes = recipeIds(op.recipes, 12);
      if (!validId || !entry || !recipes || group.events.length >= 30
          || typeof op.when !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(op.when)
          || !Number.isFinite(Date.parse(op.when))) break;
      if (!group.events.some((event) => event.id === id)) {
        group.events.push({ id, name: entry, when: op.when, where: text(op.where, 200), recipes, done: false });
      }
      return true;
    }
    case 'event-update': case 'event-remove': {
      const event = group.events.find((event) => event.id === id);
      if (!event) return op.type === 'event-remove';
      if (op.type === 'event-remove') group.events = group.events.filter((row) => row.id !== id);
      else {
        if (typeof op.done !== 'boolean') break;
        event.done = op.done;
      }
      return true;
    }
    case 'challenge': {
      if (!challengeIds.has(id) || typeof op.done !== 'boolean') break;
      const participants = new Set(group.challenges[id] || []);
      if (op.done) participants.add(member.id);
      else participants.delete(member.id);
      group.challenges[id] = [...participants];
      return true;
    }
  }
  return false;
}

export async function handleGroup(storage, request) {
  const command = new URL(request.url).pathname.split('/').at(-1);
  const token = request.headers.get('Authorization')?.slice(7) || '';
  if (command !== 'create' && !tokenPattern.test(token)) return error('Érvényes tagsági vagy meghívókód szükséges.', 401);
  const digest = command === 'create' ? null : await hash(token);
  const data = request.method === 'POST' ? await request.json() : null;
  const newToken = ['create', 'join'].includes(command) || data?.type === 'invite' ? secret() : null;
  const credential = newToken ? await hash(newToken) : null;
  if (command === 'read') {
    const group = await storage.get(key);
    const member = group?.members.find((row) => row.credential === digest);
    return member ? Response.json(snapshot(group, member)) : error('Ehhez a csoporthoz nincs hozzáférésed.', 403);
  }
  return storage.transaction(async (tx) => {
    let group = await tx.get(key);
    if (command === 'create') {
      const name = text(data?.group, 100), person = text(data?.name, 60);
      if (!name || !person) return error('Adj meg csoportnevet és megjelenő nevet.');
      if (group) return error('Ez a csoport már létezik.', 409);
      const member = { id: crypto.randomUUID(), role: 'owner', name: person, credential };
      group = { name, revision: 1, members: [member], invites: [], shopping: [], polls: [], books: [],
        events: [], challenges: {}, receipts: [] };
      await tx.put(key, group);
      return Response.json({ token: newToken, snapshot: snapshot(group, member) }, { status: 201 });
    }
    if (!group) return error('Ehhez a csoporthoz nincs hozzáférésed.', 403);
    if (command === 'join') {
      const invite = group.invites.find((row) => row.credential === digest && row.expires > Date.now());
      if (!invite) return error('A meghívó lejárt, visszavonták vagy már felhasználták.', 403);
      const name = text(data?.name, 60);
      if (!name) return error('Adj meg megjelenő nevet.');
      if (group.members.length >= 30) return error('A csoport elérte a 30 tagos korlátot.', 409);
      const member = { id: crypto.randomUUID(), role: 'member', name, credential };
      group.members.push(member);
      group.invites = group.invites.filter((row) => row.id !== invite.id);
      group.revision++;
      await tx.put(key, group);
      return Response.json({ token: newToken, snapshot: snapshot(group, member) }, { status: 201 });
    }
    const member = group.members.find((row) => row.credential === digest);
    if (!member) return error('Ehhez a csoporthoz nincs hozzáférésed.', 403);
    if (command !== 'action' || !data || typeof data.type !== 'string') return error('Érvénytelen csoportművelet.');
    if (ownerActions.has(data.type)) {
      if (member.role !== 'owner') return error('Ehhez tulajdonosi jogosultság kell.', 403);
      group.invites = group.invites.filter((row) => row.expires > Date.now());
      if (data.type === 'invite') {
        if (group.invites.length >= 10) return error('Legfeljebb tíz aktív meghívó lehet.', 409);
        group.invites.push({ id: crypto.randomUUID(), credential, expires: Date.now() + lifetime });
      }
      if (data.type === 'revoke-invite') group.invites = group.invites.filter((row) => row.id !== data.id);
      if (data.type === 'revoke-member') {
        const revoked = group.members.find((row) => row.id === data.id && row.role !== 'owner');
        if (revoked) {
          group.members = group.members.filter((row) => row.id !== revoked.id);
          for (const poll of group.polls) delete poll.ballots[revoked.id];
          for (const id of Object.keys(group.challenges)) {
            group.challenges[id] = group.challenges[id].filter((memberId) => memberId !== revoked.id);
          }
        }
      }
      group.revision++;
      await tx.put(key, group);
      return Response.json({ ...(data.type === 'invite' ? { invite: newToken } : {}), snapshot: snapshot(group, member) });
    }
    if (typeof data.opId !== 'string' || !uuidPattern.test(data.opId)) return error('Hiányzó műveletazonosító.');
    if (group.receipts.some((receipt) => receipt.member === member.id && receipt.id === data.opId)) {
      return Response.json({ snapshot: snapshot(group, member) });
    }
    if (data.revision !== group.revision) {
      return Response.json({ error: 'A csoport időközben változott.', snapshot: snapshot(group, member) }, { status: 409 });
    }
    if (!change(group, member, data)) return error('A művelet már nem alkalmazható vagy érvénytelen.');
    group.receipts = [...group.receipts.slice(-255), { member: member.id, id: data.opId }];
    group.revision++;
    await tx.put(key, group);
    return Response.json({ snapshot: snapshot(group, member) });
  });
}
