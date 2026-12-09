import { experiences, experienceCourses, validExperienceMenu } from '../core/experiences.js';
import { fmtAmount, costOf } from '../core/nutrition.js';
import { $, esc, toast } from './dom.js';

const key = 'sparhelt.experiences.v1';
const read = () => {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return Array.isArray(data) ? data.slice(0, 40).filter((entry) => typeof entry?.title === 'string' && typeof entry.id === 'string') : [];
  } catch { return []; }
};

export function createExperiences({ root, recipes, getIngredients, ft }) {
  let mode = 'dining', formState;

  function view(selected) {
    mode = Object.hasOwn(experiences, selected) ? selected : 'dining';
    const data = experiences[mode];
    formState = { count: data.counts[0], guests: 4, scale: data.scale || 1, title: data.title, recipes: [] };
    return `<header class="head"><div><p class="eyebrow">Sparhelt · Experience</p><h1>${data.title}</h1><p class="lead">${data.intro}</p></div></header>
      <nav class="acts" aria-label="Menüstúdiók">${Object.entries(experiences).map(([id, entry]) =>
        `<a class="btn${mode === id ? ' btn-primary' : ''}" href="#/menustudio/${id}">${entry.title}</a>`).join('')}</nav>
      <section class="panel" id="experience-form-section">${form()}</section>
      <div id="experience-output" aria-live="polite"></div><section class="panel" id="experience-saves">${saved()}</section>`;
  }

  function form() {
    const data = experiences[mode], options = recipes();
    const available = Object.values(options);
    const chosen = new Set();
    return `<form data-experience-form><div class="grid2"><label class="field"><span>Menü címe</span><input name="title" maxlength="100" value="${esc(formState.title)}" required></label>
      <label class="field"><span>Fogások száma</span><select name="count">${data.counts.map((n) => `<option value="${n}"${n === formState.count ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="field"><span>Vendégek száma</span><input name="guests" type="number" min="1" max="60" value="${formState.guests}" required></label>
      <label class="field"><span>Adag vendégenként</span><select name="scale">${[.25, .5, .75, 1].map((n) => `<option value="${n}"${n === formState.scale ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      ${experienceCourses(mode, formState.count).map(([label, matches], index) => {
        const candidates = available.filter(matches);
        const defaultId = formState.recipes[index] || candidates.find((r) => r.img && !chosen.has(r.id))?.id
          || candidates.find((r) => !chosen.has(r.id))?.id;
        chosen.add(defaultId);
        const shown = [...candidates.slice(0, 70)];
        if (defaultId && !shown.some((r) => r.id === defaultId) && Object.hasOwn(options, defaultId)) shown.push(options[defaultId]);
        return `<label class="field"><span>${label}</span><select name="recipe" required>
          <option value="">Válassz receptet</option>${shown.map((r) => `<option value="${esc(r.id)}"${r.id === defaultId ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}
        </select></label>`;
      }).join('')}</div>
      <div class="acts"><button class="btn" type="submit">Menü előnézete</button>
      <button class="btn btn-primary" type="submit" name="save" value="yes">Menü mentése</button></div>
    </form>`;
  }

  function saved() {
    return `<h2>Mentett menük</h2>${read().filter((entry) => entry.mode === mode).map((entry) =>
      `<p><button class="btn" type="button" data-experience-open="${esc(entry.id)}">${esc(entry.title)}</button>
        <button class="btn btn-quiet" type="button" data-experience-remove="${esc(entry.id)}">Törlés</button></p>`).join('') || '<p>Még nincs mentett menü.</p>'}`;
  }

  function save(entries) {
    try { localStorage.setItem(key, JSON.stringify(entries)); return true; }
    catch { toast('A menü mentése nem sikerült.'); return false; }
  }

  function show(entry) {
    const catalogue = recipes(), ingredients = getIngredients();
    const courses = experienceCourses(mode, entry.recipes.length);
    const totals = new Map(), factor = entry.guests * entry.scale;
    let cost = 0;
    for (const id of entry.recipes) {
      for (const [ingredient, grams] of catalogue[id].items) totals.set(ingredient, (totals.get(ingredient) || 0) + grams * factor);
      cost += costOf(catalogue[id].items, ingredients) * factor;
    }
    $('#experience-output', root).innerHTML = `<section class="panel" id="experience-print"><h2>${esc(entry.title)}</h2>
      <p>${entry.guests} vendég · ${entry.recipes.length} fogás · becsült felhasznált alapanyagár ${ft(cost)}</p>
      <ol class="steps">${entry.recipes.map((id, index) => `<li><strong>${courses[index][0]}</strong> · <a href="#/recept/${encodeURIComponent(id)}">${esc(catalogue[id].name)}</a></li>`).join('')}</ol>
      <details><summary>Összesített hozzávalók</summary><ul>${[...totals].map(([id, grams]) =>
        `<li>${esc(ingredients[id].name)} · ${esc(fmtAmount(grams, ingredients[id]))}</li>`).join('')}</ul></details>
      <button class="btn no-print" id="experience-print-button" type="button">Menü nyomtatása</button></section>`;
  }

  function draft(data) {
    return { title: String(data.get('title')).trim().slice(0, 100), guests: Number(data.get('guests')),
      scale: Number(data.get('scale')), recipes: data.getAll('recipe'), count: Number(data.get('count')) };
  }

  root.addEventListener('change', ({ target }) => {
    if (target.name !== 'count' || !target.form?.hasAttribute('data-experience-form')) return;
    formState = { ...draft(new FormData(target.form)), id: formState.id };
    if (!experiences[mode].counts.includes(formState.count)) formState.count = experiences[mode].counts[0];
    formState.recipes = [];
    $('#experience-form-section', root).innerHTML = form();
    $('[name=count]', root).focus();
  });

  root.addEventListener('submit', (event) => {
    if (!event.target.hasAttribute('data-experience-form')) return;
    event.preventDefault();
    const entry = { ...draft(new FormData(event.target)), mode, id: formState.id || crypto.randomUUID() };
    if (!entry.title || !validExperienceMenu(mode, entry.recipes, entry.guests, entry.scale, recipes())) {
      return toast('Válassz minden fogáshoz külön receptet és érvényes vendégszámot.');
    }
    if (event.submitter?.name === 'save') {
      const current = read().filter((item) => item.id !== entry.id);
      if (current.length >= 40) return toast('Legfeljebb 40 menü menthető.');
      if (!save([entry, ...current])) return;
      formState = entry;
      $('#experience-saves', root).innerHTML = saved();
    }
    show(entry);
  });

  root.addEventListener('click', ({ target }) => {
    const remove = target.closest('[data-experience-remove]');
    const open = target.closest('[data-experience-open]');
    if (remove) {
      if (confirm('Törlöd ezt a menüt?') && save(read().filter((entry) => entry.id !== remove.dataset.experienceRemove))) {
        $('#experience-saves', root).innerHTML = saved();
      }
    } else if (open) {
      const entry = read().find((row) => row.id === open.dataset.experienceOpen);
      if (!entry || !validExperienceMenu(mode, entry.recipes, entry.guests, entry.scale, recipes())) {
        return toast('A mentett menüben van olyan fogás, amely a jelenlegi profillal nem érhető el.');
      }
      formState = { ...entry, count: entry.recipes.length };
      $('#experience-form-section', root).innerHTML = form();
      show(entry);
    } else if (target.closest('#experience-print-button')) {
      document.body.dataset.printSection = 'experience-print';
      try { window.print(); } finally { delete document.body.dataset.printSection; }
    }
  });

  return { view };
}
