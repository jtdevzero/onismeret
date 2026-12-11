/** Gépi projektállapot ellenőrzése (102. szakasz): kész feladathoz bizonyíték kell. */
export interface TaskRecord {
  id: string;
  title: string;
  status: "pending" | "active" | "blocked" | "done";
  requirements: string[];
  /** Bizonyíték (pl. teszt fájl vagy parancs): kötelező "done" státuszhoz. */
  evidence: string[];
  blockedBy?: string;
}

export function validateTasks(tasks: TaskRecord[]): string[] {
  const errs: string[] = [];
  const ids = new Set<string>();
  for (const t of tasks) {
    if (ids.has(t.id)) errs.push(`${t.id}: duplikált feladat-azonosító`);
    ids.add(t.id);
    if (t.status === "done" && t.evidence.length === 0) errs.push(`${t.id}: "done" bizonyíték nélkül nem engedélyezett`);
    if (t.status === "blocked" && !t.blockedBy) errs.push(`${t.id}: blokkolt feladathoz kell az ok`);
    if (t.requirements.length === 0) errs.push(`${t.id}: nincs követelményhez kötve`);
  }
  return errs;
}
