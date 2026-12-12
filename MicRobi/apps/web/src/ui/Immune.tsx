import { useMemo, useState } from 'react';
import { entities } from '../core/content';
import { antibodySeries, peakOf } from '../core/immune';
import { useStore } from '../core/store';
import type { Bilingual } from '../core/types';
import { LineChart } from '../lab/LineChart';
import { MiniQuiz, type MiniQ } from './MiniQuiz';
import { href } from './useHashRoute';

const B = (hu: string, en: string): Bilingual => ({ hu, en });

interface Actor { kind: 'invader' | 'macro' | 'dendritic' | 'tcell' | 'bcell' | 'antibody' | 'memory'; x: number; y: number }
interface Step { title: Bilingual; text: Bilingual; simple: Bilingual; actors: Actor[] }

const COLORS: Record<Actor['kind'], string> = { invader: '#9a9a9a', macro: '#6f8fd8', dendritic: '#e8913a', tcell: '#46b06b', bcell: '#d8b72f', antibody: '#7d4fd0', memory: '#46b06b' };
const LABELS: Record<Actor['kind'], Bilingual> = {
  invader: B('idegen részecske', 'foreign particle'), macro: B('makrofág', 'macrophage'), dendritic: B('dendritikus sejt', 'dendritic cell'),
  tcell: B('T-sejt', 'T cell'), bcell: B('B-sejt', 'B cell'), antibody: B('antitest', 'antibody'), memory: B('memóriasejt', 'memory cell'),
};

const STEPS: Step[] = [
  { title: B('1. Határ: bőr és nyálkahártya', '1. The border: skin and mucous membranes'),
    text: B('A bőr és a nyálkahártyák fizikai gátat adnak, a nyák és a könny pedig segít kimosni az idegen részecskéket. Ez az első védvonal.', 'Skin and mucous membranes form a physical barrier, and mucus and tears help wash foreign particles away. This is the first line of defence.'),
    simple: B('A bőrünk olyan, mint egy vár fala. Sok mindent kint tart.', 'Our skin is like a castle wall. It keeps lots of things out.'),
    actors: [{ kind: 'invader', x: 60, y: 60 }, { kind: 'invader', x: 100, y: 90 }] },
  { title: B('2. Veleszületett válasz: makrofág', '2. Innate response: macrophage'),
    text: B('Ha valami átjut, a makrofágok bekebelezik (fagocitózis). Ez gyors, nem specifikus válasz.', 'If something gets through, macrophages engulf it (phagocytosis). This is a fast, non-specific response.'),
    simple: B('A makrofág egy nagy „evő” sejt: bekapja a szemetet.', 'A macrophage is a big “eater” cell: it gobbles up rubbish.'),
    actors: [{ kind: 'invader', x: 90, y: 90 }, { kind: 'macro', x: 130, y: 90 }] },
  { title: B('3. Bemutatás: dendritikus sejt', '3. Presenting: dendritic cell'),
    text: B('A dendritikus sejt az idegen részecske egy darabját (antigént) viszi a nyirokcsomóba, és megmutatja a T-sejteknek.', 'A dendritic cell carries a piece of the foreign particle (an antigen) to a lymph node and shows it to T cells.'),
    simple: B('A dendritikus sejt megmutatja a többieknek, mit talált.', 'The dendritic cell shows the others what it found.'),
    actors: [{ kind: 'dendritic', x: 100, y: 90 }, { kind: 'tcell', x: 160, y: 60 }] },
  { title: B('4. Adaptív válasz: T-sejtek', '4. Adaptive response: T cells'),
    text: B('Az antigént felismerő T-sejt aktiválódik és szaporodik. A segítő T-sejtek irányítják, az ölő (citotoxikus) T-sejtek a megfertőzött sejteket pusztítják.', 'The T cell that recognises the antigen is activated and multiplies. Helper T cells coordinate; cytotoxic T cells destroy infected cells.'),
    simple: B('A T-sejtek „tanulnak” és sokasodnak.', 'T cells “learn” and multiply.'),
    actors: [{ kind: 'tcell', x: 70, y: 70 }, { kind: 'tcell', x: 110, y: 100 }, { kind: 'tcell', x: 150, y: 70 }] },
  { title: B('5. Antitestek: B-sejtek', '5. Antibodies: B cells'),
    text: B('A B-sejtek a segítő T-sejtek jelére antitesteket termelnek, amelyek az antigénhez kötődnek.', 'On a signal from helper T cells, B cells make antibodies that bind the antigen.'),
    simple: B('A B-sejtek apró „kulcsokat” (antitesteket) gyártanak.', 'B cells make tiny “keys” (antibodies).'),
    actors: [{ kind: 'bcell', x: 70, y: 90 }, { kind: 'antibody', x: 110, y: 70 }, { kind: 'antibody', x: 130, y: 100 }, { kind: 'antibody', x: 155, y: 75 }, { kind: 'invader', x: 170, y: 95 }] },
  { title: B('6. Emlékezet', '6. Memory'),
    text: B('Egyes B- és T-sejtek memóriasejtként megmaradnak. Ugyanazzal az antigénnel való újabb találkozáskor a válasz gyorsabb és erősebb.', 'Some B and T cells remain as memory cells. On meeting the same antigen again the response is faster and stronger.'),
    simple: B('A memóriasejtek emlékeznek: legközelebb gyorsabbak.', 'Memory cells remember: next time they are faster.'),
    actors: [{ kind: 'memory', x: 90, y: 90 }, { kind: 'memory', x: 130, y: 80 }] },
];

