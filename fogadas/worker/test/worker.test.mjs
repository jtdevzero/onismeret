/* A Hidegfej odds-szerver tesztje valódi hálózat és Cloudflare nélkül (node --test).
   A szolgáltatót egy hamis fetch helyettesíti, amely számolja a hívásokat. */
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import worker, { safeEqual, _clearMemoryCache } from "../src/index.js";
import { cleanSchedule, messageFor, runSchedule } from "../src/push.js";

const ORIGIN = "https://jtdevzero.github.io";
const KEY = "secret-oddspapi-key-123";
const PASS = "correct-horse-battery-staple";
function kv() {
  const m = new Map();
  return { async get(k, t) { const v = m.get(k); return v === undefined ? null : t === "json" ? JSON.parse(v) : v; }, async put(k, v) { m.set(k, v); }, size: () => m.size };
}
function limiter(n) { const c = new Map(); return { async limit({ key }) { c.set(key, (c.get(key) || 0) + 1); return { success: c.get(key) <= n }; } }; }
function kvList() {
  const m = new Map();
  return { m, async get(k, t) { const v = m.get(k); return v === undefined ? null : t === "json" ? JSON.parse(v) : v; }, async put(k, v) { m.set(k, v); }, async delete(k) { m.delete(k); },
    async list({ prefix }) { return { keys: [...m.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true }; } };
}
const env = (o = {}) => ({ ODDSPAPI_KEY: KEY, APP_PASSWORD: PASS, ALLOWED_ORIGINS: ORIGIN, CACHE: kv(), DATA: kvList(), LIMITER: limiter(100), AUTH_LIMITER: limiter(3), ...o });
const call = (e, path, { key = PASS, body = {}, origin = ORIGIN, method = "POST", ip = "1.2.3.4" } = {}) =>
  worker.fetch(new Request("https://w.example" + path, { method, headers: { Origin: origin, "x-app-key": key, "content-type": "application/json", "CF-Connecting-IP": ip }, body: method === "POST" ? (typeof body === "string" ? body : JSON.stringify(body)) : undefined }), e);

/* Hamis OddsPapi */
let calls = [];
const FIXTURE = "id1000001761301153";
const routes = {
  "/v4/sports": () => [{ sportId: 10, slug: "soccer" }, { sportId: 11, slug: "basketball" }, { sportId: 12, slug: "tennis" }],
  "/v4/markets": () => [
    { marketId: 101, marketName: "Full Time Result", marketType: "1x2", period: "fulltime", handicap: 0, playerProp: false, outcomes: [{ outcomeId: 101, outcomeName: "1" }, { outcomeId: 102, outcomeName: "X" }, { outcomeId: 103, outcomeName: "2" }] },
    { marketId: 1010, marketName: "Over/Under 2.5", marketType: "totals", period: "fulltime", handicap: 2.5, playerProp: false, outcomes: [{ outcomeId: 1010, outcomeName: "Over" }, { outcomeId: 1011, outcomeName: "Under" }] },
    { marketId: 9999, marketName: "Player shots", marketType: "player", period: "fulltime", handicap: 0, playerProp: true, outcomes: [] },
  ],
  "/v4/account": () => ({ current_subscription_id: "s1", subscriptions: [{ subscription_id: "s1", is_active: true, bookmakers: { "pinnacle+30": {}, tippmixpro: {}, "BAD SLUG!": {} }, request_limit: 250, request_count: 12 }] }),
  "/v4/fixtures": () => [
    { fixtureId: FIXTURE, startTime: "2026-12-05T19:00:00.000Z", participant1Name: "Ferencváros <b>", participant2Name: "Paks", tournamentName: "NB I", categoryName: "Hungary" },
    { fixtureId: "bad id with spaces", participant1Name: "x" },
  ],
  "/v4/odds": () => ({
    fixtureId: FIXTURE, startTime: "2026-12-05T19:00:00.000Z", participant1Name: "Ferencváros", participant2Name: "Paks", tournamentName: "NB I", statusName: "Pre-Game",
    bookmakerOdds: {
      "pinnacle+30": { suspended: false, markets: {
        101: { marketActive: true, outcomes: { 101: { players: { 0: { active: true, price: 1.62 } } }, 102: { players: { 0: { active: true, price: 4.1 } } }, 103: { players: { 0: { active: false, price: 5.5 } } } } },
        1010: { marketActive: true, outcomes: { 1010: { players: { 0: { active: true, price: 1.9 } } } } },
        9999: { marketActive: true, outcomes: { 1: { players: { 0: { active: true, price: 2 } } } } },
      } },
      tippmixpro: { suspended: false, markets: { 101: { marketActive: true, outcomes: { 101: { players: { 0: { active: true, price: 1.55 } } } } } } },
      "evil<script>": { markets: { 101: { outcomes: { 101: { players: { 0: { active: true, price: 9 } } } } } } },
    },
  }),
  "/v4/historical-odds": () => ({ fixtureId: FIXTURE, bookmakers: { "pinnacle+30": { markets: { 101: { outcomes: { 101: { players: { 0: [
    { createdAt: "2026-12-05T19:30:00Z", price: 1.2, active: true },
    { createdAt: "2026-12-05T18:59:00Z", price: 1.58, active: true },
    { createdAt: "2026-12-05T18:58:00Z", price: 1.57, active: false },
    { createdAt: "2026-12-05T12:00:00Z", price: 1.66, active: true },
  ] } } } } } } } }),
};
let override = null;
globalThis.fetch = async (url) => {
  const u = new URL(url);
  calls.push(u);
  if (override) return override(u);
  const r = routes[u.pathname];
  return r ? new Response(JSON.stringify(r(u)), { status: 200 }) : new Response("{}", { status: 404 });
};
beforeEach(() => { calls = []; override = null; _clearMemoryCache(); });

test("eredet, út, módszer és szerverbeállítás", async () => {
  const e = env();
  assert.equal((await call(e, "/account", { origin: "https://evil.example" })).status, 403);
  assert.equal((await call(e, "/admin")).status, 404);
  assert.equal((await call(e, "/account", { method: "GET" })).status, 404);
  const pre = await worker.fetch(new Request("https://w.example/odds", { method: "OPTIONS", headers: { Origin: ORIGIN } }), e);
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get("access-control-allow-origin"), ORIGIN);
  assert.equal((await call(env({ ODDSPAPI_KEY: "" }), "/account")).status, 503, "odds-kulcs nélkül az odds-végpontok nem élnek");
  assert.equal((await call(env({ DATA: undefined }), "/sync/get")).status, 503, "adattár nélkül nincs szinkron");
  assert.equal((await call(env({ APP_PASSWORD: "" }), "/account", { key: "" })).status, 500);
  assert.equal(calls.length, 0, "rossz kérés nem fogyaszt a keretből");
});

