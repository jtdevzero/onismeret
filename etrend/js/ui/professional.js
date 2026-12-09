import { fmtAmount } from '../core/nutrition.js';
import { remainingTaskMinutes, sanitizeWorkflow, stages, updateTask } from '../core/kitchen-workflow.js';
import { netPricePerKg, professionalAllergens, professionalCost, PROFESSIONAL_ALLERGENS, readSupplierPrices, recipePrice } from '../core/professional.js';
import { $, esc, num, toast } from './dom.js';
import { validExpiry } from './store.js';

import { MENU_KEY, SUPPLIER_KEY, WORKFLOW_KEY, readProfessionalValue as readLocal, sanitizeProfessionalBackup, storeProfessionalBackup, storeProfessionalValue } from './professional-storage.js';
import { professionalCloudForm } from './cloud-studio.js';

const ALLERGEN_SOURCE = 'https://eur-lex.europa.eu/eli/reg/2011/1169/oj';
const statusNames = { present: 'Jelölt', 'cross-contact': 'Nyomokban előfordulhat', unknown: 'Nincs adat' };
const basisNames = { net: 'Nettó', gross: 'Bruttó', unknown: 'Ismeretlen áralap' };
const selectOption = (id, name, selected) => `<option value="${esc(id)}"${id === selected ? ' selected' : ''}>${esc(name)}</option>`;
const numberField = (name, label, value, min, max, step = 1) =>
  `<label class="field"><span>${label}</span><input name="${name}" type="number" required value="${value}" min="${min}" max="${max}" step="${step}"></label>`;

function persist(key, rows) {
  try {
    storeProfessionalValue(key, rows);
    return true;
  } catch {
    toast('A Professional adatok mentése nem sikerült.');
    return false;
  }
}

function printOnly(id) {
  document.body.dataset.printSection = id;
  try {
    window.print();
  } finally {
    delete document.body.dataset.printSection;
  }
}

