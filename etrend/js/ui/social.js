import { inviteHref, inviteText, parseInvitation, sanitizeInvitation } from '../core/social-events.js';
import { $, esc, toast } from './dom.js';

const eventsKey = 'sparhelt.social.events';
const challengesKey = 'sparhelt.social.challenges';
const challenges = [
  ['world', 'Három ország ízei', 'Főzz három különböző ország konyhájából.'],
  ['pantry', 'Kamrakihívás', 'Készíts három ételt meglévő alapanyagokból.'],
  ['veg', 'Zöld hét', 'Készíts öt növényi fogást.'],
];

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    toast('A helyi mentés nem sikerült.');
    return false;
  }
}

function events() {
  const stored = read(eventsKey);
  if (!Array.isArray(stored)) return [];
  return stored.slice(-100).flatMap((raw) => {
    const event = sanitizeInvitation(raw);
    return event && typeof raw.id === 'string' && /^[a-z0-9-]{1,48}$/.test(raw.id)
      ? [{ ...event, id: raw.id, done: raw.done === true }] : [];
  });
}

function inviteCard(invite) {
  return `<article id="social-menu-card" class="guest-card"><p class="eyebrow">Vendégmeghívó</p>
    <h2>${esc(invite.title)}</h2><p><time datetime="${invite.when}">${invite.when.replace('T', ' ')}</time></p>
    ${invite.where ? `<p>${esc(invite.where)}</p>` : ''}${invite.note ? `<p class="social-invite-note">${esc(invite.note)}</p>` : ''}
    ${invite.names.length ? `<h3>Menü</h3><ol>${invite.names.map((name) => `<li>${esc(name)}</li>`).join('')}</ol>` : ''}
  </article>`;
}

function challengeState() {
  const raw = read(challengesKey);
  return Object.fromEntries(challenges.map(([id]) => [id, raw?.[id] === true]));
}

function eventsView() {
  return `<section class="panel" id="social-events"><h2>Saját vacsoraestek</h2>
    ${events().map((entry) => `<article class="card"><h3>${esc(entry.title)}</h3>
      <p>${entry.when.replace('T', ' ')}${entry.where ? ' · ' + esc(entry.where) : ''} · ${entry.done ? 'Megtartva' : 'Tervezett'}</p>
      <div class="acts">
        <button type="button" class="btn" data-social-event="${entry.id}" data-social-command="open">Meghívó megnyitása</button>
        <button type="button" class="btn" data-social-event="${entry.id}" data-social-command="toggle">${entry.done ? 'Újranyitás' : 'Megtartva'}</button>
        <button type="button" class="btn btn-quiet" data-social-event="${entry.id}" data-social-command="delete">Törlés</button>
      </div></article>`).join('') || '<p>Még nincs mentett esemény.</p>'}
    </section>`;
}

