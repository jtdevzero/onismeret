import { useMemo } from 'react';

/** Small brand mark: a friendly cell under a lens. Decorative. */
export function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg className="logo" viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="lg1" cx="35%" cy="30%" r="80%"><stop offset="0" stopColor="#d9f7e2" /><stop offset=".5" stopColor="#8fd9a8" /><stop offset="1" stopColor="#3f9d68" /></radialGradient>
      </defs>
      <circle cx="30" cy="30" r="22" fill="url(#lg1)" stroke="currentColor" strokeWidth="4" />
      <circle cx="23" cy="27" r="3.4" fill="#fff" /><circle cx="37" cy="27" r="3.4" fill="#fff" />
      <circle cx="23.6" cy="27.6" r="1.7" fill="#2b2433" /><circle cx="37.6" cy="27.6" r="1.7" fill="#2b2433" />
      <path d="M23 36 Q30 42 37 36" fill="none" stroke="#2b2433" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="46" y1="46" x2="58" y2="58" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

/** Decorative drifting "microscope field" behind the home title. Pure SVG, no data, motion respects reduced-motion in CSS. */
export function HeroField() {
  const cells = useMemo(() => Array.from({ length: 14 }, (_, i) => ({
    x: (i * 83) % 100, y: (i * 47 + 13) % 100, r: 6 + ((i * 7) % 13), d: 8 + ((i * 5) % 9), o: 0.18 + ((i * 3) % 5) * 0.05,
  })), []);
  return (
    <svg className="hero-field" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      {cells.map((c, i) => (
        <g key={i} className="drift" style={{ animationDuration: `${c.d + 6}s`, animationDelay: `${-i * 1.3}s` }}>
          <circle cx={c.x} cy={c.y} r={c.r / 4} fill="var(--accent)" opacity={c.o} />
          <circle cx={c.x + c.r / 12} cy={c.y - c.r / 12} r={c.r / 11} fill="#fff" opacity={c.o * 1.4} />
          {i % 3 === 0 && <circle cx={c.x} cy={c.y} r={c.r / 4 + 1.2} fill="none" stroke="var(--primary)" strokeWidth=".3" opacity=".35" />}
        </g>
      ))}
    </svg>
  );
}
