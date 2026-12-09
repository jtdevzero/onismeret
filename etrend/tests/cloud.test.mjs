import test from 'node:test';
import assert from 'node:assert/strict';
import { readRecipePage } from '../worker/recipe.mjs';
import { createWorker, Household } from '../worker/index.mjs';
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
  const configured = { ...env, MODEL: 'provider-model', OPENAI_API_KEY: 'provider-fixture' };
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
});

test('étlapfotó, heti összesítő és receptáttekintés külön, korlátozott AI-bemenetet használ', async () => {
  const submitted = [];
  const client = createWorker(async (target, options) => {
    const sent = JSON.parse(options.body);
    const kind = sent.response_format.json_schema.name;
    submitted.push({ kind, data: sent.messages[1].content });
    const parsed = kind === 'menu_photo'
      ? { dishes: ['Hagymaleves'], uncertainty: 'A képaláírás elmosódott.' }
      : { summary: 'Tervezési összefoglaló', actions: ['Pontosítsd a készletet.'] };
    return Response.json({ choices: [{ message: { content: JSON.stringify(parsed) } }] });
  });
  const configured = { ...env, MODEL: 'provider-model', OPENAI_API_KEY: 'provider-fixture' };
  const quality = await client.fetch(call('/v1/quality', 'POST', { title: 'Leves', ingredients: ['200 g burgonya'], steps: ['Főzd.'] }), configured);
  assert.equal(quality.status, 200);
  assert.deepEqual((await quality.json()).actions, ['Pontosítsd a készletet.']);
  const report = { plannedMeals: 3, totalMinutes: 45, parallelMinutes: 30, missingStock: 1, unknownStock: 2, basket: 2000 };
  assert.equal((await client.fetch(call('/v1/report', 'POST', { ...report, diary: 'sensitive' }), configured)).status, 200);
  assert.deepEqual(JSON.parse(submitted[1].data), report);
  assert.equal((await client.fetch(call('/v1/report', 'POST', { ...report, basket: -1 }), configured)).status, 400);
  const photo = await client.fetch(call('/v1/menu', 'POST', { image: 'data:image/jpeg;base64,/9j/2Q==' }), configured);
  assert.equal(photo.status, 200);
  assert.deepEqual((await photo.json()).dishes, ['Hagymaleves']);
  assert.equal(submitted[2].data[1].image_url.detail, 'high');
});

test('fridge photo uses the multimodal schema and a GTIN lookup only accepts valid product codes', async () => {
  const calls = [];
  const worker = createWorker(async (target, options) => {
    calls.push(target);
    if (target.startsWith('https://world.openfoodfacts.org/')) {
      assert.equal(new URL(target).pathname, '/api/v2/product/3017620422003');
      assert.match(options.headers['User-Agent'], /Sparhelt/);
      return Response.json({ product: { product_name: 'Mogyorókrém', brands: 'Teszt', quantity: '350 g' } });
    }
    const sent = JSON.parse(options.body);
    assert.equal(sent.response_format.json_schema.name, 'fridge_photo');
    assert.equal(sent.messages[1].content[1].type, 'image_url');
    return Response.json({ choices: [{ message: { content: JSON.stringify({ ingredients: ['Brokkoli'], uncertainty: 'A fiók nem látható.' }) } }] });
  });
  const result = await worker.fetch(call('/v1/fridge', 'POST', { image: 'data:image/jpeg;base64,/9j/2Q==' }), { ...env, MODEL: 'provider', OPENAI_API_KEY: 'test-key' });
  assert.equal(result.status, 200);
  assert.deepEqual((await result.json()).ingredients, ['Brokkoli']);
  assert.equal((await worker.fetch(call('/v1/barcode', 'POST', { barcode: '3017620422009' }), env)).status, 400);
  const known = await worker.fetch(call('/v1/barcode', 'POST', { barcode: '3017620422003' }), env);
  assert.equal(known.status, 200);
  assert.deepEqual(await known.json(), { code: '3017620422003', name: 'Mogyorókrém', brands: 'Teszt', quantity: '350 g',
    source: 'https://world.openfoodfacts.org/product/3017620422003' });
  assert.equal(calls.length, 2);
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
