/* Web Push a Hidegfej emlékeztetőihez, külső csomag nélkül (WebCrypto).
   A titkosítás, a VAPID és a feliratkozás kezelése a Parliamo szerveréből (parliamo/worker/src/push.js) átvéve.
   - VAPID-kulcspár: első használatkor a szerver generálja és a KV-ban tárolja.
   - Titkosítás: RFC 8291 (aes128gcm).
   - Ütemezés: az app küldi a jövőbeli emlékeztetők idejét és típusát; a szöveget a szerver fix sablonokból
     állítja össze, így a szerver semmilyen meccsnevet vagy tétet nem tárol. */

const enc = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const concat = (...parts) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };

async function vapidKeys(kv) {
  const saved = await kv.get("vapid", "json");
  if (saved) return saved;
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const keys = { privateJwk: await crypto.subtle.exportKey("jwk", pair.privateKey), publicKey: b64u(await crypto.subtle.exportKey("raw", pair.publicKey)) };
  await kv.put("vapid", JSON.stringify(keys));
  return keys;
}

export async function publicKey(kv) {
  return (await vapidKeys(kv)).publicKey;
}

async function vapidHeader(kv, endpoint, subject) {
  const keys = await vapidKeys(kv);
  const key = await crypto.subtle.importKey("jwk", keys.privateJwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const head = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const body = b64u(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })));
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(`${head}.${body}`));
  return `vapid t=${head}.${body}.${b64u(sig)}, k=${keys.publicKey}`;
}

async function hkdf(salt, ikm, info, bytes) {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, bytes * 8));
}

/* RFC 8291: a böngésző kulcsával (p256dh, auth) titkosított üzenettest. */
async function encrypt(sub, text) {
  const uaPublic = unb64u(sub.keys.p256dh), auth = unb64u(sub.keys.auth);
  const local = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey("raw", local.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPublic, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, local.privateKey, 256));
  const ikm = await hkdf(auth, secret, concat(enc.encode("WebPush: info\0"), uaPublic, asPublic), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const aes = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, aes, concat(enc.encode(text), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]);
  return concat(salt, rs, new Uint8Array([asPublic.length]), asPublic, cipher);
}

/* Csak a böngészők valódi push-szolgáltatásaira küldünk, így a szerver nem használható tetszőleges cím hívására (SSRF). */
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^(updates|[a-z0-9-]+)\.push\.services\.mozilla\.com$/, /^web\.push\.apple\.com$/, /^[a-z0-9-]+\.push\.apple\.com$/, /^[a-z0-9-]+\.notify\.windows\.com$/];
export function pushEndpointOk(endpoint) {
  try {
    const u = new URL(endpoint);
    return u.protocol === "https:" && !u.port && !u.username && !u.password && PUSH_HOSTS.some(re => re.test(u.hostname));
  } catch { return false; }
}

export async function sendPush(kv, sub, message, subject) {
  if (!pushEndpointOk(sub.endpoint)) return 400;
  const body = await encrypt(sub, JSON.stringify(message));
  const res = await fetch(sub.endpoint, {
    method: "POST",
    headers: {
      Authorization: await vapidHeader(kv, sub.endpoint, subject),
      TTL: "3600",
      Urgency: "normal",
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
    },
    body,
  });
  return res.status;
}

async function subKey(endpoint) {
  return "sub:" + b64u(await crypto.subtle.digest("SHA-256", enc.encode(endpoint))).slice(0, 32);
}

export function validSub(s) {
  return !!(s && typeof s.endpoint === "string" && s.endpoint.length < 1000 && pushEndpointOk(s.endpoint) &&
    s.keys && typeof s.keys.p256dh === "string" && s.keys.p256dh.length < 200 && typeof s.keys.auth === "string" && s.keys.auth.length < 100);
}

export async function subscribe(kv, body) {
  if (!validSub(body.subscription)) return false;
  await kv.put(await subKey(body.subscription.endpoint), JSON.stringify({ sub: body.subscription, at: Date.now() }));
  return true;
}

