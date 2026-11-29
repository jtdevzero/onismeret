/* Eredménynapló a különálló Társasest-játékokhoz. Csak helyi, azonos eredetű adat. */
(function () {
  'use strict';
  const KEY = 'tarsas.shared.results.v1';
  const PLAYER_KEY = 'tarsas.shared.activePlayer.v1';
  const read = key => { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } };
  const results = () => { const items = read(KEY); return Array.isArray(items) ? items.slice(-120) : []; };
  const roster = () => {
    const data = read('tarsas.v1');
    return Array.isArray(data?.players) ? data.players.filter(name => typeof name === 'string' && name.trim()).slice(0,24) : [];
  };
  const activePlayer = () => {
    const name = read(PLAYER_KEY);
    return typeof name === 'string' && roster().includes(name) ? name : null;
  };
  function record(game, id, label, entries, unit) {
    if (!['activity18','homlok','potter'].includes(game) || typeof id !== 'string' || !id || id.length > 100 || !Array.isArray(entries)) return false;
    const normalized = entries.filter(x => x && typeof x.name === 'string' && x.name.length <= 40 && Number.isFinite(x.points)).slice(0,24).map(x=>({name:x.name,points:x.points}));
    if (!normalized.length) return false;
    const list = results().filter(item => item && item.id !== game + ':' + id);
    list.push({id:game+':'+id,game,label:String(label).slice(0,80),unit:unit === 'találat' ? 'találat' : 'pont',entries:normalized,at:Date.now()});
    try { localStorage.setItem(KEY,JSON.stringify(list.slice(-120))); return true; } catch { return false; }
  }
  window.TarsasShared = Object.freeze({results,roster,activePlayer,record});
})();
