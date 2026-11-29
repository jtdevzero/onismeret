import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = resolve(root, '..');
const pagesPrefix = '/onismeret/';
const htmlFiles = [];
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && entry.name.endsWith('.html')) htmlFiles.push(full);
  }
}
walk(root);
const failures = [];
let checked = 0;
let external = 0;
for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');
  const links = html.matchAll(/\b(?:href|src)\s*=\s*["']([^"']+)["']/gi);
  for (const match of links) {
    const raw = match[1].trim();
    if (/^(?:https?:|data:|mailto:|tel:|javascript:|\/\/)/i.test(raw)) { external++; continue; }
    if (!raw || raw.startsWith('#') || raw.includes('${') || raw.includes('{{')) continue;
    const pathname = raw.split(/[?#]/)[0];
    if (!pathname) continue;
    const local = pathname.startsWith(pagesPrefix)
      ? resolve(repoRoot, pathname.slice(pagesPrefix.length))
      : pathname.startsWith('/') ? null : resolve(dirname(file), pathname);
    // Other root-absolute paths require an origin-aware integration test.
    if (!local) { external++; continue; }
    if (!local.startsWith(repoRoot + '/') && local !== repoRoot) { failures.push(`${file}: forbidden traversal ${raw}`); continue; }
    checked++;
    if (!existsSync(local) && !existsSync(join(local, 'index.html'))) failures.push(`${file}: missing ${raw}`);
  }
}
console.log(`Társasest linkaudit: ${htmlFiles.length} HTML, ${checked} helyi útvonal, ${external} külső / speciális útvonal`);
if (failures.length) {
  for (const failure of failures) console.error(failure);
  process.exitCode = 1;
}
