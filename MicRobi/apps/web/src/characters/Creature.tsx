import { useId } from 'react';
import type { Character } from '../core/types';

export type CreatureState =
  | 'idle'
  | 'happy'
  | 'curious'
  | 'surprised'
  | 'sleeping'
  | 'dancing'
  | 'talking';

export const CREATURE_STATES: CreatureState[] = [
  'idle',
  'happy',
  'curious',
  'surprised',
  'sleeping',
  'dancing',
  'talking',
];

interface Props {
  character: Character;
  state: CreatureState;
  size?: number;
  title: string;
  decorative?: boolean;
}

function Mouth({ state }: { state: CreatureState }) {
  switch (state) {
    case 'happy':
    case 'dancing':
      return <path className="mouth" d="M84 118 Q100 134 116 118" fill="none" strokeWidth="4" strokeLinecap="round" />;
    case 'surprised':
      return <ellipse className="mouth-fill" cx="100" cy="122" rx="7" ry="9" />;
    case 'sleeping':
      return <path className="mouth" d="M92 122 Q100 126 108 122" fill="none" strokeWidth="3" strokeLinecap="round" />;
    case 'talking':
      return <ellipse className="mouth-fill talk" cx="100" cy="122" rx="9" ry="6" />;
    case 'curious':
      return <path className="mouth" d="M90 123 Q100 119 112 125" fill="none" strokeWidth="3.5" strokeLinecap="round" />;
    default:
      return <path className="mouth" d="M88 120 Q100 128 112 120" fill="none" strokeWidth="3.5" strokeLinecap="round" />;
  }
}

function Eyes({ state }: { state: CreatureState }) {
  if (state === 'sleeping') {
    return (
      <g className="eyes-closed" fill="none" strokeWidth="3.5" strokeLinecap="round">
        <path d="M78 98 Q86 104 94 98" />
        <path d="M106 98 Q114 104 122 98" />
      </g>
    );
  }
  const r = state === 'surprised' ? 8 : 6.5;
  const dy = state === 'curious' ? -2 : 0;
  return (
    <g className="eyes">
      <circle className="eye-white" cx="86" cy={98 + dy} r={r + 3} />
      <circle className="eye-white" cx="114" cy={98 + dy} r={r + 3} />
      <circle className="pupil blink" cx={state === 'curious' ? 88 : 86} cy={98 + dy} r={r - 1.5} />
      <circle className="pupil blink" cx={state === 'curious' ? 116 : 114} cy={98 + dy} r={r - 1.5} />
    </g>
  );
}

