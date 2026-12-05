/* A tárolt adatok formátumverziója és az átállítás lépései. Tiszta függvények.
   Ha a tárolt adat alakja megváltozik: növeld a DATA_VERSION-t, és vegyél fel egy lépést a MIGRATIONS-be.
   Egy lépés: { to: az a verzió, amire átállít, run: async api => {} }, ahol api = { kvGet, kvSet, itemsAll, itemPut }.
   A lépések sorban futnak; ha egy elbukik, a verzió az utolsó sikeres lépésnél marad, és a következő indításkor onnan folytatódik. */
export const DATA_VERSION = 1;
export const MIGRATIONS = [];

/* Milyen lépések kellenek a tárolt verzióról a mostanira. A verzió nélküli (régi) adat 1-esnek számít.
   → { from, steps: [lépés], newer: a tárolt adat újabb, mint amit ez a kód ismer } */
export function planMigrations(stored, target = DATA_VERSION, list = MIGRATIONS) {
  const from = Number.isInteger(stored) && stored >= 1 ? stored : 1;
  if (from > target) return { from, steps: [], newer: true };
  const steps = list.filter(m => m.to > from && m.to <= target).sort((a, b) => a.to - b.to);
  return { from, steps, newer: false };
}

/* A lépések futtatása. → { version: az elért verzió, newer, failed: a hibás lépés verziója vagy null } */
export async function runMigrations(api, target = DATA_VERSION, list = MIGRATIONS) {
  const stored = await api.kvGet('dataVersion', null);
  const plan = planMigrations(stored, target, list);
  if (plan.newer) return { version: plan.from, newer: true, failed: null };
  let version = plan.from;
  for (const step of plan.steps) {
    try {
      await step.run(api);
    } catch {
      if (version !== stored) await api.kvSet('dataVersion', version);
      return { version, newer: false, failed: step.to };
    }
    version = step.to;
  }
  if (version !== stored) await api.kvSet('dataVersion', version);
  return { version, newer: false, failed: null };
}
