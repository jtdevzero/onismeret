/* Hidegfej — titkosított szinkron és értesítések a saját szerveren (worker/) keresztül.
   Szinkron: a jelmondatból PBKDF2-vel (310 000 kör, SHA-256) AES-GCM-kulcs készül; a szerver csak a titkos szöveget
   látja. A jelmondat csak ezen az eszközön tárolódik, a mentésfájlba nem kerül; elvesztése esetén a szinkronadat
   nem fejthető vissza (a helyi adat megmarad).
   Értesítések: az app csak az emlékeztetők idejét és típusát küldi, meccsnév és tét nélkül. */
'use strict';
const SYNC = (() => {
  const PASS = 'hidegfej.syncpass', META = 'hidegfej.syncmeta', PUSH = 'hidegfej.push';
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { if (v === null || v === undefined) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* nincs tároló */ } },
  };
  const meta = () => { try { return JSON.parse(ls.get(META)) || {}; } catch (e) { return {}; } };
  const setMeta = (m) => ls.set(META, JSON.stringify(Object.assign(meta(), m)));
  const te = new TextEncoder(), td = new TextDecoder();
  const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const ITER = 310000;

  async function keyFrom(pass, salt) {
    const base = await crypto.subtle.importKey('raw', te.encode(pass), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function seal(obj, pass) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFrom(pass, salt), te.encode(JSON.stringify(obj))));
    return JSON.stringify({ v: 1, s: b64(salt), i: b64(iv), c: b64(ct) });
  }
  async function unseal(str, pass) {
    let e;
    try { e = JSON.parse(str); } catch (err) { throw new Error('A szerveren lévő szinkronadat sérült.'); }
    if (!e || e.v !== 1) throw new Error('Ismeretlen szinkronformátum.');
    try {
      const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(e.i) }, await keyFrom(pass, unb64(e.s)), unb64(e.c));
      return JSON.parse(td.decode(pt));
    } catch (err) { throw new Error('Hibás jelmondat: a szerveren lévő adat nem fejthető vissza.'); }
  }

  const serverReady = () => !!(S().oddsServer && oddsKeyGet());
  const enabled = () => !!(ls.get(PASS) && serverReady());
  let timer = 0, pushTimer = 0, busy = false, synced = false;

  /** Letöltés, összefésülés, feltöltés. Verzióütközésnél egyszer újrapróbálja friss adattal. */
  async function syncNow() {
    if (!enabled()) throw new Error('A szinkronhoz állítsd be a szervert és a jelmondatot.');
    if (busy) return { busy: true };
    busy = true;
    try {
      const pass = ls.get(PASS);
      for (let attempt = 0; attempt < 2; attempt++) {
        const r = await oddsApi('/sync/get', {});
        let merged = HF.cleanState(state);
        let pulled = 0;
        if (r.data) {
          const remote = HF.cleanState(await unseal(r.data, pass));
          const before = merged.bets.length;
          merged = HF.mergeStates(merged, remote, !!meta().dirty || !meta().rev);
          pulled = merged.bets.length - before;
        }
        try {
          const w = await oddsApi('/sync/put', { rev: r.rev, data: await seal(merged, pass) });
          state = merged;
          try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* lásd save() */ }
          setMeta({ rev: w.rev, at: w.at, dirty: false });
          synced = true;
          return { ok: true, pulled, rev: w.rev };
        } catch (err) {
          if (err.status === 409 && attempt === 0) continue;
          throw err;
        }
      }
      throw new Error('A szinkron ütközés miatt nem sikerült; próbáld újra.');
    } finally { busy = false; }
  }

  function changed() {
    setMeta({ dirty: true });
    if (enabled() && meta().auto !== false) {
      clearTimeout(timer);
      timer = setTimeout(() => syncNow().then((r) => { if (r && r.pulled) render(); }).catch(() => {}), 4000);
    }
    if (ls.get(PUSH) === '1') { clearTimeout(pushTimer); pushTimer = setTimeout(() => pushSchedule().catch(() => {}), 3000); }
  }
  function forget() { ls.set(PASS, null); ls.set(META, null); ls.set(PUSH, null); }

  /* ---------- értesítések ---------- */
  const safeId = (prefix, id) => (prefix + String(id).replace(/[^A-Za-z0-9_-]/g, '')).slice(0, 40);
  const localTs = (date, time) => new Date(`${date}T${time || '22:00'}`).getTime();
  /** A jövőbeli emlékeztetők: lezáratlan fogadásnál a kezdés után 2,5 órával (ennek híján a nap 22:00-kor),
   *  várólistánál a kezdés előtt 2 órával árellenőrzés, a szünet végén egy üzenet. Legfeljebb 100, időrendben. */
  function scheduleItems(now = Date.now()) {
    const items = [];
    for (const b of state.bets) {
      if (b.kind === 'bet' && b.result === 'fuggo') {
        const at = b.start ? Date.parse(b.start) + 2.5 * 3600e3 : b.time ? localTs(b.date, b.time) + 2.5 * 3600e3 : localTs(b.date);
        if (at > now) items.push({ id: safeId('r', b.id), kind: 'result', at });
      }
      if (b.kind === 'watch' && b.fixtureId && b.start && b.marketId && b.outcomeId && HF.isOdds(b.target)) {
        const at = Date.parse(b.start) - 2 * 3600e3;
        if (at > now) items.push({ id: safeId('w', b.id), kind: 'watch', at, watch: { fixtureId: b.fixtureId, marketId: b.marketId, outcomeId: b.outcomeId, target: b.target, bookmakers: S().bookmakers } });
      }
    }
    if (S().pauseUntil > now) items.push({ id: 'pause', kind: 'pause', at: S().pauseUntil });
    return items.sort((a, b) => a.at - b.at).slice(0, 100);
  }
  async function pushSchedule() { if (ls.get(PUSH) === '1' && serverReady()) return oddsApi('/push/schedule', { items: scheduleItems() }); return null; }
  const urlB64 = (s) => unb64(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  async function subscription(create) {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) throw new Error('Ez a böngésző nem támogatja az értesítéseket. iPhone-on előbb tedd a kezdőképernyőre az appot, és onnan nyisd meg.');
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub && create) {
      const { key } = await oddsApi('/push/key', {});
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64(key) });
    }
    return sub;
  }
  async function pushOn() {
    if (!serverReady()) throw new Error('Előbb állítsd be a szervert (Odds-szerver rész).');
    if ((await Notification.requestPermission()) !== 'granted') throw new Error('Az értesítések engedélyezése szükséges a böngészőben.');
    const sub = await subscription(true);
    await oddsApi('/push/subscribe', { subscription: sub.toJSON() });
    ls.set(PUSH, '1');
    await pushSchedule();
  }
  async function pushOff() {
    try { const sub = await subscription(false); if (sub) { await oddsApi('/push/unsubscribe', { endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe(); } } catch (e) { /* már nincs */ }
    ls.set(PUSH, null);
  }
  async function pushTest() { const sub = await subscription(false); if (!sub) throw new Error('Nincs feliratkozás ezen az eszközön.'); await oddsApi('/push/test', { subscription: sub.toJSON() }); }

  /* ---------- beállítások felülete ---------- */
  function settingsHtml() {
    if (!serverReady()) return `<section class="panel"><h2>Szinkron és értesítések</h2><p class="small muted">Mindkettő a saját szervereden megy. Előbb állítsd be lent az Odds-szerver részt (OddsPapi-kulcs nélkül is működik).</p></section>`;
    const m = meta();
    const on = enabled(), push = ls.get(PUSH) === '1';
    const sync = on
      ? `<p class="small">Bekapcsolva. ${m.at ? `Utolsó szinkron: ${esc(new Date(m.at).toLocaleString('hu-HU'))} (${m.rev}. változat).` : 'Még nem volt szinkron.'}${m.dirty ? ' Van feltöltetlen változás.' : ''}</p>
        <label class="check"><input type="checkbox" data-sact="auto"${m.auto !== false ? ' checked' : ''}> <span>Automatikus szinkron minden változás után</span></label>
        <div class="actions"><button class="btn primary" type="button" data-sact="now">Szinkron most</button><button class="btn" type="button" data-sact="off">Kikapcsolás ezen az eszközön</button></div>`
      : `<form class="grid-form" data-form="sync-settings">
        ${field('Szinkron-jelmondat', 'syncPass', 'type="password" autocomplete="new-password" minlength="10"', 'Legalább 10 karakter; minden eszközön ugyanezt add meg. A szerver csak titkosított adatot lát; a jelmondat nélkül az nem fejthető vissza.')}
        <button class="btn primary" type="submit">Bekapcsolás és szinkron most</button></form>`;
    const pushHtml = push
      ? `<p class="small">Bekapcsolva ezen az eszközön. Emlékeztet: lezáratlan fogadás meccse után, a szünet végén, és ha egy várólistás meccs a kezdés előtt 2 órával eléri a célt (ehhez odds-kulcs kell a szerveren).</p>
        <div class="actions"><button class="btn" type="button" data-sact="push-test">Próbaértesítés</button><button class="btn" type="button" data-sact="push-off">Kikapcsolás</button></div>`
      : `<p class="small muted">Emlékeztető a meccs után az eredményre és a záró oddsra, a szünet végére, és a várólistára. Az üzenetek nem tartalmaznak meccsnevet vagy tétet.</p>
        <div class="actions"><button class="btn primary" type="button" data-sact="push-on">Értesítések bekapcsolása</button></div>`;
    return `<section class="panel" id="sync-panel"><h2>Szinkron több eszköz között</h2>${sync}</section>
      <section class="panel"><h2>Értesítések</h2>${pushHtml}</section>`;
  }

  const root = document.getElementById('app');
  root.addEventListener('submit', async (e) => {
    const f = e.target;
    if (f.dataset.form !== 'sync-settings') return;
    e.preventDefault();
    const pass = val('syncPass', f);
    if (pass.length < 10) { say('A jelmondat legalább 10 karakter legyen.'); return; }
    ls.set(PASS, pass); setMeta({ auto: true });
    say('Szinkron… (a kulcs előállítása pár másodperc)');
    try { const r = await syncNow(); render(); say(r.pulled ? `Szinkron kész: ${r.pulled} tétel jött a másik eszközről.` : 'Szinkron kész.'); FX.haptic(15); }
    catch (err) { if (/jelmondat/.test(err.message)) ls.set(PASS, null); render(); say(err.message); }
  });
  root.addEventListener('change', (e) => {
    if (e.target.dataset.sact === 'auto') { setMeta({ auto: e.target.checked }); say(e.target.checked ? 'Automatikus szinkron bekapcsolva.' : 'Automatikus szinkron kikapcsolva.'); }
  });
  root.addEventListener('click', async (e) => {
    const t = e.target.closest('button[data-sact]');
    if (!t) return;
    const a = t.dataset.sact;
    try {
      if (a === 'now') { say('Szinkron…'); const r = await syncNow(); render(); say(r.pulled ? `Szinkron kész: ${r.pulled} új tétel.` : 'Szinkron kész.'); }
      else if (a === 'off') { if (confirm('Kikapcsolod a szinkront ezen az eszközön? A helyi és a szerveren lévő adat megmarad.')) { ls.set(PASS, null); ls.set(META, null); render(); say('Szinkron kikapcsolva.'); } }
      else if (a === 'push-on') { say('Értesítések bekapcsolása…'); await pushOn(); render(); say('Értesítések bekapcsolva.'); FX.haptic(15); }
      else if (a === 'push-off') { await pushOff(); render(); say('Értesítések kikapcsolva.'); }
      else if (a === 'push-test') { await pushTest(); say('Próbaértesítés elküldve.'); }
    } catch (err) { say(err.message); }
  });

  /* Indításkor: ha be van kapcsolva, csendben szinkronizál; induláskor az ütemezést is frissíti. */
  setTimeout(() => {
    // Ha közben a felhasználó már kézzel szinkronizált (vagy épp fut), nem kell még egy kör.
    if (!synced && !busy && enabled() && meta().auto !== false) syncNow().then((r) => { if (r && r.pulled) render(); }).catch(() => {});
    if (ls.get(PUSH) === '1') pushSchedule().catch(() => {});
  }, 800);

  return { changed, forget, syncNow, scheduleItems, settingsHtml, seal, unseal, _enabled: enabled };
})();
