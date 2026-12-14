import { useEffect, useState } from 'react';
import { characterById, entityById } from '../core/content';
import { isEnd, nextNode, stories, STORY_XP, type Story } from '../core/stories';
import { useStore } from '../core/store';
import { Creature } from '../characters/Creature';
import { href } from './useHashRoute';

export function Stories({ id }: { id?: string }) {
  const { save } = useStore();
  const lang = save.lang;
  const story = stories.find((s) => s.id === id);
  if (story) return <Reader key={story.id} story={story} />;
  const hu = lang === 'hu';
  return (
    <section aria-labelledby="st-h">
      <h1 id="st-h">{hu ? 'MicroStories – tudományos történetek' : 'MicroStories – science stories'}</h1>
      <p className="muted">{hu ? 'Válaszd ki az utat! A mese és a tény külön jelölve van.' : 'Choose your path! Story and fact are labelled separately.'}</p>
      <ul className="cards">
        {stories.map((s) => (
          <li key={s.id}>
            <a className="card" href={href('stories', s.id)}>
              <strong>{s.title[lang]}</strong>
              {save.storiesDone.includes(s.id) && <span className="badge ok">✓ {hu ? 'elolvasva' : 'finished'}</span>}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Reader({ story }: { story: Story }) {
  const { save, update, addXp } = useStore();
  const lang = save.lang;
  const hu = lang === 'hu';
  const [nodeId, setNodeId] = useState('start');
  const [chosen, setChosen] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const node = story.nodes[nodeId]!;
  const ch = story.characterId ? characterById(story.characterId) : undefined;
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const end = isEnd(story, nodeId);
  const ent = node.entityId ? entityById(node.entityId) : undefined;

  useEffect(() => () => { if (canSpeak) window.speechSynthesis.cancel(); }, [canSpeak]);

  const speak = () => {
    if (!canSpeak) return;
    if (speaking) { window.speechSynthesis.cancel(); setSpeaking(false); return; }
    const u = new SpeechSynthesisUtterance(node.text[lang]);
    u.lang = hu ? 'hu-HU' : 'en-US';
    u.onend = () => setSpeaking(false); u.onerror = () => setSpeaking(false);
    setSpeaking(true); window.speechSynthesis.speak(u);
  };
  const go = (i: number) => {
    const n = nextNode(story, nodeId, i);
    if (n) { window.speechSynthesis?.cancel?.(); setSpeaking(false); setNodeId(n); }
  };
  const finish = () => {
    setChecked(true);
    if (!save.storiesDone.includes(story.id)) {
      addXp(STORY_XP);
      update({ storiesDone: [...save.storiesDone, story.id] });
    }
  };
  const q = node.question;

  return (
    <article aria-labelledby="rd-h">
      <p><a href={href('stories')}>← {hu ? 'Vissza a történetekhez' : 'Back to stories'}</a></p>
      <h1 id="rd-h">{story.title[lang]}</h1>
      <div className="story-box">
        {ch && <Creature character={ch} state={end ? 'happy' : nodeId === 'start' ? 'curious' : 'idle'} size={120} title={story.title[lang]} />}
        <div>
          <p className="story-text"><span className="badge kind-artistic">{hu ? 'Mese' : 'Story'}</span> {node.text[lang]}</p>
          {node.fact && <p className="story-fact"><span className="badge kind-fact">{hu ? 'Tudomány' : 'Science'}</span> {node.fact[lang]}</p>}
          {ent && <p><a href={href('dex', ent.slug)}>MicroDex: {ent.name[lang]} →</a></p>}
          <div className="row">
            <button type="button" onClick={speak} disabled={!canSpeak} aria-pressed={speaking}>{speaking ? (hu ? 'Leállítás' : 'Stop') : (hu ? 'Felolvasás' : 'Read aloud')}</button>
          </div>
        </div>
      </div>

      {node.choices && (
        <ul className="choices" aria-label={hu ? 'Válassz utat' : 'Choose a path'}>
          {node.choices.map((c, i) => (
            <li key={i}><button type="button" onClick={() => go(i)}>{c.label[lang]}</button></li>
          ))}
        </ul>
      )}

      {q && (
        <fieldset>
          <legend>{q.q[lang]}</legend>
          {q.options.map((o, i) => (
            <label key={i} className={`opt ${checked ? (i === q.correct ? 'right' : i === chosen ? 'wrong' : '') : ''}`}>
              <input type="radio" name="sq" checked={chosen === i} disabled={checked} onChange={() => setChosen(i)} />
              {o[lang]}
            </label>
          ))}
          {!checked ? <button type="button" disabled={chosen === null} onClick={finish}>{hu ? 'Ellenőrzés' : 'Check'}</button>
            : <p role="status"><strong>{chosen === q.correct ? (hu ? 'Helyes! ' : 'Correct! ') : (hu ? 'Nem egészen. ' : 'Not quite. ')}</strong>{q.why[lang]}</p>}
        </fieldset>
      )}
      {end && !q && <p>{hu ? 'Vége.' : 'The end.'}</p>}
      {end && <div className="row"><button type="button" onClick={() => { setNodeId('start'); setChosen(null); setChecked(false); }}>{hu ? 'Újrakezdés' : 'Start again'}</button></div>}
    </article>
  );
}
