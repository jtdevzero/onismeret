/** Személyes gyógyszerespolc / készlet (24., 72. szakasz). */
export interface InventoryItem {
  id: string;
  profileId: string;
  /** Hivatkozás tudásbázis-entitásra (ha van). */
  entityId?: string;
  name: string;
  kind: "medication" | "supplement" | "herb" | "device" | "first_aid";
  quantity: number;
  unit: string;
  batch?: string;
  expiry?: string; // ISO dátum YYYY-MM-DD
  storage?: string;
  purchasedAt?: string;
  /** Demonstrációs fixture: nem valós adat. */
  synthetic?: boolean;
}

export type ExpiryStatus = "expired" | "expiring_soon" | "not_expired" | "unknown";

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Lejárat-állapot. A "not_expired" NEM jelenti, hogy a termék biztonságos (72. szakasz).
 * Hiányzó vagy hibás dátum = "unknown".
 */
export function expiryStatus(item: InventoryItem, now: Date, soonDays = 30): ExpiryStatus {
  if (!item.expiry || !ISO.test(item.expiry)) return "unknown";
  const d = new Date(item.expiry + "T23:59:59Z");
  if (Number.isNaN(d.getTime())) return "unknown";
  const ms = d.getTime() - now.getTime();
  if (ms < 0) return "expired";
  if (ms <= soonDays * 86_400_000) return "expiring_soon";
  return "not_expired";
}

export function validateInventory(items: InventoryItem[], profileId: string): string[] {
  const errs: string[] = [];
  const ids = new Set<string>();
  for (const it of items) {
    if (ids.has(it.id)) errs.push(`${it.id}: duplikált azonosító`);
    ids.add(it.id);
    if (it.profileId !== profileId) errs.push(`${it.id}: másik profil tétele (profil-izoláció sérülne)`);
    if (!it.name.trim()) errs.push(`${it.id}: hiányzó név`);
    if (!(it.quantity >= 0) || !Number.isFinite(it.quantity)) errs.push(`${it.id}: érvénytelen mennyiség`);
    if (it.expiry && !ISO.test(it.expiry)) errs.push(`${it.id}: a lejárat YYYY-MM-DD formátumú legyen`);
  }
  return errs;
}
