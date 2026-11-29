/* Safe recovery from older /tarsas/ service workers. Never touches game data. */
(() => {
  'use strict';
  const toggle = document.getElementById('recoveryToggle');
  const details = document.getElementById('recoveryDetails');
  const status = document.getElementById('recoveryStatus');
  const check = document.getElementById('recoveryCheck');
  const reset = document.getElementById('recoveryReset');
  const original = document.getElementById('recoveryOriginal');
  if (!toggle || !details || !status || !check || !reset || !original) return;

  const oldUrl = new URL('../tarsas/', location.href);
  original.href = oldUrl.href;
  const say = message => { status.textContent = message; };
  const supported = 'serviceWorker' in navigator && location.protocol === 'https:';
  const getOldRegistration = () => navigator.serviceWorker.getRegistration(oldUrl.href);
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    details.hidden = !open;
    if (open) inspect();
  });

  async function inspect() {
    if (!supported) {
      check.disabled = true;
      reset.disabled = true;
      say('Ezen a böngészőn nincs kezelhető offline szolgáltatás. A Studio online használható.');
      return;
    }
    try {
      const reg = await getOldRegistration();
      if (!reg) {
        reset.disabled = true;
        say('Nincs régi offline regisztráció. A korábbi cím újratölthető.');
      } else {
        reset.disabled = false;
        say(reg.waiting ? 'Új változat várakozik. Ellenőrizd a frissítést.' : 'A régi címhez offline változat tartozik.');
      }
    } catch {
      say('A korábbi oldal állapota nem olvasható. A Studio ettől még használható.');
    }
  }

  check.addEventListener('click', async () => {
    if (!supported || !navigator.onLine) { say('Frissítés ellenőrzéséhez internetkapcsolat szükséges.'); return; }
    check.disabled = true;
    say('Frissítés keresése…');
    try {
      const reg = await getOldRegistration();
      if (!reg) { say('Nincs régi offline változat. Nyisd meg a korábbi címet.'); return; }
      await reg.update();
      if (reg.waiting) {
        say('Friss változat letöltve, de a régi oldal még foglalja. Zárd be a régi játéklapokat, majd ellenőrizd újra.');
      } else if (reg.installing) {
        say('A friss offline változat telepítése folyamatban van. Ellenőrizd rövidesen újra.');
      } else {
        say('A frissítést ellenőriztük. Ha a régi címen továbbra is a régi kinézet látszik, használd a leválasztást.');
      }
    } catch { say('A frissítés most nem ellenőrizhető. Próbáld újra online.'); }
    finally { check.disabled = false; }
  });

  reset.addEventListener('click', async () => {
    if (!supported) return;
    const confirmed = window.confirm('Nem fut most játék a régi címen? A régi offline változatot leválasztjuk, de a játékosadatok és eredmények megmaradnak.');
    if (!confirmed) return;
    reset.disabled = true;
    say('Régi offline változat leválasztása…');
    try {
      const reg = await getOldRegistration();
      if (!reg || await reg.unregister()) {
        say('A régi offline változat leválasztva. Nyisd meg újra a korábbi címet internet mellett.');
        reset.disabled = true;
      } else {
        say('A leválasztás sikertelen. A Studio továbbra is használható.');
        reset.disabled = false;
      }
    } catch {
      say('A leválasztás nem sikerült. A mentett adatok nem változtak.');
      reset.disabled = false;
    }
  });

  window.addEventListener('offline', () => say('Nincs internetkapcsolat. A Studio friss belépőjéhez online kapcsolat kell.'));
  window.addEventListener('online', () => { if (!details.hidden) inspect(); });
})();
