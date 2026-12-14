/**
 * Gyógyszerbeviteli ütemező (a felhasználó által megadott rend követése).
 * Elvek: NEM javasol adagot, időzítést vagy kombinációt; NEM minősíti a betartást; csak rögzíti és számolja,
 * amit a felhasználó (vagy az orvosa utasítása nyomán ő maga) beállított. Az adagolást az orvos határozza meg.
 */
export interface Schedule {
  id: string;
  profileId: string;
  /** Hivatkozás a gyógyszertár-készlet egy tételére. */
  itemId: string;
  label: string;
  /** "HH:MM" időpontok (helyi idő). */
  times: string[];
  /** 0 = vasárnap … 6 = szombat; üres = minden nap. */
  weekdays: number[];
  startDate: string; // YYYY-MM-DD
  endDate?: string;
  /** Szabad szöveges megjegyzés a felhasználótól (pl. „étkezés után” – az orvos utasítása szerint). */
  note?: string;
  /** Hány darab/egység fogy egy bevételnél – KIZÁRÓLAG a készlet-számláláshoz (nem adag, nem javaslat). */
  unitsPerDose?: number;
  active: boolean;
}

export type DoseStatus = "taken" | "skipped";
export interface DoseEvent {
  id: string;
  profileId: string;
  scheduleId: string;
  date: string;
  time: string;
  status: DoseStatus;
  recordedAt: string;
}
export interface Occurrence { scheduleId: string; date: string; time: string }
export type OccurrenceState = "taken" | "skipped" | "unrecorded" | "upcoming";

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const MAX_TIMES_PER_DAY = 12;

const validDate = (d: string) => DATE_RE.test(d) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;
export const weekdayOf = (date: string): number => new Date(`${date}T00:00:00Z`).getUTCDay();

export function validateSchedule(s: Schedule, profileId: string): string[] {
  const e: string[] = [];
  if (s.profileId !== profileId) e.push(`${s.id}: másik profil ütemezése (profil-izoláció sérülne)`);
  if (!s.itemId) e.push(`${s.id}: hiányzik a készítmény`);
  if (s.times.length === 0) e.push(`${s.id}: legalább egy időpont kell`);
  if (s.times.length > MAX_TIMES_PER_DAY) e.push(`${s.id}: legfeljebb ${MAX_TIMES_PER_DAY} időpont adható meg naponta`);
  for (const t of s.times) if (!TIME_RE.test(t)) e.push(`${s.id}: érvénytelen időpont: ${t}`);
  if (new Set(s.times).size !== s.times.length) e.push(`${s.id}: ismétlődő időpont`);
  for (const w of s.weekdays) if (!Number.isInteger(w) || w < 0 || w > 6) e.push(`${s.id}: érvénytelen napindex: ${w}`);
  if (s.unitsPerDose !== undefined && (!Number.isFinite(s.unitsPerDose) || s.unitsPerDose <= 0 || s.unitsPerDose > 100)) e.push(`${s.id}: az egység/bevétel 0 és 100 közötti pozitív szám legyen`);
  if (!validDate(s.startDate)) e.push(`${s.id}: érvénytelen kezdődátum`);
  if (s.endDate !== undefined) {
    if (!validDate(s.endDate)) e.push(`${s.id}: érvénytelen záródátum`);
    else if (validDate(s.startDate) && s.endDate < s.startDate) e.push(`${s.id}: a záródátum a kezdet előtt van`);
  }
  return e;
}

/** Egy nap tervezett időpontjai (aktív ütemezések), idő szerint rendezve. */
export function occurrencesOn(schedules: Schedule[], date: string): Occurrence[] {
  if (!validDate(date)) return [];
  const wd = weekdayOf(date);
  const out: Occurrence[] = [];
  for (const s of schedules) {
    if (!s.active || date < s.startDate || (s.endDate !== undefined && date > s.endDate)) continue;
    if (s.weekdays.length > 0 && !s.weekdays.includes(wd)) continue;
    for (const t of [...new Set(s.times)]) if (TIME_RE.test(t)) out.push({ scheduleId: s.id, date, time: t });
  }
  return out.sort((a, b) => a.time.localeCompare(b.time) || a.scheduleId.localeCompare(b.scheduleId));
}

/** `nowLocal`: "YYYY-MM-DDTHH:MM" helyi idő. Nincs „kihagyott/késett” minősítés: csak „nincs rögzítve”. */
export function stateOf(o: Occurrence, events: DoseEvent[], nowLocal: string): OccurrenceState {
  const ev = events.find((x) => x.scheduleId === o.scheduleId && x.date === o.date && x.time === o.time);
  if (ev) return ev.status;
  return `${o.date}T${o.time}` > nowLocal ? "upcoming" : "unrecorded";
}

/** Idempotens rögzítés: ugyanarra az időpontra újabb rögzítés felülírja a régit. */
export function recordDose(events: DoseEvent[], o: Occurrence, status: DoseStatus, profileId: string, recordedAt: string): DoseEvent[] {
  const rest = events.filter((x) => !(x.scheduleId === o.scheduleId && x.date === o.date && x.time === o.time));
  return [...rest, { id: `${o.scheduleId}|${o.date}|${o.time}`, profileId, scheduleId: o.scheduleId, date: o.date, time: o.time, status, recordedAt }];
}

export interface PeriodCounts { planned: number; taken: number; skipped: number; unrecorded: number; upcoming: number }

/** Tiszta számlálás egy időszakra (a határok is beleszámítanak). Nem számol százalékot, nem minősít. */
export function countPeriod(schedules: Schedule[], events: DoseEvent[], fromDate: string, toDate: string, nowLocal: string): PeriodCounts {
  const c: PeriodCounts = { planned: 0, taken: 0, skipped: 0, unrecorded: 0, upcoming: 0 };
  if (!validDate(fromDate) || !validDate(toDate) || toDate < fromDate) return c;
  for (let d = new Date(`${fromDate}T00:00:00Z`); d.toISOString().slice(0, 10) <= toDate; d.setUTCDate(d.getUTCDate() + 1)) {
    for (const o of occurrencesOn(schedules, d.toISOString().slice(0, 10))) {
      c.planned++;
      c[stateOf(o, events, nowLocal)]++;
    }
  }
  return c;
}
