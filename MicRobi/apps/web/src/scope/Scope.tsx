import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FOCUS_MAX_UM, FOCUS_MIN_UM, OBJECTIVES, VIEW_MODES, clampFocus, clampStage, depthOfFieldUm, fovWidthM,
  isEmptyMagnification, isResolvable, resolutionLimitM, totalMag, type ViewMode,
} from '../core/optics';
import { formatLength, niceRuler } from '../core/scale';
import { useStore } from '../core/store';
import type { MsgKey } from '../i18n';
import { drawScope } from './draw';
import { autofocusZ, buildSpecimens, slides } from './slides';

const SIZE = 480;

export function Scope() {
  const { t, save } = useStore();
  const lang = save.lang;
  const [slideId, setSlideId] = useState(slides[0]!.id);
  const slide = slides.find((s) => s.id === slideId) ?? slides[0]!;
  const specimens = useMemo(() => buildSpecimens(slide), [slide]);
  const [objIdx, setObjIdx] = useState(1);
  const [mode, setMode] = useState<ViewMode>('brightfield');
  const [coarse, setCoarse] = useState(-30);
  const [fine, setFine] = useState(0);
  const [light, setLight] = useState(1);
  const [contrast, setContrast] = useState(0.5);
  const [pos, setPos] = useState({ x: slide.areaMeters / 2, y: slide.areaMeters / 2 });
  const [measure, setMeasure] = useState(false);
  const [pts, setPts] = useState<{ x: number; y: number }[]>([]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);

  const o = OBJECTIVES[objIdx]!;
  const fov = fovWidthM(o);
  const focusZ = clampFocus(coarse + fine);
  const pxPerM = SIZE / fov;

  useEffect(() => setPos({ x: slide.areaMeters / 2, y: slide.areaMeters / 2 }), [slide]);
  useEffect(() => setPts([]), [objIdx, pos, slideId]);

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return; // jsdom / no canvas: the controls still work
    const id = requestAnimationFrame(() => drawScope(ctx, slide, specimens, { size: SIZE, centerX: pos.x, centerY: pos.y, focusZ, objective: o, fov, mode, contrast }));
    return () => cancelAnimationFrame(id); // dragging fires many updates: draw only the latest one per frame
  }, [slide, specimens, pos, focusZ, o, fov, mode, contrast]);

  const move = (dx: number, dy: number) =>
    setPos((p) => ({ x: clampStage(p.x + dx * fov * 0.1, slide.areaMeters), y: clampStage(p.y + dy * fov * 0.1, slide.areaMeters) }));

  const onKey = (e: React.KeyboardEvent) => {
    const m: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const d = m[e.key];
    if (d) { e.preventDefault(); move(d[0], d[1]); }
  };

  const rel = (e: React.PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    return { px: ((e.clientX - r.left) / r.width) * SIZE, py: ((e.clientY - r.top) / r.height) * SIZE };
  };
  const onDown = (e: React.PointerEvent) => {
    const { px, py } = rel(e);
    if (measure) {
      setPts((p) => (p.length >= 2 ? [{ x: px, y: py }] : [...p, { x: px, y: py }]));
      return;
    }
    drag.current = { x: px, y: py };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const { px, py } = rel(e);
    const dx = (px - drag.current.x) / pxPerM;
    const dy = (py - drag.current.y) / pxPerM;
    drag.current = { x: px, y: py };
    setPos((p) => ({ x: clampStage(p.x - dx, slide.areaMeters), y: clampStage(p.y - dy, slide.areaMeters) }));
  };
  const onUp = () => { drag.current = null; };

  const autofocus = () => {
    const z = autofocusZ(specimens, pos.x, pos.y, fov / 4);
    if (z !== null) { setCoarse(Math.round(z)); setFine(clampFocus(z) - Math.round(z)); }
  };

  const snapshot = () => {
    canvas.current?.toBlob((b) => {
      if (!b) return;
      const url = URL.createObjectURL(b);
      const a = document.createElement('a');
      a.href = url; a.download = `microscope-${slide.id}-${o.id}-${mode}.png`; a.click();
      URL.revokeObjectURL(url);
    });
  };

  const ruler = niceRuler(fov * 0.3);
  const rulerPx = ruler * pxPerM;
  const dist = pts.length === 2 ? Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y) / pxPerM : null;
  const res = resolutionLimitM(o.na);
  const virus = 1e-7;

  return (
    <section aria-labelledby="scope-h">
      <h1 id="scope-h">{t('scope.title')}</h1>
      <p className="review review-draft" role="note">{t('scope.simNote')}</p>

      <label className="field">
        <span>{t('scope.slide')}</span>
        <select value={slideId} onChange={(e) => setSlideId(e.target.value)}>
          {slides.map((s) => <option key={s.id} value={s.id}>{s.name[lang]}</option>)}
        </select>
      </label>
      <p className="muted">{slide.note[lang]}</p>

      <div className="scope-wrap">
        <div
          className="scope-view" tabIndex={0} role="group" aria-label={t('scope.view')} onKeyDown={onKey}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
          data-testid="scope-view"
        >
          <canvas
            ref={canvas} width={SIZE} height={SIZE} role="img"
            aria-label={`${t('scope.view')}: ${slide.name[lang]}, ${totalMag(o)}×, ${t(`mode.${mode}` as MsgKey)}`}
            style={{ filter: `brightness(${light})` }}
          />
          <svg className="scope-overlay" viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
            <line x1={16} y1={SIZE - 22} x2={16 + rulerPx} y2={SIZE - 22} stroke="currentColor" strokeWidth="4" />
            <text x={16} y={SIZE - 28} fill="currentColor" fontSize="14">{formatLength(ruler, lang)}</text>
            {pts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={4} fill="#ff5252" />)}
            {pts.length === 2 && <line x1={pts[0]!.x} y1={pts[0]!.y} x2={pts[1]!.x} y2={pts[1]!.y} stroke="#ff5252" strokeWidth="2" />}
          </svg>
        </div>

        <div className="scope-controls">
          <fieldset>
            <legend>{t('scope.objective')}</legend>
            <div className="row">
              {OBJECTIVES.map((ob, i) => (
                <button key={ob.id} type="button" aria-pressed={i === objIdx} onClick={() => setObjIdx(i)}>{ob.mag}×{ob.oil ? ' (oil)' : ''}</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>{t('scope.mode')}</legend>
            <div className="row">
              {VIEW_MODES.map((m) => (
                <button key={m} type="button" aria-pressed={m === mode} onClick={() => setMode(m)}>{t(`mode.${m}` as MsgKey)}</button>
              ))}
            </div>
          </fieldset>
          <label className="field"><span>{t('scope.coarse')}</span>
            <input type="range" min={FOCUS_MIN_UM} max={FOCUS_MAX_UM} step={1} value={coarse} onChange={(e) => setCoarse(Number(e.target.value))} />
          </label>
          <details className="adv">
          <summary>{lang === 'hu' ? 'Finom beállítások és eszközök' : 'Fine controls and tools'}</summary>
          <label className="field"><span>{t('scope.fine')}</span>
            <input type="range" min={-1} max={1} step={0.02} value={fine} onChange={(e) => setFine(Number(e.target.value))} />
          </label>
          <label className="field"><span>{t('scope.light')}</span>
            <input type="range" min={0.3} max={1.5} step={0.05} value={light} onChange={(e) => setLight(Number(e.target.value))} />
          </label>
          <label className="field"><span>{t('scope.contrast')}</span>
            <input type="range" min={0} max={1} step={0.05} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} />
          </label>
          <div className="row">
            <button type="button" onClick={() => move(-1, 0)} aria-label={t('scope.left')}>←</button>
            <button type="button" onClick={() => move(0, -1)} aria-label={t('scope.up')}>↑</button>
            <button type="button" onClick={() => move(0, 1)} aria-label={t('scope.down')}>↓</button>
            <button type="button" onClick={() => move(1, 0)} aria-label={t('scope.right')}>→</button>
            <button type="button" onClick={autofocus}>{t('scope.autofocus')}</button>
          </div>
          <div className="row">
            <button type="button" aria-pressed={measure} onClick={() => { setMeasure(!measure); setPts([]); }}>{t('scope.measure')}</button>
            <button type="button" onClick={snapshot}>{t('scope.snapshot')}</button>
          </div>
          </details>
        </div>
      </div>

      <dl className="props" data-testid="scope-readout">
        <dt>{t('scope.totalMag')}</dt><dd>{totalMag(o)}× (NA {o.na})</dd>
        <dt>{t('scope.fov')}</dt><dd>{formatLength(fov, lang)}</dd>
        <dt>{t('scope.resolution')}</dt><dd>{formatLength(res, lang)}</dd>
        <dt>{t('scope.dof')}</dt><dd>{depthOfFieldUm(o.na).toFixed(1)} µm</dd>
        {dist !== null && (<><dt>{t('scope.distance')}</dt><dd data-testid="scope-distance">{formatLength(dist, lang)}</dd></>)}
      </dl>
      <p role="status" data-testid="scope-lesson">
        {isEmptyMagnification(o) ? t('scope.empty') : t('scope.notEmpty')}{' '}
        {isResolvable(virus, o) ? t('scope.virusYes') : t('scope.virusNo')}
      </p>
      <h2>{t('scope.lessonTitle')}</h2>
      <p>{t('scope.lesson')}</p>
      <p className="muted">{t('scope.modesNote')}</p>
    </section>
  );
}
