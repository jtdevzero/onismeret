/**
 * Health Journal és mérések (57., 67., 68. szakasz).
 * Elvek: az eredeti érték és egység megmarad; forrás mindig jelölt; NINCS automatikus egészségállapot-
 * minősítés (nincs validált küszöb), nincs ok-okozati következtetés időbeli egybeesésből.
 */
export type EntrySource = "user_reported" | "imported" | "ai_summary";
export type MeasurementType = "blood_pressure" | "heart_rate" | "weight" | "temperature" | "spo2" | "glucose";

export interface Measurement {
  type: MeasurementType;
  /** Vérnyomásnál: szisztolés; egyébként maga az érték. */
  value: number;
  /** Csak vérnyomásnál: diasztolés. */
  value2?: number;
  /** Eredeti egység, sosem íródik felül. */
  unit: string;
  device?: string;
  /** Eszköz-becslés (pl. okosóra), nem klinikai mérés. */
  deviceEstimate?: boolean;
}

export interface JournalEntry {
  id: string;
  profileId: string;
  /** ISO időbélyeg (UTC). */
  at: string;
  kind: "note" | "symptom" | "measurement";
  text: string;
  source: EntrySource;
  measurement?: Measurement;
  tags?: string[];
}

export const UNITS: Record<MeasurementType, string[]> = {
  blood_pressure: ["mmHg"],
  heart_rate: ["bpm"],
  weight: ["kg", "lb"],
  temperature: ["°C", "°F"],
  spo2: ["%"],
  glucose: ["mmol/L", "mg/dL"],
};

/** Fizikailag/gyakorlatilag lehetetlen értékek kiszűrése bevitelnél. NEM egészségügyi minősítés. */
const INPUT_BOUNDS: Record<string, [number, number]> = {
  "blood_pressure.mmHg": [20, 350],
  "heart_rate.bpm": [10, 300],
  "weight.kg": [0.3, 700], "weight.lb": [0.7, 1500],
  "temperature.°C": [20, 46], "temperature.°F": [68, 115],
  "spo2.%": [30, 100],
  "glucose.mmol/L": [0.5, 60], "glucose.mg/dL": [9, 1100],
};

export function validateEntry(e: JournalEntry, profileId: string): string[] {
  const errs: string[] = [];
  if (e.profileId !== profileId) errs.push(`${e.id}: másik profil bejegyzése (profil-izoláció sérülne)`);
  if (Number.isNaN(Date.parse(e.at))) errs.push(`${e.id}: érvénytelen időbélyeg`);
  if (e.kind !== "measurement" && !e.text.trim()) errs.push(`${e.id}: üres szöveg`);
  if (e.kind === "measurement") {
    const m = e.measurement;
    if (!m) { errs.push(`${e.id}: hiányzó mérés`); return errs; }
    if (!UNITS[m.type]?.includes(m.unit)) errs.push(`${e.id}: a(z) ${m.type} mértékegysége nem ${m.unit}`);
    const b = INPUT_BOUNDS[`${m.type}.${m.unit}`];
    if (!Number.isFinite(m.value)) errs.push(`${e.id}: érvénytelen érték`);
    else if (b && (m.value < b[0] || m.value > b[1])) errs.push(`${e.id}: az érték (${m.value} ${m.unit}) a bevitelnél lehetetlen tartományban van – ellenőrizd`);
    if (m.type === "blood_pressure") {
      if (m.value2 === undefined || !Number.isFinite(m.value2)) errs.push(`${e.id}: hiányzik a diasztolés érték`);
      else if (m.value2 >= m.value) errs.push(`${e.id}: a diasztolés érték nem lehet nagyobb vagy egyenlő a szisztolésnál`);
    }
  }
  return errs;
}

