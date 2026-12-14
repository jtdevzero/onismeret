import { useMemo, useState } from 'react';
import type { Lang } from '../core/types';
import { LineChart } from './LineChart';
import {
  ORGANELLES, cycleSeries, crystalSizeIndex, crystalYield, diversity, enzymeRate, gasSeries, logisticSeries, organellesFor,
  poolTotal, remainingFraction, selectionSeries, solubility, type CellKind,
} from './sims2';

type P = { lang: Lang };
const R = (props: { label: string; value: number; min: number; max: number; step: number; set: (v: number) => void; fmt?: (v: number) => string }) => (
  <label className="field"><span>{props.label}: {props.fmt ? props.fmt(props.value) : props.value}</span>
    <input type="range" min={props.min} max={props.max} step={props.step} value={props.value} onChange={(e) => props.set(Number(e.target.value))} /></label>
);

export function Division({ lang }: P) {
  const hu = lang === 'hu';
  const [td, setTd] = useState(3); const [k, setK] = useState(1000); const [n0, setN0] = useState(5);
  const data = useMemo(() => logisticSeries(n0, k, td, 60), [n0, k, td]);
  return (<div>
    <div className="row"><R label={hu ? 'Kettőződési idő' : 'Doubling time'} value={td} min={1} max={10} step={0.5} set={setTd} />
      <R label={hu ? 'Kapacitás' : 'Capacity'} value={k} min={200} max={5000} step={100} set={setK} />
      <R label={hu ? 'Kezdő sejtszám' : 'Starting cells'} value={n0} min={1} max={50} step={1} set={setN0} /></div>
    <p role="status">{hu ? 'A végén' : 'At the end'}: <strong>{Math.round(data[data.length - 1]!.y)}</strong> {hu ? 'modellsejt' : 'model cells'}</p>
    <LineChart title={hu ? 'Sejtszám az időben' : 'Cell number over time'} xLabel={hu ? 'idő' : 'time'} yLabel={hu ? 'sejtszám' : 'cells'} series={[{ name: hu ? 'sejtszám' : 'cells', color: '#2a7a55', points: data }]} />
  </div>);
}

