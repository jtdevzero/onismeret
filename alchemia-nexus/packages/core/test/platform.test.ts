import { describe, expect, it } from "vitest";
import { expiryStatus, isEnabled, resolveFlags, searchAll, validateInventory, validateTasks, distance, type ActiveIngredient, type Entity, type InventoryItem, type Plant } from "../src";
import plants from "../../../data/plants.seed.json";
import ings from "../../../data/ingredients.seed.json";
import entities from "../../../data/entities.seed.json";
const D = { plants: plants as Plant[], ingredients: ings as ActiveIngredient[], entities: entities as Entity[] };
const NOW = new Date("2026-12-11T12:00:00Z");
const item = (o: Partial<InventoryItem> = {}): InventoryItem => ({ id: "i1", profileId: "p1", name: "X", kind: "medication", quantity: 1, unit: "db", synthetic: true, ...o });

describe("feature flagek", () => {
  it("klinikailag nem átnézett funkciók alapból kikapcsoltak", () => {
    const f = resolveFlags();
    expect(isEnabled(f, "clinical.interactionShield")).toBe(false);
    expect(isEnabled(f, "clinical.symptomExplorer")).toBe(false);
    expect(isEnabled(f, "experimental.ai")).toBe(false);
  });
  it("felülírással bekapcsolható", () => {
    expect(isEnabled(resolveFlags({ "clinical.interactionShield": true }), "clinical.interactionShield")).toBe(true);
  });
  it("kötelező biztonsági kontroll flaggel nem kapcsolható ki", () => {
    const f = resolveFlags({ "safety.emergencyBanner": false, "safety.disclaimer": false, "safety.provenanceLabels": false });
    expect(isEnabled(f, "safety.emergencyBanner") && isEnabled(f, "safety.disclaimer") && isEnabled(f, "safety.provenanceLabels")).toBe(true);
  });
});

describe("készlet", () => {
  it("lejárt / hamarosan lejár / nem járt le / ismeretlen", () => {
    expect(expiryStatus(item({ expiry: "2026-12-01" }), NOW)).toBe("expired");
    expect(expiryStatus(item({ expiry: "2026-12-25" }), NOW)).toBe("expiring_soon");
    expect(expiryStatus(item({ expiry: "2028-01-01" }), NOW)).toBe("not_expired");
    expect(expiryStatus(item({}), NOW)).toBe("unknown");
    expect(expiryStatus(item({ expiry: "holnap" }), NOW)).toBe("unknown");
  });
  it("másik profil tételét elutasítja (profil-izoláció)", () => {
    expect(validateInventory([item({ profileId: "p2" })], "p1").join()).toMatch(/másik profil/);
  });
  it("érvénytelen mennyiséget és dátumot elutasít", () => {
    const e = validateInventory([item({ quantity: -1, expiry: "12/2027" })], "p1").join();
    expect(e).toMatch(/mennyiség/); expect(e).toMatch(/YYYY-MM-DD/);
  });
});

describe("egyesített keresés", () => {
  it("elgépelést tűr, de fuzzy-nak jelöli", () => {
    const h = searchAll("orbancfo", D);
    expect(h[0]?.id).toBe("hypericum_perforatum");
    expect(h[0]?.match).toBe("fuzzy");
  });
  it("pontos azonosító (ATC) elöl áll", () => {
    const h = searchAll("B01AA03", D);
    expect(h[0]).toMatchObject({ domain: "ingredient", id: "warfarin", match: "exact" });
  });
  it("magyarázatot ad a találathoz", () => {
    expect(searchAll("hipericin", D)[0]?.matchedOn).toMatch(/hatóanyag/);
  });
  it("domain szűrő működik", () => {
    expect(searchAll("warfarin", D, { domains: ["plant"] })).toHaveLength(0);
  });
  it("rövid, hasonló szavakat nem von össze (nincs fuzzy 4 betű alatt)", () => {
    expect(searchAll("ibup", D).every((h) => h.match !== "fuzzy")).toBe(true);
  });
  it("distance alap", () => expect(distance("kitten", "sitting")).toBe(3));
});

describe("projektállapot", () => {
  it("done bizonyíték nélkül hiba", () => {
    expect(validateTasks([{ id: "T1", title: "x", status: "done", requirements: ["REQ-CORE-1"], evidence: [] }]).join()).toMatch(/bizonyíték/);
  });
  it("blokkolt feladathoz ok kell", () => {
    expect(validateTasks([{ id: "T1", title: "x", status: "blocked", requirements: ["R"], evidence: [] }]).join()).toMatch(/ok/);
  });
});

import backlog from "../../../docs/state/TASK_BACKLOG.json";
import registry from "../../../docs/state/MODULE_REGISTRY.json";
import type { TaskRecord } from "../src";
describe("repó projektállapot-fájlok", () => {
  it("TASK_BACKLOG.json érvényes (done = bizonyíték)", () => {
    expect(validateTasks(backlog.tasks as TaskRecord[])).toEqual([]);
  });
  it("a bizonyíték-fájlok léteznek", async () => {
    const fs = await import("node:fs");
    for (const t of backlog.tasks) for (const e of t.evidence) expect(fs.existsSync(new URL(`../../../${e}`, import.meta.url)), e).toBe(true);
  });
  it("40 modul szerepel, egyik sem production-ready", () => {
    expect(registry.modules).toHaveLength(40);
    expect(registry.modules.every((m) => m.productionReady === false)).toBe(true);
  });
});