export async function unsubscribe(kv, endpoint) {
  if (typeof endpoint === "string") await kv.delete(await subKey(endpoint));
}


/* ---------- ütemezett emlékeztetők ---------- */
const ID_RE = /^[A-Za-z0-9_-]{1,40}$/;
const FIXTURE_RE = /^[A-Za-z0-9_-]{4,40}$/;
const SLUG_RE = /^[a-z0-9][a-z0-9+._-]{0,39}$/;
export const KINDS = ["result", "pause", "watch"];
const MAX_ITEMS = 100;

/** Az app által küldött ütemezés ellenőrzése: csak ismert típus, időpont a következő 60 napban, várólistánál a meccs azonosítói. */
export function cleanSchedule(items, now = Date.now()) {
  if (!Array.isArray(items)) return null;
  const out = [];
  for (const x of items.slice(0, MAX_ITEMS)) {
    if (!x || !ID_RE.test(x.id || "") || !KINDS.includes(x.kind) || !Number.isFinite(x.at) || x.at < now - 86400000 || x.at > now + 60 * 86400000) continue;
    const item = { id: x.id, kind: x.kind, at: Math.round(x.at) };
    if (x.kind === "watch") {
      const w = x.watch || {};
      if (!FIXTURE_RE.test(w.fixtureId || "") || !Number.isInteger(w.marketId) || !Number.isInteger(w.outcomeId) || !(w.target > 1 && w.target < 1001)) continue;
      item.watch = { fixtureId: w.fixtureId, marketId: w.marketId, outcomeId: w.outcomeId, target: w.target, bookmakers: (Array.isArray(w.bookmakers) ? w.bookmakers : []).filter((b) => SLUG_RE.test(b)).slice(0, 3) };
    }
    out.push(item);
  }
  return out;
}

const fmt = (p) => String(Math.round(p * 100) / 100).replace(".", ",");
/** Az emlékeztető szövege fix sablonból. Várólistánál csak akkor van üzenet, ha az ár elérte a célt. */
export async function messageFor(item, getOdds) {
  if (item.kind === "result") return { title: "Hidegfej", body: "Egy fogadásod meccse lement. Írd be az eredményt és a záró oddsot.", url: "./#naplo" };
  if (item.kind === "pause") return { title: "Hidegfej", body: "Lejárt a szüneted. A szabályaid ugyanazok: csak értékre fogadj.", url: "./#home" };
  if (item.kind === "watch" && getOdds) {
    const best = await getOdds(item.watch);
    if (best && best.price >= item.watch.target) return { title: "Hidegfej · várólista", body: `Egy várólistás meccsed elérte a célt: ${fmt(best.price)} (${best.bookmaker}), cél ${fmt(item.watch.target)}.`, url: "./#naplo" };
  }
  return null;
}

/** Cron: a lejárt időpontú emlékeztetők kiküldése minden feliratkozásra; a kiküldöttek törlődnek az ütemezésből. */
export async function runSchedule(kv, subject, getOdds, now = Date.now()) {
  const items = (await kv.get("sched", "json")) || [];
  const due = items.filter((x) => x.at <= now), rest = items.filter((x) => x.at > now);
  if (!due.length) return { sent: 0 };
  const subs = [];
  for (const k of (await kv.list({ prefix: "sub:" })).keys) { const v = await kv.get(k.name, "json"); if (v && v.sub) subs.push({ key: k.name, sub: v.sub }); }
  let sent = 0;
  for (const item of due) {
    let msg = null;
    try { msg = await messageFor(item, getOdds); } catch { msg = null; }
    if (!msg) continue;
    for (const s of subs) {
      const status = await sendPush(kv, s.sub, { ...msg, tag: "hidegfej-" + item.kind }, subject).catch(() => 0);
      if (status === 404 || status === 410) await kv.delete(s.key);
      else if (status >= 200 && status < 300) sent++;
    }
  }
  await kv.put("sched", JSON.stringify(rest));
  return { sent };
}