const ORG_TEXT: Record<string, { name: [string, string]; role: [string, string] }> = {
  membrane: { name: ['Sejtmembrán', 'Cell membrane'], role: ['Határolja a sejtet, szabályozza, mi jut be és ki.', 'Bounds the cell and controls what enters and leaves.'] },
  wall: { name: ['Sejtfal', 'Cell wall'], role: ['Merev külső réteg a növényi sejten: alakot és védelmet ad.', 'A rigid outer layer on plant cells: gives shape and protection.'] },
  nucleus: { name: ['Sejtmag', 'Nucleus'], role: ['A sejt DNS-ét tartalmazza, irányítja a sejt működését.', 'Holds the cell\'s DNA and directs its activity.'] },
  mitochondrion: { name: ['Mitokondrium', 'Mitochondrion'], role: ['A sejtlégzés helye: ATP-t, használható energiát állít elő.', 'Site of cellular respiration: makes ATP, usable energy.'] },
  chloroplast: { name: ['Kloroplasztisz', 'Chloroplast'], role: ['A fotoszintézis helye a növényi sejtekben.', 'Site of photosynthesis in plant cells.'] },
  vacuole: { name: ['Nagy vakuólum', 'Large vacuole'], role: ['Vizet és anyagokat tárol, a növényi sejt feszességét tartja.', 'Stores water and substances and keeps plant cells firm.'] },
  lysosome: { name: ['Lizoszóma', 'Lysosome'], role: ['Emésztőenzimeket tartalmaz, lebontja a sejt hulladékát és a bekebelezett anyagot.', 'Contains digestive enzymes; breaks down waste and engulfed material.'] },
  golgi: { name: ['Golgi-készülék', 'Golgi apparatus'], role: ['Csomagolja és szállítja a sejt termékeit.', 'Packages and ships the cell\'s products.'] },
};
export function Structure({ lang }: P) {
  const hu = lang === 'hu';
  const [kind, setKind] = useState<CellKind>('animal');
  const [sel, setSel] = useState('nucleus');
  const list = organellesFor(kind);
  const cur = list.find((o) => o.id === sel) ?? list[0]!;
  const t = ORG_TEXT[cur.id]!;
  return (<div>
    <div className="row" role="group" aria-label={hu ? 'Sejttípus' : 'Cell type'}>
      <button type="button" aria-pressed={kind === 'animal'} onClick={() => setKind('animal')}>{hu ? 'Állati sejt' : 'Animal cell'}</button>
      <button type="button" aria-pressed={kind === 'plant'} onClick={() => setKind('plant')}>{hu ? 'Növényi sejt' : 'Plant cell'}</button>
    </div>
    <svg viewBox="0 0 220 170" className="sim-canvas" role="img" aria-label={hu ? `${kind === 'plant' ? 'Növényi' : 'Állati'} sejt sematikus ábrája, kiemelve: ${t.name[0]}` : `Schematic ${kind} cell, highlighted: ${t.name[1]}`}>
      {kind === 'plant' ? <rect x="10" y="10" width="200" height="150" rx="14" fill="#e9f5ec" stroke="#2a7a55" strokeWidth="5" /> : <ellipse cx="110" cy="85" rx="100" ry="76" fill="#fdf3e3" stroke="#c58b3a" strokeWidth="4" />}
      {kind === 'plant' && <rect x="16" y="16" width="188" height="138" rx="10" fill="none" stroke="#c58b3a" strokeWidth="2" />}
      {list.filter((o) => o.r > 0).map((o) => (
        <circle key={o.id} cx={o.x} cy={o.y} r={o.r} fill={o.color} stroke={o.id === cur.id ? '#000' : 'none'} strokeWidth="3" opacity={o.id === cur.id ? 1 : 0.7} />
      ))}
    </svg>
    <ul className="chips" aria-label={hu ? 'Sejtalkotók' : 'Organelles'}>
      {list.map((o) => (<li key={o.id}><button type="button" aria-pressed={o.id === cur.id} onClick={() => setSel(o.id)}>{ORG_TEXT[o.id]!.name[hu ? 0 : 1]}</button></li>))}
    </ul>
    <p role="status" data-testid="organelle-info"><strong>{t.name[hu ? 0 : 1]}:</strong> {t.role[hu ? 0 : 1]}</p>
    <p className="muted">{ORGANELLES.length} {hu ? 'sejtalkotó-bejegyzés a modellben' : 'organelle entries in the model'}</p>
  </div>);
}

export function Fermentation({ lang }: P) {
  const hu = lang === 'hu';
  const [temp, setTemp] = useState(35); const [sugar, setSugar] = useState(5);
  const data = useMemo(() => gasSeries(temp, sugar), [temp, sugar]);
  const rate = enzymeRate(temp);
  return (<div>
    <div className="row"><R label={hu ? 'Hőmérséklet (°C)' : 'Temperature (°C)'} value={temp} min={0} max={60} step={1} set={setTemp} />
      <R label={hu ? 'Cukor (egység)' : 'Sugar (units)'} value={sugar} min={0} max={10} step={0.5} set={setSugar} /></div>
    <p role="status">{hu ? 'Relatív sebesség' : 'Relative rate'}: <strong>{(rate * 100).toFixed(0)}%</strong> · {hu ? 'gáz 60 perc után' : 'gas after 60 min'}: <strong>{data[data.length - 1]!.y.toFixed(1)}</strong></p>
    <LineChart title={hu ? 'Felszabaduló gáz az időben' : 'Released gas over time'} xLabel={hu ? 'perc' : 'minutes'} yLabel={hu ? 'gáz (egység)' : 'gas (units)'} series={[{ name: hu ? 'gáz' : 'gas', color: '#d8742a', points: data }]} />
  </div>);
}