test("belépőkód: hibásnál 401, majd IP-címenként 429; a jó kód közben is működik", async () => {
  const e = env();
  for (let i = 0; i < 3; i++) assert.equal((await call(e, "/account", { key: "guess" + i })).status, 401);
  assert.equal((await call(e, "/account", { key: "guess-x" })).status, 429);
  assert.equal((await call(e, "/account")).status, 200);
  assert.equal((await call(e, "/account", { key: "x", ip: "9.9.9.9" })).status, 401);
  assert.equal(await safeEqual("abc", "abc"), true);
  assert.equal(await safeEqual("abc", "abd"), false);
  assert.equal(await safeEqual("", ""), false);
});

test("méret- és formátumkorlát", async () => {
  const e = env();
  assert.equal((await call(e, "/odds", { body: "x".repeat(5000) })).status, 413);
  assert.equal((await call(e, "/odds", { body: "{nem json" })).status, 400);
  assert.equal((await call(e, "/odds", { body: "[1,2]" })).status, 400);
  assert.equal((await call(e, "/odds", { body: { fixtureId: "../../admin" } })).status, 400);
  assert.equal((await call(e, "/fixtures", { body: { sport: "golf", date: "2026-12-05" } })).status, 400);
  assert.equal((await call(e, "/fixtures", { body: { sport: "foci", date: "holnap" } })).status, 400);
  assert.equal(calls.length, 0);
});

