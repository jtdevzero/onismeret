/* Társasest launch surface: preserves the existing games and their state. */
(() => {
  'use strict';
  const quizUrl = 'https://tarsasest-kozos-kviz.turcsi.chatgpt.site/';
  const originalHome = V.home;
  let searchTerm = '';
  const searchMarkup = () => `<div class="launch-search"><label for="launch-game-search">Játék keresése</label><input id="launch-game-search" type="search" placeholder="Pl. blöff, szavak, Activity…" value="${esc(searchTerm)}" autocomplete="off"><span id="launch-search-count" role="status" aria-live="polite"></span></div>`;
  const applySearch = () => {
    const cards = [...document.querySelectorAll('#jatekok .games > .game')];
    if (!cards.length) return;
    let visible = 0;
    for (const card of cards) {
      const found = card.textContent.toLocaleLowerCase('hu').includes(searchTerm.toLocaleLowerCase('hu'));
      card.hidden = !found;
      if (found) visible++;
    }
    const count = document.getElementById('launch-search-count');
    if (count) count.textContent = `${visible} találat`;
  };
  V.home = () => `<section class="launchpad" aria-labelledby="launch-title">
    <div class="launchpad-copy">
      <span class="launch-eyebrow">TÁRSASEST · JÁTÉKKONZOL</span>
      <h2 id="launch-title">Egy este.<br><em>Végtelen játék.</em></h2>
      <p>Indítsatok közös játékot, vagy hívjátok össze a társaságot egy élő, többtelefonos kvízre.</p>
      <div class="launch-actions">
        <button class="launch-button launch-main" data-a="launchBrowse">Játék indítása</button>
        <a class="launch-button launch-online" href="${quizUrl}">Élő kvízaréna</a>
      </div>
    </div>
    <div class="launch-join"><span class="launch-icon" aria-hidden="true">✦</span><h3>Van már szobakódod?</h3>
      <p>Csatlakozz a többiekhez a saját telefonodról.</p>
      <label for="launch-room-code">Hatjegyű szobakód</label>
      <div class="launch-code-row"><input id="launch-room-code" maxlength="6" minlength="6" inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABC234" aria-describedby="launch-code-help"><button data-a="launchJoin" aria-label="Csatlakozás a megadott szobakóddal">Belépés</button></div>
      <span id="launch-code-help" class="launch-code-help" role="status">A kódot a házigazdától kapod meg.</span>
    </div>
  </section>` + originalHome()
    .replace(/<section class="portal-hero"[\s\S]*?<\/section>/, '')
    .replace(/(<div class="games">)/, searchMarkup() + '$1');

  A.launchBrowse = () => {
    const library = document.getElementById('jatekok');
    if (library) library.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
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
    event.target.value = event.target.value.toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, 6);
    event.target.removeAttribute('aria-invalid');
  });
  // The original catalog re-renders when changing category filters.
  document.addEventListener('click', event => {
    if (event.target.closest('[data-a="portalFilter"]')) queueMicrotask(applySearch);
  });
  document.addEventListener('keydown', event => {
    if (event.target.id !== 'launch-room-code' || event.key !== 'Enter') return;
    event.preventDefault();
    A.launchJoin();
  });
})();