const CELLS: { id: string; name: Bilingual; role: Bilingual; entity?: string }[] = [
  { id: 'macro', name: B('Makrofág', 'Macrophage'), role: B('Bekebelezi a törmeléket és a kórokozókat; antigént mutat be.', 'Engulfs debris and pathogens; presents antigen.'), entity: 'ent_macrophage' },
  { id: 'neutro', name: B('Neutrofil', 'Neutrophil'), role: B('Gyors, bőségesen jelen lévő fehérvérsejt: a fertőzés helyére siet, és bekebelezi a kórokozókat.', 'A fast, abundant white blood cell: rushes to the site of infection and engulfs pathogens.') },
  { id: 'dendr', name: B('Dendritikus sejt', 'Dendritic cell'), role: B('Összeköti a veleszületett és az adaptív immunitást: antigént mutat be a T-sejteknek.', 'Links innate and adaptive immunity: presents antigen to T cells.') },
  { id: 'tcell', name: B('T-sejt', 'T cell'), role: B('Antigént ismer fel; segít vagy megfertőzött sejteket pusztít.', 'Recognises antigen; helps or destroys infected cells.'), entity: 'ent_t_cell' },
  { id: 'bcell', name: B('B-sejt', 'B cell'), role: B('Antitesteket termel; memóriasejtekké is válhat.', 'Makes antibodies; can also become memory cells.') },
  { id: 'anti', name: B('Antitest', 'Antibody'), role: B('Y alakú fehérje, amely egy adott antigénhez kötődik, és segít annak eltávolításában.', 'A Y-shaped protein that binds a specific antigen and helps remove it.') },
];

const QUIZ: MiniQ[] = [
  { q: B('Melyik az első védvonal?', 'Which is the first line of defence?'), options: [B('Bőr és nyálkahártya', 'Skin and mucous membranes'), B('Memóriasejtek', 'Memory cells'), B('Antitestek', 'Antibodies')], correct: 0, why: B('A fizikai gátak (bőr, nyálkahártya) a legelső védelem.', 'Physical barriers (skin, mucous membranes) are the very first defence.') },
  { q: B('Mit csinál a makrofág?', 'What does a macrophage do?'), options: [B('Bekebelezi a törmeléket és a kórokozókat.', 'Engulfs debris and pathogens.'), B('Oxigént szállít.', 'Carries oxygen.'), B('Antitestet termel.', 'Makes antibodies.')], correct: 0, why: B('Fagocita, a veleszületett immunitás sejtje.', 'It is a phagocyte, a cell of innate immunity.') },
  { q: B('Miért gyorsabb a második találkozás ugyanazzal az antigénnel?', 'Why is the second encounter with the same antigen faster?'), options: [B('Immunmemória (memóriasejtek) miatt.', 'Because of immune memory (memory cells).'), B('Mert az antigén gyengébb.', 'Because the antigen is weaker.'), B('Véletlenül.', 'By chance.')], correct: 0, why: B('A memóriasejtek gyorsabb és erősebb választ adnak.', 'Memory cells give a faster and stronger response.') },
  { q: B('Mi az antitest?', 'What is an antibody?'), options: [B('Y alakú fehérje, amely egy antigénhez kötődik.', 'A Y-shaped protein that binds an antigen.'), B('Egy fajta baktérium.', 'A kind of bacterium.'), B('Egy vérsejt, ami oxigént visz.', 'A blood cell that carries oxygen.')], correct: 0, why: B('Az antitesteket a B-sejtek termelik.', 'Antibodies are made by B cells.') },
];

