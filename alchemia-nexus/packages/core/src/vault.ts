/**
 * Titkosított helyi tároló: PBKDF2-SHA256 kulcsszármaztatás + AES-256-GCM.
 * Csak a Web Crypto API-t használja (böngészőben és Node 20+-ban is elérhető).
 * Elfelejtett jelszó nem állítható vissza – ez tudatos tervezési döntés.
 */
export interface SealedVault {
  v: 1;
  kdf: "PBKDF2-SHA256";
  iterations: number;
  salt: string; // base64
  iv: string; // base64
  ct: string; // base64
}

export interface UnlockedVault<T> {
  key: CryptoKey;
  salt: Uint8Array;
  iterations: number;
  data: T;
}

export const DEFAULT_ITERATIONS = 600_000;
export const MIN_PASSPHRASE_LENGTH = 10;

const enc = new TextEncoder();
const dec = new TextDecoder();

const b64 = (u: Uint8Array): string => {
  let s = "";
  for (const b of u) s += String.fromCharCode(b);
  return btoa(s);
};
const unb64 = (s: string): Uint8Array => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function deriveKey(passphrase: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey("raw", enc.encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as BufferSource, iterations, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

/** Új tároló létrehozása. Gyenge (rövid) jelszót elutasít. */
export async function createVault<T>(passphrase: string, data: T, iterations = DEFAULT_ITERATIONS): Promise<UnlockedVault<T>> {
  if (passphrase.length < MIN_PASSPHRASE_LENGTH) throw new Error(`passphrase_too_short:${MIN_PASSPHRASE_LENGTH}`);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await deriveKey(passphrase, salt, iterations);
  return { key, salt, iterations, data };
}

/** Minden mentésnél új IV – azonos kulccsal sosem ismétlődik nonce. */
export async function seal<T>(vault: UnlockedVault<T>): Promise<SealedVault> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv as BufferSource }, vault.key, enc.encode(JSON.stringify(vault.data))),
  );
  return { v: 1, kdf: "PBKDF2-SHA256", iterations: vault.iterations, salt: b64(vault.salt), iv: b64(iv), ct: b64(ct) };
}

/** Feloldás; rossz jelszó vagy módosított adat esetén "wrong_passphrase_or_corrupted" hibát dob. */
export async function openVault<T>(passphrase: string, sealed: SealedVault): Promise<UnlockedVault<T>> {
  if (sealed.v !== 1) throw new Error("unsupported_vault_version");
  const salt = unb64(sealed.salt);
  const key = await deriveKey(passphrase, salt, sealed.iterations);
  try {
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(sealed.iv) as BufferSource }, key, unb64(sealed.ct) as BufferSource);
    return { key, salt, iterations: sealed.iterations, data: JSON.parse(dec.decode(pt)) as T };
  } catch {
    throw new Error("wrong_passphrase_or_corrupted");
  }
}
