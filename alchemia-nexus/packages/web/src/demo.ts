import type { InventoryItem, JournalEntry, Schedule } from "@alchemia/core";

/**
 * Demonstrációs mintaadat – KIZÁRÓLAG szintetikus, a felületen DEMO-ként jelölt.
 * Nem valós személy adata, nem egészségügyi minta; a mérések determinisztikus, kitalált értékek.
 */
const DEMO_ITEMS: { entityId: string; name: string; kind: InventoryItem["kind"]; q: number; unit: string; expiryDays: number }[] = [
  { entityId: "warfarin", name: "Warfarin", kind: "medication", q: 28, unit: "tabletta", expiryDays: 420 },
  { entityId: "ibuprofen", name: "Ibuprofen", kind: "medication", q: 12, unit: "tabletta", expiryDays: 25 },
  { entityId: "paracetamol", name: "Paracetamol", kind: "medication", q: 20, unit: "tabletta", expiryDays: 300 },
  { entityId: "sertraline", name: "Szertralin", kind: "medication", q: 6, unit: "tabletta", expiryDays: 540 },
  { entityId: "hypericum_perforatum", name: "Orbáncfű tea", kind: "herb", q: 20, unit: "filter", expiryDays: -12 },
  { entityId: "grapefruit", name: "Grépfrút", kind: "supplement", q: 3, unit: "db", expiryDays: 6 },
];

const day = (offset: number, hour = 8) => {
  const d = new Date();
  d.setUTCHours(hour, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + offset);
  return d;
};

export function demoInventory(profileId: string): InventoryItem[] {
  return DEMO_ITEMS.map((x, i) => ({
    id: `demo-inv-${i}`, profileId, entityId: x.entityId, name: x.name, kind: x.kind, quantity: x.q, unit: x.unit,
    expiry: day(x.expiryDays).toISOString().slice(0, 10), storage: "Gyógyszeres szekrény (minta)", synthetic: true,
  }));
}

export function demoJournal(profileId: string): JournalEntry[] {
  const out: JournalEntry[] = [];
  for (let i = 29; i >= 0; i--) {
    if (i % 7 === 3) continue; // szándékos hézagok
    const wiggle = Math.sin(i * 1.7);
    out.push({
      id: `demo-w-${i}`, profileId, at: day(-i, 7).toISOString(), kind: "measurement", text: "", source: "user_reported",
      measurement: { type: "weight", value: Math.round((78.4 - i * 0.04 + wiggle * 0.35) * 10) / 10, unit: "kg" }, tags: ["demo"],
    });
    if (i % 2 === 0) {
      out.push({
        id: `demo-bp-${i}`, profileId, at: day(-i, 8).toISOString(), kind: "measurement", text: "", source: "user_reported",
        measurement: { type: "blood_pressure", value: Math.round(122 + wiggle * 6), value2: Math.round(79 + wiggle * 3), unit: "mmHg" }, tags: ["demo"],
      });
    }
    if (i % 3 === 0) {
      out.push({
        id: `demo-hr-${i}`, profileId, at: day(-i, 8).toISOString(), kind: "measurement", text: "", source: "imported",
        measurement: { type: "heart_rate", value: Math.round(66 + wiggle * 5), unit: "bpm", device: "okosóra (minta)", deviceEstimate: true }, tags: ["demo"],
      });
    }
  }
  out.push(
    { id: "demo-n1", profileId, at: day(-9, 19).toISOString(), kind: "note", text: "Mintajegyzet: hosszú séta után jó közérzet.", source: "user_reported", tags: ["demo"] },
    { id: "demo-n2", profileId, at: day(-4, 21).toISOString(), kind: "symptom", text: "Mintajegyzet: enyhe fejfájás este (a demó része, nem valós panasz).", source: "user_reported", tags: ["demo"] },
  );
  return out;
}

/** Demo-ütemezés: kitalált, szintetikus idők – NEM adagolási minta. */
export function demoSchedules(profileId: string): Schedule[] {
  const start = day(-10).toISOString().slice(0, 10);
  return [
    { id: "demo-sch-1", profileId, itemId: "demo-inv-3", label: "Szertralin", times: ["08:00"], weekdays: [], startDate: start, active: true, unitsPerDose: 1, note: "DEMO minta" },
    { id: "demo-sch-2", profileId, itemId: "demo-inv-2", label: "Paracetamol", times: ["09:00", "21:00"], weekdays: [1, 3, 5], startDate: start, active: true, unitsPerDose: 1, note: "DEMO minta" },
  ];
}
