/* Explicit PWA release handoff: never interrupt a running game without a click. */
(() => {
  'use strict';
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  const status = document.getElementById('offlineStatus');
  const updatePanel = document.getElementById('updatePanel');
  const updateButton = document.getElementById('updateButton');
  let registration = null;
  let activating = false;
  const showWaiting = () => {
    if (!registration?.waiting || activating) return;
    updatePanel.hidden = false;
    updateButton.disabled = false;
  };
  const refreshStatus = () => {
    if (!status) return;
    status.textContent = navigator.onLine ? 'Offline használatra kész ✓' : 'Offline mód · a mentett játékok elérhetők';
  };
  updateButton.addEventListener('click', () => {
    if (!registration?.waiting) return;
    activating = true;
    updateButton.disabled = true;
    updateButton.textContent = 'Frissítés…';
    registration.waiting.postMessage({type:'TARSAS_ACTIVATE_UPDATE'});
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (activating) location.reload();
  });
  const inspect = reg => {
    registration = reg;
    showWaiting();
    reg.addEventListener('updatefound', () => {
      const worker = reg.installing;
      if (worker) worker.addEventListener('statechange', showWaiting);
    });
    if (reg.active) refreshStatus();
    else navigator.serviceWorker.ready.then(refreshStatus).catch(() => {
      if (status) status.textContent = 'Az offline csomag még készül.';
    });
  };
  if (status) status.textContent = 'Offline csomag ellenőrzése…';
  navigator.serviceWorker.register('sw.js').then(reg => {
    inspect(reg);
    if (navigator.onLine) reg.update().catch(() => {});
  }).catch(() => {
    if (status) status.textContent = 'Az offline csomag nem érhető el. Internetkapcsolat mellett próbáld újra.';
  });
  window.addEventListener('online', () => { refreshStatus(); if (registration) registration.update().catch(() => {}); });
  window.addEventListener('offline', refreshStatus);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && navigator.onLine && registration) registration.update().catch(() => {});
  });
})();
