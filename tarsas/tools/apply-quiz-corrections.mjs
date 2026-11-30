// Helyi szerkesztői javítások: újraimportáláskor is maradjanak meg az azonosítók.
import {readFileSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const corrections = JSON.parse(readFileSync(new URL('../../docs/content-audit/quiz-corrections.json', import.meta.url), 'utf8'));
export function applyCorrections(records) {
  const byId = new Map(records.map(q => [q.id, q]));
  for (const edit of corrections) {
    const q = byId.get(edit.id);
    if (!q) throw Error(`Hiányzó javítandó kérdés: ${edit.id}`);
    // Idegen vagy később módosított szöveget ne írjunk felül csendben.
    const current = JSON.stringify({text:q.text, answers:q.answers});
    if (![edit.before, edit.after].some(v => JSON.stringify(v) === current)) throw Error(`Ütköző szerkesztés: ${edit.id}`);
  }
  return records.map(q => {
    const edit = corrections.find(e => e.id === q.id);
    return edit ? {...q, ...edit.after} : q;
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const url = new URL('../kozos-kviz/bank/questions.mjs', import.meta.url);
  const {BANK} = await import(url);
  writeFileSync(url, 'export const BANK='+JSON.stringify(applyCorrections(BANK))+';\n');
  console.log(`${corrections.length} szerkesztői javítás alkalmazva; ${BANK.length} rekord.`);
}
