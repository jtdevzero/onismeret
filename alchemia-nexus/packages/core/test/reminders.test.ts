import { describe, expect, it } from "vitest";
import { buildReminders, dailyUnits, validateSchedule, type InventoryItem, type Schedule } from "../src";

const NOW = new Date("2026-12-10T10:00:00Z");
const item = (o: Partial<InventoryItem> = {}): InventoryItem => ({ id: "i1", profileId: "p1", name: "Minta", kind: "medication", quantity: 10, unit: "db", ...o });
const sch = (o: Partial<Schedule> = {}): Schedule => ({ id: "s1", profileId: "p1", itemId: "i1", label: "Minta", times: ["08:00", "20:00"], weekdays: [], startDate: "2026-12-01", active: true, unitsPerDose: 1, ...o });

describe("lejárat-emlékeztető", () => {
  it("lejárt és hamarosan lejáró jelzése, sorrendben", () => {
    const r = buildReminders([item({ id: "a", name: "Soon", expiry: "2026-12-20" }), item({ id: "b", name: "Old", expiry: "2026-11-01" })], [], NOW);
    expect(r.map((x) => x.kind)).toEqual(["expired", "expiring_soon"]);
    expect(r[1]!.days).toBe(11);
  });
  it("nem járt le / ismeretlen dátum NEM generál emlékeztetőt és nem állít biztonságot", () => {
    const r = buildReminders([item({ expiry: "2027-12-01" }), item({ id: "x", expiry: undefined })], [], NOW);
    expect(r).toEqual([]);
  });
  it("a szöveg nem ad kezelési/adagolási tanácsot, a gyógyszerészhez irányít", () => {
    const [r] = buildReminders([item({ expiry: "2026-11-01" })], [], NOW);
    expect(r!.textHu).toMatch(/gyógyszerész/);
    expect(r!.textHu).not.toMatch(/dobd ki|vedd be|szedj|biztonságos/i);
  });
});

describe("készlet-becslés", () => {
  it("napi fogyás az ütemezésből (2×1 db/nap)", () => expect(dailyUnits(item(), [sch()], "2026-12-10")).toBe(2));
  it("hétköznap-szűrés átlagolva", () => {
    // csak hétfőn 2×1 → 2/7 egység/nap
    expect(dailyUnits(item(), [sch({ weekdays: [1] })], "2026-12-10")).toBeCloseTo(2 / 7, 5);
  });
  it("egység/bevétel nélkül NINCS becslés (nem találgat)", () => {
    expect(dailyUnits(item(), [sch({ unitsPerDose: undefined })], "2026-12-10")).toBeUndefined();
    expect(buildReminders([item({ quantity: 1 })], [sch({ unitsPerDose: undefined })], NOW)).toEqual([]);
  });
  it("kevés készlet és üres készlet jelzése; elég készletnél nincs jelzés", () => {
    expect(buildReminders([item({ quantity: 6 })], [sch()], NOW)[0]).toMatchObject({ kind: "stock_low", days: 3 });
    expect(buildReminders([item({ quantity: 0 })], [sch()], NOW)[0]).toMatchObject({ kind: "stock_empty" });
    expect(buildReminders([item({ quantity: 60 })], [sch()], NOW)).toEqual([]);
  });
  it("szüneteltetett ütemezés nem jelez készlethiányt", () => expect(buildReminders([item({ quantity: 1 })], [sch({ active: false })], NOW)).toEqual([]));
  it("a becslés szövege jelzi, hogy becslés", () => expect(buildReminders([item({ quantity: 6 })], [sch()], NOW)[0]!.textHu).toMatch(/becslés/));
});

describe("egység/bevétel validáció", () => {
  it("pozitív, korlátos szám kell", () => {
    expect(validateSchedule(sch({ unitsPerDose: 0 }), "p1").join()).toMatch(/egység\/bevétel/);
    expect(validateSchedule(sch({ unitsPerDose: 101 }), "p1").join()).toMatch(/egység\/bevétel/);
    expect(validateSchedule(sch({ unitsPerDose: 1.5 }), "p1")).toEqual([]);
  });
});