export function Hygiene({ lang }: P) {
  const hu = lang === 'hu';
  const [secs, setSecs] = useState(10); const [cov, setCov] = useState(0.7); const [soap, setSoap] = useState(true);
  const pts = (s: boolean) => Array.from({ length: 31 }, (_, t) => ({ x: t, y: remainingFraction(t, cov, s) * 100 }));
  const now = remainingFraction(secs, cov, soap) * 100;
  return (<div>
    <div className="row"><R label={hu ? 'Mosás ideje (mp)' : 'Washing time (s)'} value={secs} min={0} max={30} step={1} set={setSecs} />
      <R label={hu ? 'Alaposság' : 'Thoroughness'} value={cov} min={0.2} max={1} step={0.05} set={setCov} fmt={(v) => `${Math.round(v * 100)}%`} />
      <label className="opt"><input type="checkbox" checked={soap} onChange={(e) => setSoap(e.target.checked)} /> {hu ? 'Szappannal' : 'With soap'}</label></div>
    <p role="status" data-testid="hyg-now">{hu ? 'A modellben megmaradó hányad' : 'Fraction remaining in the model'}: <strong>{now.toFixed(0)}%</strong></p>
    <LineChart title={hu ? 'Megmaradó hányad az idő függvényében' : 'Remaining fraction over time'} xLabel={hu ? 'másodperc' : 'seconds'} yLabel="%" series={[{ name: hu ? 'szappannal' : 'with soap', color: '#2a7a55', points: pts(true) }, { name: hu ? 'szappan nélkül' : 'without soap', color: '#c0392b', points: pts(false) }]} />
  </div>);
}

export function Selection({ lang }: P) {
  const hu = lang === 'hu';
  const [p0, setP0] = useState(1); const [pressure, setPressure] = useState(0.5); const [cost, setCost] = useState(0.05);
  const data = useMemo(() => selectionSeries(p0 / 100, pressure, cost, 40), [p0, pressure, cost]);
  return (<div>
    <div className="row"><R label={hu ? 'Kezdeti „tűrő” arány' : 'Starting “tolerant” share'} value={p0} min={0.1} max={20} step={0.1} set={setP0} fmt={(v) => `${v}%`} />
      <R label={hu ? 'Nyomás' : 'Pressure'} value={pressure} min={0} max={0.9} step={0.05} set={setPressure} />
      <R label={hu ? 'A tulajdonság ára' : 'Cost of the trait'} value={cost} min={0} max={0.5} step={0.01} set={setCost} /></div>
    <p role="status">{hu ? '40 nemzedék után a tűrő arány' : 'After 40 generations the tolerant share'}: <strong>{data[data.length - 1]!.y.toFixed(1)}%</strong></p>
    <LineChart title={hu ? 'Tűrő pontok aránya' : 'Share of tolerant dots'} xLabel={hu ? 'nemzedék' : 'generation'} yLabel="%" series={[{ name: hu ? 'tűrő' : 'tolerant', color: '#7d4fd0', points: data }]} />
  </div>);
}

export function Communities({ lang }: P) {
  const hu = lang === 'hu';
  const [c, setC] = useState([40, 30, 20, 10]);
  const d = diversity(c);
  const names = hu ? ['A faj', 'B faj', 'C faj', 'D faj'] : ['Species A', 'Species B', 'Species C', 'Species D'];
  const total = c.reduce((a, b) => a + b, 0) || 1;
  return (<div>
    <div className="row">{c.map((v, i) => (<R key={i} label={names[i]!} value={v} min={0} max={100} step={5} set={(x) => setC(c.map((y, j) => (j === i ? x : y)))} />))}</div>
    <div role="img" aria-label={hu ? 'Fajok aránya' : 'Share of species'} className="bars">{c.map((v, i) => (<div key={i} style={{ width: `${(v / total) * 100}%`, background: ['#2a7a55', '#7d4fd0', '#d8742a', '#c0392b'][i] }} title={`${names[i]} ${Math.round((v / total) * 100)}%`} />))}</div>
    <dl className="props" data-testid="diversity">
      <dt>{hu ? 'Fajgazdagság' : 'Richness'}</dt><dd>{d.richness}</dd>
      <dt>Shannon</dt><dd>{d.shannon.toFixed(2)}</dd>
      <dt>Simpson</dt><dd>{d.simpson.toFixed(2)}</dd>
      <dt>{hu ? 'Egyenletesség' : 'Evenness'}</dt><dd>{d.evenness.toFixed(2)}</dd>
    </dl>
  </div>);
}

