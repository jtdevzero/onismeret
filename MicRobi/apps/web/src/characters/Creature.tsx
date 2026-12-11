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

function Body({ character }: { character: Character }) {
  const { body, accent } = character.colors;
  if (character.shape === 'rod') {
    return (
      <g>
        <path d="M44 110 q-22 -14 -30 4 M44 118 q-22 10 -28 -4 M156 110 q22 -14 30 4 M156 118 q22 10 28 -4" fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round" />
        <rect x="36" y="64" width="128" height="86" rx="43" fill={body} stroke={accent} strokeWidth="4" />
        <circle cx="62" cy="126" r="5" fill={accent} opacity=".35" />
        <circle cx="140" cy="132" r="4" fill={accent} opacity=".35" />
      </g>
    );
  }
  if (character.shape === 'bear') {
    return (
      <g>
        {[52, 78, 122, 148].map((x) => (
          <rect key={`b${x}`} x={x - 9} y="142" width="18" height="26" rx="9" fill={accent} />
        ))}
        {[64, 90, 110, 136].map((x) => (
          <rect key={`f${x}`} x={x - 7} y="146" width="14" height="22" rx="7" fill={body} stroke={accent} strokeWidth="3" />
        ))}
        <ellipse cx="100" cy="106" rx="68" ry="52" fill={body} stroke={accent} strokeWidth="4" />
        <circle cx="64" cy="62" r="12" fill={body} stroke={accent} strokeWidth="4" />
        <circle cx="136" cy="62" r="12" fill={body} stroke={accent} strokeWidth="4" />
      </g>
    );
  }
  if (character.shape === 'blob') {
    return (
      <g>
        <path d="M100 48 C150 40 176 80 168 118 C162 156 126 170 96 166 C56 162 30 134 36 98 C42 64 66 52 100 48 Z" fill={body} stroke={accent} strokeWidth="4" />
        <circle cx="58" cy="140" r="6" fill={accent} opacity=".3" />
        <circle cx="146" cy="70" r="5" fill={accent} opacity=".3" />
      </g>
    );
  }
  if (character.shape === 'virus') {
    const spikes = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6);
    return (
      <g>
        {spikes.map((a) => (
          <g key={a} stroke={accent} strokeWidth="5" strokeLinecap="round">
            <line x1={100 + Math.cos(a) * 62} y1={106 + Math.sin(a) * 62} x2={100 + Math.cos(a) * 82} y2={106 + Math.sin(a) * 82} />
          </g>
        ))}
        <circle cx="100" cy="106" r="62" fill={body} stroke={accent} strokeWidth="4" />
      </g>
    );
  }
  return (
    <g>
      <circle cx="100" cy="106" r="64" fill={body} stroke={accent} strokeWidth="4" />
      <ellipse cx="100" cy="106" rx="40" ry="34" fill={accent} opacity=".18" />
    </g>
  );
}

export function Creature({ character, state, size = 200, title }: Props) {
  return (
    <svg
      className={`creature st-${state}`}
      viewBox="0 0 200 200"
      width={size}
      height={size}
      role="img"
      aria-label={title}
      style={{ '--cr-body': character.colors.body, '--cr-accent': character.colors.accent } as React.CSSProperties}
    >
      <title>{title}</title>
      <g className="creature-move">
        <Body character={character} />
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
