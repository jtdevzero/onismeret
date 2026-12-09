import { fmtAmount, macrosOf } from '../core/nutrition.js';
import { esc, num } from './dom.js';

export function createSauces({ root, data, getIngredients }) {
  const scale = new Map();

  function sauceDetails(recipe, servings) {
    const ingredients = getIngredients();
    const factor = servings / recipe.servings;
    const m = macrosOf(recipe.items, ingredients);
    return `<ul class="stock-list">${recipe.items.map(([id, grams]) => `<li>${esc(ingredients[id].name)} · ${esc(fmtAmount(grams * factor, ingredients[id]))}</li>`).join('')}
      ${recipe.water ? `<li>Víz · ${Math.round(recipe.water * factor)} ml</li>` : ''}</ul>
      <p class="muted">Számított tápérték adagonként: ${num(m.kcal / recipe.servings)} kcal · ${num(m.p / recipe.servings, 1)} g fehérje.</p>`;
  }

  function view() {
    return `<header class="head"><div><p class="eyebrow">Sparhelt · Experience</p><h1>Sauce Library</h1><p class="lead">Önállóan elkészíthető mártások és öntetek.</p></div></header>
      ${data().map((recipe) => {
        const portions = scale.get(recipe.id) || recipe.servings;
        return `<section class="panel"><div class="panel-h"><h2>${esc(recipe.name)}</h2><p>${recipe.time} perc</p></div>
          <label class="field"><span>Adagok</span><input type="number" data-sauce="${esc(recipe.id)}" min="1" max="60" value="${portions}"></label>
          <div class="sauce-ingredients" aria-live="polite">${sauceDetails(recipe, portions)}</div>
          <ol class="steps">${recipe.steps.map((step) => `<li>${esc(step)}</li>`).join('')}</ol></section>`;
      }).join('') || '<p>A mártásreceptek most nem tölthetők be.</p>'}`;
  }

  root.addEventListener('change', ({ target }) => {
    const id = target.dataset.sauce;
    if (!id) return;
    const recipe = data().find((row) => row.id === id);
    if (!recipe) return;
    const servings = Number(target.value);
    if (!Number.isInteger(servings) || servings < 1 || servings > 60) {
      target.value = scale.get(id) || recipe.servings;
      return;
    }
    scale.set(id, servings);
    target.closest('section').querySelector('.sauce-ingredients').innerHTML = sauceDetails(recipe, servings);
  });
  return { view };
}
