/* Hidegfej — mozgás és visszajelzés: felpörgő számok, gyűrű, csúszó menüjelző, nézetváltás,
   húzással lezárás, rezgés. Csökkentett mozgás beállításnál minden azonnali és mozdulatlan.
   Inline stílus nincs: a CSSOM (el.style.x = …) a CSP szerint megengedett. */
'use strict';
const FX = (() => {
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.getElementById('app');

  function haptic(ms = 12) {
    try { if (!reduce() && navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* nem támogatott */ }
  }

  /** data-count="szám" data-fmt="ft|int": a szám rövid, lassuló felpörgéssel jelenik meg. */
  function countUp(scope) {
    scope.querySelectorAll('[data-count]').forEach((el) => {
      const to = Number(el.dataset.count);
      if (!Number.isFinite(to)) return;
      const fmt = el.dataset.fmt === 'ft' ? HF.ft : (v) => String(Math.round(v));
      if (reduce()) { el.textContent = fmt(to); return; }
      const from = el.dataset.fmt === 'ft' ? to * 0.9 : 0;
      const t0 = performance.now(), D = 750;
      const step = (t) => {
        const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3);
        el.textContent = fmt(from + (to - from) * e);
        if (k < 1) requestAnimationFrame(step);
      };
      el.textContent = fmt(from);
      requestAnimationFrame(step);
    });
  }

  /** Gyűrű: a kör kitöltése a data-v (0–1) értékig fut fel. */
  function rings(scope) {
    scope.querySelectorAll('.ring-fg').forEach((c) => {
      const v = Math.max(0, Math.min(1, Number(c.dataset.v) || 0));
      if (reduce()) { c.setAttribute('stroke-dashoffset', String(1 - v)); return; }
      requestAnimationFrame(() => requestAnimationFrame(() => c.setAttribute('stroke-dashoffset', String(1 - v))));
    });
  }

  /** A menü aktív fülét egy csúszó háttér jelöli. */
  function tabs() {
    const nav = document.querySelector('.tabs');
    if (!nav || nav.hidden) return;
    let ind = nav.querySelector('.tab-ind');
    if (!ind) { ind = document.createElement('span'); ind.className = 'tab-ind'; ind.setAttribute('aria-hidden', 'true'); nav.prepend(ind); }
    const cur = nav.querySelector('a[aria-current="page"]');
    if (!cur) { ind.style.opacity = '0'; return; }
    ind.style.opacity = '1';
    ind.style.width = cur.offsetWidth + 'px';
    ind.style.height = cur.offsetHeight + 'px';
    ind.style.transform = `translate(${cur.offsetLeft}px, ${cur.offsetTop}px)`;
  }

  /** Nézetváltás: a böngésző saját átmenetével, ha van; különben belépő animáció. */
  function transition(fn) {
    if (document.startViewTransition && !reduce()) document.startViewTransition(fn);
    else fn();
  }

  function after(viewChanged) {
    countUp(root);
    rings(root);
    tabs();
    if (viewChanged && !reduce()) {
      root.classList.remove('enter');
      void root.offsetWidth;
      root.classList.add('enter');
    }
  }

  /* Húzással lezárás a naplóban: jobbra = Nyert, balra = Vesztett (a függő fogadásoknál). */
  let drag = null;
  root.addEventListener('pointerdown', (e) => {
    const card = e.target.closest('article.bet.open');
    if (!card || e.target.closest('button, input, select, textarea, a, label')) return;
    drag = { card, x: e.clientX, y: e.clientY, dx: 0, active: false, id: e.pointerId };
  });
  root.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.active) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
      if (Math.abs(dx) < 12) return;
      drag.active = true;
      drag.card.setPointerCapture(e.pointerId);
      drag.card.classList.add('dragging');
    }
    drag.dx = dx;
    drag.card.style.transform = `translateX(${dx}px) rotate(${dx / 60}deg)`;
    drag.card.classList.toggle('swipe-win', dx > 40);
    drag.card.classList.toggle('swipe-lose', dx < -40);
  });
  const end = (e) => {
    if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.id)) return;
    const { card, dx, active } = drag;
    drag = null;
    if (!active) return;
    card.classList.remove('dragging', 'swipe-win', 'swipe-lose');
    card.style.transform = '';
    if (Math.abs(dx) > 100) {
      const btn = card.querySelector(`[data-act="quick"][data-v="${dx > 0 ? 'nyert' : 'vesztett'}"]`);
      if (btn) { haptic(20); btn.click(); }
    }
  };
  root.addEventListener('pointerup', end);
  root.addEventListener('pointercancel', end);

  window.addEventListener('resize', tabs);
  return { haptic, after, transition, tabs, reduce };
})();
