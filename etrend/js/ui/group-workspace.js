import { esc, $, toast } from './dom.js';

const storageKey = 'sparhelt.social.group.v1';
const roomId = /^[a-f0-9]{32}$/;
const roomToken = /^[a-f0-9]{64}$/;
const groupChallenges = { world: 'Három ország ízei', pantry: 'Kamrakihívás', veg: 'Zöld hét' };
const additive = new Set(['shopping-add', 'poll-add', 'book-add', 'event-add']);
const text = (value) => typeof value === 'string' ? value : '';
const list = (value) => Array.isArray(value) ? value.filter((row) => row && typeof row === 'object') : [];
const snapshotOK = (value) => value && typeof value.name === 'string' && Number.isSafeInteger(value.revision)
  && typeof value.me?.id === 'string' && ['owner', 'member'].includes(value.me.role);

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (roomId.test(saved?.id) && roomToken.test(saved?.token) && snapshotOK(saved?.snapshot)) {
      return { id: saved.id, token: saved.token, snapshot: saved.snapshot, queue: list(saved.queue).filter((op) => typeof op.type === 'string' && typeof op.opId === 'string'
          && Number.isSafeInteger(op.revision)).slice(0, 100),
        conflict: text(saved.conflict) };
    }
  } catch { /* a sérült helyi másolat eldobható */ }
  return null;
}

function persist(room) {
  try {
    if (room) localStorage.setItem(storageKey, JSON.stringify(room));
    else localStorage.removeItem(storageKey);
    return true;
  } catch {
    return false;
  }
}

function button(label, type, id = '', extra = '') {
  return `<button class="btn btn-quiet" type="button" data-group-click="${type}" data-id="${esc(id)}" ${extra}>${label}</button>`;
}

