import { describe, expect, it } from "vitest";
import { convert, describe as stats, detectDuplicates, detectGaps, rollingAverage, series, timeline, validateEntry, type JournalEntry } from "../src";

const e = (o: Partial<JournalEntry> & { id: string }): JournalEntry => ({ profileId: "p1", at: "2026-12-01T08:00:00Z", kind: "note", text: "x", source: "user_reported", ...o });
const m = (id: string, at: string, value: number, unit = "kg", extra: Partial<JournalEntry> = {}): JournalEntry =>
  e({ id, at, kind: "measurement", text: "", measurement: { type: "weight", value, unit }, ...extra });

describe("bejegyzés-validáció", () => {
  it("másik profil bejegyzését elutasítja", () => expect(validateEntry(e({ id: "a", profileId: "p2" }), "p1").join()).toMatch(/másik profil/));
  it("üres jegyzetet és hibás időt elutasít", () => {
    expect(validateEntry(e({ id: "a", text: " " }), "p1").join()).toMatch(/üres/);
    expect(validateEntry(e({ id: "a", at: "tegnap" }), "p1").join()).toMatch(/időbélyeg/);
  });
  it("lehetetlen értéket jelez, de nem minősít egészségi állapotot", () => {
    const bad = validateEntry(m("a", "2026-12-01T08:00:00Z", 9999), "p1").join();
    expect(bad).toMatch(/lehetetlen/);
    expect(bad).not.toMatch(/magas|alacsony|beteg|egészséges/);
    expect(validateEntry(m("a", "2026-12-01T08:00:00Z", 82), "p1")).toEqual([]);
  });
  it("rossz egységet elutasít", () => expect(validateEntry(m("a", "2026-12-01T08:00:00Z", 80, "mmHg"), "p1").join()).toMatch(/mértékegysége/));
  it("vérnyomás: diasztolés kötelező és kisebb a szisztolésnál", () => {
    const bp = (v: number, v2?: number) => e({ id: "b", kind: "measurement", text: "", measurement: { type: "blood_pressure", value: v, value2: v2, unit: "mmHg" } });
    expect(validateEntry(bp(120), "p1").join()).toMatch(/diasztolés/);
    expect(validateEntry(bp(80, 120), "p1").join()).toMatch(/nem lehet nagyobb/);
    expect(validateEntry(bp(120, 80), "p1")).toEqual([]);
  });
});

describe("egységátváltás", () => {
  it("validált átváltások", () => {
    expect(convert(100, "weight", "kg", "lb")).toBeCloseTo(220.462, 2);
    expect(convert(98.6, "temperature", "°F", "°C")).toBeCloseTo(37, 1);
    expect(convert(5, "glucose", "mmol/L", "mg/dL")).toBeCloseTo(90.08, 1);
  });
  it("ismeretlen párra null, nem találgat", () => {
    expect(convert(1, "heart_rate", "bpm", "kg")).toBeNull();
    expect(convert(1, "weight", "kg", "st")).toBeNull();
  });
  it("az idősor átváltja, az eredeti bejegyzés érintetlen", () => {
    const entries = [m("1", "2026-12-01T08:00:00Z", 220.462, "lb")];
    const s = series(entries, "weight", "kg");
    expect(s[0]?.value).toBeCloseTo(100, 1);
    expect(entries[0]?.measurement?.unit).toBe("lb");
  });
});

describe("analitika", () => {
  const pts = [80, 82, 84, 86].map((v, i) => m(String(i), `2026-12-0${i + 1}T08:00:00Z`, v));
  it("mozgóátlag", () => expect(rollingAverage(series(pts, "weight", "kg"), 2)).toEqual([null, 81, 83, 85]));
  it("adathiány", () => {
    const s = series([...pts, m("9", "2026-12-20T08:00:00Z", 85)], "weight", "kg");
    expect(detectGaps(s, 7)).toHaveLength(1);
  });
  it("duplikátum", () => expect(detectDuplicates([m("a", "2026-12-01T08:00:10Z", 80), m("b", "2026-12-01T08:00:50Z", 80)])).toEqual([["a", "b"]]));
  it("leíró összegzés, osztályozás nélkül", () => {
    const d = stats(series(pts, "weight", "kg"));
    expect(d).toEqual({ n: 4, min: 80, max: 86, mean: 83 });
    expect(Object.keys(d!)).not.toContain("status");
  });
  it("eszköz-becslés megjelölve marad", () => {
    const s = series([e({ id: "w", kind: "measurement", text: "", measurement: { type: "heart_rate", value: 60, unit: "bpm", deviceEstimate: true } })], "heart_rate", "bpm");
    expect(s[0]?.estimate).toBe(true);
  });
});

describe("idővonal", () => {
  const all = [e({ id: "1", at: "2026-12-01T08:00:00Z", text: "Fejfájás reggel", kind: "symptom" }), e({ id: "2", at: "2026-12-03T08:00:00Z", text: "Séta", source: "imported" }), m("3", "2026-12-02T08:00:00Z", 80)];
  it("legújabb elöl", () => expect(timeline(all).map((x) => x.id)).toEqual(["2", "3", "1"]));
  it("típus-, forrás-, dátum- és ékezetfüggetlen szövegszűrő", () => {
    expect(timeline(all, { kinds: ["symptom"] }).map((x) => x.id)).toEqual(["1"]);
    expect(timeline(all, { sources: ["imported"] }).map((x) => x.id)).toEqual(["2"]);
    expect(timeline(all, { from: "2026-12-02T00:00:00Z" }).map((x) => x.id)).toEqual(["2", "3"]);
    expect(timeline(all, { text: "fejfajas" }).map((x) => x.id)).toEqual(["1"]);
  });
});
