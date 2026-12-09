import { backendOrigin, decryptHousehold, encryptHousehold, householdKeys, newHouseholdCode, professionalKeys } from '../core/cloud.js';
import { $, esc } from './dom.js';

const householdFields = ['people', 'plan', 'pantry', 'pantryDetails', 'checked', 'custom'];
let origin;
let revision = null;
let keys;
let session = 0;
const professionalRevisions = new Map();
const notice = (form, message) => { if (form.isConnected) $('[role=status]', form).textContent = message; };
const source = (string) => {
  try {
    const url = new URL(string);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
};

export function configureCloud(value) { origin = backendOrigin(value); }
export function configuredCloudOrigin() { return origin; }

const access = () => '<label class="field"><span>Étrend szerver-hozzáférés</span><input name="access" type="password" maxlength="160" required autocomplete="off"></label>';
const disabledReason = () => origin ? '' : '<p class="muted" role="status">Az éles Étrend-szerver még nincs bekötve.</p>';
const submit = (label) => `<button class="btn btn-primary"${origin ? '' : ' disabled'}>${label}</button><p class="muted" role="status"></p>`;

export function intelligenceCloudForm(kind, fields = '') {
  const title = kind === 'report' ? 'Heti AI-javaslatok' : 'AI receptáttekintés';
  const notice = kind === 'report'
    ? 'A kérés csak a tervezés számszerű összesítését küldi el.'
    : 'Az általad kiválasztott recept neve, hozzávalói és lépései az AI-szolgáltatóhoz kerülnek.';
  return `<details class="panel"><summary>${title}</summary><p>${notice}</p>${disabledReason()}
    <form data-cloud="${kind}">${fields}${access()}${submit('AI-elemzés kérése')}</form>
    <div id="cloud-${kind}-result" aria-live="polite"></div></details>`;
}

export function professionalCloudForm() {
  const button = (label, action) => `<button class="btn" type="submit" name="action" value="${action}"${origin ? '' : ' disabled'}>${label}</button>`;
  return `<section class="panel"><h2>Titkosított Professional mentés</h2>
    <p>A saját kóddal védett mentés az árnaplót, az étlapokat és a konyhai feladatállapotokat tartalmazza.</p>${disabledReason()}
    <form data-cloud="professional-sync"><label class="field"><span>Professional mentési kód</span>
      <input name="code" type="password" maxlength="43" required autocomplete="off"></label>
      <div class="acts"><button class="btn" type="button" data-new-cloud-code>Új Professional kód</button>
        ${button('Professional mentés beolvasása', 'pull')}${button('Professional mentés küldése', 'push')}</div>
      <p class="muted" role="status"></p></form></section>`;
}

export function viewCloudStudio() {
  return `<header class="head"><h1>Szerveres stúdió</h1></header>
    ${disabledReason()}
    <section class="panel"><h2>AI-séf</h2><form data-cloud="chef">
      <label class="field"><span>Milyen ételt szeretnél készíteni?</span><textarea name="question" maxlength="2000" rows="4" required placeholder="Add meg a rendelkezésre álló alapanyagokat és az esetleges kizárásokat."></textarea></label>
      ${access()}${submit('Receptötlet kérése')}</form><div id="cloud-chef-result"></div></section>
    <section class="panel"><h2>AI Food Scanner</h2><p>A kép az Étrend szerveréhez és az AI-szolgáltatóhoz kerül. A becsült energiatartományt ellenőrizd az adag lemérésével.</p>
      <form data-cloud="scan"><label class="field"><span>Ételfotó</span><input name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/avif" required></label>
      ${access()}${submit('Becslés kérése')}</form><div id="cloud-scan-result"></div></section>
    <section class="panel"><h2>Étlapfotó-elemzés</h2><p>A kép az AI-szolgáltatóhoz kerül. Olvasható fogásneveket kapsz és jelzést a bizonytalan részekről.</p>
      <form data-cloud="menu"><label class="field"><span>Étlapfotó</span><input name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/avif" required></label>
      ${access()}${submit('Étlap beolvasása')}</form><div id="cloud-menu-result" aria-live="polite"></div></section>
    <section class="panel" id="cloud-fridge"><h2>Hűtőfotó és alapanyag-felismerés</h2>
      <p>A kiválasztott fotó az AI-szolgáltatóhoz kerül. A felismert tételek egyenként jóváhagyhatók a kamrához.</p>
      <form data-cloud="fridge"><label class="field"><span>Hűtőfotó</span><input name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/avif" required></label>
      ${access()}${submit('Alapanyagok felismerése')}</form><div id="cloud-fridge-result" aria-live="polite"></div></section>
    <section class="panel" id="cloud-barcode"><h2>Vonalkódos termékkeresés</h2>
      <p>A találat forrása az Open Food Facts közösségi termékadatbázisa.</p>
      <form data-cloud="barcode"><label class="field"><span>Vonalkód</span><input name="barcode" inputmode="numeric" pattern="[0-9 ]{8,20}" maxlength="20" required></label>
      ${globalThis.BarcodeDetector ? '<label class="field"><span>Vonalkód beolvasása képből</span><input name="barcodePhoto" type="file" accept="image/*"></label>' : ''}
      ${access()}${submit('Termék keresése')}</form><div id="cloud-barcode-result" aria-live="polite"></div></section>
    <section class="panel"><h2>Külső recept importálása</h2><p>A szerver a konfigurált webhelyek strukturált receptadatait olvassa. Mentés előtt párosítsd a hozzávalókat az Étrend alapanyagaival.</p>
      <form data-cloud="import"><label class="field"><span>Receptlink (HTTPS)</span><input name="url" type="url" maxlength="2000" required></label>
      ${access()}${submit('Recept beolvasása')}</form><div id="cloud-import-result"></div></section>
    <section class="panel"><h2>Felhőszinkron és közös háztartás</h2><p>A heti terv, a háztartási adagok, a kamra és a saját receptek titkosított másolata osztható meg. A napló, az egészségi profil és a fotók ezen az eszközön maradnak.</p>
      <form data-cloud="sync"><label class="field"><span>Háztartási kód</span><input name="code" type="password" maxlength="43" required autocomplete="off"></label>
      <div class="acts"><button class="btn" type="button" id="cloud-code">Új háztartási kód</button><button class="btn" name="action" value="pull"${origin ? '' : ' disabled'}>Felhőmentés beolvasása</button><button class="btn btn-primary" name="action" value="push"${origin ? '' : ' disabled'}>Küldés a felhőbe</button></div>
      <p class="muted" role="status"></p></form></section>`;
}

async function request(path, { method = 'POST', token, data } = {}) {
  const response = await fetch(origin + '/v1/' + path, {
    method, redirect: 'error', cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(35_000),
    headers: { Authorization: `Bearer ${token}`, ...(data ? { 'Content-Type': 'application/json' } : {}) },
    ...(data ? { body: JSON.stringify(data) } : {}),
  });
  const result = await response.json();
  if (!response.ok) {
    throw Object.assign(new Error(typeof result.error === 'string' ? result.error : 'A kérés sikertelen.'), { status: response.status });
  }
  return result;
}

async function scanPhoto(file, maxSize = 960) {
  if (!/^image\/(?:jpeg|png|webp|avif)$/.test(file?.type || '') || file.size > 15 * 1024 * 1024) throw new Error('Legfeljebb 15 MB-os képet válassz.');
  const image = await createImageBitmap(file);
  try {
    const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const surface = canvas.getContext('2d', { alpha: false });
    surface.fillStyle = '#fff';
    surface.fillRect(0, 0, canvas.width, canvas.height);
    surface.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.8, 0.67, 0.54, 0.42]) {
      const encoded = canvas.toDataURL('image/jpeg', quality);
      if (encoded.length <= 780_000) return encoded;
    }
    throw new Error('Az ételfotó tömörítve is túl nagy. Válassz kisebb képet.');
  } finally { image.close(); }
}