export function createGroupWorkspace({ root, cloudOrigin, getCatalogue }) {
  let room = load();
  let activeRequest = false;
  let status = '';
  let inviteLink = '';

  function remember(next) {
    room = next;
    if (!persist(next)) status = 'A helyi csoportmentés nem sikerült. A változások ezen az oldalon érhetők el.';
  }

  function name(id) {
    const catalogue = getCatalogue();
    return Object.hasOwn(catalogue, id) ? catalogue[id].name : String(id);
  }

  function recipeName(id) {
    return `<a href="#/recept/${encodeURIComponent(String(id))}">${esc(name(id))}</a>`;
  }

  function recipeField(multiple = false) {
    return `<label class="field"><span>${multiple ? 'Fogások (több választható)' : 'Recept'}</span>
      <select name="recipes"${multiple ? ' multiple size="5"' : ''}>
        ${Object.values(getCatalogue()).map((recipe) => `<option value="${esc(recipe.id)}">${esc(recipe.name)}</option>`).join('')}
      </select></label>`;
  }

  function ownerView(state) {
    if (state.me.role !== 'owner') return '';
    return `<details class="panel"><summary>Tagok és meghívók</summary>
      <ul>${list(state.members).map((member) => `<li>${esc(member.name)}
        ${member.role === 'owner' ? ' · tulajdonos' : button('Hozzáférés visszavonása', 'revoke-member', member.id)}</li>`).join('')}</ul>
      ${button('Egyszer használható meghívó', 'invite')}
      ${inviteLink ? `<label class="field"><span>Meghívólink</span><input id="group-invite-link" readonly value="${esc(inviteLink)}"></label>` : ''}
      <ul>${list(state.invites).map((invite) => `<li>Érvényes: ${new Date(Number(invite.expires)).toLocaleDateString('hu')}
        ${button('Meghívó visszavonása', 'revoke-invite', invite.id)}</li>`).join('')}</ul>
    </details>`;
  }

  function groupBody() {
    const state = room.snapshot;
    return `<h3>${esc(state.name)}</h3><div class="acts">${button('Frissítés', 'refresh')}${button('Helyi hozzáférés elfelejtése', 'forget')}</div>
      <p>${list(state.members).length} csoporttag · ${room.queue.length} elküldésre váró művelet</p>
      ${room.conflict ? `<aside class="alert" role="status">${esc(room.conflict)}<div class="acts">
        ${button('Alkalmazás a friss állapotra', 'retry')}${button('Függő művelet elvetése', 'discard')}</div></aside>` : ''}
      ${ownerView(state)}
      <details class="panel" open><summary>Közös bevásárlólista</summary>
        <form data-group-form="shopping-add"><label class="field"><span>Új tétel</span><input name="name" maxlength="120" required></label>
          <button class="btn" type="submit">Hozzáadás a közös listához</button></form>
        <ul>${list(state.shopping).map((row) => `<li>
          <label class="check"><input type="checkbox" data-group-check="shopping-check" data-id="${esc(row.id)}" ${row.checked ? 'checked' : ''}> ${esc(row.name)}</label>
          ${button('Tétel levétele', 'shopping-remove', row.id)}</li>`).join('')}</ul>
        ${room.queue.some((op) => op.type.startsWith('shopping-')) ? `<p>Függőben: ${room.queue.filter((op) => op.type === 'shopping-add')
          .map((op) => esc(op.name)).join(', ') || 'listaállapot módosítása'}</p>` : ''}
      </details>
      <details class="panel"><summary>Családi szavazás</summary>
        <form data-group-form="poll-add"><label class="field"><span>Szavazás címe</span><input name="name" maxlength="120" required></label>
          ${recipeField(true)}<button class="btn" type="submit">Szavazás indítása</button></form>
        ${list(state.polls).map((poll) => `<article><h4>${esc(poll.name)}</h4><ul>
          ${(Array.isArray(poll.options) ? poll.options : []).map((id, index) => `<li>${recipeName(id)} · <span>${Number(poll.totals?.[index]) || 0} szavazat</span>
            ${button('Szavazok', 'poll-vote', poll.id, `data-recipe="${esc(id)}" aria-pressed="${poll.myVote === id}"`)}</li>`).join('')}
          </ul></article>`).join('')}
      </details>
      <details class="panel"><summary>Megosztott szakácskönyvek</summary>
        <form data-group-form="book-add"><label class="field"><span>Szakácskönyv címe</span><input name="name" maxlength="120" required></label>
          <button class="btn" type="submit">Közös könyv létrehozása</button></form>
        ${list(state.books).map((book) => `<article><h4>${esc(book.name)}</h4><ul>
          ${(Array.isArray(book.recipes) ? book.recipes : []).map((id) => `<li>${recipeName(id)}
            ${button('Recept levétele', 'book-recipe-remove', book.id, `data-recipe="${esc(id)}"`)}</li>`).join('')}</ul>
          <form data-group-form="book-recipe-add" data-id="${esc(book.id)}">${recipeField()}<button class="btn" type="submit">Recept hozzáadása</button></form>
        </article>`).join('')}
      </details>
      <details class="panel"><summary>Közös vacsoraestek</summary>
        <form data-group-form="event-add"><div class="grid2"><label class="field"><span>Esemény címe</span><input name="name" maxlength="120" required></label>
          <label class="field"><span>Időpont</span><input name="when" type="datetime-local" required></label>
          <label class="field"><span>Helyszín</span><input name="where" maxlength="200"></label>${recipeField(true)}</div>
          <button class="btn" type="submit">Vacsoraest mentése a csoportnak</button></form>
        ${list(state.events).map((event) => `<article><h4>${esc(event.name)}</h4><p>${esc(text(event.when).replace('T', ' '))} · ${esc(event.where)}</p>
          <p>${Array.isArray(event.recipes) ? event.recipes.map(recipeName).join(' · ') : ''}</p>
          <label class="check"><input type="checkbox" data-group-check="event-update" data-id="${esc(event.id)}" ${event.done ? 'checked' : ''}> Megtartva</label>
          ${button('Esemény levétele', 'event-remove', event.id)}</article>`).join('')}
      </details>
      <details class="panel"><summary>Közös kihívások</summary>
        ${Object.entries(groupChallenges).map(([id, title]) => {
          const members = Array.isArray(state.challenges?.[id]) ? state.challenges[id] : [];
          return `<label class="check"><input type="checkbox" data-group-check="challenge" data-id="${id}" ${members.includes(state.me.id) ? 'checked' : ''}>
            ${title} · ${members.length} teljesítés</label>`;
        }).join('')}
      </details>`;
  }

  function body() {
    if (!cloudOrigin()) return '<p>Az éles csoportszerver bekötésre vár.</p>';
    const query = new URLSearchParams(location.hash.split('?')[1] || '');
    const id = query.get('group'), invite = query.get('invite');
    if (room) return groupBody();
    if (roomId.test(id || '') && roomToken.test(invite || '')) {
      return `<form data-group-form="join"><label class="field"><span>Megjelenő név</span><input name="name" maxlength="60" required></label>
        <button class="btn btn-primary" type="submit">Csatlakozás a meghívóval</button></form>`;
    }
    return `<form data-group-form="create"><div class="grid2">
      <label class="field"><span>Csoport neve</span><input name="group" maxlength="100" required></label>
      <label class="field"><span>Megjelenő név</span><input name="name" maxlength="60" required></label>
      <label class="field"><span>Étrend szerver-hozzáférés</span><input name="access" type="password" maxlength="160" autocomplete="off" required></label>
    </div><button class="btn btn-primary" type="submit">Privát csoport létrehozása</button></form>`;
  }

  function view() {
    queueMicrotask(() => { if (room) void synchronize(); });
    return `<section class="panel" id="group-workspace"><h2>Privát csoport</h2>
      <p>A csoportnak itt rögzített adatok a tagok számára elérhetők. A személyes napló és képek a készülékeden maradnak.</p>
      <p id="group-status" role="status">${esc(status)}</p><div id="group-body">${body()}</div></section>`;
  }

  function display(force = false) {
    const node = $('#group-body', root);
    const message = $('#group-status', root);
    if (!node || !message) return;
    if (message.textContent !== status) message.textContent = status;
    const editing = document.activeElement?.matches('input:not([type=checkbox]), select, textarea');
    if (!force && editing && node.contains(document.activeElement)) return;
    const details = [...node.querySelectorAll('details')].map((element) => element.open);
    node.innerHTML = body();
    node.querySelectorAll('details').forEach((detail, index) => { if (index < details.length) detail.open = details[index]; });
  }

  async function send(path, token, data) {
    const response = await fetch(cloudOrigin() + '/v1/groups' + path, {
      method: data ? 'POST' : 'GET', cache: 'no-store', credentials: 'omit', redirect: 'error',
      signal: AbortSignal.timeout(12_000),
      headers: { Authorization: 'Bearer ' + token, ...(data ? { 'Content-Type': 'application/json' } : {}) },
      ...(data ? { body: JSON.stringify(data) } : {}),
    });
    const result = await response.json();
    if (response.ok) return result;
    throw Object.assign(new Error(text(result.error) || 'A csoportkérés sikertelen.'), { status: response.status, snapshot: result.snapshot });
  }

  function updateSnapshot(snapshot, queue = room.queue, conflict = room.conflict) {
    if (!snapshotOK(snapshot)) throw new Error('A csoport nem küldött értelmezhető állapotot.');
    remember({ ...room, snapshot, queue, conflict });
  }

  async function synchronize(pull = true, force = false) {
    if (!room || !cloudOrigin() || !$('#group-body', root) || activeRequest) return;
    if (!navigator.onLine) { status = 'Offline. A helyi műveletek elküldésre várnak.'; display(force); return; }
    activeRequest = true;
    const connection = { id: room.id, token: room.token };
    const current = () => room?.token === connection.token;
    let changed = false;
    try {
      if (pull && (!room.queue.length || room.conflict)) {
        const snapshot = await send('/' + connection.id, connection.token);
        if (!current()) return;
        if (snapshot.revision !== room.snapshot.revision) {
          updateSnapshot(snapshot);
          changed = true;
        }
      }
      while (current() && room.queue.length && !room.conflict) {
        const operation = room.queue[0];
        try {
          const { snapshot } = await send('/' + connection.id + '/action', connection.token, operation);
          if (!current()) return;
          const rest = room.queue.slice(1).map((item) => item.revision === operation.revision
            ? { ...item, revision: snapshot.revision } : item);
          updateSnapshot(snapshot, rest, '');
          changed = true;
        } catch (error) {
          if (!current()) return;
          if (error.status === 409 && snapshotOK(error.snapshot) && additive.has(operation.type)
              && operation.revision !== error.snapshot.revision) {
            updateSnapshot(error.snapshot, [{ ...operation, revision: error.snapshot.revision }, ...room.queue.slice(1)], '');
            changed = true;
            setTimeout(() => void synchronize(false), 350);
            return;
          }
          if (error.status === 409 && snapshotOK(error.snapshot)) {
            updateSnapshot(error.snapshot, room.queue, error.message);
            changed = true;
            break;
          }
          if (error.status === 400) {
            updateSnapshot(room.snapshot, room.queue, error.message);
            changed = true;
            break;
          }
          throw error;
        }
      }
      status = room.conflict ? 'A függő művelethez döntés szükséges.' : 'A csoport állapota naprakész.';
    } catch (error) {
      if (!current()) return;
      if (error.status === 403 || error.status === 401) {
        remember(null);
        changed = true;
        status = error.message;
      } else {
        status = error.status ? error.message : 'A kapcsolat megszakadt. Az el nem küldött műveletek a készüléken megmaradnak.';
      }
    } finally {
      activeRequest = false;
      if (changed || force) display(true);
      else {
        const output = $('#group-status', root);
        if (output && output.textContent !== status) output.textContent = status;
      }
    }
  }

  function enqueue(type, fields) {
    if (!room || room.queue.length >= 100) return toast('A várólista megtelt vagy a csoport nem érhető el.');
    const operation = { ...fields, type, opId: crypto.randomUUID(), revision: room.snapshot.revision };
    const next = { ...room, queue: [...room.queue, operation] };
    if (!persist(next)) return toast('A művelet helyi mentése nem sikerült.');
    room = next;
    status = 'Művelet a várólistán.';
    display(true);
    void synchronize(false);
  }

  root.addEventListener('submit', async (event) => {
    const form = event.target;
    const type = form.dataset.groupForm;
    if (!type) return;
    event.preventDefault();
    const data = new FormData(form);
    const name = text(data.get('name')).trim();
    if (type === 'join' || type === 'create') {
      if (activeRequest) return;
      activeRequest = true;
      status = 'Csoportkapcsolat létrehozása…';
      const output = $('#group-status', root);
      if (output) output.textContent = status;
      try {
        const query = new URLSearchParams(location.hash.split('?')[1] || '');
        const joining = type === 'join';
        const id = query.get('group');
        const result = await send(joining ? '/' + id + '/join' : '', joining ? query.get('invite') : data.get('access'), { name, group: data.get('group') });
        if (!snapshotOK(result.snapshot) || !roomToken.test(result.token) || !roomId.test(joining ? id : result.id)) {
          throw new Error('A szerver nem adott érvényes hozzáférést.');
        }
        remember({ id: joining ? id : result.id, token: result.token, snapshot: result.snapshot, queue: [], conflict: '' });
        const link = new URL(location.href);
        link.hash = '/social';
        history.replaceState(null, '', link);
        status = 'Kapcsolódva.';
      } catch (error) { status = error.message; }
      finally { activeRequest = false; display(true); }
      return;
    }
    const recipes = data.getAll('recipes');
    if (type === 'poll-add' && (recipes.length < 2 || recipes.length > 10)) return toast('Válassz 2–10 fogást.');
    if (type === 'event-add' && recipes.length > 12) return toast('Legfeljebb 12 fogást válassz.');
    enqueue(type, { name, id: form.dataset.id || crypto.randomUUID(), options: recipes,
      recipe: recipes[0], recipes, when: data.get('when'), where: data.get('where') });
  });

  root.addEventListener('change', ({ target }) => {
    const type = target.dataset.groupCheck;
    if (type) enqueue(type, { id: target.dataset.id, checked: target.checked, done: target.checked });
  });

  root.addEventListener('click', async ({ target }) => {
    const control = target.closest('[data-group-click]');
    if (!control || !room) return;
    const type = control.dataset.groupClick, id = control.dataset.id;
    if (type === 'refresh') return synchronize(true, true);
    if (type === 'forget') {
      if (activeRequest || !confirm('A csoport hozzáférése és a függő műveletek ezen az eszközön eltűnnek. Folytatod?')) return;
      remember(null);
      inviteLink = '';
      status = '';
      return display(true);
    }
    if (type === 'discard' || type === 'retry') {
      const first = room.queue[0];
      if (!first) return;
      const rest = room.queue.slice(1).map((op) => ({ ...op, revision: room.snapshot.revision }));
      updateSnapshot(room.snapshot, type === 'discard' ? rest : [{ ...first, revision: room.snapshot.revision }, ...rest], '');
      display(true);
      return synchronize(false);
    }
    if (type === 'invite' || type.startsWith('revoke-')) {
      if (activeRequest || (type.startsWith('revoke-') && !confirm('Visszavonod a csoporthozzáférést?'))) return;
      activeRequest = true;
      try {
        const result = await send('/' + room.id + '/action', room.token, { type, id });
        updateSnapshot(result.snapshot);
        if (result.invite) {
          const link = new URL(location.href);
          link.hash = '/social?' + new URLSearchParams({ group: room.id, invite: result.invite });
          inviteLink = link.href;
          status = 'A meghívó egyszer használható és hét napig érvényes.';
        } else {
          inviteLink = '';
          status = 'A hozzáférést visszavontad.';
        }
      } catch (error) { status = error.message; }
      finally { activeRequest = false; display(true); }
      return;
    }
    enqueue(type, { id, recipe: control.dataset.recipe });
  });

  addEventListener('online', () => void synchronize());
  addEventListener('offline', () => {
    if (!room) return;
    status = 'Offline. A helyi műveletek elküldésre várnak.';
    const message = $('#group-status', root);
    if (message) message.textContent = status;
  });
  setInterval(() => { if (!document.hidden) void synchronize(); }, 20_000);
  return { view };
}
