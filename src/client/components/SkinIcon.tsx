import { useId, type ReactNode } from 'react';
import type { SkinId, TrapSoundId } from '../../shared/api';

/**
 * Token skins as small illustrations. They are colourful by founder request
 * (DESIGN.md decisions log, 2026-12-08); on the board the token keeps an amber
 * glow so "you" still reads at a glance. Snare Red stays reserved for danger.
 */

const Art = ({ skin, u }: { skin: SkinId; u: string }): ReactNode => {
  const g = (n: string) => `${u}-${n}`;
  const url = (n: string) => `url(#${g(n)})`;
  switch (skin) {
    case 'lantern':
      return (
        <>
          <defs>
            <radialGradient id={g('glass')} cx="50%" cy="45%" r="60%">
              <stop offset="0" stopColor="#fffbe8" />
              <stop offset="0.45" stopColor="#ffd36b" />
              <stop offset="1" stopColor="#f08a1c" />
            </radialGradient>
          </defs>
          <path
            d="M8 5a4 4 0 0 1 8 0"
            fill="none"
            stroke="#c9a15a"
            strokeWidth="1.6"
          />
          <rect x="6.5" y="5" width="11" height="2.4" rx="1" fill="#b98a3e" />
          <rect
            x="7"
            y="7.2"
            width="10"
            height="11.6"
            rx="3"
            fill={url('glass')}
          />
          <path
            d="M9.5 7.5v11M14.5 7.5v11"
            stroke="#b98a3e"
            strokeWidth="1"
            opacity=".7"
          />
          <rect
            x="6.5"
            y="18.6"
            width="11"
            height="2.4"
            rx="1"
            fill="#b98a3e"
          />
        </>
      );
    case 'candle':
      return (
        <>
          <defs>
            <linearGradient id={g('wax')} x1="0" x2="1">
              <stop offset="0" stopColor="#fff6dc" />
              <stop offset="1" stopColor="#e9c98c" />
            </linearGradient>
            <radialGradient id={g('flame')} cx="50%" cy="70%" r="60%">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="0.35" stopColor="#ffe066" />
              <stop offset="1" stopColor="#ff9a2e" />
            </radialGradient>
          </defs>
          <path
            d="M12 1.5c2.6 3 3.2 5.2 0 8.3c-3.2-3.1-2.6-5.3 0-8.3z"
            fill={url('flame')}
          />
          <path
            d="M12 7.6c.8.9.8 1.6 0 2.2c-.8-.6-.8-1.3 0-2.2z"
            fill="#6fb3ff"
          />
          <rect
            x="8.5"
            y="10"
            width="7"
            height="12"
            rx="1.4"
            fill={url('wax')}
          />
          <path d="M10.5 10v3.2a1 1 0 0 0 2 0V10" fill="#fffaf0" />
        </>
      );
    case 'torch':
      return (
        <>
          <defs>
            <linearGradient id={g('wood')} x1="0" x2="1">
              <stop offset="0" stopColor="#9a6634" />
              <stop offset="1" stopColor="#5e3a1a" />
            </linearGradient>
            <radialGradient id={g('fire')} cx="50%" cy="75%" r="70%">
              <stop offset="0" stopColor="#fff7c2" />
              <stop offset="0.4" stopColor="#ffc53d" />
              <stop offset="1" stopColor="#ff7a2e" />
            </radialGradient>
          </defs>
          <path
            d="M12 .8c4 3.2 5 6.8.4 10.4C7.2 8 7.6 4.4 12 .8z"
            fill={url('fire')}
          />
          <path
            d="M12 5c1.6 1.6 1.8 3.2 0 4.8C10.2 8.2 10.4 6.6 12 5z"
            fill="#fffbe0"
          />
          <path d="M9.6 11h4.8l-1 11h-2.8z" fill={url('wood')} />
          <rect x="9.2" y="11" width="5.6" height="2" rx=".6" fill="#8a8f9c" />
        </>
      );
    case 'firefly':
      return (
        <>
          <defs>
            <radialGradient id={g('belly')} cx="50%" cy="50%" r="55%">
              <stop offset="0" stopColor="#fbffb0" />
              <stop offset="0.6" stopColor="#c8ff5a" />
              <stop offset="1" stopColor="#5fd36a" />
            </radialGradient>
          </defs>
          <ellipse
            cx="7.5"
            cy="9"
            rx="5"
            ry="3.2"
            fill="#bfe6ff"
            opacity=".75"
            transform="rotate(-25 7.5 9)"
          />
          <ellipse
            cx="16.5"
            cy="9"
            rx="5"
            ry="3.2"
            fill="#bfe6ff"
            opacity=".75"
            transform="rotate(25 16.5 9)"
          />
          <circle cx="12" cy="8" r="2.6" fill="#3d3150" />
          <ellipse cx="12" cy="15" rx="3.6" ry="5.4" fill={url('belly')} />
          <path
            d="M10.5 5.6L9 3M13.5 5.6L15 3"
            stroke="#3d3150"
            strokeWidth="1"
            strokeLinecap="round"
          />
        </>
      );
    case 'moon':
      return (
        <>
          <defs>
            <linearGradient id={g('moon')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="1" stopColor="#a9b8ff" />
            </linearGradient>
          </defs>
          <path
            d="M15.5 2.5a9.5 9.5 0 1 0 6 16.3A8 8 0 0 1 15.5 2.5z"
            fill={url('moon')}
          />
          <circle cx="8" cy="10" r="1.4" fill="#8fa0e8" opacity=".6" />
          <circle cx="10.5" cy="16" r="1" fill="#8fa0e8" opacity=".6" />
          <path
            d="M19 4l.5 1.2L20.7 5.7l-1.2.5L19 7.4l-.5-1.2-1.2-.5 1.2-.5z"
            fill="#fff6c8"
          />
        </>
      );
    case 'ghost':
      return (
        <>
          <defs>
            <linearGradient id={g('sheet')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="1" stopColor="#cfc6ff" />
            </linearGradient>
          </defs>
          <path
            d="M12 2.5a7 7 0 0 1 7 7V21l-2.3-1.6L14.3 21 12 19.4 9.7 21l-2.4-1.6L5 21V9.5a7 7 0 0 1 7-7z"
            fill={url('sheet')}
          />
          <ellipse cx="9.4" cy="10" rx="1.3" ry="1.8" fill="#3b3355" />
          <ellipse cx="14.6" cy="10" rx="1.3" ry="1.8" fill="#3b3355" />
          <ellipse cx="12" cy="14" rx="1.4" ry="1" fill="#3b3355" />
          <circle cx="7.6" cy="12.6" r="1" fill="#ffb3d1" opacity=".8" />
          <circle cx="16.4" cy="12.6" r="1" fill="#ffb3d1" opacity=".8" />
        </>
      );
    case 'crown':
      return (
        <>
          <defs>
            <linearGradient id={g('gold')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff1a8" />
              <stop offset="0.55" stopColor="#ffc93d" />
              <stop offset="1" stopColor="#d98a16" />
            </linearGradient>
          </defs>
          <path d="M2.5 8l5 4 4.5-8 4.5 8 5-4-2 11.5H4.5z" fill={url('gold')} />
          <rect
            x="4.2"
            y="19.5"
            width="15.6"
            height="2.4"
            rx=".8"
            fill="#d98a16"
          />
          <circle cx="12" cy="14.5" r="1.7" fill="#4ee1d0" />
          <circle cx="7.6" cy="15.5" r="1.2" fill="#b57bff" />
          <circle cx="16.4" cy="15.5" r="1.2" fill="#ff7fbf" />
          <circle cx="12" cy="4" r="1.1" fill="#fff8d6" />
        </>
      );
    case 'phoenix':
      return (
        <>
          <defs>
            <linearGradient id={g('wing')} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor="#ff8a1f" />
              <stop offset="0.6" stopColor="#ffc93d" />
              <stop offset="1" stopColor="#fff3b0" />
            </linearGradient>
            <linearGradient id={g('tail')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ff9a2e" />
              <stop offset="1" stopColor="#d94dff" />
            </linearGradient>
          </defs>
          <path
            d="M12 14c-3-6-8-7-11-6 3 1 4 4 5 7 2 0 4 0 6-1z"
            fill={url('wing')}
          />
          <path
            d="M12 14c3-6 8-7 11-6-3 1-4 4-5 7-2 0-4 0-6-1z"
            fill={url('wing')}
          />
          <path d="M10.5 15h3l1.5 7-3-2-3 2z" fill={url('tail')} />
          <ellipse cx="12" cy="12.5" rx="2.4" ry="3.4" fill="#ffb02e" />
          <circle cx="12" cy="8.2" r="2.1" fill="#ffd36b" />
          <path
            d="M12 6.2c.2-1.6 1-2.8 2-3.4-.2 1.2-.6 2.2-1.2 3z"
            fill="#ff8a1f"
          />
          <path d="M13.9 8.3l1.6.5-1.6.5z" fill="#d98a16" />
          <circle cx="12.6" cy="7.9" r=".45" fill="#3b2a12" />
        </>
      );
    case 'crystal':
      return (
        <>
          <defs>
            <linearGradient id={g('gem')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#e6fdff" />
              <stop offset="0.5" stopColor="#7af0ff" />
              <stop offset="1" stopColor="#8a6bff" />
            </linearGradient>
          </defs>
          <path d="M6 8l3-5h6l3 5-6 14z" fill={url('gem')} />
          <path
            d="M6 8h12M9 3l3 5 3-5M12 8v14M9 8l3 14 3-14"
            fill="none"
            stroke="#ffffff"
            strokeOpacity=".55"
            strokeWidth=".7"
          />
          <path
            d="M20 3l.6 1.4L22 5l-1.4.6L20 7l-.6-1.4L18 5l1.4-.6z"
            fill="#ffffff"
          />
          <circle cx="4" cy="15" r=".8" fill="#c9f8ff" />
        </>
      );
    case 'aurora':
      return (
        <>
          <defs>
            <linearGradient id={g('sky')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#5fd3a3" />
              <stop offset="0.35" stopColor="#7af0ff" />
              <stop offset="0.7" stopColor="#b57bff" />
              <stop offset="1" stopColor="#ff7fbf" />
            </linearGradient>
          </defs>
          <path
            d="M3 18c3-9 7-12 9-12s6 3 9 12"
            fill="none"
            stroke={url('sky')}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M6 19c2-5 4-7 6-7s4 2 6 7"
            fill="none"
            stroke={url('sky')}
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity=".7"
          />
          <path
            d="M12 1.5l1.5 3.3 3.5.4-2.6 2.4.7 3.5-3.1-1.8-3.1 1.8.7-3.5L7 5.2l3.5-.4z"
            fill="#fff6c8"
          />
          <circle cx="4" cy="6" r=".8" fill="#ffffff" />
          <circle cx="20" cy="8" r=".7" fill="#ffffff" />
        </>
      );
    case 'comet':
      return (
        <>
          <defs>
            <linearGradient id={g('tail')} x1="1" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor="#7af0ff" />
              <stop offset="0.6" stopColor="#b57bff" stopOpacity=".7" />
              <stop offset="1" stopColor="#b57bff" stopOpacity="0" />
            </linearGradient>
            <radialGradient id={g('head')} cx="45%" cy="45%" r="55%">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="1" stopColor="#7af0ff" />
            </radialGradient>
          </defs>
          <path d="M2 4l12.5 7.5a3.5 3.5 0 1 1-3 3z" fill={url('tail')} />
          <circle cx="16" cy="16" r="4.6" fill={url('head')} />
          <circle cx="4" cy="18" r=".8" fill="#ffffff" />
          <circle cx="20" cy="5" r=".7" fill="#ffffff" />
        </>
      );
  }
};

/**
 * A skin's art as an SVG group, for drawing inside another SVG (the spin
 * wheel): centred on (x, y), `size` units across, rotated `rotate` degrees.
 */
export const SkinGlyph = ({
  skin,
  x,
  y,
  size,
  rotate = 0,
}: {
  skin: SkinId;
  x: number;
  y: number;
  size: number;
  rotate?: number;
}) => {
  const u = useId().replace(/:/g, '');
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${rotate}) scale(${size / 24}) translate(-12 -12)`}
    >
      <Art skin={skin} u={u} />
    </g>
  );
};

export const SkinIcon = ({
  skin,
  className = 'w-4 h-4',
  title,
}: {
  skin: SkinId;
  className?: string;
  title?: string;
}) => {
  const u = useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <Art skin={skin} u={u} />
    </svg>
  );
};

/**
 * Trap sound icons: one glyph per family of sound, tinted per sound, so 60 of
 * them still read apart in the shop grid.
 */
type Family =
  | 'wave'
  | 'alarm'
  | 'music'
  | 'creature'
  | 'impact'
  | 'magic'
  | 'spooky'
  | 'machine'
  | 'horn'
  | 'bell'
  | 'nature';

const GLYPHS: Record<Family, { d: string; fill: boolean }> = {
  wave: { d: 'M3 12h5l2-7 3 14 2-7h6', fill: false },
  alarm: {
    d: 'M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6zM10 19a2 2 0 0 0 4 0z',
    fill: true,
  },
  music: {
    d: 'M9 17.5a2.5 2.5 0 1 1-2.5-2.5H9V5l10-2v12.5a2.5 2.5 0 1 1-2.5-2.5H19V6.5L9 8.5z',
    fill: true,
  },
  creature: {
    d: 'M12 13c-3 0-5.5 2.6-5.5 5 0 1.6 1.5 2.4 3 2 1-.3 1.6-.6 2.5-.6s1.5.3 2.5.6c1.5.4 3-.4 3-2 0-2.4-2.5-5-5.5-5zM6 7.5a2 2.5 0 1 0 .01 0zM18 7.5a2 2.5 0 1 0 .01 0zM9.5 3.5a2 2.5 0 1 0 .01 0zM14.5 3.5a2 2.5 0 1 0 .01 0z',
    fill: true,
  },
  impact: {
    d: 'M12 2l2 5 5-2-2 5 5 2-5 2 2 5-5-2-2 5-2-5-5 2 2-5-5-2 5-2-2-5 5 2z',
    fill: true,
  },
  magic: {
    d: 'M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
    fill: true,
  },
  spooky: {
    d: 'M4 8c3-3 5 3 8 0s5 3 8 0M4 13c3-3 5 3 8 0s5 3 8 0M4 18c3-3 5 3 8 0s5 3 8 0',
    fill: false,
  },
  machine: { d: 'M3 12h3v-5h3v10h3v-10h3v10h3v-5h3', fill: false },
  horn: { d: 'M3 9h6l7-5v16l-7-5H3z', fill: true },
  bell: {
    d: 'M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16zM12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8z',
    fill: true,
  },
  nature: {
    d: 'M12 3c-4 5-6 8-6 11a6 6 0 0 0 12 0c0-3-2-6-6-11z',
    fill: true,
  },
};

const C = {
  grey: '#a39e94',
  cyan: '#7af0ff',
  mint: '#5fd3a3',
  gold: '#ffc93d',
  pink: '#ff7fbf',
  orange: '#ff9a2e',
  violet: '#b57bff',
  sky: '#8fb8ff',
  lime: '#c8ff5a',
  sand: '#ffd36b',
};

const SOUND_LOOK: Record<TrapSoundId, [Family, string]> = {
  snap: ['wave', C.grey],
  beep: ['machine', C.cyan],
  chime: ['bell', C.sky],
  buzzer: ['alarm', C.orange],
  boing: ['wave', C.mint],
  whistle: ['horn', C.sky],
  siren: ['alarm', C.pink],
  kazoo: ['music', C.lime],
  honk: ['horn', C.gold],
  squeak: ['wave', C.pink],
  doorbell: ['bell', C.gold],
  cuckoo: ['creature', C.sand],
  laser: ['magic', C.cyan],
  boom: ['impact', C.orange],
  bubbles: ['nature', C.cyan],
  drip: ['nature', C.sky],
  creak: ['spooky', C.sand],
  thunder: ['impact', C.violet],
  slide: ['wave', C.gold],
  frog: ['creature', C.lime],
  owl: ['creature', C.sand],
  meow: ['creature', C.pink],
  gong: ['bell', C.violet],
  woof: ['creature', C.orange],
  quack: ['creature', C.gold],
  crickets: ['nature', C.lime],
  howl: ['creature', C.sky],
  wahwah: ['music', C.grey],
  fanfare: ['horn', C.orange],
  tada: ['music', C.gold],
  harp: ['music', C.sky],
  musicbox: ['music', C.pink],
  organ: ['music', C.violet],
  theremin: ['spooky', C.mint],
  alarm: ['alarm', C.gold],
  ringring: ['alarm', C.mint],
  robot: ['machine', C.lime],
  powerdown: ['machine', C.grey],
  powerup: ['machine', C.gold],
  coins: ['magic', C.gold],
  treasure: ['magic', C.orange],
  heartbeat: ['wave', C.pink],
  ticktock: ['machine', C.sand],
  chains: ['spooky', C.grey],
  cackle: ['spooky', C.lime],
  bats: ['spooky', C.violet],
  spooky: ['spooky', C.sky],
  drumroll: ['impact', C.sand],
  airhorn: ['horn', C.pink],
  scratch: ['wave', C.violet],
  sproing: ['wave', C.lime],
  warp: ['magic', C.violet],
  sonar: ['bell', C.cyan],
  zap: ['magic', C.sand],
  roar: ['creature', C.orange],
  choir: ['music', C.sand],
  victory: ['horn', C.gold],
  quake: ['impact', C.grey],
  meteor: ['impact', C.cyan],
  royal: ['horn', C.violet],
};

export const SoundIcon = ({
  sound,
  className = 'w-4 h-4',
}: {
  sound: TrapSoundId;
  className?: string;
}) => {
  const [family, colour] = SOUND_LOOK[sound] ?? SOUND_LOOK.snap;
  const g = GLYPHS[family];
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} aria-hidden>
      <path
        d={g.d}
        fill={g.fill ? colour : 'none'}
        fillRule="evenodd"
        stroke={g.fill ? 'none' : colour}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