export function Nutrients({ lang }: P) {
  const hu = lang === 'hu';
  const [mineral, setMineral] = useState(0.6);
  const start = { soil: 80, producers: 10, consumers: 5, decomposers: 5 };
  const s = useMemo(() => cycleSeries(start, { uptake: 0.3, feeding: 0.2, death: 0.1, consumerDeath: 0.2, mineralise: mineral }, 800).filter((_, i) => i % 10 === 0), [mineral]);
  const last = s[s.length - 1]!.pools;
  return (<div>
    <R label={hu ? 'Lebontás sebessége' : 'Decomposition rate'} value={mineral} min={0} max={1.2} step={0.05} set={setMineral} />
    <p role="status" data-testid="nut-soil">{hu ? 'Talaj végül' : 'Soil at the end'}: <strong>{last.soil.toFixed(1)}</strong> · {hu ? 'összes' : 'total'}: {poolTotal(last).toFixed(1)}</p>
    <LineChart title={hu ? 'Tápanyag a raktárakban' : 'Nutrient in each pool'} xLabel={hu ? 'idő' : 'time'} yLabel={hu ? 'mennyiség' : 'amount'}
      series={[{ name: hu ? 'talaj' : 'soil', color: '#8d6e3a', points: s.map((x) => ({ x: x.t, y: x.pools.soil })) }, { name: hu ? 'termelők' : 'producers', color: '#2a7a55', points: s.map((x) => ({ x: x.t, y: x.pools.producers })) },
        { name: hu ? 'fogyasztók' : 'consumers', color: '#d8742a', points: s.map((x) => ({ x: x.t, y: x.pools.consumers })) }, { name: hu ? 'lebontók' : 'decomposers', color: '#7d4fd0', points: s.map((x) => ({ x: x.t, y: x.pools.decomposers })) }]} />
  </div>);
}

export function Crystals({ lang }: P) {
  const hu = lang === 'hu';
  const [final, setFinal] = useState(20); const [rate, setRate] = useState(2);
  const dissolved = solubility(80);
  const y = crystalYield(dissolved, final);
  const pts = Array.from({ length: 81 }, (_, i) => ({ x: i, y: solubility(i) }));
  return (<div>
    <div className="row"><R label={hu ? 'Végső hőmérséklet (°C)' : 'Final temperature (°C)'} value={final} min={0} max={80} step={1} set={setFinal} />
      <R label={hu ? 'Hűtés sebessége (°C/perc)' : 'Cooling rate (°C/min)'} value={rate} min={0.5} max={10} step={0.5} set={setRate} /></div>
    <p role="status" data-testid="crystal-out">{hu ? 'Kivált kristály' : 'Crystal formed'}: <strong>{y.toFixed(1)}</strong> {hu ? 'egység' : 'units'} · {hu ? 'kristályméret-index' : 'crystal size index'}: <strong>{crystalSizeIndex(rate).toFixed(1)}</strong></p>
    <LineChart title={hu ? 'Oldékonyság a hőmérséklet függvényében' : 'Solubility versus temperature'} xLabel="°C" yLabel={hu ? 'oldható (egység)' : 'soluble (units)'} series={[{ name: hu ? 'oldékonyság' : 'solubility', color: '#2a7a55', points: pts }, { name: hu ? 'oldott anyag' : 'dissolved', color: '#c0392b', points: pts.map((p) => ({ x: p.x, y: dissolved })) }]} />
  </div>);
}