export function createSocial({ root, groups, getRecipes, getCatalogue }) {
  const options = (recipes) => Object.values(recipes).map((r) => `<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('');
  function view() {
    const state = challengeState();
    return `<header class="head"><div><p class="eyebrow">Sparhelt · Social</p><h1>Főzzünk együtt</h1></div></header>
      ${groups.view()}
      <section class="panel"><h2>Vendégmeghívó és digitális menükártya</h2>
        <form id="social-invite" data-social-form="invite"><div class="grid2">
          <label class="field"><span>Esemény</span><input name="title" required maxlength="100"></label>
          <label class="field"><span>Időpont</span><input name="when" type="datetime-local" required></label>
          <label class="field"><span>Helyszín</span><input name="where" maxlength="200"></label>
          <label class="field"><span>Menü</span><select name="recipes" multiple size="8">${options(getRecipes())}</select></label>
        </div><label class="field"><span>Üzenet</span><textarea name="note" maxlength="1000"></textarea></label>
        <button class="btn btn-primary" type="submit">Meghívó készítése</button></form>
        <div id="social-invite-result" aria-live="polite"></div></section>
      ${eventsView()}<section class="panel" id="social-challenges"><h2>Saját gasztronómiai kihívások</h2>
        ${challenges.map(([id, title, description]) => `<article class="card"><h3>${title}</h3><p>${description}</p>
          <label class="check"><input type="checkbox" data-social-challenge="${id}" ${state[id] ? 'checked' : ''}> Teljesítve</label></article>`).join('')}
      </section>
      <section class="panel"><h2>Receptlink megosztása</h2><form id="social-share" data-social-form="share">
        <label class="field"><span>Recept</span><select name="recipe">${options(getCatalogue())}</select></label>
        <button class="btn" type="submit">Megosztható link</button></form><div id="social-share-result" aria-live="polite"></div></section>
      <p><a class="btn" href="#/online">Titkosított háztartási mentés</a></p>`;
  }

  function show(invite) {
    const target = $('#social-invite-result', root);
    target.innerHTML = `${inviteCard(invite)}
      <p>A meghívó tartalmát bárki olvashatja, aki megkapja a linket. Csak a meghívottakkal oszd meg.</p>
      <label class="field"><span>Vendéglink</span><input id="social-invite-link" readonly value="${esc(inviteHref(invite, location.href))}"></label>
      <label class="field"><span>Meghívó szövege</span><textarea readonly id="social-invite-text">${esc(inviteText(invite))}</textarea></label>
      <div class="acts"><button class="btn" type="button" data-social-copy="social-invite-link">Link másolása</button>
        <button class="btn" type="button" data-social-copy="social-invite-text">Szöveg másolása</button>
        <button type="button" class="btn" id="social-print">Nyomtatás</button></div>`;
  }

  function viewShared(_path, query) {
    const invite = parseInvitation(query);
    if (!invite) return '<header class="head"><h1>A meghívó nem olvasható</h1></header>';
    return `<section class="panel social-public-invite">${inviteCard(invite)}
      <button class="btn no-print" id="social-print" type="button">Nyomtatás</button></section>`;
  }

  root.addEventListener('submit', (event) => {
    const action = event.target.dataset.socialForm;
    if (!action) return;
    event.preventDefault();
    const fields = new FormData(event.target);
    if (action === 'invite') {
      const recipes = getRecipes();
      const names = fields.getAll('recipes').filter((id) => Object.hasOwn(recipes, id)).map((id) => recipes[id].name);
      if (names.length > 12) return toast('A meghívóra legfeljebb 12 fogás kerülhet.');
      const invitation = sanitizeInvitation({ ...Object.fromEntries(fields), names });
      if (!invitation) return toast('Ellenőrizd a nevet és az időpontot.');
      const current = events();
      if (current.length >= 100) return toast('Legfeljebb 100 meghívó menthető.');
      if (save(eventsKey, [{ id: crypto.randomUUID(), ...invitation, done: false }, ...current])) {
        $('#social-events', root).outerHTML = eventsView();
        show(invitation);
      }
    } else {
      const id = fields.get('recipe');
      if (!Object.hasOwn(getCatalogue(), id)) return;
      const link = new URL(location.href);
      link.hash = '/recept/' + encodeURIComponent(id);
      $('#social-share-result', root).innerHTML = `<label class="field"><span>Receptlink</span>
        <input id="social-recipe-link" readonly value="${esc(link.href)}"></label>
        <button type="button" class="btn" data-social-copy="social-recipe-link">Link másolása</button>`;
    }
  });

  root.addEventListener('change', ({ target }) => {
    const id = target.dataset.socialChallenge;
    const state = challengeState();
    if (!Object.hasOwn(state, id)) return;
    state[id] = target.checked;
    if (!save(challengesKey, state)) target.checked = !target.checked;
  });

  root.addEventListener('click', async ({ target }) => {
    const copy = target.closest('[data-social-copy]');
    if (copy) {
      const field = document.getElementById(copy.dataset.socialCopy);
      try {
        await navigator.clipboard.writeText(field.value);
        toast('Vágólapra másolva.');
      } catch {
        field.select();
        toast('Másold a kijelölt tartalmat.');
      }
      return;
    }
    if (target.closest('#social-print')) {
      document.body.dataset.printSection = 'social-menu-card';
      try { window.print(); } finally { delete document.body.dataset.printSection; }
      return;
    }
    const button = target.closest('[data-social-event]');
    if (!button) return;
    const current = events(), id = button.dataset.socialEvent;
    const entry = current.find((item) => item.id === id);
    if (!entry) return;
    const command = button.dataset.socialCommand;
    if (command === 'open') {
      show(entry);
      $('#social-invite-result', root).scrollIntoView();
      return;
    }
    let next;
    if (command === 'delete') {
      if (!confirm('Törlöd a helyi meghívót?')) return;
      next = current.filter((item) => item.id !== id);
    } else {
      next = current.map((item) => item.id === id ? { ...item, done: !item.done } : item);
    }
    if (save(eventsKey, next)) $('#social-events', root).outerHTML = eventsView();
  });

  return { view, viewShared };
}
