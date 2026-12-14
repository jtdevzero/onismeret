import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../core/store';
import type { Lang } from '../core/types';
import { LineChart } from './LineChart';
import {
  GENOTYPES, diffusionInit, diffusionStep, leftFraction, lvEquilibrium, lvSeries, osmosisEquilibrium, osmosisSeries,
  osmosisState, photoCurve, photoRate, punnett, sampleOffspring, type Genotype,
} from './sims';
import { SIM_TEXTS, type SimText } from './texts';
import { href } from '../ui/useHashRoute';
import { MiniQuiz } from '../ui/MiniQuiz';
import { exportStage } from './exportImage';
import { Communities, Crystals, Division, Fermentation, Hygiene, Nutrients, Selection, Structure } from './Lab2';

const SEED = 20240611; // fixed seed: "deterministic test mode" is the default for reproducibility

const L = (lang: Lang) => (lang === 'hu'
  ? { goal: 'Tanulási cél', intro: 'Bevezetés', explain: 'Magyarázat', limits: 'A modell korlátai', quiz: 'Kvíz', reset: 'Visszaállítás', check: 'Ellenőrzés', right: 'Helyes! ', wrong: 'Nem egészen. ', back: 'Vissza a laborhoz', title: 'MicroLab – oktatási szimulációk', hint: 'Absztrakt, biztonságos oktatási modellek. Nem kórokozó-tenyésztés, nem laboratóriumi protokoll.', open: 'Megnyitás', det: 'Rögzített véletlen mag (ugyanaz a lefutás minden alkalommal)' }
  : { goal: 'Learning goal', intro: 'Introduction', explain: 'Explanation', limits: 'Model limits', quiz: 'Quiz', reset: 'Reset', check: 'Check', right: 'Correct! ', wrong: 'Not quite. ', back: 'Back to lab', title: 'MicroLab – educational simulations', hint: 'Abstract, safe teaching models. Not pathogen culturing, not a laboratory protocol.', open: 'Open', det: 'Fixed random seed (the same run every time)' });

export function Lab({ id }: { id?: string }) {
  const { save } = useStore();
  const lang = save.lang;
  const tx = L(lang);
  const sim = SIM_TEXTS.find((s) => s.id === id);
  if (!sim) {
    return (
      <section aria-labelledby="lab-h">
        <h1 id="lab-h">{tx.title}</h1>
        <p className="muted">{tx.hint}</p>
        <ul className="cards">
          {SIM_TEXTS.map((s) => (
            <li key={s.id}>
              <a className="card" href={href('lab', s.id)}><strong>{s.title[lang]}</strong><span>{s.goal[lang]}</span></a>
            </li>
          ))}
          <li><a className="card" href={href('scope')}><strong>{lang === 'hu' ? 'Mikroszkópos megfigyelés' : 'Microscope observation'}</strong><span>{lang === 'hu' ? 'A MicroScope modulban.' : 'In the MicroScope module.'}</span></a></li>
          <li><a className="card" href={href('immune')}><strong>{lang === 'hu' ? 'Immunválasz' : 'Immune response'}</strong><span>{lang === 'hu' ? 'Az Immune Nexus modulban.' : 'In the Immune Nexus module.'}</span></a></li>
        </ul>
      </section>
    );
  }
  return <SimPage key={sim.id} sim={sim} />;
}

