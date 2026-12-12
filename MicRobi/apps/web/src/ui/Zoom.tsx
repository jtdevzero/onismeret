import { useEffect, useMemo, useRef, useState } from 'react';
import { entities, referenceObjects } from '../core/content';
import { MAX_EXP, MIN_EXP, clampExp, describeRatio, formatLength, isVisible, niceRuler, pixelSize } from '../core/scale';
import { useStore } from '../core/store';

interface Item {
  id: string;
  label: string;
  size: number;
  schematic: boolean;
  approx: boolean;
}

export function Zoom() {
  const { t, save } = useStore();
  const lang = save.lang;
  const [exp, setExp] = useState(-5);
  const [width, setWidth] = useState(640);
  const stage = useRef<HTMLDivElement>(null);
  const expRef = useRef(exp);
  expRef.current = exp;

  const items: Item[] = useMemo(() => {
    const fromEntities = entities.map((e) => ({
      id: e.id,
      label: e.name[lang],
      size: Math.sqrt(e.sizeMeters.min * e.sizeMeters.max),
      schematic: false,
      approx: true,
    }));
    const refs = referenceObjects.map((r) => ({
      id: r.id,
      label: r.name[lang],
      size: r.sizeMeters,
      schematic: r.schematic,
      approx: r.approximate,
    }));
    return [...fromEntities, ...refs].sort((a, b) => b.size - a.size);
  }, [lang]);

  const [aId, setAId] = useState(items[0]?.id ?? '');
  const [bId, setBId] = useState(items[items.length - 1]?.id ?? '');

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth || 640);
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    const onWheel = (ev: WheelEvent) => {
      ev.preventDefault();
      setExp((x) => clampExp(x + ev.deltaY * 0.002));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    const pts = new Map<number, number>();
    let startDist = 0;
    let startExp = 0;
    const dist = () => {
      const [a, b] = [...pts.values()];
      return a !== undefined && b !== undefined ? Math.abs(a - b) : 0;
    };
    const down = (ev: PointerEvent) => {
      pts.set(ev.pointerId, ev.clientX);
      if (pts.size === 2) {
        startDist = dist();
        startExp = expRef.current;
      }
    };
    const move = (ev: PointerEvent) => {
      if (!pts.has(ev.pointerId)) return;
      pts.set(ev.pointerId, ev.clientX);
      if (pts.size === 2 && startDist > 0) {
        const ratio = dist() / startDist;
        setExp(clampExp(startExp - Math.log10(ratio)));
      }
    };
    const up = (ev: PointerEvent) => pts.delete(ev.pointerId);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    return () => {
      ro?.disconnect();
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
  }, []);

  const viewWidth = 10 ** exp;
  const rulerM = niceRuler(viewWidth * 0.4);
  const rulerPx = pixelSize(rulerM, viewWidth, width);
  const a = items.find((i) => i.id === aId);
  const b = items.find((i) => i.id === bId);

  return (
    <section aria-labelledby="zoom-h">
      <h1 id="zoom-h">{t('zoom.title')}</h1>
      <p className="lead">{t('zoom.hint')}</p>

      <div className="stage zoom-stage" ref={stage} data-testid="zoom-stage">
        {items.map((it, i) => {
          const px = pixelSize(it.size, viewWidth, width);
          if (!isVisible(px, width)) return null;
          const left = ((i + 1) / (items.length + 1)) * 100;
          return (
            <div
              key={it.id}
              className={`zo ${it.schematic ? 'schematic' : ''}`}
              style={{ width: px, height: px, left: `${left}%` }}
              data-testid={`zo-${it.id}`}
            >
              {px >= 28 && <span>{it.label}</span>}
            </div>
          );
        })}
        <div className="ruler" style={{ width: rulerPx }} aria-hidden="true">
          <span>{formatLength(rulerM, lang)}</span>
        </div>
      </div>

      <div className="row">
        <button type="button" onClick={() => setExp((x) => clampExp(x + 0.5))}>{t('zoom.out')}</button>
        <label className="grow">
          <span>{t('zoom.slider')}</span>
          <input
            type="range"
            min={MIN_EXP}
            max={MAX_EXP}
            step={0.01}
            value={exp}
            onChange={(e) => setExp(clampExp(Number(e.target.value)))}
            aria-valuetext={formatLength(viewWidth, lang)}
          />
        </label>
        <button type="button" onClick={() => setExp((x) => clampExp(x - 0.5))}>{t('zoom.in')}</button>
      </div>
      <p role="status">{t('zoom.view')}: <strong>{formatLength(viewWidth, lang)}</strong> · {t('zoom.ruler')}: {formatLength(rulerM, lang)}</p>

      <h2>{t('zoom.jump')}</h2>
      <ul className="chips">
        {items.map((it) => {
          const px = pixelSize(it.size, viewWidth, width);
          return (
            <li key={it.id}>
              <button type="button" onClick={() => setExp(clampExp(Math.log10(it.size / 0.3)))}>
                {it.label}
              </button>
              <small className="muted">
                {' '}{formatLength(it.size, lang)}
                {it.approx ? ` · ${t('zoom.approx')}` : ''}
                {it.schematic ? ` · ${t('zoom.schematic')}` : ''}
                {' · '}{isVisible(px, width) ? t('zoom.visible') : t('zoom.hidden')}
              </small>
            </li>
          );
        })}
      </ul>
      <p className="muted">{t('zoom.schematicNote')}</p>

      <h2>{t('zoom.compare')}</h2>
      <div className="row">
        <label>{t('zoom.a')}
          <select value={aId} onChange={(e) => setAId(e.target.value)}>
            {items.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}
          </select>
        </label>
        <label>{t('zoom.b')}
          <select value={bId} onChange={(e) => setBId(e.target.value)}>
            {items.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}
          </select>
        </label>
      </div>
      {a && b && (
        <p role="status" data-testid="compare-result">
          {a.label} ↔ {b.label}: {describeRatio(a.size, b.size, lang)}
        </p>
      )}
    </section>
  );
}
