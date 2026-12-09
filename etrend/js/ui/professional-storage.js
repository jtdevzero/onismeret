import { sanitizeWorkflow } from '../core/kitchen-workflow.js';
import { readSupplierPrices } from '../core/professional.js';
import { validExpiry } from './store.js';

export const SUPPLIER_KEY = 'sparhelt.professional.prices.v1';
export const MENU_KEY = 'sparhelt.professional.menus.v1';
export const WORKFLOW_KEY = 'sparhelt.professional.workflow.v1';
const storageKey = 'sparhelt.professional.state.v2';

function fromStorage(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}

export function readProfessionalValue(key) {
  const values = fromStorage(storageKey);
  return values && Object.hasOwn(values, key) ? values[key] : fromStorage(key) ?? [];
}

export function storeProfessionalValue(key, value) {
  localStorage.setItem(storageKey, JSON.stringify({ ...fromStorage(storageKey), [key]: value }));
}

export function sanitizeProfessionalBackup(raw, recipes, ingredients, now) {
  if (raw?.v !== 1 || !Array.isArray(raw.prices) || !Array.isArray(raw.menus)
      || !raw.workflow || typeof raw.workflow !== 'object' || Array.isArray(raw.workflow)) {
    throw new Error('Ez a mentés nem olvasható Professional adatként.');
  }
  const prices = readSupplierPrices(raw.prices, ingredients, validExpiry);
  const menus = raw.menus.slice(0, 100).flatMap((menu) => {
    if (typeof menu?.title !== 'string' || typeof menu.id !== 'string' || !Array.isArray(menu.recipes)) return [];
    const ids = [...new Set(menu.recipes)].filter((id) => typeof id === 'string' && /^[a-z0-9-]{1,100}$/.test(id)).slice(0, 50);
    const title = menu.title.trim().slice(0, 100);
    return ids.length && title ? [{ title, id: menu.id.slice(0, 80), recipes: ids }] : [];
  });
  const workflow = Object.fromEntries(Object.entries(raw.workflow).filter(([id]) => Object.hasOwn(recipes, id))
    .slice(0, 100).map(([id, steps]) => [id, sanitizeWorkflow(steps, recipes[id].steps.length, now)]));
  return { v: 1, prices, menus, workflow };
}

export function storeProfessionalBackup(backup) {
  const { prices, menus, workflow } = backup;
  localStorage.setItem(storageKey, JSON.stringify({ [SUPPLIER_KEY]: prices, [MENU_KEY]: menus, [WORKFLOW_KEY]: workflow }));
}
