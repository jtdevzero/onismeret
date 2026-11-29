/* Local shared party profiles. Names remain the canonical player identifiers. */
(() => {
  'use strict';
  const AVATARS = [
    ['fox','🦊','Róka'],['panda','🐼','Panda'],['bear','🐻','Medve'],
    ['rabbit','🐰','Nyuszi'],['penguin','🐧','Pingvin'],['frog','🐸','Béka'],
    ['unicorn','🦄','Unikornis'],['dragon','🐉','Sárkány'],['wizard','🧙','Varázsló'],
    ['fairy','🧚','Tündér'],['lion','🦁','Oroszlán'],['octopus','🐙','Polip']
  ];
  S.avatarPrefs = S.avatarPrefs && typeof S.avatarPrefs === 'object' && !Array.isArray(S.avatarPrefs) ? S.avatarPrefs : {};
  const avatarFor = name => AVATARS.find(x => x[0] === S.avatarPrefs[name]) || AVATARS[0];
  const statsFor = name => {
    let games = 0, wins = 0, points = 0;
    for (const result of Array.isArray(R.results) ? R.results : []) {
      if (!result || !Array.isArray(result.entries)) continue;
      const rows = result.entries.filter(x => x && typeof x.name === 'string' && Number.isFinite(Number(x.points)));
      const mine = rows.find(x => x.name === name);
      if (!mine) continue;
      games++;
      points += Number(mine.points);
      if (Number(mine.points) === Math.max(...rows.map(x => Number(x.points)))) wins++;
    }
    return {games,wins,points};
  };
  const basePlayers = V.players;
  V.players = () => basePlayers() + `<section class="profile-panel panel" aria-labelledby="profile-title"><h2 id="profile-title">A társaság karakterei</h2><p>Válasszatok saját avatart. A profilok ezen a készüléken maradnak.</p>
    ${S.players.map((name,i)=>{
      const character=avatarFor(name), stat=statsFor(name), active=localStorage.getItem('tarsas.shared.activePlayer.v1') === JSON.stringify(name);
      return `<article class="profile-card"><div class="profile-face" aria-hidden="true">${character[1]}</div><div class="profile-info"><h3>${esc(name)}</h3><p>${stat.games} eredmény · ${stat.wins} első hely · ${stat.points} játékpont</p><div class="profile-picker" role="group" aria-label="${esc(name)} avatárja">${AVATARS.map(a=>`<button type="button" data-a="profileAvatar" data-v="${i}:${a[0]}" class="profile-choice ${a[0]===character[0]?'chosen':''}" aria-label="${esc(a[2])}" aria-pressed="${a[0]===character[0]}">${a[1]}</button>`).join('')}</div></div><button type="button" class="btn ${active?'primary':'ghost'}" data-a="profileActive" data-v="${i}" aria-pressed="${active}">${active?'Aktív játékos':'Én vagyok'}</button></article>`;
    }).join('') || '<p class="muted">Először adj hozzá játékosokat!</p>'}</section>`;
  A.profileAvatar = value => {
    const [i,id] = String(value).split(':');
    const name = S.players[Number(i)];
    if (typeof name !== 'string' || !AVATARS.some(x=>x[0]===id)) return false;
    S.avatarPrefs[name] = id;
  };
  A.profileActive = i => {
    const name=S.players[Number(i)];
    if (typeof name !== 'string') return false;
    try { localStorage.setItem('tarsas.shared.activePlayer.v1',JSON.stringify(name)); }
    catch { return false; }
  };
})();