/** Mixes a hex colour with white (amt > 0) or black (amt < 0). */
export function shade(hex: string, amt: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1]!, 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(amt >= 0 ? c + (255 - c) * amt : c * (1 + amt)));
  return `#${ch.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

function Body({ character, fill }: { character: Character; fill: string }) {
  const { body, accent } = character.colors;
  const st = { stroke: accent, strokeWidth: 4, fill } as const;
  const dot = (x: number, y: number, r: number, o = 0.3) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={accent} opacity={o} />;
  switch (character.shape) {
    case 'rod':
      return (
        <g>
          <path d="M44 110 q-22 -14 -30 4 M44 118 q-22 10 -28 -4 M156 110 q22 -14 30 4 M156 118 q22 10 28 -4 M70 150 q-6 22 -22 22 M130 150 q6 22 22 22" fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round" />
          <rect x="36" y="64" width="128" height="86" rx="43" {...st} />
          {[dot(62, 126, 5), dot(140, 132, 4), dot(120, 78, 3.5, 0.25)]}
        </g>
      );
    case 'bear':
      return (
        <g>
          {[52, 78, 122, 148].map((x) => <rect key={`b${x}`} x={x - 9} y="142" width="18" height="26" rx="9" fill={accent} />)}
          {[64, 90, 110, 136].map((x) => <rect key={`f${x}`} x={x - 7} y="146" width="14" height="22" rx="7" fill={body} stroke={accent} strokeWidth="3" />)}
          <ellipse cx="100" cy="106" rx="68" ry="52" {...st} />
          <circle cx="64" cy="62" r="12" {...st} /><circle cx="136" cy="62" r="12" {...st} />
          <path d="M44 120 Q100 146 156 120" fill="none" stroke={accent} strokeWidth="2.5" opacity=".35" strokeLinecap="round" />
        </g>
      );
    case 'disc':
      return (
        <g>
          <circle cx="100" cy="106" r="66" {...st} />
          <ellipse cx="100" cy="108" rx="40" ry="34" fill={accent} opacity=".16" />
        </g>
      );
    case 'blob':
      return (
        <g>
          <path d="M100 48 C150 40 176 80 168 118 C162 156 126 170 96 166 C56 162 30 134 36 98 C42 64 66 52 100 48 Z" {...st} />
          <ellipse cx="136" cy="138" rx="20" ry="14" fill={accent} opacity=".22" />
          {[dot(58, 140, 6), dot(146, 70, 5)]}
        </g>
      );
    case 'virus': {
      const spikes = range(12).map((i) => (i * Math.PI) / 6);
      return (
        <g>
          {spikes.map((a) => (
            <g key={a} stroke={accent} strokeWidth="5" strokeLinecap="round">
              <line x1={100 + Math.cos(a) * 62} y1={106 + Math.sin(a) * 62} x2={100 + Math.cos(a) * 80} y2={106 + Math.sin(a) * 80} />
              <circle cx={100 + Math.cos(a) * 84} cy={106 + Math.sin(a) * 84} r="5" fill={accent} stroke="none" />
            </g>
          ))}
          <circle cx="100" cy="106" r="62" {...st} />
        </g>
      );
    }
    case 'slipper':
      return (
        <g>
          {range(18).map((i) => {
            const a = (i / 18) * Math.PI * 2;
            return <line key={i} x1={100 + Math.cos(a) * 78} y1={108 + Math.sin(a) * 52} x2={100 + Math.cos(a) * 90} y2={108 + Math.sin(a) * 62} stroke={accent} strokeWidth="3" strokeLinecap="round" />;
          })}
          <ellipse cx="100" cy="108" rx="80" ry="54" {...st} />
          <ellipse cx="150" cy="140" rx="16" ry="10" fill={accent} opacity=".25" />
          <path d="M170 112 q18 -6 20 -22" fill="none" stroke={accent} strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case 'sphere':
      return (
        <g>
          <circle cx="100" cy="106" r="68" {...st} />
          {[[58, 78, 9], [142, 80, 8], [150, 128, 9], [52, 134, 8], [100, 156, 7], [100, 58, 6]].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill={accent} opacity=".28" />)}
        </g>
      );
    case 'worm':
      return (
        <g fill="none" strokeLinecap="round">
          <path d="M24 146 C56 60 144 150 174 62" stroke={accent} strokeWidth="76" />
          <path d="M24 146 C56 60 144 150 174 62" stroke={fill} strokeWidth="68" />
          <path d="M24 146 C56 60 144 150 174 62" stroke="#fff" strokeWidth="8" opacity=".18" transform="translate(-4 -14)" />
          <path d="M24 146 C56 60 144 150 174 62" stroke={accent} strokeWidth="60" strokeDasharray="1.5 13" opacity=".35" />
        </g>
      );
    case 'chain':
      return (
        <g>
          <circle cx="44" cy="112" r="34" {...st} /><circle cx="156" cy="112" r="34" {...st} />
          <circle cx="100" cy="106" r="56" {...st} />
          {[dot(34, 104, 5), dot(166, 118, 5), dot(70, 138, 5)]}
        </g>
      );
    case 'tree':
      return (
        <g fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round">
          <path d="M60 140 L24 176 M24 176 L8 168 M24 176 L28 192 M140 140 L176 176 M176 176 L192 168 M176 176 L172 192 M100 52 L100 18 M100 18 L84 8 M100 18 L116 8" />
          {[[8, 168], [28, 192], [192, 168], [172, 192], [84, 8], [116, 8]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="6" fill={accent} />)}
          <ellipse cx="100" cy="108" rx="66" ry="58" {...st} />
        </g>
      );
    case 'helix':
      return (
        <g>
          <rect x="46" y="40" width="108" height="134" rx="54" {...st} />
          <g fill="none" stroke={accent} strokeLinecap="round">
            <path d="M70 62 C130 82 70 102 130 122 C70 142 130 156 100 168" strokeWidth="5" opacity=".7" />
            <path d="M130 62 C70 82 130 102 70 122 C130 142 70 156 100 168" strokeWidth="5" opacity=".45" />
            {[78, 98, 118, 138].map((y) => <line key={y} x1="76" y1={y} x2="124" y2={y} strokeWidth="2.5" opacity=".35" />)}
          </g>
        </g>
      );
    case 'ybody':
      return (
        <g fill="none" strokeLinecap="round">
          <path d="M100 118 L46 52 M100 118 L154 52 M100 118 L100 176" stroke={accent} strokeWidth="64" />
          <path d="M100 118 L46 52 M100 118 L154 52 M100 118 L100 176" stroke={fill} strokeWidth="56" />
          <circle cx="46" cy="52" r="8" fill={accent} opacity=".5" stroke="none" /><circle cx="154" cy="52" r="8" fill={accent} opacity=".5" stroke="none" />
        </g>
      );
    case 'bean':
      return (
        <g>
          <ellipse cx="100" cy="106" rx="76" ry="54" {...st} />
          <path d="M44 106 q12 -26 24 0 t24 0 t24 0 t24 0 t24 0" fill="none" stroke={accent} strokeWidth="3" opacity=".4" />
          <path d="M52 134 q10 -18 20 0 t20 0 t20 0 t20 0" fill="none" stroke={accent} strokeWidth="3" opacity=".3" />
        </g>
      );
    case 'spiky':
      return (
        <g>
          {range(20).map((i) => {
            const a = (i / 20) * Math.PI * 2;
            return <circle key={i} cx={100 + Math.cos(a) * 66} cy={106 + Math.sin(a) * 66} r="8" fill={accent} opacity=".85" />;
          })}
          <circle cx="100" cy="106" r="62" {...st} />
          {[dot(60, 74, 7, 0.22), dot(144, 140, 7, 0.22)]}
        </g>
      );
    case 'bug':
      return (
        <g fill="none" stroke={accent} strokeWidth="5" strokeLinecap="round">
          <path d="M60 138 L38 170 M84 148 L74 178 M116 148 L126 178 M140 138 L162 170 M60 90 L34 70 M140 90 L166 70 M92 50 Q80 20 62 22 M108 50 Q120 20 138 22" />
          <ellipse cx="100" cy="110" rx="62" ry="50" {...st} />
          <path d="M60 128 Q100 150 140 128" strokeWidth="2.5" opacity=".35" />
        </g>
      );
    case 'star':
      return (
        <g>
          <path d="M100 40 L108 20 L116 44 M84 44 L92 20" fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round" />
          <path d="M162 130 Q196 130 190 166 Q184 190 160 178" fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round" />
          <circle cx="100" cy="108" r="62" {...st} />
          <path d="M40 86 Q100 70 160 86" fill="none" stroke={accent} strokeWidth="4" opacity=".5" />
          {[dot(70, 140, 6), dot(138, 148, 5)]}
        </g>
      );
    case 'phage':
      return (
        <g fill="none" stroke={accent} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M82 150 L58 182 M118 150 L142 182 M100 152 L100 184 M70 160 L40 176 M130 160 L160 176" />
          <path d="M100 40 L152 70 L152 130 L100 160 L48 130 L48 70 Z" {...st} />
          <path d="M100 40 L100 160 M48 70 L152 130 M152 70 L48 130" strokeWidth="2" opacity=".18" />
        </g>
      );
    case 'comma':
      return (
        <g fill="none" strokeLinecap="round">
          <path d="M50 132 C24 150 34 176 14 184" stroke={accent} strokeWidth="5" />
          <path d="M40 112 C32 66 92 40 142 62 C180 80 178 132 140 150 C108 164 66 160 40 112 Z" {...st} fill={fill} />
          <path d="M60 140 Q100 158 146 136" stroke={accent} strokeWidth="2.5" opacity=".3" />
        </g>
      );
    case 'cluster':
      return (
        <g>
          {[[58, 78, 26], [146, 76, 24], [156, 140, 26], [54, 142, 24]].map(([x, y, r]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={r} {...st} />
          ))}
          <circle cx="100" cy="108" r="48" {...st} />
          {[dot(78, 140, 6), dot(132, 80, 5)]}
        </g>
      );
    case 'crystal':
      return (
        <g strokeLinejoin="round">
          <path d="M100 38 L158 70 L158 142 L100 174 L42 142 L42 70 Z" {...st} />
          <path d="M100 38 L100 174 M42 70 L158 142 M158 70 L42 142" fill="none" stroke={accent} strokeWidth="2" opacity=".2" />
          <path d="M100 38 L158 70 L100 102 L42 70 Z" fill="#fff" opacity=".22" />
        </g>
      );
    case 'bell':
      return (
        <g fill="none" strokeLinecap="round">
          <path d="M100 158 C66 170 134 182 100 196" stroke={accent} strokeWidth="9" />
          <path d="M30 100 C30 40 170 40 170 100 C170 150 130 160 100 160 C70 160 30 150 30 100 Z" {...st} fill={fill} />
          {range(9).map((i) => <line key={i} x1={36 + i * 16} y1="48" x2={36 + i * 16} y2="38" stroke={accent} strokeWidth="3" />)}
        </g>
      );
  }
}

export function Creature({ character, state, size = 200, title, decorative = false }: Props) {
  const gid = useId().replace(/:/g, '');
  const { body, accent } = character.colors;
  return (
    <svg
      className={`creature st-${state}`}
      viewBox="0 0 200 200"
      width={size}
      height={size}
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': title })}
      style={{ '--cr-body': character.colors.body, '--cr-accent': character.colors.accent } as React.CSSProperties}
    >
      {!decorative && <title>{title}</title>}
      <defs>
        <radialGradient id={`g${gid}`} cx="36%" cy="30%" r="85%">
          <stop offset="0%" stopColor={shade(body, 0.55)} />
          <stop offset="45%" stopColor={body} />
          <stop offset="100%" stopColor={shade(accent, 0.15)} />
        </radialGradient>
      </defs>
      <ellipse className="creature-shadow" cx="100" cy="188" rx="52" ry="7" />
      <g className="creature-move">
        <Body character={character} fill={`url(#g${gid})`} />
        <ellipse cx="78" cy="72" rx="22" ry="9" fill="#fff" opacity=".28" transform="rotate(-24 78 72)" />
        <circle className="cheek" cx="70" cy="114" r="8" fill={accent} opacity=".28" />
        <circle className="cheek" cx="130" cy="114" r="8" fill={accent} opacity=".28" />
        <Eyes state={state} />
        <g stroke="var(--cr-ink)" fill="var(--cr-ink)">
          <Mouth state={state} />
        </g>
        {state === 'sleeping' && (
          <text className="zzz" x="140" y="70" fontSize="22" fill="var(--cr-ink)">
            z
          </text>
        )}
      </g>
    </svg>
  );
}
