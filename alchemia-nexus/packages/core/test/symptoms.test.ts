import { describe, expect, it } from "vitest";
import { searchSymptoms, normalize, type RedFlagRule } from "../src";
import flags from "../../../data/redflags.seed.json";
const R = flags as RedFlagRule[];

describe("Symptom Explorer vészjelzések", () => {
  it("ékezetek és írásjelek nem számítanak", () => {
    expect(normalize("Mellkasi FÁJDALOM!")).toBe("mellkasi fajdalom");
  });
  it("mellkasi fájdalom → emergency + 112", () => {
    const r = searchSymptoms("erős mellkasi fájdalmam van", R);
    expect(r.emergency).toBe(true);
    expect(r.matches[0]?.rule.id).toBe("rf-chest-pain");
    expect(r.jurisdiction.emergencyNumber).toBe("112");
  });
  it("angol bemenet is működik", () => {
    expect(searchSymptoms("sudden weakness on one side", R).emergency).toBe(true);
  });
  it("önkárosítás gondolatánál krízisvonal szerepel", () => {
    const r = searchSymptoms("meg akarok halni", R);
    expect(r.matches[0]?.rule.id).toBe("rf-suicide");
    expect(r.matches[0]?.rule.adviceHu).toContain("116-123");
  });
  it("sürgősségi találat mindig a sürgős elé kerül", () => {
    const r = searchSymptoms("hirtelen duzzanat és mellkasi fájdalom", R);
    expect(r.matches[0]?.rule.urgency).toBe("emergency");
  });
  it("nincs találat ≠ biztonságos: figyelmeztetés mindig van", () => {
    const r = searchSymptoms("enyhe orrfolyás", R);
    expect(r.matches).toHaveLength(0);
    expect(r.notes[0]).toMatch(/nem jelenti/);
  });
  it("a szabályok jelölten nem átnézettek", () => {
    expect(R.every((x) => x.reviewStatus === "unreviewed")).toBe(true);
    expect(searchSymptoms("mellkasi fájdalom", R).notes.join(" ")).toMatch(/nem nézte át/);
  });
});

describe("ragozás", () => {
  it("ragozott alakok is egyeznek", () => {
    expect(searchSymptoms("lecsúszott az arcom", R).emergency).toBe(true);
    expect(searchSymptoms("fáj a mellkasom, nagy fájdalmak", R).emergency).toBe(true);
  });
});
