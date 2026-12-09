const encoder = new TextEncoder();
const decoder = new TextDecoder();
const validCode = /^[A-Za-z0-9_-]{43}$/;
const bytesToString = (bytes) => Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
const base64 = (bytes) => btoa(bytesToString(bytes)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
const decode = (value) => Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), (char) => char.charCodeAt(0));

export const newHouseholdCode = () => base64(crypto.getRandomValues(new Uint8Array(32)));

export function backendOrigin(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.origin === value ? url.origin : null;
  } catch { return null; }
}

async function backupKeys(code, namespace) {
  if (!validCode.test(code)) throw new Error('Érvényes háztartási kódot adj meg.');
  const source = await crypto.subtle.importKey('raw', decode(code), 'HKDF', false, ['deriveBits', 'deriveKey']);
  const rule = (scope) => ({ name: 'HKDF', hash: 'SHA-256', salt: encoder.encode(namespace), info: encoder.encode(scope) });
  const [token, key] = await Promise.all([
    crypto.subtle.deriveBits(rule('hozzáférés'), source, 256),
    crypto.subtle.deriveKey(rule('titkosítás'), source, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']),
  ]);
  return { token: base64(new Uint8Array(token)), key };
}

export const householdKeys = (code) => backupKeys(code, 'Étrend háztartás v1');
export const professionalKeys = (code) => backupKeys(code, 'Sparhelt Professional v1');


export async function encryptHousehold(state, key) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const content = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(JSON.stringify(state)));
  const buffer = new Uint8Array(iv.length + content.byteLength);
  buffer.set(iv);
  buffer.set(new Uint8Array(content), iv.length);
  return base64(buffer);
}

export async function decryptHousehold(value, key) {
  try {
    const bytes = decode(value);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.subarray(0, 12) }, key, bytes.subarray(12));
    return JSON.parse(decoder.decode(plain));
  } catch {
    throw new Error('A háztartási mentés nem olvasható ezzel a kóddal.');
  }
}

export function newRecipeId(ids) {
  let id;
  do {
    const random = crypto.getRandomValues(new Uint32Array(2));
    id = `sajat-${(random[0] % 100_000) * 4_294_967_296 + random[1]}`;
  } while (ids.has(id));
  return id;
}

/** Preserve references from the local diary and libraries when two old devices used the same sequential id. */
export function combineHouseholdRecipes(local, remote) {
  const versions = new Map(remote.map((recipe) => [recipe.id, recipe]));
  const ids = new Set([...local.custom.map((recipe) => recipe.id), ...versions.keys()]);
  const redirects = new Map();
  const custom = [...remote];
  for (const recipe of local.custom) {
    const previous = versions.get(recipe.id);
    if (!previous) custom.push(recipe);
    else if (JSON.stringify(recipe) !== JSON.stringify(previous)) {
      const replacement = newRecipeId(ids);
      ids.add(replacement);
      redirects.set(recipe.id, replacement);
      custom.push({ ...recipe, id: replacement });
    }
  }
  if (custom.length > 100) throw new Error('A két készülék együtt több mint 100 saját receptet tartalmaz.');
  const id = (value) => redirects.get(value) ?? value;
  const log = Object.fromEntries(Object.entries(local.log).map(([day, entries]) => [day, entries.map((entry) =>
    entry.t === 'r' ? { ...entry, id: id(entry.id) } : entry)]));
  const cookDraft = local.cookDraft ? { ...local.cookDraft, id: id(local.cookDraft.id) } : null;
  const personal = local.personal ? {
    ...local.personal,
    reviews: Object.fromEntries(Object.entries(local.personal.reviews).map(([recipe, review]) => [id(recipe), review])),
    cooking: local.personal.cooking.map((entry) => ({ ...entry, recipe: id(entry.recipe) })),
  } : undefined;
  return { custom, redirects, log, cookDraft, ...(personal ? { personal } : {}), favoriteRecipes: local.favoriteRecipes.map(id), cookbooks: local.cookbooks.map((book) => ({ ...book, ids: book.ids.map(id) })) };
}