function SimPage({ sim }: { sim: SimText }) {
  const { save, addXp } = useStore();
  const lang = save.lang;
  const tx = L(lang);
  const [resetKey, setResetKey] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const saveImage = () => {
    if (stage.current) void exportStage(stage.current, sim.title[lang], `MICROVITA NEXUS · ${lang === 'hu' ? 'oktatási modell, nem mérési adat' : 'teaching model, not measured data'}`);
  };
  return (
    <section aria-labelledby="sim-h">
      <p><a href={href('lab')}>← {tx.back}</a></p>
      <h1 id="sim-h">{sim.title[lang]}</h1>
      <p><strong>{tx.goal}:</strong> {sim.goal[lang]}</p>
      <p><strong>{tx.intro}:</strong> {sim.intro[lang]}</p>
      <div className="stage sim-stage" key={resetKey} ref={stage}>
        {sim.id === 'diffusion' && <Diffusion lang={lang} />}
        {sim.id === 'osmosis' && <Osmosis lang={lang} />}
        {sim.id === 'photosynthesis' && <Photo lang={lang} />}
        {sim.id === 'ecology' && <Ecology lang={lang} />}
        {sim.id === 'genetics' && <Genetics lang={lang} />}
        {sim.id === 'division' && <Division lang={lang} />}
        {sim.id === 'structure' && <Structure lang={lang} />}
        {sim.id === 'fermentation' && <Fermentation lang={lang} />}
        {sim.id === 'hygiene' && <Hygiene lang={lang} />}
        {sim.id === 'selection' && <Selection lang={lang} />}
        {sim.id === 'communities' && <Communities lang={lang} />}
        {sim.id === 'nutrients' && <Nutrients lang={lang} />}
        {sim.id === 'crystals' && <Crystals lang={lang} />}
      </div>
      <div className="row"><button type="button" onClick={() => setResetKey((k) => k + 1)}>{tx.reset}</button> <button type="button" onClick={saveImage}>{lang === 'hu' ? 'Mentés képként' : 'Save as image'}</button></div>
      <p className="muted">{tx.det}</p>
      <h2>{tx.explain}</h2>
      <p>{sim.explain[lang]}</p>
      <h2>{tx.limits}</h2>
      <p>{sim.limits[lang]}</p>
      <h2>{tx.quiz}</h2>
      {sim.quiz.map((_, i) => <SimQuiz key={i} sim={sim} idx={i} lang={lang} onDone={addXp} />)}
    </section>
  );
}

function SimQuiz({ sim, idx }: { sim: SimText; idx: number; lang: Lang; onDone: (xp: number) => void }) {
  return <MiniQuiz qkey={`lab_${sim.id}_${idx}`} item={sim.quiz[idx]!} />;
}

/* ---- individual simulations ---- */

function Diffusion({ lang }: { lang: Lang }) {
  const [n, setN] = useState(300);
  const [speed, setSpeed] = useState(0.03);
  const [running, setRunning] = useState(true);
  const [state, setState] = useState(() => diffusionInit(300, SEED));
  const [hist, setHist] = useState<{ x: number; y: number }[]>([{ x: 0, y: 100 }]);
  const cv = useRef<HTMLCanvasElement>(null);
  const first = useRef(true);
  const cur = useRef(state);
  cur.current = state;
  useEffect(() => { if (first.current) { first.current = false; return; } setState(diffusionInit(n, SEED)); setHist([{ x: 0, y: 100 }]); }, [n]);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const nx = diffusionStep(cur.current, speed, SEED); // pure step; no side effects inside state updaters
      cur.current = nx;
      setState(nx);
      setHist((h) => [...h.slice(-199), { x: nx.step, y: leftFraction(nx) * 100 }]);
    }, 60);
    return () => clearInterval(id);
  }, [running, speed]);
  useEffect(() => {
    const ctx = cv.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 300, 300);
    ctx.fillStyle = '#5b3fa0';
    for (const p of state.particles) ctx.fillRect(p.x * 298, p.y * 298, 3, 3);
    ctx.strokeStyle = '#888'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(150, 0); ctx.lineTo(150, 300); ctx.stroke();
  }, [state]);
  const frac = Math.round(leftFraction(state) * 100);
  const hu = lang === 'hu';
  return (
    <div>
      <canvas ref={cv} width={300} height={300} role="img" aria-label={hu ? `Részecskék a dobozban, bal oldalon ${frac}%` : `Particles in the box, ${frac}% on the left`} className="sim-canvas" />
      <p role="status">{hu ? 'Bal oldali részarány' : 'Left-side share'}: <strong>{frac}%</strong></p>
      <div className="row">
        <label className="field"><span>{hu ? 'Részecskék száma' : 'Number of particles'}: {n}</span><input type="range" min={50} max={1000} step={50} value={n} onChange={(e) => setN(Number(e.target.value))} /></label>
        <label className="field"><span>{hu ? 'Sebesség (hőmérséklet)' : 'Speed (temperature)'}: {speed.toFixed(2)}</span><input type="range" min={0.005} max={0.08} step={0.005} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} /></label>
        <button type="button" aria-pressed={running} onClick={() => setRunning(!running)}>{running ? (hu ? 'Szünet' : 'Pause') : (hu ? 'Folytatás' : 'Resume')}</button>
      </div>
      <LineChart title={hu ? 'Bal oldali részarány az időben' : 'Left-side share over time'} xLabel={hu ? 'lépés' : 'step'} yLabel="%" series={[{ name: hu ? 'bal oldal' : 'left side', color: '#5b3fa0', points: hist }]} />
    </div>
  );
}

