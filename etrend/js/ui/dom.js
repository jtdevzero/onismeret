// Apró DOM-segédek. Minden felhasználói vagy adatfájlból jövő szöveg az esc() függvényen megy át.
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

export const num = (n, d = 0) => Number(n).toLocaleString('hu-HU', { minimumFractionDigits: d, maximumFractionDigits: d });

export function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.hidden = true), 2600);
}

const ICONS = {
  terv: '<path d="M4 6h16M4 12h16M4 18h10"/><circle cx="19" cy="18" r="2"/>',
  receptek: '<path d="M6 3v8a3 3 0 0 0 6 0V3M9 3v18M17 3c-2 2-2 7 0 9v9"/>',
  kamra: '<path d="M4 4h16v16H4zM4 10h16M10 7h4M10 14h4"/>',
  tanyer: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/>',
  lista: '<path d="M5 6l1.5 1.5L9 5M5 12l1.5 1.5L9 11M5 18l1.5 1.5L9 17M12 6h8M12 12h8M12 18h8"/>',
  profil: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 15-5 16 0"/>',
  ido: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  video: '<path d="M3 6h13v12H3zM16 10l5-3v10l-5-3"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  plusz: '<path d="M12 5v14M5 12h14"/>',
  kulso: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
};
export const icon = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[n] || ''}</svg>`;
