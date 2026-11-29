/* Társasest launch surface: preserves the existing games and their state. */
(() => {
  'use strict';
  const quizUrl = 'https://tarsasest-kozos-kviz.turcsi.chatgpt.site/';
  const originalHome = V.home;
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
      <span class="launch-eyebrow"><span aria-hidden="true">✳</span> TÁRSASEST · A TI JÁTÉKÉJSZAKÁTOK</span>
      <h2 id="launch-title">Ma este<br><em>mindenki játszik.</em></h2>
      <p>Jön a nevetés, a nagy blöff és a „na jó, még egy kör”. Válasszatok játékot, a többi már a társaságon múlik.</p>
      <div class="launch-actions">
        <button class="launch-button launch-main" data-a="launchBrowse">✦ Játékot választok</button>
        <a class="launch-button launch-online" href="${quizUrl}">⚡ Élő kvíz</a>
        <button class="launch-button launch-discover" data-a="nav" data-v="recommend">Nem tudunk dönteni ↗</button>
      </div>
      <p class="launch-postscript"><span aria-hidden="true">★</span> Telefonokat elő. Barátokat ide. Kezdődhet!</p>
    </div>
    <div class="launch-join"><span class="launch-icon" aria-hidden="true">✦</span><h3>Van titkos kódod?</h3>
      <p>Lépj be a többiek kvízszobájába!</p>
      <label for="launch-room-code">Hatjegyű szobakód</label>
      <div class="launch-code-row"><input id="launch-room-code" maxlength="6" minlength="6" inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABC234" aria-describedby="launch-code-help"><button data-a="launchJoin" aria-label="Csatlakozás a megadott szobakóddal">Belépés</button></div>
      <span id="launch-code-help" class="launch-code-help" role="status">A kódot a házigazdától kapod meg.</span>
    </div>
  </section><section class="pair-spotlight" aria-labelledby="pair-spotlight-title"><div class="pair-spotlight-copy"><span class="pair-spotlight-label">♥ KÜLÖN KETTŐTÖKNEK</span><h2 id="pair-spotlight-title">Ketten vagytok?<br><em>Induljon a Páros est!</em></h2><p>Kérdések, titkos válaszok és az a bizonyos „ezt még nem is mesélted!” pillanat.</p><a class="pair-spotlight-cta" href="../paros/">Páros est indítása <span aria-hidden="true">↗</span></a></div></section>` + originalHome()
    .replace(/<section class="portal-hero"[\s\S]*?<\/section>/, '')
    .replace(/<section class="hub-entry" aria-labelledby="live-quiz-title">[\s\S]*?<\/section>/g, '')
    .replace(/<div class="portal-bottom">[\s\S]*?(?=<p class="portal-footer-note">)/, '')
    .replace(/(<div class="games">)/, searchMarkup() + '$1'); };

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

  A.launchBrowse = () => {
    const library = document.getElementById('jatekok');
    if (library) library.scrollIntoView({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    return false;
  };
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
    location.assign(quizUrl + '?room=' + encodeURIComponent(room));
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
