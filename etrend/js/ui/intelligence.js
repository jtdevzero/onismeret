import { DAYS, SLOTS } from '../core/plan.js';
import { shiftDay } from '../core/log.js';
import { recipeQuality } from '../core/recipe-quality.js';
import { shoppingList, costSummary } from '../core/shopping.js';
import { weeklyInsights } from '../core/weekly-insights.js';
import { $, esc, num } from './dom.js';
import { validExpiry } from './store.js';
import { intelligenceCloudForm } from './cloud-studio.js';

export function createIntelligence({ getState, getIngredients, getRecipes, nPortions, today, commit, ft, root }) {
  let stations = 1;
  const amount = (grams) => grams === null ? 'Ismeretlen' : `${num(grams, 1)} g`;

  function weeklyData() {
    const { plan, pantry, pantryDetails } = getState();
    const recipes = getRecipes();
    const rows = shoppingList(plan, recipes, getIngredients(), nPortions(), new Set(pantry), pantryDetails, today(),
      { assumeUnmeasuredStock: false });
    const report = weeklyInsights(plan, recipes, SLOTS, rows, stations);
    const costs = costSummary(rows, report.plannedMeals, nPortions());
    return { rows, report, costs };
  }

  function weeklyView() {
    const { rows, report, costs } = weeklyData();
    const missingTimes = report.days.reduce((total, day) => total + day.unknownTimes, 0);
    return `<section class="panel" id="intelligence-weekly">
      <h2>Heti jelentés</h2>
      ${report.plannedMeals ? `<dl class="stats">
        <div><dt>Tervezett étkezések</dt><dd>${report.plannedMeals}</dd></div>
        <div><dt>Becsült kosár</dt><dd>${ft(costs.basket)} + ${ft(costs.staples)} alapkészlet</dd></div>
        <div><dt>Beszerzendő tételek</dt><dd>${report.missingStock}</dd></div>
        <div><dt>Kiszerelési többlet</dt><dd>${amount(report.surplusGrams)} · kb. ${ft(costs.surplusFt)}</dd></div>
      </dl>` : '<p>A heti jelentéshez válassz fogásokat a heti menüben.</p>'}
      <h3>Főzési idő</h3>
      <label class="field"><span>Egymástól független főzőhelyek</span><select id="intelligence-stations">
        ${[1, 2, 3, 4].map((n) => `<option value="${n}"${n === stations ? ' selected' : ''}>${n}</option>`).join('')}
      </select></label>
      <div id="intelligence-time" aria-live="polite">
        <p>Sorban: ${num(report.totalMinutes)} perc. Párhuzamos előkészítés: kb. ${num(report.parallelMinutes)} perc.</p>
        <p class="muted">A becslés egy nap fogásait független feladatnak tekinti, főzőhelyenként egy fogással. ${missingTimes ? `${missingTimes} időadat hiányzik.` : ''}</p>
        <ul>${report.days.filter((day) => day.count).map((day) => `<li>${DAYS[day.index]}: ${num(day.parallelMinutes)} perc${day.unknownTimes ? ` + ${day.unknownTimes} ismeretlen` : ''}</li>`).join('')}</ul>
      </div>
      ${rows.length ? `<details><summary>Készlet-előrejelzés és kiszerelések</summary>
        <p>Katalógusárakból becsülve. ${report.unknownStock ? `${report.unknownStock} kamratétel mennyisége ismeretlen. Ezeket a lista vásárlás előtt ellenőrizendőként számolja.` : ''}</p>
        <div class="table-scroll" tabindex="0" aria-label="Készlet-előrejelzés"><table>
          <thead><tr><th>Alapanyag</th><th>Terv</th><th>Mért készlet</th><th>Hiány</th><th>Csomag</th><th>Becsült ár</th><th>Mért készletből marad</th></tr></thead>
          <tbody>${rows.map((row) => `<tr><th scope="row">${esc(row.name)}${row.flagged ? ' · dátum ellenőrzendő' : ''}</th>
            <td>${amount(row.requiredGrams)}</td><td>${amount(row.availableGrams)}</td><td>${amount(row.missingGrams)}</td>
            <td>${row.packs ? `${row.packs} × ${esc(row.packLabel)}` : '—'}</td><td>${ft(row.ft)}</td><td>${amount(row.remainingGrams)}</td></tr>`).join('')}</tbody>
        </table></div></details>` : ''}
      <p class="acts"><a class="btn" href="#/kamra">Kamrakészlet ellenőrzése</a><a class="btn" href="#/lista">Bevásárlólista</a></p>
    </section>`;
  }

  function wasteView() {
    const current = today();
    const start = shiftDay(current, -6);
    const entries = getState().foodWaste.filter((entry) => entry.date >= start && entry.date <= current);
    const ingredients = getIngredients();
    const sum = entries.reduce((total, entry) => total + entry.grams, 0);
    return `<section class="panel" id="intelligence-waste"><h2>Rögzített élelmiszerpazarlás</h2>
      <p>Az elmúlt hét nap kidobott mennyisége: <strong>${amount(sum)}</strong>. A kamrakészlet és a kiszerelési többlet külön szerepel.</p>
      <form data-intelligence="waste"><div class="grid2">
        <label class="field"><span>Alapanyag</span><select name="ingredient" required>
          ${Object.values(ingredients).map((ingredient) => `<option value="${esc(ingredient.id)}">${esc(ingredient.name)}</option>`).join('')}
        </select></label>
        <label class="field"><span>Kidobott mennyiség (g)</span><input type="number" name="grams" min="0.1" max="100000" step="0.1" required></label>
        <label class="field"><span>Dátum</span><input type="date" name="date" required value="${current}" min="${start}" max="${current}"></label>
      </div><button class="btn" type="submit">Pazarlás rögzítése</button><p role="status"></p></form>
      ${entries.length ? `<ul>${entries.map((entry) => `<li>${esc(ingredients[entry.ingredient].name)} · ${amount(entry.grams)} · ${entry.date}
        <button class="btn btn-quiet" type="button" data-waste-remove="${esc(entry.id)}">Tétel törlése</button></li>`).join('')}</ul>` : ''}
    </section>`;
  }

  function view() {
    const options = Object.values(getRecipes()).map((r) => `<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('');
    return `<header class="head"><h1>Sparhelt Intelligence</h1><p>Heti tervezés és receptellenőrzés a készülékeden.</p></header>
      ${weeklyView()}${intelligenceCloudForm('report')}${wasteView()}
      <section class="panel"><h2>Receptellenőrzés és tápérték</h2>
        <form id="intelligence-check" data-intelligence="quality"><label class="field"><span>Recept</span><select name="recipe">
          ${options}
        </select></label><button class="btn" type="submit">Elemzés</button></form>
        <div id="intelligence-result" aria-live="polite"></div>
        <p><a class="btn" href="#/online">Ételfotó és étlapfotó elemzése</a></p>
      </section>${intelligenceCloudForm('quality', `<label class="field"><span>Recept</span><select name="recipe">${options}</select></label>`)}`;
  }

  function updateWaste(entries) {
    const state = getState();
    const previous = state.foodWaste;
    state.foodWaste = entries;
    if (commit()) return true;
    state.foodWaste = previous;
    return false;
  }

  root.addEventListener('change', ({ target }) => {
    if (target.id !== 'intelligence-stations') return;
    stations = Number(target.value);
    const tmp = document.createElement('template');
    tmp.innerHTML = weeklyView();
    $('#intelligence-time', root).replaceWith($('#intelligence-time', tmp.content));
  });

  root.addEventListener('click', ({ target }) => {
    const button = target.closest('[data-waste-remove]');
    if (!button) return;
    const next = getState().foodWaste.filter((entry) => entry.id !== button.dataset.wasteRemove);
    if (updateWaste(next)) $('#intelligence-waste', root).outerHTML = wasteView();
  });

  root.addEventListener('submit', (event) => {
    const form = event.target;
    if (!form.dataset.intelligence) return;
    event.preventDefault();
    const data = new FormData(form);
    const ingredients = getIngredients();
    if (form.dataset.intelligence === 'waste') {
      const current = today();
      const ingredient = data.get('ingredient'), date = data.get('date'), grams = Number(data.get('grams'));
      if (!Object.hasOwn(ingredients, ingredient) || !validExpiry(date) || date > current || date < shiftDay(current, -6)
          || !Number.isFinite(grams) || grams < 0.1 || grams > 100_000) return;
      const previous = getState().foodWaste;
      if (previous.length >= 1000) {
        $('[role=status]', form).textContent = 'A napló elérte az 1000 tételes tárhelykorlátot.';
        return;
      }
      if (updateWaste([{ id: crypto.randomUUID(), ingredient, date, grams }, ...previous])) {
        $('#intelligence-waste', root).outerHTML = wasteView();
      }
      return;
    }
    const recipes = getRecipes();
    const id = data.get('recipe');
    if (!Object.hasOwn(recipes, id)) return;
    const recipe = recipes[id];
    const quality = recipeQuality(recipe, ingredients);
    const issues = [...quality.issues, ...quality.missing.map((id) => 'Ismeretlen alapanyag: ' + id),
      ...quality.incompleteNutrition.map((id) => 'Hiányos tápértékadat: ' + ingredients[id].name)];
    const m = quality.nutrition;
    $('#intelligence-result', root).innerHTML = `<h3>${esc(recipe.name)}</h3>
      <p>${quality.complete ? 'Szerkezeti ellenőrzés rendben.' : 'Ellenőrzendő recept.'}</p>
      ${issues.length ? `<ul>${issues.map((issue) => `<li>${esc(issue)}</li>`).join('')}</ul>` : ''}
      <p>${m ? `Számított tápérték adagonként: ${num(m.kcal)} kcal, ${num(m.p, 1)} g fehérje, ${num(m.c, 1)} g szénhidrát és ${num(m.f, 1)} g zsír.` : 'A számításhoz szükséges tápértékadat vagy mennyiség hiányzik.'}</p>`;
  });

  function getAIReport() {
    const { report, costs } = weeklyData();
    if (!report.plannedMeals) return null;
    const { plannedMeals, totalMinutes, parallelMinutes, missingStock, unknownStock } = report;
    return { plannedMeals, totalMinutes, parallelMinutes, missingStock, unknownStock, basket: costs.basket + costs.staples };
  }

  function getAIRecipe(id) {
    const recipes = getRecipes(), ingredients = getIngredients();
    if (!Object.hasOwn(recipes, id)) return null;
    const { name: title, items, steps } = recipes[id];
    return { title, ingredients: items.map(([ingredient, grams]) => `${grams} g ${ingredients[ingredient].name}`), steps };
  }

  return { view, getAIReport, getAIRecipe };
}