function Scene({ actors, lang }: { actors: Actor[]; lang: 'hu' | 'en' }) {
  return (
    <svg viewBox="0 0 220 150" className="immune-scene" role="img" aria-label={actors.map((a) => LABELS[a.kind][lang]).join(', ')}>
      <rect width="220" height="150" rx="14" fill="var(--surface)" stroke="var(--line)" strokeWidth="2" />
      {actors.map((a, i) => (
        <g key={i} className="actor">
          {a.kind === 'invader' && <polygon points={`${a.x},${a.y - 12} ${a.x + 12},${a.y + 10} ${a.x - 12},${a.y + 10}`} fill={COLORS.invader} stroke="#555" />}
          {a.kind === 'macro' && <ellipse cx={a.x} cy={a.y} rx={26} ry={22} fill={COLORS.macro} stroke="#365396" strokeWidth="2" />}
          {a.kind === 'dendritic' && <circle cx={a.x} cy={a.y} r={16} fill={COLORS.dendritic} stroke="#a05e12" strokeWidth="2" />}
          {(a.kind === 'tcell' || a.kind === 'bcell') && <circle cx={a.x} cy={a.y} r={13} fill={COLORS[a.kind]} stroke="#2a6a43" strokeWidth="2" />}
          {a.kind === 'memory' && <circle cx={a.x} cy={a.y} r={13} fill="none" stroke={COLORS.memory} strokeWidth="4" />}
          {a.kind === 'antibody' && <path d={`M${a.x - 7},${a.y - 9} L${a.x},${a.y} L${a.x + 7},${a.y - 9} M${a.x},${a.y} L${a.x},${a.y + 10}`} stroke={COLORS.antibody} strokeWidth="3" fill="none" strokeLinecap="round" />}
        </g>
      ))}
    </svg>
  );
}

