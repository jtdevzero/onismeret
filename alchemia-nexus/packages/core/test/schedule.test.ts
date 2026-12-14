import { describe, expect, it } from "vitest";
import { countPeriod, occurrencesOn, recordDose, stateOf, validateSchedule, weekdayOf, type Schedule } from "../src";

const s = (o: Partial<Schedule> = {}): Schedule => ({ id: "s1", profileId: "p1", itemId: "i1", label: "Minta", times: ["08:00", "20:00"], weekdays: [], startDate: "2026-12-01", active: true, ...o });

describe("ütemezés-validáció", () => {
  it("érvényes ütemezés hibamentes", () => expect(validateSchedule(s(), "p1")).toEqual([]));
  it("másik profil, rossz idő, ismétlődés, üres lista elutasítva", () => {
    expect(validateSchedule(s({ profileId: "p2" }), "p1").join()).toMatch(/másik profil/);
    expect(validateSchedule(s({ times: ["25:00"] }), "p1").join()).toMatch(/érvénytelen időpont/);
    expect(validateSchedule(s({ times: ["08:00", "08:00"] }), "p1").join()).toMatch(/ismétlődő/);
    expect(validateSchedule(s({ times: [] }), "p1").join()).toMatch(/legalább egy/);
  });
  it("dátum- és napindex-ellenőrzés", () => {
    expect(validateSchedule(s({ startDate: "2026-02-30" }), "p1").join()).toMatch(/kezdődátum/);
    expect(validateSchedule(s({ endDate: "2026-11-01" }), "p1").join()).toMatch(/kezdet előtt/);
    expect(validateSchedule(s({ weekdays: [7] }), "p1").join()).toMatch(/napindex/);
  });
  it("túl sok napi időpontot jelez (használhatósági korlát, nem orvosi javaslat)", () => {
    const many = Array.from({ length: 13 }, (_, i) => `${String(i).padStart(2, "0")}:00`);
    expect(validateSchedule(s({ times: many }), "p1").join()).toMatch(/legfeljebb 12/);
  });
  it("nem ad adagolási vagy egészségi minősítést", () => {
    const msg = validateSchedule(s({ times: ["99:99"] }), "p1").join();
    expect(msg).not.toMatch(/adag|biztonságos|veszélyes|túl sok gyógyszer/i);
  });
});

describe("napi események", () => {
  it("minden nap, időrendben", () => expect(occurrencesOn([s()], "2026-12-05").map((o) => o.time)).toEqual(["08:00", "20:00"]));
  it("hétköznap-szűrés (2026-12-07 hétfő)", () => {
    expect(weekdayOf("2026-12-07")).toBe(1);
    expect(occurrencesOn([s({ weekdays: [1] })], "2026-12-07")).toHaveLength(2);
    expect(occurrencesOn([s({ weekdays: [1] })], "2026-12-08")).toHaveLength(0);
  });
  it("kezdet előtt és vég után nincs esemény; inaktív sem", () => {
    expect(occurrencesOn([s()], "2026-11-30")).toHaveLength(0);
    expect(occurrencesOn([s({ endDate: "2026-12-03" })], "2026-12-04")).toHaveLength(0);
    expect(occurrencesOn([s({ active: false })], "2026-12-05")).toHaveLength(0);
  });
  it("több ütemezés összefésülve", () => {
    const occ = occurrencesOn([s(), s({ id: "s2", times: ["12:00"] })], "2026-12-05");
    expect(occ.map((o) => o.time)).toEqual(["08:00", "12:00", "20:00"]);
  });
});

describe("állapot és rögzítés", () => {
  const o = { scheduleId: "s1", date: "2026-12-05", time: "08:00" };
  it("jövőbeli = upcoming, múltbeli rögzítetlen = unrecorded (nem 'kihagyott')", () => {
    expect(stateOf(o, [], "2026-12-05T07:59")).toBe("upcoming");
    expect(stateOf(o, [], "2026-12-05T09:00")).toBe("unrecorded");
  });
  it("rögzítés után taken/skipped; újrarögzítés felülír, nem duplikál", () => {
    let ev = recordDose([], o, "taken", "p1", "t1");
    expect(stateOf(o, ev, "2026-12-05T09:00")).toBe("taken");
    ev = recordDose(ev, o, "skipped", "p1", "t2");
    expect(ev).toHaveLength(1);
    expect(stateOf(o, ev, "2026-12-05T09:00")).toBe("skipped");
  });
});

describe("időszaki számlálás", () => {
  it("tiszta darabszámok, nincs százalék/minősítés", () => {
    const sch = [s()];
    let ev = recordDose([], { scheduleId: "s1", date: "2026-12-04", time: "08:00" }, "taken", "p1", "x");
    ev = recordDose(ev, { scheduleId: "s1", date: "2026-12-04", time: "20:00" }, "skipped", "p1", "x");
    const c = countPeriod(sch, ev, "2026-12-04", "2026-12-05", "2026-12-05T12:00");
    expect(c).toEqual({ planned: 4, taken: 1, skipped: 1, unrecorded: 1, upcoming: 1 });
    expect(Object.keys(c).join()).not.toMatch(/percent|adherence|compliance/i);
  });
  it("hibás időszak üres", () => expect(countPeriod([s()], [], "2026-12-05", "2026-12-01", "2026-12-05T12:00").planned).toBe(0));
});
