/**
 * Lejárat- és készletemlékeztetők (nem klinikai, szervezési jellegű).
 * Elvek: a "nem járt le" nem jelent biztonságot; a készlet a felhasználó által kezelt mennyiségből számolt BECSLÉS;
 * a szöveg nem ad adagolási vagy kezelési tanácsot, csak a gyógyszerészhez/orvoshoz irányít.
 */
import { expiryStatus, type InventoryItem } from "./inventory";
import { occurrencesOn, type Schedule } from "./schedule";

export type ReminderKind = "expired" | "expiring_soon" | "stock_empty" | "stock_low";
export interface Reminder {
  id: string;
  kind: ReminderKind;
  itemId: string;
  name: string;
  /** Napok a lejáratig vagy a becsült készlet-kifutásig. */
  days?: number;
  textHu: string;
  textEn: string;
}

export interface ReminderOptions { soonDays?: number; lowStockDays?: number }

/** Egy tétel becsült napi fogyása az aktív ütemezésekből (csak ha mindegyiknél megadott az egység/bevétel). */
export function dailyUnits(item: InventoryItem, schedules: Schedule[], refDate: string): number | undefined {
  const mine = schedules.filter((s) => s.active && s.itemId === item.id);
  if (mine.length === 0) return undefined;
  if (mine.some((s) => s.unitsPerDose === undefined)) return undefined;
  // 7 napos átlag, hogy a hétköznap-szűrés is beleszámítson.
  let total = 0;
  const d = new Date(`${refDate}T00:00:00Z`);
  for (let i = 0; i < 7; i++) {
    const day = d.toISOString().slice(0, 10);
    for (const o of occurrencesOn(mine, day)) total += mine.find((s) => s.id === o.scheduleId)!.unitsPerDose!;
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return total / 7;
}

export function buildReminders(inventory: InventoryItem[], schedules: Schedule[], now: Date, opts: ReminderOptions = {}): Reminder[] {
  const soon = opts.soonDays ?? 30;
  const low = opts.lowStockDays ?? 7;
  const refDate = now.toISOString().slice(0, 10);
  const out: Reminder[] = [];
  for (const it of inventory) {
    const st = expiryStatus(it, now, soon);
    if (st === "expired") {
      out.push({ id: `${it.id}:expired`, kind: "expired", itemId: it.id, name: it.name,
        textHu: `${it.name}: a megadott lejárati idő (${it.expiry}) elmúlt. Kérdezd meg a gyógyszerészt a használatról és a leadás módjáról.`,
        textEn: `${it.name}: the stated expiry date (${it.expiry}) has passed. Ask your pharmacist about use and disposal.` });
    } else if (st === "expiring_soon") {
      const days = Math.ceil((new Date(it.expiry + "T23:59:59Z").getTime() - now.getTime()) / 86_400_000);
      out.push({ id: `${it.id}:soon`, kind: "expiring_soon", itemId: it.id, name: it.name, days,
        textHu: `${it.name}: a megadott lejárati idő ${days} napon belül (${it.expiry}) lejár.`,
        textEn: `${it.name}: the stated expiry date (${it.expiry}) is within ${days} days.` });
    }
    const per = dailyUnits(it, schedules, refDate);
    if (per !== undefined && per > 0) {
      if (it.quantity <= 0) {
        out.push({ id: `${it.id}:empty`, kind: "stock_empty", itemId: it.id, name: it.name,
          textHu: `${it.name}: a nyilvántartott készlet 0, miközben aktív ütemezés van hozzá. Frissítsd a mennyiséget, vagy egyeztess a gyógyszerésszel a pótlásról.`,
          textEn: `${it.name}: recorded stock is 0 while an active schedule exists. Update the quantity or talk to your pharmacist about resupply.` });
      } else {
        const days = Math.floor(it.quantity / per);
        if (days <= low) {
          out.push({ id: `${it.id}:low`, kind: "stock_low", itemId: it.id, name: it.name, days,
            textHu: `${it.name}: a nyilvántartott mennyiségből kb. ${days} napra elég (becslés az ütemezésed alapján). Pótlásról egyeztess a gyógyszerésszel vagy az orvosoddal.`,
            textEn: `${it.name}: the recorded quantity lasts about ${days} days (estimate from your schedule). Talk to your pharmacist or doctor about resupply.` });
        }
      }
    }
  }
  const rank: Record<ReminderKind, number> = { expired: 0, stock_empty: 1, stock_low: 2, expiring_soon: 3 };
  return out.sort((a, b) => rank[a.kind] - rank[b.kind] || (a.days ?? 0) - (b.days ?? 0) || a.name.localeCompare(b.name));
}
