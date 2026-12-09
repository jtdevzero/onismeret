import { CUISINES } from '../core/cuisines.js';
import { cookingStats, flavors, personalRecommendation } from '../core/personal.js';
import { $, esc, toast } from './dom.js';

const months = ['Jan.', 'Febr.', 'Márc.', 'Ápr.', 'Máj.', 'Jún.', 'Júl.', 'Aug.', 'Szept.', 'Okt.', 'Nov.', 'Dec.'];
const link = (recipe) => `<a href="#/recept/${encodeURIComponent(recipe.id)}">${esc(recipe.name)}</a>`;

export function createPersonal({ getState, getRecipes, getIngredients, eligible, today, commit, root }) {
  const personal = () => getState().personal;
  let year;

  function set(next) {
    const state = getState(), previous = state.personal;
    state.personal = next;
    if (commit()) return true;
    state.personal = previous;
    return false;
  }

  function recordCooking(id) {
    if (!Object.hasOwn(getRecipes(), id)) return false;
    return set({ ...personal(), cooking: [{ id: crypto.randomUUID(), date: today(), recipe: id }, ...personal().cooking].slice(0, 800) });
  }

  function recipeSection(recipe) {
    const review = Object.hasOwn(personal().reviews, recipe.id) ? personal().reviews[recipe.id] : {};
    return `<section class="panel no-print" id="recipe-personal"><div class="panel-h"><h2>Saját receptjegyzet</h2>
      <button class="btn" type="button" data-personal-click="cooked" data-id="${esc(recipe.id)}">Elkészítettem</button></div>
      <form data-personal-form="review" data-id="${esc(recipe.id)}"><div class="grid2">
        <label class="field"><span>Értékelés</span><select name="rating"><option value="0">Nincs értékelés</option>
          ${[1, 2, 3, 4, 5].map((n) => `<option value="${n}"${review.rating === n ? ' selected' : ''}>${n} / 5</option>`).join('')}
        </select></label>
        <label class="field"><span>Jegyzet</span><textarea name="note" maxlength="1600" rows="3">${esc(review.note || '')}</textarea></label>
      </div><button class="btn" type="submit">Jegyzet mentése</button></form>
      <p class="muted"><a href="#/izlesprofil">Ízlésprofil és főzési napló</a></p></section>`;
  }

  function wrapped() {
    const recipes = getRecipes();
    const availableYears = [...new Set([today().slice(0, 4), ...personal().cooking.map((item) => item.date.slice(0, 4))])].sort().reverse();
    const selected = availableYears.includes(year) ? year : availableYears[0];
    const stats = cookingStats(personal().cooking, recipes, selected);
    const max = Math.max(1, ...stats.months);
    return `<section class="panel" id="personal-wrapped"><h2>Sparhelt Wrapped</h2>
      <label class="field"><span>Év</span><select id="wrapped-year">${availableYears.map((value) =>
        `<option value="${value}"${value === selected ? ' selected' : ''}>${value}</option>`).join('')}</select></label>
      <p>${stats.count} főzés · ${stats.dishes} különböző fogás</p>
      ${stats.count ? `<ol class="pro-price-chart" aria-label="Főzések havonta">${stats.months.map((count, i) =>
        `<li>${months[i]} <meter min="0" max="${max}" value="${count}" aria-label="${months[i]} főzések"></meter> ${count}</li>`).join('')}</ol>
        <h3>Legtöbbször főzött konyhák</h3><ul>${stats.cuisines.slice(0, 5).map(([id, count]) =>
          `<li>${esc(CUISINES[id]?.name || id)} · ${count} főzés</li>`).join('')}</ul>` : '<p>Ebben az évben még nincs rögzített főzés.</p>'}
      </section>`;
  }

  function journal() {
    const recipes = getRecipes();
    const cooking = personal().cooking.filter((entry) => Object.hasOwn(recipes, entry.recipe)).slice(0, 30);
    return `<section class="panel" id="personal-journal"><h2>Főzési napló</h2>
      ${cooking.length ? `<ul>${cooking.map((entry) => `<li><time>${entry.date}</time> · ${link(recipes[entry.recipe])}
        <button class="btn btn-quiet" type="button" data-personal-click="remove" data-id="${esc(entry.id)}">Bejegyzés törlése</button></li>`).join('')}</ul>`
        : '<p>A receptlap Elkészítettem gombja és a főzőmód befejezése rögzíti a fogást.</p>'}</section>`;
  }

  function view() {
    const state = personal(), ingredients = getIngredients(), recipes = getRecipes();
    const score = personalRecommendation(state, recipes);
    const recommendations = eligible().map((recipe) => ({ recipe, score: score(recipe) }))
      .filter((entry) => entry.score > 0).sort((a, b) => b.score - a.score).slice(0, 6);
    const favorites = getState().favoriteRecipes.filter((id) => Object.hasOwn(recipes, id))
      .map((id) => recipes[id]).sort((a, b) => score(b) - score(a)).slice(0, 12);
    return `<header class="head"><div><p class="eyebrow">Sparhelt · Személyes</p><h1>Ízlésprofil</h1></div></header>
      <section class="panel"><h2>Ízlésfelmérés</h2><form data-personal-form="taste">
        <fieldset><legend>Melyik ízvilágot választanád?</legend>
          ${Object.entries(flavors).map(([id, flavor]) => `<label class="check"><input type="checkbox" name="flavors" value="${id}"
            ${state.flavors.includes(id) ? 'checked' : ''}> ${flavor.name}</label>`).join('')}
        </fieldset>
        <label class="field"><span>Kedvenc alapanyagok (legfeljebb 25)</span><select name="ingredients" multiple size="7">
          ${Object.values(ingredients).map((item) => `<option value="${esc(item.id)}"${state.ingredients.includes(item.id) ? ' selected' : ''}>${esc(item.name)}</option>`).join('')}
        </select></label><button class="btn btn-primary" type="submit">Ízlésprofil mentése</button>
      </form><p>A megjelölt ízek és a receptértékelések alakítják az ajánlásaidat.</p></section>
      <section class="panel" id="personal-recommendations"><h2>Ízlésedhez illő receptek</h2>
        ${recommendations.length ? `<ul>${recommendations.map(({ recipe }) => `<li>${link(recipe)}</li>`).join('')}</ul>`
          : '<p>Válassz ízeket vagy értékelj egy receptet a személyes ajánlásokhoz.</p>'}</section>
      <section class="panel"><h2>Kedvencek az ízlésed alapján</h2>
        ${favorites.length ? `<ul>${favorites.map((recipe) => `<li>${link(recipe)}</li>`).join('')}</ul>`
          : '<p>Az elmentett receptjeid itt is megjelennek.</p>'}</section>
      ${journal()}${wrapped()}`;
  }

  root.addEventListener('submit', (event) => {
    const form = event.target;
    const action = form.dataset.personalForm;
    if (!action) return;
    event.preventDefault();
    const data = new FormData(form);
    const state = personal();
    if (action === 'taste') {
      const selected = [...new Set(data.getAll('ingredients'))].filter((id) => Object.hasOwn(getIngredients(), id));
      if (selected.length > 25) return toast('Legfeljebb 25 kedvenc alapanyagot válassz.');
      if (set({ ...state, ingredients: selected, flavors: data.getAll('flavors').filter((id) => Object.hasOwn(flavors, id)) })) {
        root.querySelector('.page').innerHTML = view();
        $('button[type=submit]', $('[data-personal-form=taste]', root)).focus();
        toast('Ízlésprofil mentve.');
      }
      return;
    }
    const id = form.dataset.id;
    if (!Object.hasOwn(getRecipes(), id)) return;
    const rating = Number(data.get('rating'));
    if (!Number.isInteger(rating) || rating < 0 || rating > 5) return;
    const note = String(data.get('note')).trim().slice(0, 1600);
    const reviews = { ...state.reviews };
    if (rating || note) reviews[id] = { rating, note };
    else delete reviews[id];
    if (set({ ...state, reviews })) toast('Receptjegyzet mentve.');
  });

  root.addEventListener('change', ({ target }) => {
    if (target.id !== 'wrapped-year' || !/^\d{4}$/.test(target.value)) return;
    year = target.value;
    $('#personal-wrapped', root).outerHTML = wrapped();
    $('#wrapped-year', root).focus();
  });

  root.addEventListener('click', ({ target }) => {
    const control = target.closest('[data-personal-click]');
    if (!control) return;
    if (control.dataset.personalClick === 'cooked') {
      if (recordCooking(control.dataset.id)) toast('Hozzáadva a főzési naplóhoz.');
      return;
    }
    const next = personal().cooking.filter((entry) => entry.id !== control.dataset.id);
    if (set({ ...personal(), cooking: next })) {
      $('#personal-journal', root).outerHTML = journal();
      $('#personal-wrapped', root).outerHTML = wrapped();
    }
  });

  return { view, recipeSection, recordCooking };
}