/** Validált egységátváltások. Más átváltás nincs: ismeretlen pár = null (nem találgatunk). */
export function convert(value: number, type: MeasurementType, from: string, to: string): number | null {
  if (from === to) return value;
  const key = `${type}:${from}>${to}`;
  switch (key) {
    case "weight:lb>kg": return value * 0.45359237;
    case "weight:kg>lb": return value / 0.45359237;
    case "temperature:°F>°C": return (value - 32) * 5 / 9;
    case "temperature:°C>°F": return value * 9 / 5 + 32;
    case "glucose:mmol/L>mg/dL": return value * 18.016; // glükóz moláris tömege alapján
    case "glucose:mg/dL>mmol/L": return value / 18.016;
    default: return null;
  }
}

export interface Point { at: string; value: number; unit: string; estimate: boolean }

/** Egy mérés-típus idősora egy megadott megjelenítési egységben; az eredeti bejegyzések nem módosulnak. */
export function series(entries: JournalEntry[], type: MeasurementType, unit: string, component: 1 | 2 = 1): Point[] {
  const out: Point[] = [];
  for (const e of entries) {
    const m = e.measurement;
    if (e.kind !== "measurement" || !m || m.type !== type) continue;
    const raw = component === 2 ? m.value2 : m.value;
    if (raw === undefined) continue;
    const v = convert(raw, type, m.unit, unit);
    if (v === null) continue; // nem átváltható: kihagyva, nem összehasonlítva
    out.push({ at: e.at, value: v, unit, estimate: !!m.deviceEstimate });
  }
  return out.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}

/** Mozgóátlag az utolsó `window` pontra (nem idő-súlyozott). */
export function rollingAverage(points: Point[], window: number): (number | null)[] {
  return points.map((_, i) => {
    if (i + 1 < window) return null;
    const s = points.slice(i + 1 - window, i + 1).reduce((a, p) => a + p.value, 0);
    return s / window;
  });
}

/** Adathiány: két szomszédos pont közti napszám > maxGapDays. */
export function detectGaps(points: Point[], maxGapDays: number): { from: string; to: string; days: number }[] {
  const gaps: { from: string; to: string; days: number }[] = [];
  for (let i = 1; i < points.length; i++) {
    const days = (Date.parse(points[i]!.at) - Date.parse(points[i - 1]!.at)) / 86_400_000;
    if (days > maxGapDays) gaps.push({ from: points[i - 1]!.at, to: points[i]!.at, days: Math.round(days * 10) / 10 });
  }
  return gaps;
}

/** Duplikátum: azonos típus, érték, egység és időbélyeg (perc pontosságig). */
export function detectDuplicates(entries: JournalEntry[]): string[][] {
  const groups = new Map<string, string[]>();
  for (const e of entries) {
    if (e.kind !== "measurement" || !e.measurement) continue;
    const m = e.measurement;
    const k = [m.type, m.value, m.value2 ?? "", m.unit, e.at.slice(0, 16)].join("|");
    groups.set(k, [...(groups.get(k) ?? []), e.id]);
  }
  return [...groups.values()].filter((g) => g.length > 1);
}

export interface TimelineFilter { kinds?: JournalEntry["kind"][]; from?: string; to?: string; text?: string; sources?: EntrySource[] }

/** Idővonal-szűrés, időrendben visszafelé (legújabb elöl). Nem következtet ok-okozatra. */
export function timeline(entries: JournalEntry[], f: TimelineFilter = {}): JournalEntry[] {
  const q = f.text?.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
  return entries
    .filter((e) => (!f.kinds || f.kinds.includes(e.kind))
      && (!f.sources || f.sources.includes(e.source))
      && (!f.from || e.at >= f.from) && (!f.to || e.at <= f.to)
      && (!q || e.text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").includes(q)))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

/** Leíró összegzés (min/max/átlag/darab) – értelmezés és osztályozás nélkül. */
export function describe(points: Point[]): { n: number; min: number; max: number; mean: number } | null {
  if (points.length === 0) return null;
  const v = points.map((p) => p.value);
  return { n: v.length, min: Math.min(...v), max: Math.max(...v), mean: v.reduce((a, b) => a + b, 0) / v.length };
}