export function createProfessional({ getRecipes, getIngredients, today, root }) {
  const ft = (amount) => `${num(amount, 2)} Ft`;
  const fieldOptions = (values) => Object.entries(values).map(([id, entry]) => selectOption(id, entry.name)).join('');
  const supplies = () => readSupplierPrices(readLocal(SUPPLIER_KEY), getIngredients(), validExpiry);
  const menus = () => {
    const rows = readLocal(MENU_KEY);
    if (!Array.isArray(rows)) return [];
    return rows.slice(0, 100).filter((row) => typeof row?.id === 'string' && typeof row.title === 'string' && Array.isArray(row.recipes))
      .map((row) => ({ id: row.id, title: row.title.slice(0, 100), recipes: row.recipes.filter((id) => typeof id === 'string').slice(0, 50) }));
  };

  function supplierForm(row) {
    return `<form id="professional-supplier" data-pro-action="supplier">
      <input type="hidden" name="id" value="${esc(row?.id || '')}">
      <div class="grid2"><label class="field"><span>Beszállító</span><input name="supplier" required maxlength="120" value="${esc(row?.supplier || '')}"></label>
      <label class="field"><span>Alapanyag</span><select name="ingredient">
        ${Object.values(getIngredients()).map((item) => selectOption(item.id, item.name, row?.ingredient)).join('')}
      </select></label>
      <label class="field"><span>Dátum</span><input type="date" name="date" required value="${row?.date || today()}"></label>
      ${numberField('grams', 'Kiszerelés (g)', row?.grams ?? '', 1, 1_000_000, 0.1)}
      ${numberField('price', 'Kiszerelés ára (Ft)', row?.price ?? '', 0, 100_000_000, 0.01)}
      <label class="field"><span>Áralap</span><select name="basis">
        ${Object.entries(basisNames).map(([id, name]) => selectOption(id, name, row?.basis || 'net')).join('')}
      </select></label>
      ${numberField('vat', 'Beszerzési áfa bruttó árhoz (%)', row?.vat == null ? 0 : row.vat * 100, 0, 100, 0.01)}
      </div>
      <div class="acts"><button class="btn" type="submit">${row ? 'Ár módosítása' : 'Ár rögzítése'}</button>
      ${row ? '<button class="btn btn-quiet" type="button" data-pro-click="cancel-price">Mégse</button>' : ''}</div>
    </form>`;
  }

  function history(rows, supplier, ingredient) {
    const selected = rows.filter((row) => row.supplier === supplier && row.ingredient === ingredient)
      .sort((a, b) => a.date.localeCompare(b.date)).slice(-30);
    const priced = selected.map((row) => ({ ...row, unit: netPricePerKg(row) }));
    const max = Math.max(1, ...priced.map((row) => row.unit ?? 0));
    return priced.length ? `<ol class="pro-price-chart">
      ${priced.map((row) => `<li><time>${row.date}</time>${row.unit === null ? '<span>Ismeretlen áralap</span>' :
        `<meter min="0" max="${max}" value="${row.unit}" aria-label="Nettó Ft kilogrammonként"></meter><span>${ft(row.unit)} / kg</span>`}</li>`).join('')}
    </ol>` : '<p>Ehhez a beszállítóhoz és alapanyaghoz nincs ár.</p>';
  }

  function suppliersView() {
    const rows = supplies();
    const list = [...new Set(rows.map((row) => row.supplier))].sort((a, b) => a.localeCompare(b, 'hu'));
    const suppliers = list.map((name) => selectOption(name, name)).join('');
    const recent = [...rows].reverse().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 150);
    return `<section class="panel" id="professional-suppliers"><h2>Beszállítók és ártörténet</h2>
      <p>Az árnapló ezen az eszközön marad. A számításhoz besorolható, nettósított árak használhatók.</p>${supplierForm()}
      ${list.length ? `<form data-pro-action="rename"><h3>Beszállító szerkesztése</h3><div class="grid2">
        <label class="field"><span>Beszállító kiválasztása</span><select name="old">${suppliers}</select></label>
        <label class="field"><span>Új név</span><input required name="supplier" maxlength="120"></label></div>
        <div class="acts"><button class="btn" type="submit">Átnevezés</button>
        <button class="btn btn-quiet" type="button" data-pro-click="delete-supplier">Beszállító törlése</button>
        <button class="btn" type="button" data-pro-click="export">Árnapló exportálása (JSON)</button></div>
      </form><form data-pro-action="history"><h3>Nettó egységárak időben</h3><div class="grid2">
        <label class="field"><span>Beszállító</span><select name="supplier">${suppliers}</select></label>
        <label class="field"><span>Alapanyag</span><select name="ingredient">${fieldOptions(getIngredients())}</select></label>
      </div><button class="btn" type="submit">Grafikon megjelenítése</button><div id="professional-history" aria-live="polite"></div></form>
      <div class="table-scroll" tabindex="0" aria-label="Beszállítói árak"><table>
        <caption>Legfeljebb 150 friss tétel. Az export a teljes naplót tartalmazza.</caption>
        <thead><tr><th>Dátum</th><th>Beszállító</th><th>Alapanyag</th><th>Rögzített ár</th><th>Nettó egységár</th><th>Művelet</th></tr></thead>
        <tbody>${recent.map((row) => {
          const unit = netPricePerKg(row);
          return `<tr><td>${row.date}</td><td>${esc(row.supplier)}</td><td>${esc(getIngredients()[row.ingredient].name)}</td>
            <td>${ft(row.price)} · ${basisNames[row.basis]}</td><td>${unit === null ? '—' : `${ft(unit)} / kg`}</td>
            <td><button class="btn btn-quiet" data-pro-click="edit-price" data-id="${row.id}" type="button">Szerkesztés</button>
                <button class="btn btn-quiet" data-pro-click="delete-price" data-id="${row.id}" type="button">Törlés</button></td></tr>`;
        }).join('')}</tbody></table></div>` : '<p>Még nincs ár az árnaplóban.</p>'}
    </section>`;
  }

  function allergenMatrix(recipes) {
    const ingredients = getIngredients();
    const names = Object.values(PROFESSIONAL_ALLERGENS);
    const entries = recipes.map((recipe) => ({ recipe, allergens: professionalAllergens(recipe, ingredients) }));
    const byStatus = (allergens, status) => Object.entries(allergens).filter(([, value]) => value === status)
      .map(([id]) => PROFESSIONAL_ALLERGENS[id]).join(', ');
    return `<section class="professional-allergens">
      <h3>Allergénmátrix</h3><div class="table-scroll professional-matrix" tabindex="0" aria-label="Allergénmátrix"><table>
      <thead><tr><th scope="col">Étel</th>${names.map((name) => `<th scope="col">${name}</th>`).join('')}</tr></thead>
      <tbody>${entries.map(({ recipe, allergens }) => `<tr><th scope="row">${esc(recipe.name)}</th>${Object.values(allergens)
        .map((status) => `<td>${statusNames[status]}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <div class="professional-allergen-print">
        ${entries.map(({ recipe, allergens }) => `<section><h4>${esc(recipe.name)}</h4><dl>
          <div><dt>Jelölt allergének</dt><dd>${byStatus(allergens, 'present') || 'Nincs rögzített jelölés'}</dd></div>
          <div><dt>Nyomokban előfordulhat</dt><dd>${byStatus(allergens, 'cross-contact') || 'Nincs rögzített adat'}</dd></div>
          <div><dt>Adat nélkül</dt><dd>${byStatus(allergens, 'unknown') || '—'}</dd></div>
        </dl></section>`).join('')}</div>
      <p>A konyhai keresztszennyeződés nincs felmérve. Az allergénnyilatkozathoz ellenőrizd a termékcímkéket és a konyhai folyamatot.
        <a href="${ALLERGEN_SOURCE}" target="_blank" rel="noopener noreferrer">1169/2011/EU rendelet, II. melléklet</a></p>
    </section>`;
  }

  function savedMenuView() {
    return `<div id="professional-saved-menus"><h3>Mentett étlapok</h3>
      ${menus().map((menu) => `<p><button class="btn" type="button" data-pro-click="load-menu" data-id="${esc(menu.id)}">${esc(menu.title)}</button>
        <button class="btn btn-quiet" type="button" data-pro-click="delete-menu" data-id="${esc(menu.id)}">Törlés</button></p>`).join('') || '<p>Még nincs mentett étlap.</p>'}
    </div>`;
  }

  function view() {
    const options = fieldOptions(getRecipes());
    return `<header class="head"><div><p class="eyebrow">Sparhelt · Professional</p><h1>Receptönköltség és árazás</h1></div></header>
      <form id="professional-form" class="panel" data-pro-action="cost"><h2>Adag és ár</h2>
      <div class="grid2"><label class="field"><span>Recept</span><select name="recipe" required>${options}</select></label>
      ${numberField('portions', 'Adagok', 10, 1, 10000)}${numberField('loss', 'Alapanyagveszteség (%)', 0, 0, 99, 0.1)}
      ${numberField('overhead', 'Nettó rezsi összesen (Ft)', 0, 0, 100_000_000)}
      ${numberField('labor', 'Munkaköltség összesen (Ft)', 0, 0, 100_000_000)}
      ${numberField('rate', 'Cél food cost (%)', 30, 1, 100, 0.1)}${numberField('vat', 'Értékesítési áfa (%)', 0, 0, 100, 0.1)}
      <label class="field"><span>Árforrás</span><select name="priceSource"><option value="catalog">Katalógusbecslés</option>
      <option value="supplier-only">Beszállítói árak</option><option value="supplier">Beszállítói árak katalógusbecsléssel</option></select></label>
      ${numberField('catalogueVat', 'Katalógusbecsléshez alkalmazott beszerzési áfa (%)', 0, 0, 100, 0.1)}</div>
      <p>A katalógusárral számolt nettó érték a megadott áfakulcstól függ. A beszállítói kalkuláció a legfrissebb, áralappal ellátott ajánlatot használja.</p>
      <div class="acts"><button class="btn btn-primary" type="submit">Kalkuláció</button></div></form>
      <section id="professional-result" class="panel" aria-live="polite" hidden></section>
      <section class="panel"><h2>Étlap összeállítása</h2><form id="professional-menu" data-pro-action="menu">
        <input type="hidden" name="id"><label class="field"><span>Étlap címe</span><input name="title" maxlength="100" required value="Sparhelt étlap"></label>
        <label class="field"><span>Ételek (több is választható)</span><select name="recipes" multiple size="8" required>${options}</select></label>
        <div class="acts"><button class="btn" type="submit">Étlap előnézete</button>
        <button class="btn btn-primary" type="submit" name="save" value="yes">Étlap mentése</button>
        <button class="btn btn-quiet" type="reset">Új étlap</button></div></form>
        <div id="professional-menu-result" aria-live="polite"></div>${savedMenuView()}</section>${suppliersView()}${professionalCloudForm()}`;
  }

  function workflowRows(recipe) {
    const saved = readLocal(WORKFLOW_KEY), now = Date.now();
    const tasks = sanitizeWorkflow(Object.hasOwn(saved, recipe.id) ? saved[recipe.id] : null, recipe.steps.length, now);
    return `<ol>${recipe.steps.map((step, index) => {
      const current = tasks[index];
      const remaining = remainingTaskMinutes(current, now);
      return `<li><p>${esc(step)}</p>
        <form class="no-print" data-pro-action="workflow" data-recipe="${esc(recipe.id)}" data-index="${index}">
          <div class="grid2">${numberField('minutes', 'Tervezett idő (perc)', current.minutes, 1, 720)}
          <label class="field"><span>Állapot</span><select name="state">${Object.entries(stages).map(([id, label]) => selectOption(id, label, current.state)).join('')}</select></label></div>
          <div class="acts"><button class="btn" type="submit">Lépés mentése</button>
          <span role="status">${remaining === null ? '' : remaining > 0 ? `Kb. ${remaining} perc van hátra` : 'A tervezett idő lejárt'}</span></div>
        </form></li>`;
    }).join('')}</ol>`;
  }

  function technologySheet(recipe, portions, yieldRate) {
    const ingredients = getIngredients();
    return `<section id="professional-tech-sheet"><h2>${esc(recipe.name)} · technológiai lap</h2>
      <p>${num(portions)} adag · ${num(yieldRate * 100, 1)}% kihozatal</p><ul>
      ${recipe.items.map(([id, grams]) => `<li>${esc(ingredients[id].name)}: szükséges ${esc(fmtAmount(grams * portions, ingredients[id]))},
        beszerzendő ${esc(fmtAmount(grams * portions / yieldRate, ingredients[id]))}</li>`).join('')}</ul>
        <h3>Elkészítés és feladatállapot</h3><div id="professional-workflow">${workflowRows(recipe)}</div>
        <p>Jelölt allergének: ${esc(Object.entries(professionalAllergens(recipe, ingredients))
          .filter(([, state]) => state === 'present').map(([id]) => PROFESSIONAL_ALLERGENS[id]).join(', ') || 'Nincs rögzített jelölés')}.</p>
        <p>Keresztszennyeződés: ellenőrizd a termékcímkéket és a konyhai folyamatot.</p>
      </section><button class="btn" type="button" data-pro-click="print-tech">Technológiai lap nyomtatása</button>`;
  }

  function showCost(data) {
    const out = $('#professional-result', root);
    out.hidden = false;
    const recipes = getRecipes();
    if (!Object.hasOwn(recipes, data.get('recipe'))) return;
    const recipe = recipes[data.get('recipe')];
    const n = (field) => Number(data.get(field));
    const portions = n('portions'), yieldRate = 1 - n('loss') / 100;
    try {
      const priced = recipePrice(recipe, getIngredients(), supplies(), {
        date: today(), source: data.get('priceSource'), catalogueVat: n('catalogueVat') / 100,
      });
      const lines = `<details><summary>Felhasznált alapanyagárak</summary><ul>${priced.lines.map((line) => `<li>
        ${esc(getIngredients()[line.id].name)} · ${line.cost === null ? 'Hiányzó nettó ár' : ft(line.cost)}
        · ${line.supplier ? `${esc(line.supplier)} · ${line.date}` : line.cost === null ? 'beszállítói ár szükséges' : 'katalógusbecslés'}
        </li>`).join('')}</ul></details>`;
      if (priced.total === null) {
        out.innerHTML = `<p>A teljes önköltséghez hiányzik egy vagy több nettó beszállítói ár.</p>${lines}`;
        return;
      }
      const c = professionalCost({ ingredientCost: priced.total, portions, yieldRate,
        overhead: n('overhead'), labor: n('labor'), foodCostRate: n('rate') / 100, vatRate: n('vat') / 100 });
      const stats = [['Nettó teljes költség', ft(c.total)], ['Nettó adagköltség', ft(c.costPerServing)],
        ['Nettó eladási ár / adag', ft(c.netPrice)], ['Bruttó eladási ár / adag', ft(c.grossPrice)],
        ['Fedezet / adag', ft(c.contribution)], ['Fedezeti hányad', num(c.margin * 100, 1) + '%'],
        ['Food cost', num(c.actualFoodCostRate * 100, 1) + '%']];
      out.innerHTML = `<dl class="stats">${stats.map(([label, value]) => `<div class="stat"><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
        ${lines}${technologySheet(recipe, portions, yieldRate)}`;
    } catch {
      out.textContent = 'Ellenőrizd a megadott árakat, a kihozatalt és az adagszámot.';
    }
  }

  function showMenu(title, ids) {
    const recipes = getRecipes();
    const selected = ids.filter((id) => Object.hasOwn(recipes, id)).map((id) => recipes[id]);
    $('#professional-menu-result', root).innerHTML = `<article id="professional-print-menu"><h2>${esc(title)}</h2>
      <ol>${selected.map((recipe) => `<li>${esc(recipe.name)}</li>`).join('')}</ol>${allergenMatrix(selected)}</article>
      <button type="button" class="btn" data-pro-click="print-menu">Étlap nyomtatása</button>`;
  }

  function refreshSupplierSection() {
    const form = $('#professional-supplier', root);
    form.closest('#professional-suppliers').outerHTML = suppliersView();
    $('#professional-supplier [name=supplier]', root).focus();
  }

  root.addEventListener('submit', (event) => {
    const form = event.target;
    const action = form.dataset.proAction;
    if (!action) return;
    event.preventDefault();
    const data = new FormData(form);
    if (action === 'cost') return showCost(data);
    if (action === 'workflow') {
      const recipes = getRecipes(), id = form.dataset.recipe, index = Number(form.dataset.index);
      if (!Object.hasOwn(recipes, id) || !Number.isInteger(index) || index < 0 || index >= recipes[id].steps.length) return;
      const saved = readLocal(WORKFLOW_KEY), now = Date.now();
      const values = sanitizeWorkflow(Object.hasOwn(saved, id) ? saved[id] : null, recipes[id].steps.length, now);
      const next = updateTask(values[index], { minutes: Number(data.get('minutes')), state: data.get('state') }, now);
      if (!next) return;
      if (!Object.hasOwn(saved, id) && Object.keys(saved).length >= 100) return toast('A munkafolyamat elérte a 100 receptes korlátot.');
      values[index] = next;
      if (persist(WORKFLOW_KEY, { ...saved, [id]: values })) {
        const remaining = remainingTaskMinutes(next, now);
        $('[role=status]', form).textContent = remaining === null ? 'Állapot elmentve.'
          : remaining > 0 ? `Elmentve. Kb. ${remaining} perc van hátra.` : 'Elmentve. A tervezett idő lejárt.';
      }
      return;
    }

    if (action === 'menu') {
      const recipes = getRecipes();
      const ids = data.getAll('recipes').filter((id) => Object.hasOwn(recipes, id));
      const title = String(data.get('title')).trim().slice(0, 100);
      if (!title || !ids.length || ids.length > 50) return toast('Adj címet, és válassz 1–50 ételt.');
      if (event.submitter?.name === 'save') {
        const saved = menus();
        const id = data.get('id') || crypto.randomUUID();
        const next = [{ id, title, recipes: ids }, ...saved.filter((row) => row.id !== id)];
        if (next.length > 100) return toast('Legfeljebb 100 étlap menthető.');
        if (!persist(MENU_KEY, next)) return;
        form.elements.id.value = id;
        $('#professional-saved-menus', root).outerHTML = savedMenuView();
        toast('Étlap elmentve.');
      }
      return showMenu(title, ids);
    }
    const rows = supplies();
    if (action === 'history') {
      $('#professional-history', root).innerHTML = history(rows, data.get('supplier'), data.get('ingredient'));
      return;
    }
    if (action === 'rename') {
      const newName = String(data.get('supplier')).trim().slice(0, 120);
      if (!newName) return;
      if (newName !== data.get('old') && rows.some((row) => row.supplier === newName)) {
        return toast('Ez a beszállítónév már létezik.');
      }
      if (persist(SUPPLIER_KEY, rows.map((row) => row.supplier === data.get('old') ? { ...row, supplier: newName } : row))) {
        refreshSupplierSection();
      }
      return;
    }
    const id = data.get('id') || crypto.randomUUID();
    const [row] = readSupplierPrices([{ id, supplier: data.get('supplier'), ingredient: data.get('ingredient'),
      date: data.get('date'), grams: Number(data.get('grams')), price: Number(data.get('price')),
      basis: data.get('basis'), vat: Number(data.get('vat')) / 100 }], getIngredients(), validExpiry);
    if (!row) return toast('Ellenőrizd a beszállítói áradatokat.');
    const next = [...rows.filter((entry) => entry.id !== id), row];
    if (next.length > 2000) return toast('Az árnapló 2000 tételt tud tárolni.');
    if (persist(SUPPLIER_KEY, next)) refreshSupplierSection();
  });

  root.addEventListener('reset', (event) => {
    if (event.target.id !== 'professional-menu') return;
    $('#professional-menu-result', root).textContent = '';
  });

  root.addEventListener('click', ({ target }) => {
    const button = target.closest('[data-pro-click]');
    if (!button) return;
    const id = button.dataset.id;
    switch (button.dataset.proClick) {
      case 'print-menu': return printOnly('professional-print-menu');
      case 'print-tech': return printOnly('professional-tech-sheet');
      case 'load-menu': {
        const menu = menus().find((row) => row.id === id);
        if (!menu) return;
        const form = $('#professional-menu', root);
        form.elements.id.value = menu.id;
        form.elements.title.value = menu.title;
        for (const option of form.elements.recipes.options) option.selected = menu.recipes.includes(option.value);
        showMenu(menu.title, menu.recipes);
        form.elements.title.focus();
        return;
      }
      case 'delete-menu':
        if (confirm('Törlöd ezt az étlapot?') && persist(MENU_KEY, menus().filter((row) => row.id !== id))) {
          if ($('#professional-menu', root).elements.id.value === id) $('#professional-menu', root).reset();
          $('#professional-saved-menus', root).outerHTML = savedMenuView();
        }
        return;
      case 'export': {
        const url = URL.createObjectURL(new Blob([JSON.stringify({ version: 1, prices: supplies() }, null, 2)], { type: 'application/json' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = `sparhelt-arak-${today()}.json`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
        return;
      }
      case 'cancel-price':
        $('#professional-supplier', root).outerHTML = supplierForm();
        return;
      case 'edit-price':
        $('#professional-supplier', root).outerHTML = supplierForm(supplies().find((row) => row.id === id));
        $('#professional-supplier [name=supplier]', root).focus();
        return;
      case 'delete-price':
        if (confirm('Törlöd ezt a rögzített árat?') && persist(SUPPLIER_KEY, supplies().filter((row) => row.id !== id))) {
          refreshSupplierSection();
        }
        return;
      case 'delete-supplier': {
        const name = button.form.elements.old.value;
        if (confirm('Törlöd a beszállítót és a hozzá tartozó árakat?')
            && persist(SUPPLIER_KEY, supplies().filter((row) => row.supplier !== name))) refreshSupplierSection();
      }
    }
  });

  function getBackup() {
    const saved = readLocal(WORKFLOW_KEY);
    return sanitizeProfessionalBackup({ v: 1, prices: supplies(), menus: menus(), workflow: Array.isArray(saved) ? {} : saved },
      getRecipes(), getIngredients(), Date.now());
  }

  function applyBackup(raw) {
    const backup = sanitizeProfessionalBackup(raw, getRecipes(), getIngredients(), Date.now());
    storeProfessionalBackup(backup);
  }

  return { view, getBackup, applyBackup };
}
