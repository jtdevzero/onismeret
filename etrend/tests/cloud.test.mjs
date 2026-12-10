import test from 'node:test';
import assert from 'node:assert/strict';
import { readRecipePage } from '../worker/recipe.mjs';
import { createWorker, Household, Quota } from '../worker/index.mjs';
import { backendOrigin, encryptHousehold, decryptHousehold, householdKeys, newHouseholdCode } from '../js/core/cloud.js';

const url = 'https://worker.example';
const origin = 'https://jtdevzero.github.io';
const publisher = 'https://recept.example';
const access = 'test-fixture-credential';
const recipe = {
  '@type': ['Thing', 'Recipe'],
  name: 'Sült paprika',
  recipeYield: ['2 adag'], totalTime: 'PT1H10M',
  recipeIngredient: ['200 g paprika', '1 ek. olívaolaj'],
  recipeInstructions: [{ '@type': 'HowToSection', itemListElement: [{ text: '<p>Vágd fel.</p><p>Süsd meg.</p>' }] }],
};
const html = `<script type="application/ld+json">${JSON.stringify({ '@graph': [recipe] })}</script>`;
const env = { ALLOWED_ORIGINS: origin, IMPORT_HOSTS: 'recept.example', APP_ACCESS_KEY: access, LIMITER: { limit: async () => ({ success: true }) } };
const call = (path, method, data, auth = access, from = origin) => new Request(url + path, {
  method, headers: { Origin: from, Authorization: 'Bearer ' + auth },
  ...(data ? { body: JSON.stringify(data) } : {}),
});

test('az import a JSON-LD fogást olvassa és kezeli a szakaszokra bontott lépéseket', () => {
  assert.deepEqual(readRecipePage(html, publisher), {
    name: recipe.name, source: publisher, ingredients: recipe.recipeIngredient, steps: ['Vágd fel.', 'Süsd meg.'], minutes: 70, yield: '2 adag',
  });
  assert.equal(readRecipePage('<h1>Hozzávalók</h1>', publisher), null);
  assert.equal(backendOrigin('https://worker.example'), url);
  assert.equal(backendOrigin('https://worker.example/abc'), null);
});

test('a Worker csak konfigurált forrásoldalt és engedélyezett átirányítást olvas', async () => {
  const calls = [];
  const worker = createWorker(async (target) => {
    calls.push(target);
    if (target.endsWith('/move')) return new Response(null, { status: 302, headers: { Location: 'https://masik.example/recipe' } });
    return new Response(html, { headers: { 'Content-Type': 'text/html' } });
  });
  const result = await worker.fetch(call('/v1/import', 'POST', { url: publisher + '/recipe' }), env);
  assert.equal(result.status, 200);
  assert.equal(result.headers.get('Access-Control-Allow-Origin'), origin);
  assert.equal((await result.json()).name, recipe.name);
  const external = await worker.fetch(call('/v1/import', 'POST', { url: publisher + '/move' }), env);
  assert.equal(external.status, 400);
  const direct = await worker.fetch(call('/v1/import', 'POST', { url: 'https://masik.example/recipe' }), env);
  assert.equal(direct.status, 400);
  const signed = await worker.fetch(call('/v1/import', 'POST', { url: publisher }, 'wrong'), env);
  assert.equal(signed.status, 401);
  const cors = await worker.fetch(call('/v1/status', 'GET', null, access, 'https://other.example'), env);
  assert.equal(cors.status, 403);
  const unconfigured = await worker.fetch(call('/v1/chef', 'POST', { question: 'Vacsora?' }), env);
  assert.equal(unconfigured.status, 503);
  assert.deepEqual(calls, [publisher + '/recipe', publisher + '/move']);
});

test('AI-végpontok korlátai, szolgáltatóhívás és hibás válaszok kezelése tesztválaszokkal', async () => {
  const client = createWorker(async (target, options) => {
    assert.equal(target, 'https://api.openai.com/v1/chat/completions');
    assert.equal(options.headers.Authorization, 'Bearer provider-fixture');
    const sent = JSON.parse(options.body);
    assert.equal(sent.store, false);
    assert.equal(sent.response_format.json_schema.strict, true);
    const value = sent.response_format.json_schema.name === 'food_scan'
      ? { dish: 'Saláta', ingredients: ['paprika'], minKcal: 125, maxKcal: 240, uncertainty: 'Az öntet nem látszik.' }
      : { title: 'Sült paprika', ingredients: ['200 g paprika'], steps: ['Vágd fel.', 'Süsd meg.'], note: '' };
    return Response.json({ choices: [{ message: { content: JSON.stringify(value) } }] });
  });
  const quotaStore = new Map();
  const QUOTA = { idFromName: (n) => n, get: (n) => { if (!quotaStore.has(n)) { const room = new Map(); const storage = { get: (k) => room.get(k), put: (k, v) => room.set(k, v), transaction: (cb) => cb(storage) }; quotaStore.set(n, new Quota({ storage })); } return quotaStore.get(n); } };
  const configured = { ...env, MODEL: 'provider-model', OPENAI_API_KEY: 'provider-fixture', QUOTA };
  const chef = await client.fetch(call('/v1/chef', 'POST', { question: 'Sült zöldséget szeretnék.' }), configured);
  assert.equal(chef.status, 200);
  assert.equal((await chef.json()).steps.length, 2);
  assert.equal((await client.fetch(call('/v1/scan', 'POST', { image: 'data:image/svg+xml,...' }), configured)).status, 400);
  const scan = await client.fetch(call('/v1/scan', 'POST', { image: 'data:image/jpeg;base64,/9j/2Q==' }), configured);
  assert.equal(scan.status, 200);
  assert.equal((await scan.json()).maxKcal, 240);
  const invalid = createWorker(async () => Response.json({ choices: [{ message: { content: '{}' } }] }));
  assert.equal((await invalid.fetch(call('/v1/chef', 'POST', { question: 'Vacsora?' }), configured)).status, 502);
  const limited = await client.fetch(call('/v1/chef', 'POST', { question: 'Vacsora?' }), { ...configured, LIMITER: { limit: async () => ({ success: false }) } });
  assert.equal(limited.status, 429);
  // SPH-0010: napi költséghatár; kapu nélkül (QUOTA hiányában) az AI nem hívható
  const { QUOTA: _q, ...noQuota } = configured;
  assert.equal((await client.fetch(call('/v1/chef', 'POST', { question: 'Vacsora?' }), noQuota)).status, 503);
  const tight = { ...configured, AI_IP_DAILY_LIMIT: '1', QUOTA: { ...QUOTA, idFromName: (n) => 'tight-' + n } };
  assert.equal((await client.fetch(call('/v1/chef', 'POST', { question: 'Egy' }), tight)).status, 200);
  assert.equal((await client.fetch(call('/v1/chef', 'POST', { question: 'Kettő' }), tight)).status, 429);
});

