import { DAYS, SLOT_NAMES } from '../core/plan.js';
import { optimizeShopping } from '../core/shopping-optimizer.js';
import { esc, toast } from './dom.js';

export function createShoppingOptimizer({ root, getState, getRecipes, getIngredients, eligible, nPortions, today, commit, ft }) {
  let proposals = new Map();

  function view() {
    const { plan, pantry, pantryDetails } = getState(), recipes = getRecipes();
    const { originalTotal, recommendations } = optimizeShopping(plan, recipes, eligible(), getIngredients(),
      { portions: nPortions(), pantry: new Set(pantry), stock: pantryDetails, date: today() });
    proposals = new Map(recommendations.map((entry) => [entry.day + '-' + entry.slot, entry]));
    return `<header class="head"><div><p class="eyebrow">Sparhelt · Planner</p><h1>Shopping Optimizer</h1></div></header>
      <section class="panel"><h2>Szezonális, olcsóbb fogások a heti tervhez</h2>
      <p>A teljes kosár becsült értéke: <strong>${ft(originalTotal)}</strong>. Az összevetés a mért kamrakészlet levonásával, teljes csomagokra kerekítve készül.
        Az ár a katalógusban rögzített becslés.</p>
      ${recommendations.length ? `<ul class="stock-list">${recommendations.map((entry) => `<li>
        <p><strong>${DAYS[entry.day]} · ${SLOT_NAMES[entry.slot]}</strong></p>
        <p>${esc(recipes[entry.current].name)} → <a href="#/recept/${encodeURIComponent(entry.replacement)}">${esc(recipes[entry.replacement].name)}</a></p>
        <p>Kosár: ${ft(entry.proposedTotal)} · megtakarítás: ${ft(entry.savings)}</p>
        <button class="btn" type="button" data-shopping-swap="${entry.day}-${entry.slot}">Csere a heti tervben</button>
      </li>`).join('')}</ul><p class="muted">A javaslatok egyenként értendők. Csere után a kosár újraszámolódik.</p>`
        : '<p>A jelenlegi tervhez nincs olcsóbb csere a szezonális jelölésű, hasonló tápértékű fogások között.</p>'}
      <div class="acts"><a class="btn" href="#/">Heti menü</a><a class="btn" href="#/lista">Bevásárlólista</a></div>
      </section>`;
  }

  root.addEventListener('click', ({ target }) => {
    const button = target.closest('[data-shopping-swap]');
    const change = button && proposals.get(button.dataset.shoppingSwap);
    if (!change) return;
    const day = getState().plan[change.day];
    if (day[change.slot] !== change.current) return toast('A heti terv időközben változott.');
    day[change.slot] = change.replacement;
    if (!commit()) { day[change.slot] = change.current; return; }
    root.querySelector('.page').innerHTML = view();
    root.focus({ preventScroll: true });
    toast('A cserét elmentettem a heti tervben.');
  });

  return { view };
}