function Osmosis({ lang }: { lang: Lang }) {
  const hu = lang === 'hu';
  const [outside, setOutside] = useState(0.5);
  const params = { outside, inside0: 1, permeability: 0.5 };
  const series = useMemo(() => osmosisSeries(params, 120).map((y, i) => ({ x: i * 0.1, y })), [outside]);
  const state = osmosisState(params);
  const eq = osmosisEquilibrium(params);
  const final = series[series.length - 1]!.y;
  const label = { shrinks: hu ? 'zsugorodik' : 'shrinks', stable: hu ? 'változatlan' : 'stays the same', swells: hu ? 'duzzad' : 'swells' }[state];
  const r = 30 + final * 30;
  return (
    <div>
      <svg viewBox="0 0 200 120" className="sim-canvas" role="img" aria-label={hu ? `Modellsejt, relatív térfogat ${final.toFixed(2)}` : `Model cell, relative volume ${final.toFixed(2)}`}>
        <circle cx="100" cy="60" r={Math.min(58, r / 1.4)} fill="#bfe3d0" stroke="#2a7a55" strokeWidth="3" />
        <text x="100" y="64" textAnchor="middle" fontSize="12" fill="#14202b">{final.toFixed(2)}</text>
      </svg>
      <label className="field"><span>{hu ? 'Külső oldat töménysége' : 'Outside concentration'}: {outside.toFixed(2)} ({hu ? 'belül: 1,00' : 'inside: 1.00'})</span>
        <input type="range" min={0.2} max={2} step={0.05} value={outside} onChange={(e) => setOutside(Number(e.target.value))} /></label>
      <p role="status">{hu ? 'Eredmény: a modellsejt' : 'Result: the model cell'} <strong>{label}</strong> ({hu ? 'egyensúlyi térfogat' : 'equilibrium volume'} ≈ {eq.toFixed(2)})</p>
      <LineChart title={hu ? 'Relatív térfogat az időben' : 'Relative volume over time'} xLabel={hu ? 'idő' : 'time'} yLabel={hu ? 'térfogat' : 'volume'} series={[{ name: hu ? 'térfogat' : 'volume', color: '#2a7a55', points: series }]} />
    </div>
  );
}

function Photo({ lang }: { lang: Lang }) {
  const hu = lang === 'hu';
  const [light, setLight] = useState(3);
  const [co2, setCo2] = useState(2);
  const pmax = 8;
  const { rate, limiter } = photoRate({ light, co2, pmax });
  const curve = useMemo(() => photoCurve(co2, pmax), [co2]);
  const name = { light: hu ? 'a fény' : 'light', co2: 'CO₂', capacity: hu ? 'a rendszer kapacitása' : 'system capacity' }[limiter];
  return (
    <div>
      <div className="row">
        <label className="field"><span>{hu ? 'Fényerő' : 'Light'}: {light.toFixed(1)}</span><input type="range" min={0} max={10} step={0.5} value={light} onChange={(e) => setLight(Number(e.target.value))} /></label>
        <label className="field"><span>CO₂: {co2.toFixed(1)}</span><input type="range" min={0} max={6} step={0.25} value={co2} onChange={(e) => setCo2(Number(e.target.value))} /></label>
      </div>
      <p role="status">{hu ? 'Sebesség' : 'Rate'}: <strong>{rate.toFixed(1)}</strong> — {hu ? 'korlátozó tényező' : 'limiting factor'}: <strong>{name}</strong></p>
      <LineChart title={hu ? 'Sebesség a fényerő függvényében' : 'Rate versus light'} xLabel={hu ? 'fényerő' : 'light'} yLabel={hu ? 'sebesség' : 'rate'} series={[{ name: `CO₂ = ${co2.toFixed(1)}`, color: '#2a7a55', points: curve }]} />
    </div>
  );
}

