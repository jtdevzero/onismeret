import { describe, expect, it } from "vitest";
import { checkInteractions, validateRules, type Entity, type InteractionRule } from "../src";
import entities from "../../../data/entities.seed.json";
import rules from "../../../data/interactions.seed.json";

const E = entities as Entity[];
const R = rules as InteractionRule[];
const get = (id: string) => E.find((e) => e.id === id)!;

describe("seed adat", () => {
  it("érvényes és minden szabály forrásolt", () => {
    expect(validateRules(R, E)).toEqual([]);
  });
  it("seed szabályok még nem átnézettek (nem állítunk klinikai validáltságot)", () => {
    expect(R.every((r) => r.reviewStatus === "unreviewed")).toBe(true);
  });
});

describe("Interaction Shield", () => {
  it("osztály alapú egyezés: orbáncfű + SSRI", () => {
    const res = checkInteractions([get("hypericum_perforatum"), get("sertraline")], R);
    expect(res.findings[0]?.ruleId).toBe("ix-hyp-ssri");
    expect(res.findings[0]?.severity).toBe("major");
  });
  it("sorrendfüggetlen", () => {
    const a = checkInteractions([get("warfarin"), get("ibuprofen")], R);
    const b = checkInteractions([get("ibuprofen"), get("warfarin")], R);
    expect(a.findings.map((f) => f.ruleId)).toEqual(b.findings.map((f) => f.ruleId));
  });
  it("súlyosság szerint rendez", () => {
    const res = checkInteractions(
      [get("hypericum_perforatum"), get("simvastatin"), get("grapefruit")], R);
    // hyp+simva=moderate, grapefruit+simva=major, hyp+grapefruit=nincs adat → unknown (utolsó)
    expect(res.findings.map((f) => f.severity)).toEqual(["major", "moderate", "unknown"]);
  });
  it("hiányzó adat = unknown, soha nem 'biztonságos'", () => {
    const res = checkInteractions([get("paracetamol"), get("sertraline")], R);
    expect(res.findings).toHaveLength(1);
    expect(res.findings[0]?.severity).toBe("unknown");
    expect(res.findings[0]?.summaryHu).toMatch(/NEM jelenti/);
    expect(res.warnings.join(" ")).toMatch(/nem jelenti/);
  });
  it("minden találat tartalmaz korlátot és következő lépést", () => {
    const res = checkInteractions([get("warfarin"), get("ibuprofen"), get("paracetamol")], R);
    for (const f of res.findings) {
      expect(f.limitations.length).toBeGreaterThan(5);
      expect(f.nextStepsHu.length).toBeGreaterThan(5);
      expect(f.nextStepsEn.length).toBeGreaterThan(5);
    }
  });
  it("unreviewed szabály figyelmeztetést ad", () => {
    const res = checkInteractions([get("warfarin"), get("ibuprofen")], R);
    expect(res.warnings.some((w) => w.includes("unreviewed"))).toBe(true);
  });
  it("duplikált hatóanyagot jelez", () => {
    const p2: Entity = { ...get("paracetamol"), id: "paracetamol_combo", classes: ["cold_remedy"] };
    const res = checkInteractions([get("paracetamol"), p2], R);
    expect(res.findings.some((f) => f.type === "duplicate_ingredient")).toBe(true);
  });
  it("allergia egyezés contraindicated", () => {
    const res = checkInteractions([get("ibuprofen")], R, { id: "p", allergies: ["nsaid"], conditions: [] });
    expect(res.findings[0]?.type).toBe("allergy");
    expect(res.findings[0]?.severity).toBe("contraindicated");
  });
  it("mindig tartalmaz felelősségkizárást", () => {
    const res = checkInteractions([], R);
    expect(res.disclaimerHu.length).toBeGreaterThan(20);
    expect(res.disclaimerEn.length).toBeGreaterThan(20);
  });
});

describe("validateRules", () => {
  it("forrás nélküli szabályt elutasít", () => {
    expect(validateRules([{ ...R[0]!, sources: [] }], E).join()).toMatch(/forrás nélküli/);
  });
  it("reviewed állapothoz reviewer kell", () => {
    expect(validateRules([{ ...R[0]!, reviewStatus: "reviewed" }], E).join()).toMatch(/reviewedBy/);
  });
  it("ismeretlen entitást elutasít", () => {
    expect(validateRules([{ ...R[0]!, a: "nincs_ilyen" }], E).join()).toMatch(/ismeretlen entitás/);
  });
});