test("fiók: elérhető irodák és keret, a kulcs sosem kerül a válaszba", async () => {
  const r = await call(env(), "/account");
  const text = await r.text();
  const a = JSON.parse(text);
  assert.deepEqual(a.bookmakers, ["pinnacle+30", "tippmixpro"]);
  assert.deepEqual([a.requestLimit, a.requestCount], [250, 12]);
  assert.ok(!text.includes(KEY));
  assert.equal(calls[0].searchParams.get("apiKey"), KEY, "a kulcs a szolgáltatónak megy");
  assert.equal(r.headers.get("cache-control"), "no-store");
});

test("meccslista: sport-azonosító a katalógusból, 24 órás ablak, szűrt és vágott mezők, gyorsítótár", async () => {
  const e = env();
  const r = await call(e, "/fixtures", { body: { sport: "tenisz", date: "2026-12-05", bookmaker: "tippmixpro" } });
  const d = await r.json();
  assert.equal(d.fixtures.length, 1);
  assert.equal(d.fixtures[0].home, "Ferencváros <b>", "a szöveg adat; az escape az app dolga");
  const fx = calls.find((u) => u.pathname === "/v4/fixtures");
  assert.equal(fx.searchParams.get("sportId"), "12");
  assert.equal(fx.searchParams.get("from"), "2026-12-05T00:00:00Z");
  assert.equal(fx.searchParams.get("to"), "2026-12-05T23:59:59Z");
  assert.equal(fx.searchParams.get("bookmakers"), "tippmixpro");
  const before = calls.length;
  await call(e, "/fixtures", { body: { sport: "tenisz", date: "2026-12-05", bookmaker: "tippmixpro" } });
  await call(e, "/fixtures", { body: { sport: "foci", date: "2026-12-05", bookmaker: "tippmixpro" } });
  assert.equal(calls.length, before + 1, "ugyanaz a kérés gyorsítótárból jön, a sportlista is");
});

test("odds: piacnevek a katalógusból, inaktív és játékospiac kiszűrve, irodánkénti árak", async () => {
  const e = env();
  const d = await (await call(e, "/odds", { body: { fixtureId: FIXTURE, bookmakers: ["pinnacle+30", "tippmixpro", "bad slug"] } })).json();
  assert.equal(d.fixture.home, "Ferencváros");
  const m1x2 = d.markets.find((m) => m.marketId === 101);
  assert.equal(m1x2.name, "Full Time Result");
  const home = m1x2.outcomes.find((o) => o.outcomeId === 101);
  assert.deepEqual(home.prices, { "pinnacle+30": 1.62, tippmixpro: 1.55 });
  assert.ok(!m1x2.outcomes.some((o) => o.outcomeId === 103), "inaktív ár nincs");
  assert.ok(!d.markets.some((m) => m.marketId === 9999), "játékospiac nincs");
  assert.ok(!JSON.stringify(d).includes("evil"), "érvénytelen iroda-azonosító kiszűrve");
  assert.equal(d.markets.find((m) => m.marketId === 1010).line, 2.5);
  const od = calls.find((u) => u.pathname === "/v4/odds");
  assert.equal(od.searchParams.get("bookmakers"), "pinnacle+30,tippmixpro");
  const n = calls.length;
  await call(e, "/odds", { body: { fixtureId: FIXTURE, bookmakers: ["pinnacle+30", "tippmixpro"] } });
  assert.equal(calls.length, n, "90 másodpercen belül gyorsítótárból");
});