export function Immune() {
  const { save } = useStore();
  const lang = save.lang;
  const hu = lang === 'hu';
  const [step, setStep] = useState(0);
  const [second, setSecond] = useState(35);
  const little = save.ageMode === 'little';
  const s = STEPS[step]!;
  const primary = useMemo(() => antibodySeries([0], 90), []);
  const both = useMemo(() => antibodySeries([0, second], 90), [second]);
  const peak2 = peakOf(both, second);
  const present = new Set(entities.map((e) => e.id));

  return (
    <section aria-labelledby="im-h">
      <h1 id="im-h">Immune Nexus – {hu ? 'az immunrendszer' : 'the immune system'}</h1>
      <p className="lead">{hu ? 'Nem minden mikroorganizmus ellenség: a legtöbb ártalmatlan vagy hasznos. Az immunrendszer feladata a megkülönböztetés és az egyensúly.' : 'Not every microorganism is an enemy: most are harmless or useful. The immune system\'s job is telling them apart and keeping balance.'}</p>
      <p className="review review-draft" role="note">{hu ? 'Oktatási, egyszerűsített bemutatás. Nem ad diagnózist, gyógyszeradagolást vagy személyre szabott egészségügyi tanácsot.' : 'Simplified educational presentation. It gives no diagnosis, dosing or personal medical advice.'}</p>

      <h2>{hu ? 'Lépésről lépésre' : 'Step by step'}</h2>
      <div className="story-box" data-testid="immune-step">
        <Scene actors={s.actors} lang={lang} />
        <div>
          <h3>{s.title[lang]}</h3>
          <p>{little ? s.simple[lang] : s.text[lang]}</p>
          <div className="row">
            <button type="button" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}>{hu ? 'Előző' : 'Previous'}</button>
            <span role="status">{step + 1} / {STEPS.length}</span>
            <button type="button" onClick={() => setStep(Math.min(STEPS.length - 1, step + 1))} disabled={step === STEPS.length - 1}>{hu ? 'Következő' : 'Next'}</button>
          </div>
        </div>
      </div>

      <h2>{hu ? 'Az immunsejtek' : 'The cast'}</h2>
      <ul className="cards">
        {CELLS.map((c) => (
          <li key={c.id}>
            <div className="card">
              <strong>{c.name[lang]}</strong>
              <span>{c.role[lang]}</span>
              {c.entity && present.has(c.entity) && <a href={href('dex', c.entity.replace('ent_', '').replace(/_/g, '-'))}>MicroDex →</a>}
            </div>
          </li>
        ))}
      </ul>

      <h2>{hu ? 'Immunmemória és védőoltás (elv)' : 'Immune memory and vaccination (principle)'}</h2>
      <p>{hu ? 'Az első találkozás egy antigénnel lassabb és gyengébb választ ad; az ismételt találkozás gyorsabbat és erősebbet. A védőoltások működési elve, hogy az immunrendszer az antigént ártalmatlan formában ismeri meg, és így memóriát épít. Konkrét oltási kérdésekben orvoshoz vagy védőnőhöz fordulj.' : 'A first encounter with an antigen gives a slower, weaker response; a repeat encounter gives a faster, stronger one. The working principle of vaccines is that the immune system meets the antigen in a harmless form and builds memory. For specific vaccination questions, ask a doctor or nurse.'}</p>
      <label className="field"><span>{hu ? 'Második találkozás napja' : 'Day of second encounter'}: {second}</span>
        <input type="range" min={20} max={70} step={1} value={second} onChange={(e) => setSecond(Number(e.target.value))} />
      </label>
      <LineChart title={hu ? 'Antitestszint a napok függvényében (illusztratív modell)' : 'Antibody level over days (illustrative model)'} xLabel={hu ? 'nap' : 'day'} yLabel={hu ? 'relatív szint' : 'relative level'}
        series={[{ name: hu ? 'csak első találkozás' : 'first encounter only', color: '#7d4fd0', points: primary }, { name: hu ? 'második találkozással' : 'with second encounter', color: '#c0392b', points: both }]} />
      <p role="status" data-testid="immune-peak">{hu ? 'A második válasz csúcsa' : 'Peak of second response'}: {peak2.toFixed(1)} ({hu ? 'az első csúcsa' : 'first peak'}: {peakOf(primary).toFixed(1)}) — {hu ? 'tetszőleges egységekben, kvalitatív modell' : 'arbitrary units, qualitative model'}</p>

      <h2>{hu ? 'Gyulladás' : 'Inflammation'}</h2>
      <p>{hu ? 'A gyulladás a szervezet védekező reakciója sérülésre vagy fertőzésre. A klasszikus jelei:' : 'Inflammation is the body\'s protective reaction to injury or infection. Its classic signs:'}</p>
      <ul className="inline">
        {[B('pír', 'redness'), B('hő', 'heat'), B('duzzanat', 'swelling'), B('fájdalom', 'pain')].map((x) => <li key={x.en}><span className="badge">{x[lang]}</span></li>)}
      </ul>
      <p className="muted">{hu ? 'A véráram megnő a területen, az erek áteresztőbbé válnak, így az immunsejtek és a folyadék a szövetbe jut. Tartós vagy erős tünetekkel orvoshoz kell fordulni.' : 'Blood flow to the area increases and vessels become more permeable, letting immune cells and fluid into the tissue. For lasting or strong symptoms, see a doctor.'}</p>

      <h2>{hu ? 'Kvíz' : 'Quiz'}</h2>
      {QUIZ.map((q, i) => <MiniQuiz key={i} qkey={`immune_${i}`} item={q} />)}
    </section>
  );
}
