/* Hidegfej odds-szerver (Cloudflare Worker).
   Az OddsPapi v4 API-kulcsát a szerveren tartja; a böngésző csak a belépőkódot ismeri.
   Védelem: engedélyezett eredet (ALLOWED_ORIGINS), belépőkód (APP_PASSWORD, x-app-key fejléc),
   hibás belépés IP-címenként korlátozva (AUTH_LIMITER), kérésszám-korlát (LIMITER), méretkorlát.
   Kímélet: a havi ingyenes keret 250 kérés, ezért minden válasz gyorsítótárba kerül (CACHE KV, ha nincs: memória).
   A szolgáltató válaszai adatok: csak a szükséges mezőket adjuk tovább, hosszra vágva. */

import { publicKey, subscribe, unsubscribe, cleanSchedule, runSchedule, sendPush, validSub } from "./push.js";

const API = "https://api.oddspapi.io/v4";
const PUSH_SUBJECT = "https://jtdevzero.github.io/onismeret/fogadas/";
const SECURITY_HEADERS = { "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };
const ODDS_PATHS = ["/account", "/fixtures", "/odds", "/closing"];
const DATA_PATHS = ["/sync/get", "/sync/put", "/push/key", "/push/subscribe", "/push/unsubscribe", "/push/schedule", "/push/test"];
const PATHS = [...ODDS_PATHS, ...DATA_PATHS];
const MAX_BODY = 4096;
const MAX_SYNC = 3 * 1024 * 1024; // titkosított állapot: több ezer tétel is belefér
const MAX_SCHEDULE = 32 * 1024;
const limitFor = (path) => (path === "/sync/put" ? MAX_SYNC : path === "/push/schedule" ? MAX_SCHEDULE : MAX_BODY);
/* Gyorsítótár-élettartamok másodpercben. */
const TTL = { sports: 30 * 86400, markets: 7 * 86400, account: 600, fixtures: 1800, odds: 90, closing: 30 * 86400 };
/* Az app sportágai → OddsPapi sport-slug. */
const SPORT_SLUG = { foci: "soccer", tenisz: "tennis", kosar: "basketball" };

function json(data, status, headers) {
  return new Response(JSON.stringify(data), { status, headers: { ...headers, ...SECURITY_HEADERS, "content-type": "application/json" } });
}

/* Időben állandó összehasonlítás: mindkét értéket SHA-256-tal hasítjuk, így a hossz sem szivárog ki. */
export async function safeEqual(a, b) {
  if (!a || !b) return false;
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([a, b].map((v) => crypto.subtle.digest("SHA-256", enc.encode(String(v)))));
  const u = new Uint8Array(x), v = new Uint8Array(y);
  let d = 0;
  for (let i = 0; i < u.length; i++) d |= u[i] ^ v[i];
  return d === 0;
}

const s = (v, max = 120) => (typeof v === "string" ? v.replace(/[\u0000-\u001F\u007F]/g, "").slice(0, max) : "");
const n = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const SLUG_RE = /^[a-z0-9][a-z0-9+._-]{0,39}$/;
const FIXTURE_RE = /^[A-Za-z0-9_-]{4,40}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/* ---------- gyorsítótár ---------- */
const mem = new Map();
export function cacheFor(env) {
  if (env.CACHE) return {
    async get(k) { return env.CACHE.get(k, "json"); },
    async put(k, v, ttl) { await env.CACHE.put(k, JSON.stringify(v), { expirationTtl: Math.max(60, ttl) }); },
  };
  return {
    async get(k) { const e = mem.get(k); return e && e.exp > Date.now() ? e.v : null; },
    async put(k, v, ttl) { mem.set(k, { v, exp: Date.now() + ttl * 1000 }); if (mem.size > 500) mem.delete(mem.keys().next().value); },
  };
}
export function _clearMemoryCache() { mem.clear(); }

/* ---------- szolgáltató ---------- */
class Upstream extends Error { constructor(status, code, retryMs) { super(code); this.status = status; this.code = code; this.retryMs = retryMs; } }

async function upstream(env, path, params) {
  const u = new URL(API + path);
  for (const [k, v] of Object.entries(params || {})) if (v !== undefined && v !== "") u.searchParams.set(k, String(v));
  u.searchParams.set("apiKey", env.ODDSPAPI_KEY);
  const r = await fetch(u.toString(), { headers: { accept: "application/json" } });
  let body = null;
  try { body = await r.json(); } catch { body = null; }
  if (!r.ok) {
    const code = (body && body.error && s(body.error.code, 40)) || "UPSTREAM_" + r.status;
    const retryMs = body && body.error && n(body.error.retryMs);
    throw new Upstream(r.status === 429 ? 429 : r.status === 401 || r.status === 403 ? 502 : 502, code, retryMs);
  }
  return body;
}

async function cached(env, key, ttl, load) {
  const c = cacheFor(env);
  const hit = await c.get(key);
  if (hit !== null && hit !== undefined) return hit;
  const v = await load();
  await c.put(key, v, ttl);
  return v;
}

async function sportIds(env) {
  return cached(env, "sports", TTL.sports, async () => {
    const list = await upstream(env, "/sports");
    const out = {};
    for (const x of Array.isArray(list) ? list : []) if (x && typeof x.slug === "string" && n(x.sportId) !== null) out[x.slug] = x.sportId;
    return out;
  });
}

/* Piackatalógus: marketId → név, típus, időszak, vonal, kimenetelnevek. Ritkán változik, hetekig tároljuk. */
async function marketCatalog(env) {
  return cached(env, "markets", TTL.markets, async () => {
    const list = await upstream(env, "/markets", { language: "en" });
    const out = {};
    for (const m of Array.isArray(list) ? list : []) {
      if (!m || n(m.marketId) === null || m.playerProp) continue;
      const outcomes = {};
      for (const o of Array.isArray(m.outcomes) ? m.outcomes : []) if (o && n(o.outcomeId) !== null) outcomes[o.outcomeId] = s(o.outcomeName, 40);
      out[m.marketId] = { name: s(m.marketName, 80), type: s(m.marketType, 40), period: s(m.period, 20), line: n(m.handicap) ?? 0, outcomes };
    }
    return out;
  });
}

/* ---------- végpontok ---------- */

async function account(env) {
  return cached(env, "account", TTL.account, async () => {
    const a = await upstream(env, "/account");
    const subs = Array.isArray(a && a.subscriptions) ? a.subscriptions : [];
    const sub = subs.find((x) => x && x.subscription_id === a.current_subscription_id) || subs.find((x) => x && x.is_active) || {};
    return {
      bookmakers: Object.keys(sub.bookmakers || {}).filter((k) => SLUG_RE.test(k)).slice(0, 100),
      requestLimit: n(sub.request_limit),
      requestCount: n(sub.request_count),
    };
  });
}

async function fixtures(env, body) {
  const slug = SPORT_SLUG[body.sport];
  if (!slug || !DATE_RE.test(body.date || "")) return [400, { error: "bad_request" }];
  const bm = SLUG_RE.test(body.bookmaker || "") ? body.bookmaker : "";
  const ids = await sportIds(env);
  const sportId = ids[slug];
  if (!sportId) return [400, { error: "sport_unavailable" }];
  const from = body.date + "T00:00:00Z";
  const to = new Date(Date.parse(from) + 24 * 3600 * 1000 - 1000).toISOString().replace(/\.\d{3}Z$/, "Z");
  const list = await cached(env, `fx:${slug}:${body.date}:${bm}`, TTL.fixtures, () =>
    upstream(env, "/fixtures", { sportId, from, to, statusId: 0, hasOdds: "true", bookmakers: bm }));
  const out = (Array.isArray(list) ? list : []).filter((f) => f && FIXTURE_RE.test(f.fixtureId || "")).slice(0, 300).map((f) => ({
    id: f.fixtureId,
    start: s(f.startTime, 30),
    home: s(f.participant1Name, 60),
    away: s(f.participant2Name, 60),
    tournament: s(f.tournamentName, 60),
    category: s(f.categoryName, 40),
  }));
  return [200, { fixtures: out }];
}

async function odds(env, body) {
  if (!FIXTURE_RE.test(body.fixtureId || "")) return [400, { error: "bad_request" }];
  const bms = (Array.isArray(body.bookmakers) ? body.bookmakers : []).filter((b) => SLUG_RE.test(b)).slice(0, 5);
  const [cat, raw] = await Promise.all([
    marketCatalog(env),
    cached(env, `od:${body.fixtureId}:${bms.join(",")}`, TTL.odds, () => upstream(env, "/odds", { fixtureId: body.fixtureId, bookmakers: bms.join(","), oddsFormat: "decimal" })),
  ]);
  const markets = {};
  for (const [bm, b] of Object.entries((raw && raw.bookmakerOdds) || {})) {
    if (!SLUG_RE.test(bm) || !b || b.suspended) continue;
    for (const [mid, m] of Object.entries(b.markets || {})) {
      const meta = cat[mid];
      if (!meta || !m || m.marketActive === false) continue;
      for (const [oid, o] of Object.entries(m.outcomes || {})) {
        const p = o && o.players && o.players["0"];
        if (!p || p.active === false || !(n(p.price) > 1)) continue;
        const mk = (markets[mid] ||= { marketId: +mid, name: meta.name, type: meta.type, period: meta.period, line: meta.line, outcomes: {} });
        const oc = (mk.outcomes[oid] ||= { outcomeId: +oid, name: meta.outcomes[oid] || oid, prices: {} });
        oc.prices[bm] = p.price;
      }
    }
  }
  /* A fő piacok elöl: teljes meccsre szóló, vonal nélküli, majd vonal szerint. */
  const list = Object.values(markets).map((m) => ({ ...m, outcomes: Object.values(m.outcomes) }))
    .sort((a, b) => (a.period === "fulltime" || a.period === "result" ? 0 : 1) - (b.period === "fulltime" || b.period === "result" ? 0 : 1) || a.marketId - b.marketId)
    .slice(0, 80);
  return [200, {
    fixture: {
      id: body.fixtureId,
      start: s(raw && raw.startTime, 30),
      home: s(raw && raw.participant1Name, 60),
      away: s(raw && raw.participant2Name, 60),
      tournament: s(raw && raw.tournamentName, 60),
      status: s(raw && raw.statusName, 20),
    },
    markets: list,
  }];
}

/* Záró odds: a kezdés előtti utolsó aktív ár a (kvótát nem fogyasztó) ártörténetből.
   Az ingyenes csomagban csak lejátszott meccsre működik. */
async function closing(env, body) {
  const ok = FIXTURE_RE.test(body.fixtureId || "") && SLUG_RE.test(body.bookmaker || "") && Number.isInteger(body.marketId) && Number.isInteger(body.outcomeId) && !Number.isNaN(Date.parse(body.start || ""));
  if (!ok) return [400, { error: "bad_request" }];
  const raw = await cached(env, `hist:${body.fixtureId}:${body.bookmaker}`, TTL.closing, () =>
    upstream(env, "/historical-odds", { fixtureId: body.fixtureId, bookmakers: body.bookmaker }));
  const entries = raw && raw.bookmakers && raw.bookmakers[body.bookmaker] && raw.bookmakers[body.bookmaker].markets &&
    raw.bookmakers[body.bookmaker].markets[body.marketId] && raw.bookmakers[body.bookmaker].markets[body.marketId].outcomes &&
    raw.bookmakers[body.bookmaker].markets[body.marketId].outcomes[body.outcomeId] &&
    raw.bookmakers[body.bookmaker].markets[body.marketId].outcomes[body.outcomeId].players &&
    raw.bookmakers[body.bookmaker].markets[body.marketId].outcomes[body.outcomeId].players["0"];
  const start = Date.parse(body.start);
  const before = (Array.isArray(entries) ? entries : [])
    .filter((e) => e && e.active !== false && n(e.price) > 1 && Date.parse(e.createdAt) <= start)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  if (!before.length) return [404, { error: "no_closing_price" }];
  return [200, { price: before[0].price, at: s(before[0].createdAt, 40) }];
}

/* ---------- szinkron: a szerver csak titkosított adatot lát ---------- */
/* A böngésző a jelmondatból származtatott kulccsal (PBKDF2 + AES-GCM) titkosít; ide csak a titkos szöveg érkezik. */
const ENVELOPE_RE = /^[A-Za-z0-9+/=:,"{}._-]+$/;
async function syncGet(env) {
  const rec = await env.DATA.get("sync", "json");
  return [200, rec ? { rev: rec.rev, at: rec.at, data: rec.data } : { rev: 0, at: 0, data: null }];
}
async function syncPut(env, body) {
  if (!Number.isInteger(body.rev) || body.rev < 0 || typeof body.data !== "string" || body.data.length > MAX_SYNC || !ENVELOPE_RE.test(body.data)) return [400, { error: "bad_request" }];
  const rec = await env.DATA.get("sync", "json");
  const rev = rec ? rec.rev : 0;
  if (body.rev !== rev) return [409, { error: "conflict", rev }];
  const at = Date.now();
  await env.DATA.put("sync", JSON.stringify({ rev: rev + 1, at, data: body.data }));
  return [200, { rev: rev + 1, at }];
}

/* ---------- értesítések ---------- */
async function bestPrice(env, w) {
  if (!env.ODDSPAPI_KEY) return null;
  const [status, d] = await odds(env, { fixtureId: w.fixtureId, bookmakers: w.bookmakers });
  if (status !== 200) return null;
  const m = d.markets.find((x) => x.marketId === w.marketId), o = m && m.outcomes.find((x) => x.outcomeId === w.outcomeId);
  const best = o ? Object.entries(o.prices).sort((a, b) => b[1] - a[1])[0] : null;
  return best ? { bookmaker: best[0], price: best[1] } : null;
}
async function push(path, env, body) {
  if (path === "/push/key") return [200, { key: await publicKey(env.DATA) }];
  if (path === "/push/subscribe") return (await subscribe(env.DATA, body)) ? [200, { ok: true }] : [400, { error: "bad_subscription" }];
  if (path === "/push/unsubscribe") { await unsubscribe(env.DATA, body.endpoint); return [200, { ok: true }]; }
  if (path === "/push/schedule") {
    const items = cleanSchedule(body.items);
    if (!items) return [400, { error: "bad_request" }];
    await env.DATA.put("sched", JSON.stringify(items));
    return [200, { count: items.length }];
  }
  if (path === "/push/test") {
    if (!validSub(body.subscription)) return [400, { error: "bad_subscription" }];
    const status = await sendPush(env.DATA, body.subscription, { title: "Hidegfej", body: "Az értesítések működnek.", url: "./#home", tag: "hidegfej-test" }, PUSH_SUBJECT);
    return status >= 200 && status < 300 ? [200, { ok: true }] : [502, { error: "push_failed", status }];
  }
  return [404, { error: "not_found" }];
}

const HANDLERS = {
  "/account": (env) => account(env).then((v) => [200, v]), "/fixtures": fixtures, "/odds": odds, "/closing": closing,
  "/sync/get": (env) => syncGet(env), "/sync/put": syncPut,
};

export default {
  async scheduled(event, env, ctx) {
    if (env.DATA) ctx.waitUntil(runSchedule(env.DATA, PUSH_SUBJECT, (w) => bestPrice(env, w)));
  },

  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((x) => x.trim()).filter(Boolean);
    const originOk = allowed.includes(origin);
    const cors = {
      "Access-Control-Allow-Origin": originOk ? origin : allowed[0] || "null",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "content-type, x-app-key",
      "Access-Control-Max-Age": "86400",
      Vary: "Origin",
    };
    if (req.method === "OPTIONS") return new Response(null, { status: originOk ? 204 : 403, headers: { ...cors, ...SECURITY_HEADERS } });
    const path = new URL(req.url).pathname;
    if (req.method !== "POST" || !PATHS.includes(path)) return json({ error: "not_found" }, 404, cors);
    if (!originOk) return json({ error: "origin" }, 403, cors);
    if (!env.APP_PASSWORD) return json({ error: "server_config" }, 500, cors);
    if (!(await safeEqual(req.headers.get("x-app-key") || "", env.APP_PASSWORD))) {
      if (env.AUTH_LIMITER) {
        const { success } = await env.AUTH_LIMITER.limit({ key: "fail:" + (req.headers.get("CF-Connecting-IP") || "unknown") });
        if (!success) return json({ error: "rate_limited" }, 429, cors);
      }
      return json({ error: "unauthorized" }, 401, cors);
    }
    if (env.LIMITER) {
      const { success } = await env.LIMITER.limit({ key: "all" });
      if (!success) return json({ error: "rate_limited" }, 429, cors);
    }
    if (ODDS_PATHS.includes(path) && !env.ODDSPAPI_KEY) return json({ error: "odds_not_configured" }, 503, cors);
    if (DATA_PATHS.includes(path) && !env.DATA) return json({ error: "storage_not_configured" }, 503, cors);
    const max = limitFor(path);
    const len = parseInt(req.headers.get("content-length") || "0", 10);
    if (len > max) return json({ error: "too_big" }, 413, cors);
    let body = {};
    try {
      const text = await req.text();
      if (text.length > max) return json({ error: "too_big" }, 413, cors);
      body = text ? JSON.parse(text) : {};
      if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("shape");
    } catch { return json({ error: "bad_json" }, 400, cors); }
    try {
      const [status, data] = path.startsWith("/push/") ? await push(path, env, body) : await HANDLERS[path](env, body);
      return json(data, status, cors);
    } catch (e) {
      if (e instanceof Upstream) return json({ error: "upstream", code: e.code, retryMs: e.retryMs }, e.status, cors);
      return json({ error: "server_error" }, 500, cors);
    }
  },
};
