// Be nem tölthető (pl. offline, még nem gyorsítótárazott) katalógusfotó helyett helykitöltő, törött kép helyett.
// A kép error eseménye nem buborékol, ezért elfogó (capture) fázisban figyeljük; inline kezelő a CSP miatt nem lehet.
import { icon } from './dom.js';

function replace(img) {
  if (!img.getAttribute?.('src')?.startsWith('assets/img/')) return;
  const visual = img.closest('.drink-visual');
  if (visual) {
    img.hidden = true;
    visual.querySelector('.drink-placeholder').hidden = false;
    return;
  }
  if (img.classList.contains('head-bg')) { img.hidden = true; return; }
  const box = img.ownerDocument.createElement('div');
  box.className = `${img.className || 'ph'} ph-none`;
  if (img.alt) { box.setAttribute('role', 'img'); box.setAttribute('aria-label', img.alt); }
  else box.setAttribute('aria-hidden', 'true');
  box.innerHTML = icon('kep');
  img.replaceWith(box);
}

export function watchBrokenImages(doc) {
  doc.addEventListener('error', (event) => { if (event.target?.tagName === 'IMG') replace(event.target); }, true);
}