function showImport(target, recipe, ingredients) {
  const options = ingredients.map(({ id, name }) => `<option value="${esc(id)}">${esc(name)}</option>`).join('');
  const link = source(recipe.source);
  target.innerHTML = `<form data-cloud="save-import"><h3>${esc(recipe.name)}</h3>
    ${link ? `<p><a href="${esc(link)}" target="_blank" rel="noopener noreferrer">Recept forrása</a></p>` : ''}
    <p>A forrás adagja: ${esc(recipe.yield || 'ismeretlen')}. Egy adagra jutó grammot írj. Az üresen hagyott összetevő kimarad a számított tápértékből.</p>
    <label class="field"><span>Név</span><input name="name" maxlength="60" value="${esc(recipe.name.slice(0, 60))}" required></label>
    <label class="field"><span>Étkezés</span><select name="meal"><option value="ebed">Ebéd</option><option value="vacsora">Vacsora</option><option value="reggeli">Reggeli</option><option value="snack">Snack</option></select></label>
    <div class="cloud-import-items">${recipe.ingredients.map((row) => `<fieldset><legend>${esc(row)}</legend><label class="field"><span>Alapanyag</span><select name="ingredient"><option value="">Nem párosítom</option>${options}</select></label><label class="field"><span>Gramm/adag</span><input type="number" name="grams" min="1" max="5000" step="any"></label></fieldset>`).join('')}</div>
    <label class="field"><span>Elkészítés (lépésenként egy sor)</span><textarea name="steps" rows="6" required>${esc(recipe.steps.join('\n'))}</textarea></label>
    <button class="btn btn-primary">Importált saját recept mentése</button><p class="muted" role="status"></p></form>`;
  const form = $('form', target);
  form.dataset.source = link;
  form.dataset.minutes = recipe.minutes;
}

