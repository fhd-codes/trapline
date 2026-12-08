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

/** Trap sound icons: a waveform tinted per sound, so they read in the shop grid. */
const WAVES: Record<TrapSoundId, { d: string; c: string }> = {
  snap: { d: 'M3 12h5l2-7 3 14 2-7h6', c: '#a39e94' },
  beep: { d: 'M3 12h3v-5h3v10h3v-10h3v10h3v-5h3', c: '#7af0ff' },
  boing: { d: 'M3 12c2-8 3 8 5 0s3 8 5 0 3 8 5 0 2 4 3 0', c: '#5fd3a3' },
  honk: { d: 'M3 9h6l7-5v16l-7-5H3z', c: '#ffc93d' },
  squeak: { d: 'M3 15c3 0 4-9 9-9s4 12 9 12', c: '#ff7fbf' },
  boom: {
    d: 'M12 2l2 5 5-2-2 5 5 2-5 2 2 5-5-2-2 5-2-5-5 2 2-5-5-2 5-2-2-5 5 2z',
    c: '#ff9a2e',
  },
  gong: {
    d: 'M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16zM12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8z',
    c: '#b57bff',
  },
};

export const SoundIcon = ({
  sound,
  className = 'w-4 h-4',
}: {
  sound: TrapSoundId;
  className?: string;
}) => {
  const w = WAVES[sound];
  const filled = sound === 'honk' || sound === 'boom' || sound === 'gong';
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} aria-hidden>
      <path
        d={w.d}
        fill={filled ? w.c : 'none'}
        fillRule="evenodd"
        stroke={filled ? 'none' : w.c}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
