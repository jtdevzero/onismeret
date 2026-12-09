const duration = (recipe) => Number.isFinite(recipe.time) && recipe.time > 0 ? recipe.time : 0;

/** Longest-first schedule for explicitly independent recipes and identical workstations. */
function parallelMinutes(recipes, stations) {
  const loads = Array(stations).fill(0);
  for (const minutes of recipes.map(duration).filter(Boolean).sort((a, b) => b - a)) {
    const next = loads.indexOf(Math.min(...loads));
    loads[next] += minutes;
  }
  return Math.max(...loads);
}

export function weeklyInsights(plan, recipes, slots, shoppingRows, stations = 1) {
  const capacity = Number.isInteger(stations) && stations >= 1 && stations <= 4 ? stations : 1;
  const days = plan.map((day, index) => {
    const selected = slots.map((slot) => day?.[slot]).filter((id) => Object.hasOwn(recipes, id))
      .map((id) => recipes[id]);
    return {
      index, count: selected.length,
      minutes: selected.reduce((total, recipe) => total + duration(recipe), 0),
      parallelMinutes: parallelMinutes(selected, capacity),
      unknownTimes: selected.filter((recipe) => !duration(recipe)).length,
    };
  });
  return {
    days,
    totalMinutes: days.reduce((total, day) => total + day.minutes, 0),
    parallelMinutes: days.reduce((total, day) => total + day.parallelMinutes, 0),
    plannedMeals: days.reduce((total, day) => total + day.count, 0),
    missingStock: shoppingRows.filter((row) => row.packs > 0).length,
    unknownStock: shoppingRows.filter((row) => row.stockQuantityUnknown).length,
    surplusGrams: shoppingRows.reduce((total, row) => total + (row.surplusGrams || 0), 0),
  };
}