export function forgetCloudHousehold() { keys = null; revision = null; session++; }

export function initCloudStudio({ getState, applyHousehold, getIngredients, saveRecipe, getAIRecipe, getAIReport, addPantry, getProfessionalBackup, applyProfessionalBackup }) {
  document.addEventListener('click', (event) => {
    const button = event.target.closest('#cloud-code,[data-new-cloud-code]');
    if (!button) return;
    if (!globalThis.crypto?.subtle) return notice(button.form, 'A titkosításhoz HTTPS szükséges.');
    const professional = button.form.dataset.cloud === 'professional-sync';
    if (button.form.elements.code.value && !confirm('Új kódhoz külön mentési hely tartozik. Folytatod?')) return;
    if (!professional) forgetCloudHousehold();
    const field = button.form.elements.code;
    field.type = 'text';
    field.value = newHouseholdCode();
    field.focus();
    field.select();
    notice(button.form, professional ? 'Őrizd meg a kódot a Professional mentés visszatöltéséhez.' : 'Őrizd meg a kódot. Ezzel nyitható meg a közös háztartás.');
  });
  document.addEventListener('change', async ({ target }) => {
    if (target.name !== 'barcodePhoto' || target.form?.dataset.cloud !== 'barcode' || !globalThis.BarcodeDetector) return;
    const form = target.form, file = target.files[0];
    if (!file) return;
    try {
      if (file.size > 15 * 1024 * 1024) throw new Error();
      const image = await createImageBitmap(file);
      try {
        const [code] = await new globalThis.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a'] }).detect(image);
        if (!code || !/^\d+$/.test(code.rawValue)) throw new Error();
        form.elements.barcode.value = code.rawValue;
        notice(form, 'Vonalkód beolvasva.');
      } finally { image.close(); }
    } catch { notice(form, 'A képből nem olvasható ki vonalkód. Írd be a számjegyeket.'); }
  });
  document.addEventListener('input', ({ target }) => {
    if (target.name === 'code' && target.form?.dataset.cloud === 'sync') forgetCloudHousehold();
  });
  const busy = new WeakSet();
  document.addEventListener('submit', async (event) => {
    const form = event.target, kind = form.dataset.cloud;
    if (!kind) return;
    event.preventDefault();
    const fields = new FormData(form);
    const button = event.submitter;
    if (busy.has(form) || button?.disabled) return;
    busy.add(form);
    const controls = [...form.querySelectorAll('button:not([disabled])')];
    for (const control of controls) control.disabled = true;
    try {
      if (kind === 'save-fridge') {
        const ids = [...new Set(fields.getAll('ingredient').filter(Boolean))];
        if (!ids.length) throw new Error('Válassz legalább egy megfelelő alapanyagot.');
        addPantry(ids);
        return notice(form, 'A megjelölt alapanyagok bekerültek a kamrába. A mennyiségeket ott tudod felvenni.');
      }
      if (kind === 'save-import') {
        const ids = fields.getAll('ingredient'), grams = fields.getAll('grams');
        const items = ids.flatMap((id, i) => id && Number(grams[i]) >= 1 ? [[id, Number(grams[i])]] : []);
        if (!items.length || ids.some((id, i) => Boolean(id) !== (Number(grams[i]) >= 1))) throw new Error('Adj meg alapanyagot és grammsúlyt minden párosított sorhoz.');
        if (items.length < ids.length && !confirm('A párosítatlan sorok kimaradnak a tápértékből. Mentjük így?')) return;
        return saveRecipe({
          name: fields.get('name'), meals: [fields.get('meal')], items,
          steps: fields.get('steps').split(/\r?\n/).map((line) => line.trim()).filter(Boolean),
          source: form.dataset.source, time: Number(form.dataset.minutes),
        });
      }
      if (!origin) throw new Error('Az éles Étrend-szerver még nincs bekötve.');
      notice(form, 'Kérés folyamatban…');
      if (kind === 'professional-sync') {
        const input = form.elements.code;
        const code = String(fields.get('code')).trim();
        const { token, key } = await professionalKeys(code);
        const current = () => form.isConnected && input.value.trim() === code;
        if (!current()) return;
        try {
          if (button?.value === 'pull' || !professionalRevisions.has(token)) {
            const saved = await request('sync', { method: 'GET', token });
            if (!current()) return;
            if (saved.revision && button?.value !== 'pull') throw new Error('Küldés előtt olvasd be a Professional mentést.');
            if (saved.revision) {
              const backup = await decryptHousehold(saved.ciphertext, key);
              if (!current()) return;
              if (!confirm('A felhőmentés lecseréli az ezen az eszközön tárolt Professional adatokat. Folytatod?')) return notice(form, 'A helyi adatok változatlanok.');
              applyProfessionalBackup(backup);
            }
            professionalRevisions.set(token, saved.revision);
            if (button?.value === 'pull') return notice(form, saved.revision ? 'Professional mentés visszatöltve.' : 'Még nincs Professional mentés ehhez a kódhoz.');
          }
          const ciphertext = await encryptHousehold(getProfessionalBackup(), key);
          if (!current()) return;
          if (ciphertext.length > 540_000) throw new Error('A Professional mentés túl nagy a felhőbe küldéshez.');
          const saved = await request('sync', { method: 'PUT', token, data: { ciphertext, revision: professionalRevisions.get(token) } });
          professionalRevisions.set(token, saved.revision);
          return notice(form, 'A Professional mentés titkosítva felkerült.');
        } catch (error) {
          if (error.status === 409) professionalRevisions.delete(token);
          throw error;
        }
      }
      if (kind === 'sync') {
        const version = session;
        const connection = keys || await householdKeys(fields.get('code').trim());
        if (!form.isConnected || version !== session) return;
        keys = connection;
        if (button?.value === 'pull') {
          const saved = await request('sync', { method: 'GET', token: connection.token });
          const snapshot = saved.revision ? await decryptHousehold(saved.ciphertext, connection.key) : null;
          if (!form.isConnected || version !== session) return;
          if (snapshot && confirm('A felhőmentés lecseréli ezen az eszközön a háztartás adatait és a heti tervet. Visszatöltöd?')) {
            applyHousehold(snapshot);
            revision = saved.revision;
            return;
          }
          if (!snapshot) revision = 0;
          return notice(form, snapshot ? 'A meglévő mentés változatlan.' : 'Még nincs felhőmentés ehhez a kódhoz.');
        }
        if (revision === null) {
          const saved = await request('sync', { method: 'GET', token: connection.token });
          if (!form.isConnected || version !== session) return;
          if (saved.revision) throw new Error('Olvasd be a közös mentést a küldés előtt.');
          revision = 0;
        }
        const state = getState();
        const snapshot = Object.fromEntries(householdFields.map((field) => [field, state[field]]));
        const ciphertext = await encryptHousehold(snapshot, connection.key);
        if (!form.isConnected || version !== session) return;
        const saved = await request('sync', { method: 'PUT', token: connection.token, data: { ciphertext, revision } });
        if (version === session) revision = saved.revision;
        return notice(form, 'A titkosított mentés felkerült.');
      }
      const token = fields.get('access').trim();
      let data;
      switch (kind) {
        case 'scan': case 'menu': case 'fridge':
          data = { image: await scanPhoto(fields.get('photo'), kind === 'scan' ? 960 : 1700) };
          break;
        case 'chef': data = { question: fields.get('question') }; break;
        case 'quality': data = getAIRecipe(fields.get('recipe')); break;
        case 'report': data = getAIReport(); break;
        case 'barcode': data = { barcode: fields.get('barcode') }; break;
        case 'import': data = { url: fields.get('url') }; break;
      }
      if (!data) throw new Error('Az elemzéshez adj meg egy receptet vagy töltsd ki a heti tervet.');
      if (!form.isConnected) return;
      const result = await request(kind, { token, data });
      if (!form.isConnected) return;
      const target = document.getElementById(`cloud-${kind}-result`);
      const lines = (values) => values.map((value) => `<li>${esc(value)}</li>`).join('');
      if (kind === 'import') showImport(target, result, getIngredients());
      if (kind === 'chef') target.innerHTML = `<h3>${esc(result.title)}</h3><ul>${lines(result.ingredients)}</ul><ol>${lines(result.steps)}</ol><p>${esc(result.note)}</p>`;
      if (kind === 'scan') target.innerHTML = `<h3>${esc(result.dish)}</h3><p>${result.maxKcal ? `Becsült érték: ${esc(String(result.minKcal))}–${esc(String(result.maxKcal))} kcal.` : 'A kép alapján nincs értékelhető becslés.'}</p><ul>${lines(result.ingredients)}</ul><p>${esc(result.uncertainty)}</p>`;
      if (kind === 'fridge') {
        const ingredients = getIngredients();
        const norm = (value) => value.toLocaleLowerCase('hu').normalize('NFD').replace(/\p{M}/gu, '').trim();
        target.innerHTML = `<p>${esc(result.uncertainty)}</p>${result.ingredients.length ?
          `<form data-cloud="save-fridge"><div class="grid2">${result.ingredients.map((guess) => `<label class="field">
            <span>${esc(guess)}</span><select name="ingredient"><option value="">Kimarad</option>${ingredients.map((item) =>
              `<option value="${esc(item.id)}"${norm(item.name) === norm(guess) ? ' selected' : ''}>${esc(item.name)}</option>`).join('')}</select>
          </label>`).join('')}</div><button class="btn" type="submit">Jóváhagyott tételek a kamrába</button>
          <p role="status"></p><a href="#/kamra">Kamra megnyitása</a></form>` : '<p>A képen nincs egyértelműen felismerhető alapanyag.</p>'}`;
      }
      if (kind === 'barcode') {
        const url = source(result.source);
        target.innerHTML = `<h3>${esc(result.name)}</h3><p>${esc([result.brands, result.quantity].filter(Boolean).join(' · '))}</p>
          ${url ? `<p><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">Open Food Facts adatlap</a></p>` : ''}`;
      }
      if (kind === 'menu') target.innerHTML = `<h3>Étlap · felismert fogások</h3><ul>${lines(result.dishes)}</ul><p>${esc(result.uncertainty)}</p>`;
      if (kind === 'quality' || kind === 'report') target.innerHTML = `<h3>AI-elemzés</h3><p>${esc(result.summary)}</p><ul>${lines(result.actions)}</ul>`;
      notice(form, '');
    } catch (error) {
      if (kind === 'sync' && error.status === 409) revision = null;
      notice(form, error instanceof Error ? error.message : 'A kérés sikertelen.');
    } finally {
      busy.delete(form);
      for (const control of controls) control.disabled = false;
    }
  });
}