test('két készülék titkosított háztartása, elkülönített hozzáférés és verzióütközés', async () => {
  const code = newHouseholdCode();
  const sender = await householdKeys(code);
  const receiver = await householdKeys(code);
  const outsider = await householdKeys(newHouseholdCode());
  const plain = { people: [{ name: 'Én' }], plan: [] };
  const ciphertext = await encryptHousehold(plain, sender.key);
  assert.notEqual(ciphertext, await encryptHousehold(plain, sender.key));
  assert.deepEqual(await decryptHousehold(ciphertext, receiver.key), plain);
  await assert.rejects(() => decryptHousehold(ciphertext, outsider.key));
  const houses = new Map();
  const household = (name) => {
    if (!houses.has(name)) {
      const room = new Map();
      const storage = { get: (key) => room.get(key), put: (key, value) => room.set(key, value), transaction: (callback) => callback(storage) };
      houses.set(name, new Household({ storage }));
    }
    return { fetch: (req) => houses.get(name).fetch(req) };
  };
  const bindings = { ...env, HOUSEHOLDS: { idFromName: (name) => name, get: household } };
  const worker = createWorker();
  const send = await worker.fetch(call('/v1/sync', 'PUT', { ciphertext, revision: 0 }, sender.token), bindings);
  assert.deepEqual(await send.json(), { revision: 1 });
  assert.equal((await worker.fetch(call('/v1/sync', 'PUT', { ciphertext, revision: 0 }, receiver.token), bindings)).status, 409);
  const read = await worker.fetch(call('/v1/sync', 'GET', null, receiver.token), bindings);
  assert.deepEqual(await decryptHousehold((await read.json()).ciphertext, receiver.key), plain);
  const empty = await worker.fetch(call('/v1/sync', 'GET', null, outsider.token), bindings);
  assert.deepEqual(await empty.json(), { revision: 0 });
});

test('az ütköző, korábban sorszámozott saját receptek helyi hivatkozásai megmaradnak', async () => {
  const { combineHouseholdRecipes } = await import('../js/core/cloud.js');
  const id = 'sajat-1';
  const local = {
    custom: [{ id, name: 'Saját saláta' }],
    log: { '2026-12-09': [{ t: 'r', id }, { t: 'i', id: 'tojas' }] },
    favoriteRecipes: [id], cookbooks: [{ name: 'Ebéd', ids: [id] }], cookDraft: { id },
  };
  const joined = combineHouseholdRecipes(local, [{ id, name: 'Közös saláta' }]);
  assert.equal(joined.custom[0].name, 'Közös saláta');
  const kept = joined.custom[1].id;
  assert.notEqual(kept, id);
  assert.equal(joined.log['2026-12-09'][0].id, kept);
  assert.equal(joined.log['2026-12-09'][1].id, 'tojas');
  assert.deepEqual(joined.favoriteRecipes, [kept]);
  assert.equal(joined.cookbooks[0].ids[0], kept);
  assert.equal(joined.cookDraft.id, kept);
  assert.equal(combineHouseholdRecipes(local, local.custom).custom.length, 1);
});

test('SPH-0071: a /v1/status nem ad ki hosztlistát, csak képesség-jelzőket', async () => {
  const res = await createWorker().fetch(call('/v1/status', 'GET'), env);
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.import, true);
  assert.ok(!('importHosts' in body) && !JSON.stringify(body).includes('recept.example'));
});

test('SPH-0070: a naplósor nem tartalmaz felhasználói szöveget, kulcsot vagy IP-t', async () => {
  const lines = [], original = console.log;
  console.log = (line) => lines.push(String(line));
  try {
    const req = new Request(url + '/v1/chef', { method: 'POST', headers: { Origin: origin, Authorization: 'Bearer ' + access, 'CF-Connecting-IP': '203.0.113.9' }, body: JSON.stringify({ message: 'titkos kérdés' }) });
    await createWorker().fetch(req, env);
  } finally { console.log = original; }
  const entry = JSON.parse(lines.at(-1));
  assert.equal(entry.evt, 'req');
  assert.equal(entry.path, '/v1/chef');
  assert.ok(Number.isInteger(entry.status) && Number.isInteger(entry.ms));
  const raw = lines.join('\n');
  for (const secret of ['titkos kérdés', access, '203.0.113.9']) assert.ok(!raw.includes(secret), 'a napló nem szivárogtathat: ' + secret);
});