test("záró odds: a kezdés előtti utolsó aktív ár az ártörténetből", async () => {
  const d = await (await call(env(), "/closing", { body: { fixtureId: FIXTURE, bookmaker: "pinnacle+30", marketId: 101, outcomeId: 101, start: "2026-12-05T19:00:00.000Z" } })).json();
  assert.equal(d.price, 1.58);
  assert.equal((await call(env(), "/closing", { body: { fixtureId: FIXTURE, bookmaker: "pinnacle+30", marketId: 101, outcomeId: 103, start: "2026-12-05T19:00:00.000Z" } })).status, 404);
  assert.equal((await call(env(), "/closing", { body: { fixtureId: FIXTURE, bookmaker: "pinnacle+30", marketId: "101", outcomeId: 101, start: "x" } })).status, 400);
});

test("szolgáltatói hibák: kvóta és sebesség 429 kóddal, jogosultság 502, a kulcs nem szivárog", async () => {
  override = () => new Response(JSON.stringify({ error: { code: "REQUEST_LIMIT_EXCEEDED", message: "Request limit exceeded" } }), { status: 429 });
  let r = await call(env(), "/account");
  assert.equal(r.status, 429);
  assert.equal((await r.json()).code, "REQUEST_LIMIT_EXCEEDED");
  override = () => new Response(JSON.stringify({ error: { code: "RATE_LIMITED", retryMs: 1500 } }), { status: 429 });
  _clearMemoryCache();
  r = await call(env(), "/account");
  assert.deepEqual(await r.json(), { error: "upstream", code: "RATE_LIMITED", retryMs: 1500 });
  override = () => new Response(JSON.stringify({ error: { code: "RESTRICTED_ACCESS" } }), { status: 403 });
  r = await call(env(), "/fixtures", { body: { sport: "foci", date: "2026-12-05" } });
  const t = await r.text();
  assert.equal(r.status, 502);
  assert.ok(t.includes("RESTRICTED_ACCESS") && !t.includes(KEY));
  override = () => { throw new Error("network down " + KEY); };
  r = await call(env(), "/odds", { body: { fixtureId: FIXTURE } });
  assert.equal(r.status, 500);
  assert.ok(!(await r.text()).includes(KEY));
});

test("KV nélkül memóriában tárol", async () => {
  const e = env({ CACHE: undefined });
  await call(e, "/account"); await call(e, "/account");
  assert.equal(calls.length, 1);
});

test("szinkron: csak titkosított borítékot tárol, verzióütközésnél 409, odds-kulcs nélkül is működik", async () => {
  const e = env({ ODDSPAPI_KEY: "" });
  let d = await (await call(e, "/sync/get")).json();
  assert.deepEqual(d, { rev: 0, at: 0, data: null });
  const env1 = JSON.stringify({ v: 1, s: "c2FsdA==", i: "aXY=", c: "Y2lwaGVy" });
  let r = await call(e, "/sync/put", { body: { rev: 0, data: env1 } });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).rev, 1);
  r = await call(e, "/sync/put", { body: { rev: 0, data: env1 } });
  assert.equal(r.status, 409);
  assert.equal((await r.json()).rev, 1);
  d = await (await call(e, "/sync/get")).json();
  assert.equal(d.rev, 1); assert.equal(d.data, env1);
  assert.equal((await call(e, "/sync/put", { body: { rev: 1, data: "<script>nem titkos</script>" } })).status, 400, "csak boríték-karakterek");
  assert.equal((await call(e, "/sync/put", { body: { rev: "1", data: env1 } })).status, 400);
  assert.equal(calls.length, 0, "a szinkron nem hívja a szolgáltatót");
});