function Ecology({ lang }: { lang: Lang }) {
  const hu = lang === 'hu';
  const [a, setA] = useState(1);
  const [b, setB] = useState(0.1);
  const [c, setC] = useState(0.075);
  const [d, setD] = useState(1.5);
  const p = { a, b, c, d, prey0: 10, pred0: 5 };
  const data = useMemo(() => lvSeries(p, 3000, 0.01).filter((_, i) => i % 15 === 0), [a, b, c, d]);
  const eq = lvEquilibrium(p);
  return (
    <div>
      <div className="row">
        <label className="field"><span>{hu ? 'Zsákmány szaporodása' : 'Prey growth'}: {a.toFixed(2)}</span><input type="range" min={0.5} max={1.5} step={0.05} value={a} onChange={(e) => setA(Number(e.target.value))} /></label>
        <label className="field"><span>{hu ? 'Ragadozás mértéke' : 'Predation rate'}: {b.toFixed(2)}</span><input type="range" min={0.05} max={0.2} step={0.01} value={b} onChange={(e) => setB(Number(e.target.value))} /></label>
        <label className="field"><span>{hu ? 'Ragadozó hatékonysága' : 'Predator efficiency'}: {c.toFixed(3)}</span><input type="range" min={0.03} max={0.15} step={0.005} value={c} onChange={(e) => setC(Number(e.target.value))} /></label>
        <label className="field"><span>{hu ? 'Ragadozó pusztulása' : 'Predator death'}: {d.toFixed(2)}</span><input type="range" min={0.5} max={2.5} step={0.1} value={d} onChange={(e) => setD(Number(e.target.value))} /></label>
      </div>
      <p role="status">{hu ? 'Egyensúlyi pont' : 'Equilibrium'}: {hu ? 'zsákmány' : 'prey'} ≈ {eq.prey.toFixed(1)}, {hu ? 'ragadozó' : 'predator'} ≈ {eq.pred.toFixed(1)}</p>
      <LineChart title={hu ? 'Populációk az időben' : 'Populations over time'} xLabel={hu ? 'idő' : 'time'} yLabel={hu ? 'egyedszám (absztrakt)' : 'count (abstract)'}
        series={[{ name: hu ? 'zsákmány' : 'prey', color: '#2a7a55', points: data.map((x) => ({ x: x.t, y: x.prey })) }, { name: hu ? 'ragadozó' : 'predator', color: '#c0392b', points: data.map((x) => ({ x: x.t, y: x.pred })) }]} />
    </div>
  );
}

function Genetics({ lang }: { lang: Lang }) {
  const hu = lang === 'hu';
  const [p1, setP1] = useState<Genotype>('Aa');
  const [p2, setP2] = useState<Genotype>('Aa');
  const [n, setN] = useState(20);
  const pun = punnett(p1, p2);
  const sample = sampleOffspring(p1, p2, n, SEED);
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  return (
    <div>
      <div className="row">
        <label className="field"><span>{hu ? '1. szülő' : 'Parent 1'}</span><select value={p1} onChange={(e) => setP1(e.target.value as Genotype)}>{GENOTYPES.map((g) => <option key={g}>{g}</option>)}</select></label>
        <label className="field"><span>{hu ? '2. szülő' : 'Parent 2'}</span><select value={p2} onChange={(e) => setP2(e.target.value as Genotype)}>{GENOTYPES.map((g) => <option key={g}>{g}</option>)}</select></label>
        <label className="field"><span>{hu ? 'Minta mérete' : 'Sample size'}: {n}</span><input type="range" min={4} max={400} step={4} value={n} onChange={(e) => setN(Number(e.target.value))} /></label>
      </div>
      <table className="cmp" data-testid="punnett"><caption>{hu ? 'Punnett-tábla' : 'Punnett square'}</caption>
        <thead><tr><td></td>{p2.split('').map((g, i) => <th key={i} scope="col">{g}</th>)}</tr></thead>
        <tbody>{pun.cells.map((row, i) => <tr key={i}><th scope="row">{p1[i]}</th>{row.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table>
      <p role="status">{hu ? 'Várt' : 'Expected'}: AA {pct(pun.ratios.AA)}, Aa {pct(pun.ratios.Aa)}, aa {pct(pun.ratios.aa)} — {hu ? 'domináns jelleg' : 'dominant trait'} {pct(pun.dominantShare)}</p>
      <p role="status" data-testid="sample">{hu ? 'Minta' : 'Sample'} (n={n}): AA {sample.AA}, Aa {sample.Aa}, aa {sample.aa}</p>
    </div>
  );
}
