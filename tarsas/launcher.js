/* Társasest launch surface: preserves the existing games and their state. */
(() => {
  'use strict';
  const quizUrl = 'kozos-kviz/';
  const originalHome = V.home;
  const originalLibrary = V.library || V.home;
  let searchTerm = '';
  const filters = {players:0,time:0,difficulty:'all',audience:'all'};
  const scheduleSearch = () => typeof queueMicrotask === 'function' ? queueMicrotask(applySearch) : Promise.resolve().then(applySearch);
  const normalized = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('hu');
  const selected = (value, current) => value === current ? ' selected' : '';
  const searchMarkup = () => `<div class="launch-search"><label for="launch-game-search">Játék keresése</label><input id="launch-game-search" type="search" placeholder="Pl. blöff, szavak, Activity…" value="${esc(searchTerm)}" autocomplete="off">
    <div class="launch-search-filters">
      <label for="launch-filter-players">Játékosok</label><select id="launch-filter-players"><option value="0">Bármennyi</option>${[2,3,4,5,6,8,10].map(n=>`<option value="${n}"${selected(n,filters.players)}>${n} fő</option>`).join('')}</select>
      <label for="launch-filter-time">Időtartam</label><select id="launch-filter-time"><option value="0">Bármennyi</option>${[5,10,20,30].map(n=>`<option value="${n}"${selected(n,filters.time)}>Max. ${n} perc</option>`).join('')}</select>
      <label for="launch-filter-difficulty">Nehézség</label><select id="launch-filter-difficulty"><option value="all">Mindegy</option><option value="Könnyű"${selected('Könnyű',filters.difficulty)}>Könnyű</option><option value="Közepes"${selected('Közepes',filters.difficulty)}>Közepes</option><option value="Összetettebb"${selected('Összetettebb',filters.difficulty)}>Összetettebb</option></select>
      <label for="launch-filter-audience">Tartalom</label><select id="launch-filter-audience"><option value="all">Minden játék</option><option value="family"${selected('family',filters.audience)}>18+ nélkül</option></select>
    </div><div class="launch-search-summary"><span id="launch-search-count" role="status" aria-live="polite"></span><button type="button" class="launch-reset" data-a="launchReset">Szűrők törlése</button></div><p class="launch-empty" id="launch-search-empty" hidden>Nincs ilyen játék ezekkel a feltételekkel. Próbálj másik szűrőt!</p></div>`;
  const applySearch = () => {
    const cards = [...document.querySelectorAll('#jatekok .games > .game')];
    if (!cards.length) return;
    const query = normalized(searchTerm);
    let visible = 0;
    for (const card of cards) {
      const found = normalized(card.textContent).includes(query)
        && (!filters.players || (+card.dataset.min <= filters.players && +card.dataset.max >= filters.players))
        && (!filters.time || +card.dataset.time <= filters.time)
        && (filters.difficulty === 'all' || card.dataset.difficulty === filters.difficulty)
        && (filters.audience !== 'family' || card.dataset.adult !== 'true');
      card.hidden = !found;
      if (found) visible++;
    }
    const count = document.getElementById('launch-search-count');
    if (count) count.textContent = `${visible} találat`;
    const empty = document.getElementById('launch-search-empty');
    if (empty) empty.hidden = visible !== 0;
  };
  V.home = () => { scheduleSearch(); return `<section class="launchpad" aria-labelledby="launch-title">
    <div class="launchpad-copy">
      <span class="launch-eyebrow"><span aria-hidden="true">✳</span> TÁRSASEST · A TI KLUBOTOK</span>
      <h2 id="launch-title">Ma este<br><em>mindenki játszik.</em></h2>
      <p>Barátok, egy jó játék, még egy kör. Ennyi kell ma estére.</p>
      <div class="launch-actions">
        <button class="launch-button launch-main" data-a="launchBrowse">✦ Játék indítása</button>
        <button class="launch-button launch-online" data-a="launchCode">Csatlakozás kóddal</button>
        <button class="launch-button launch-discover" data-a="launchBrowse">Játékok felfedezése ↗</button>
      </div>
      <p class="launch-postscript"><span aria-hidden="true">★</span> Telefonokat elő. Barátokat ide. Kezdődhet!</p>
    </div>
    <div class="launch-join" id="csatlakozas"><span class="launch-icon" aria-hidden="true">✦</span><h3>Van titkos kódod?</h3>
      <p>Lépj be a többiek kvízszobájába!</p>
      <label for="launch-room-code">Hatkarakteres szobakód</label>
      <div class="launch-code-row"><input id="launch-room-code" maxlength="6" minlength="6" inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABC234" aria-describedby="launch-code-help"><button data-a="launchJoin" aria-label="Csatlakozás a megadott szobakóddal">Belépés</button></div>
      <span id="launch-code-help" class="launch-code-help" role="status">A kódot a házigazdától kapod meg.</span>
    </div>
  </section>` + originalHome() + `<div class="club-highlights"><a class="club-feature club-pair" href="../paros/"><span>♥ KÜLÖN KETTŐTÖKNEK</span><h2>Páros est</h2><p>Egy jó kérdés. Egy új közös sztori.</p><strong>Indulhat a randi ↗</strong></a><a class="club-feature club-quiz" href="${quizUrl}"><span>✦ TELEFONOKAT ELŐ</span><h2>Kvízaréna</h2><p>Közös képernyőn vagy mindenki a saját telefonján.</p><strong>Irány az aréna ↗</strong></a></div>`; };
  V.library = () => { scheduleSearch(); return originalLibrary().replace(/(<div class="games">)/, searchMarkup() + '$1'); };
  V.clubNav = view => `<nav class="club-navigation" aria-label="Fő navigáció">${[['home','⌂','Kezdőlap'],['library','▦','Játékok'],['quiz','✦','Kvízaréna'],['players','♧','Játékosok'],['settings','⚙','Beállítások']].map(([key,icon,label])=>key==='quiz'?`<a href="${quizUrl}"><span aria-hidden="true">${icon}</span>${label}</a>`:`<button data-a="nav" data-v="${key}" ${view===key?'aria-current="page"':''}><span aria-hidden="true">${icon}</span>${label}</button>`).join('')}</nav>`;


  A.launchReset = () => {
    searchTerm = '';
    filters.players = 0; filters.time = 0; filters.difficulty = 'all'; filters.audience = 'all';
    const search = document.getElementById('launch-game-search');
    if (search) search.value = '';
    for (const id of ['players','time','difficulty','audience']) {
      const control = document.getElementById('launch-filter-' + id);
      if (control) control.value = id === 'difficulty' || id === 'audience' ? 'all' : '0';
    }
    applySearch();
    return false;
  };

  A.launchBrowse = () => { go('library', 'home'); return false; };
  A.launchCode = () => { document.getElementById('launch-room-code')?.focus(); return false; };
  A.launchJoin = () => {
    const input = document.getElementById('launch-room-code');
    if (!input) return false;
    const room = input.value.trim().toUpperCase();
    const feedback = document.getElementById('launch-code-help');
    if (!/^[A-HJ-NP-Z2-9]{6}$/.test(room)) {
      input.setAttribute('aria-invalid', 'true');
      feedback.textContent = 'Ellenőrizd a hatkarakteres kódot (0, 1, I és O nélkül).';
      input.focus();
      return false;
    }
    location.assign(new URL(quizUrl + '?room=' + encodeURIComponent(room), document.baseURI).href);
    return false;
  };
  document.addEventListener('input', event => {
    if (event.target.id === 'launch-game-search') {
      searchTerm = event.target.value.trim().slice(0, 80);
      applySearch();
      return;
    }
    if (event.target.id !== 'launch-room-code') return;
    event.target.value = event.target.value.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, '').slice(0, 6);
    event.target.removeAttribute('aria-invalid');
    const feedback = document.getElementById('launch-code-help');
    if (feedback) feedback.textContent = event.target.value.length === 6 ? 'A kód kész a csatlakozáshoz.' : 'A kódot a házigazdától kapod meg.';
  });
  document.addEventListener('change', event => {
    const map = {'launch-filter-players':'players','launch-filter-time':'time','launch-filter-difficulty':'difficulty','launch-filter-audience':'audience'};
    const field = map[event.target.id];
    if (!field) return;
    filters[field] = field === 'players' || field === 'time' ? Number(event.target.value) : event.target.value;
    applySearch();
  });
  // The original catalog re-renders when changing category filters.
  document.addEventListener('click', event => {
    if (event.target.closest('[data-a="portalFilter"]')) scheduleSearch();
  });
  document.addEventListener('keydown', event => {
    if (event.target.id !== 'launch-room-code' || event.key !== 'Enter') return;
    event.preventDefault();
    A.launchJoin();
  });
})();
