// Hangolópanel (?debug=1): a config.js számértékei élőben állíthatók, és JSON-ként kimásolhatók.

export function createDebugPanel(cfg, groups = ['PHYSICS', 'DRIFT', 'BOOST', 'AIR', 'AI', 'SURFACES']) {
  const panel = document.createElement('aside');
  panel.id = 'debug';
  panel.className = 'panel';
  const title = document.createElement('h2');
  title.textContent = 'Hangolás';
  panel.append(title);
  const addNumber = (obj, key, label) => {
    const row = document.createElement('label');
    const span = document.createElement('span');
    span.textContent = label;
    const input = document.createElement('input');
    input.type = 'number';
    input.step = Math.abs(obj[key]) >= 10 ? '1' : '0.05';
    input.value = obj[key];
    input.addEventListener('input', () => { const v = parseFloat(input.value); if (Number.isFinite(v)) obj[key] = v; });
    row.append(span, input);
    return row;
  };
  for (const g of groups) {
    const obj = cfg[g];
    if (!obj) continue;
    const det = document.createElement('details');
    const sum = document.createElement('summary');
    sum.textContent = g;
    det.append(sum);
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v === 'number') det.append(addNumber(obj, k, k));
      else if (v && typeof v === 'object' && !Array.isArray(v)) {
        for (const [k2, v2] of Object.entries(v)) if (typeof v2 === 'number') det.append(addNumber(v, k2, `${k}.${k2}`));
      }
    }
    panel.append(det);
  }
  const copy = document.createElement('button');
  copy.type = 'button';
  copy.textContent = 'Értékek másolása (JSON)';
  copy.addEventListener('click', async () => {
    const out = {};
    for (const g of groups) out[g] = cfg[g];
    try { await navigator.clipboard.writeText(JSON.stringify(out, null, 2)); copy.textContent = 'Kimásolva'; } catch { copy.textContent = 'Nem sikerült másolni'; }
    setTimeout(() => { copy.textContent = 'Értékek másolása (JSON)'; }, 1500);
  });
  panel.append(copy);
  document.body.append(panel);
  return panel;
}
