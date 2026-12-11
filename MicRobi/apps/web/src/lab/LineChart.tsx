interface Series { name: string; color: string; points: { x: number; y: number }[] }
interface Props { series: Series[]; xLabel: string; yLabel: string; title: string; width?: number; height?: number }

/** Minimal accessible SVG line chart. */
export function LineChart({ series, xLabel, yLabel, title, width = 520, height = 240 }: Props) {
  const pad = { l: 44, r: 12, t: 14, b: 34 };
  const all = series.flatMap((s) => s.points);
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  const xMin = Math.min(...xs, 0), xMax = Math.max(...xs, 1e-9);
  const yMin = 0, yMax = Math.max(...ys, 1e-9) * 1.1;
  const sx = (x: number) => pad.l + ((x - xMin) / (xMax - xMin || 1)) * (width - pad.l - pad.r);
  const sy = (y: number) => height - pad.b - ((y - yMin) / (yMax - yMin || 1)) * (height - pad.t - pad.b);
  const summary = series.map((s) => {
    const last = s.points[s.points.length - 1];
    return `${s.name}: ${last ? last.y.toFixed(2) : '–'}`;
  }).join('; ');
  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${title}. ${summary}`}>
        <title>{title}</title>
        <line x1={pad.l} y1={height - pad.b} x2={width - pad.r} y2={height - pad.b} stroke="currentColor" />
        <line x1={pad.l} y1={pad.t} x2={pad.l} y2={height - pad.b} stroke="currentColor" />
        <text x={width / 2} y={height - 6} textAnchor="middle" fontSize="12" fill="currentColor">{xLabel}</text>
        <text x={12} y={height / 2} textAnchor="middle" fontSize="12" fill="currentColor" transform={`rotate(-90 12 ${height / 2})`}>{yLabel}</text>
        <text x={pad.l - 4} y={pad.t + 4} textAnchor="end" fontSize="11" fill="currentColor">{yMax.toFixed(1)}</text>
        <text x={pad.l - 4} y={height - pad.b} textAnchor="end" fontSize="11" fill="currentColor">0</text>
        <text x={width - pad.r} y={height - pad.b + 14} textAnchor="end" fontSize="11" fill="currentColor">{xMax.toFixed(1)}</text>
        {series.map((s) => (
          <polyline key={s.name} fill="none" stroke={s.color} strokeWidth="2.5"
            points={s.points.map((p) => `${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ')} />
        ))}
      </svg>
      <figcaption>
        {series.map((s) => <span key={s.name} className="legend"><i style={{ background: s.color }} /> {s.name}</span>)}
      </figcaption>
    </figure>
  );
}