test("értesítések: kulcs, feliratkozás csak valódi push-szolgáltatásra, ütemezés ellenőrzése", async () => {
  const e = env();
  const k = await (await call(e, "/push/key")).json();
  assert.ok(typeof k.key === "string" && k.key.length > 60);
  const good = { endpoint: "https://fcm.googleapis.com/fcm/send/abc", keys: { p256dh: "BNc", auth: "xyz" } };
  assert.equal((await call(e, "/push/subscribe", { body: { subscription: good } })).status, 200);
  assert.equal((await call(e, "/push/subscribe", { body: { subscription: { ...good, endpoint: "https://evil.example/hook" } } })).status, 400, "SSRF ellen: csak ismert push-szolgáltatás");
  assert.equal([...e.DATA.m.keys()].filter((x) => x.startsWith("sub:")).length, 1);
  const now = Date.now();
  const r = await call(e, "/push/schedule", { body: { items: [
    { id: "a1", kind: "result", at: now + 3600e3 },
    { id: "a2", kind: "pause", at: now + 7200e3 },
    { id: "a3", kind: "watch", at: now + 3600e3, watch: { fixtureId: "id1000001761301153", marketId: 101, outcomeId: 101, target: 1.6, bookmakers: ["pinnacle+30", "BAD!"] } },
    { id: "bad id", kind: "result", at: now },
    { id: "a4", kind: "exec", at: now },
    { id: "a5", kind: "result", at: now + 400 * 86400e3 },
    { id: "a6", kind: "watch", at: now, watch: { fixtureId: "x" } },
  ] } });
  assert.deepEqual(await r.json(), { count: 3 });
  const sched = JSON.parse(e.DATA.m.get("sched"));
  assert.deepEqual(sched[2].watch.bookmakers, ["pinnacle+30"]);
  assert.ok(!JSON.stringify(sched).includes("match"), "nincs meccsnév a szerveren");
  await call(e, "/push/unsubscribe", { body: { endpoint: good.endpoint } });
  assert.equal([...e.DATA.m.keys()].filter((x) => x.startsWith("sub:")).length, 0);
});

test("ütemező: csak a lejárt tételeket küldi, várólistánál csak elért célnál, a kiküldött törlődik, a megszűnt feliratkozás is", async () => {
  const now = Date.now();
  assert.equal(cleanSchedule("x"), null);
  assert.ok((await messageFor({ kind: "result" })).body.includes("eredményt"));
  assert.equal(await messageFor({ kind: "watch", watch: { target: 2 } }, async () => ({ price: 1.9, bookmaker: "b" })), null);
  assert.ok((await messageFor({ kind: "watch", watch: { target: 1.8 } }, async () => ({ price: 1.9, bookmaker: "tippmixpro" }))).body.includes("1,9 (tippmixpro)"));
  const data = kvList();
  data.m.set("sub:1", JSON.stringify({ sub: { endpoint: "https://fcm.googleapis.com/fcm/send/1", keys: { p256dh: "x", auth: "y" } } }));
  data.m.set("sched", JSON.stringify([{ id: "a", kind: "result", at: now - 1000 }, { id: "b", kind: "pause", at: now + 3600e3 }]));
  const sent = [];
  override = (u) => { sent.push(u); return new Response("", { status: 410 }); };
  /* A push-titkosításhoz valódi P-256 böngészőkulcs kell: generálunk egyet. */
  const ua = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const raw = new Uint8Array(await crypto.subtle.exportKey("raw", ua.publicKey));
  const b64u = (b) => Buffer.from(b).toString("base64url");
  data.m.set("sub:1", JSON.stringify({ sub: { endpoint: "https://fcm.googleapis.com/fcm/send/1", keys: { p256dh: b64u(raw), auth: b64u(crypto.getRandomValues(new Uint8Array(16))) } } }));
  await runSchedule(data, "https://example.test", null, now);
  assert.equal(sent.length, 1, "egy lejárt tétel, egy feliratkozás");
  assert.equal(sent[0].hostname, "fcm.googleapis.com");
  assert.deepEqual(JSON.parse(data.m.get("sched")).map((x) => x.id), ["b"], "a kiküldött törlődik");
  assert.equal(data.m.has("sub:1"), false, "a 410-es (megszűnt) feliratkozás törlődik");
});
