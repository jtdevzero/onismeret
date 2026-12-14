import { QUESTS, isDone, treeProgress, type Tree } from '../core/quests';
import { useStore } from '../core/store';

const TREES: { id: Tree; hu: string; en: string }[] = [
  { id: 'explorer', hu: 'Felfedező ág', en: 'Explorer branch' },
  { id: 'scientist', hu: 'Tudós ág', en: 'Scientist branch' },
  { id: 'storyteller', hu: 'Mesemondó ág', en: 'Storyteller branch' },
];

export function Quest() {
  const { save } = useStore();
  const lang = save.lang;
  const hu = lang === 'hu';
  const total = QUESTS.filter((q) => isDone(q, save)).length;
  return (
    <section aria-labelledby="q-h">
      <h1 id="q-h">MicroQuest</h1>
      <p className="muted">{hu ? 'Küldetések és készségfa. Nincs időzítő, nincs büntetés, a haladás csak ezen az eszközön él.' : 'Quests and a skill tree. No timers, no penalties; progress lives only on this device.'}</p>
      <p role="status" data-testid="quest-total">{hu ? 'Teljesített küldetés' : 'Quests completed'}: <strong>{total}/{QUESTS.length}</strong></p>
      {TREES.map((tr) => {
        const p = treeProgress(tr.id, save);
        return (
          <div key={tr.id}>
            <h2>{tr[lang]} <span className="badge">{p.done}/{p.total}</span></h2>
            <ul className="quests">
              {QUESTS.filter((q) => q.tree === tr.id).map((q) => {
                const v = Math.min(q.value(save), q.goal);
                const done = isDone(q, save);
                return (
                  <li key={q.id} className={done ? 'quest done' : 'quest'}>
                    <strong>{q.title[lang]}</strong> {done && <span className="badge ok">✓ {hu ? 'kész' : 'done'}</span>}
                    <div>{q.desc[lang]}</div>
                    <progress max={q.goal} value={v} aria-label={`${q.title[lang]}: ${v}/${q.goal}`} /> <span className="muted">{v}/{q.goal}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
