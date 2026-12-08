import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { onSoundChange, setSound, soundOn } from '../lib/sound';

export const PrimaryButton = (p: {
  children: ReactNode;
  onClick: (e: MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  className?: string;
}) => (
  <button
    type="button"
    onClick={p.onClick}
    disabled={p.disabled}
    className={`min-h-12 w-full max-w-[420px] px-6 rounded-md bg-primary text-on-primary font-semibold text-base cursor-pointer hover:bg-primary-pressed active:scale-[0.98] transition-transform disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${p.className ?? ''}`}
  >
    {p.children}
  </button>
);

export const GhostButton = (p: {
  children: ReactNode;
  onClick: (e: MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  className?: string;
}) => (
  <button
    type="button"
    onClick={p.onClick}
    disabled={p.disabled}
    className={`min-h-11 px-4 rounded-md border border-tile-edge text-text font-semibold cursor-pointer hover:border-primary disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-primary ${p.className ?? ''}`}
  >
    {p.children}
  </button>
);

export const OwnerChip = ({ owner }: { owner: string }) => (
  <span className="inline-flex items-center rounded-full bg-background border border-accent px-3 py-1 text-sm font-semibold text-text">
    {owner}
  </span>
);

export const Stat = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="flex flex-col items-center min-w-14">
    <span className="text-xl font-extrabold">{value}</span>
    <span className="text-[0.75rem] tracking-[0.06em] uppercase text-text-muted">
      {label}
    </span>
  </div>
);

export const TopBar = (p: {
  board: number;
  streak: number;
  trapCatches: number | null;
  onHelp: () => void;
}) => (
  <header className="flex items-center justify-between w-full max-w-[420px] text-sm text-text-muted py-2">
    <span>
      <span className="font-display text-text text-base">TRAPLINE</span> #
      {p.board}
    </span>
    <span className="flex items-center gap-3">
      <span aria-label={`Streak ${p.streak} days`}>
        Streak <b className="text-primary">{p.streak}</b>
      </span>
      {p.trapCatches !== null && (
        <span aria-label={`Your trap caught ${p.trapCatches}`}>
          Trap <b className="text-accent">{p.trapCatches}</b>
        </span>
      )}
      <SoundToggle />
      <button
        type="button"
        onClick={p.onHelp}
        aria-label="How to play"
        className="group min-w-11 min-h-11 -my-2 -mr-2 flex items-center justify-center cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-primary"
      >
        <span className="w-8 h-8 rounded-full border border-tile-edge text-text font-semibold flex items-center justify-center group-hover:border-primary">
          ?
        </span>
      </button>
    </span>
  </header>
);

/** Speaker button: sound effects and the ambient bed on or off (remembered). */
export const SoundToggle = () => {
  const [on, setOn] = useState(soundOn());
  useEffect(() => onSoundChange(setOn), []);
  return (
    <button
      type="button"
      onClick={() => setSound(!on)}
      aria-label={on ? 'Mute sound' : 'Turn sound on'}
      aria-pressed={on}
      className="group min-w-11 min-h-11 -my-2 flex items-center justify-center cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-primary"
    >
      <span className="w-8 h-8 rounded-full border border-tile-edge flex items-center justify-center group-hover:border-primary">
        <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden>
          <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
          {on ? (
            <path
              d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M16 9l5 6M21 9l-5 6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          )}
        </svg>
      </span>
    </button>
  );
};

const GiftIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden>
    <path
      fill="currentColor"
      d="M4 11h7v10H5a1 1 0 0 1-1-1zm9 0h7v9a1 1 0 0 1-1 1h-6zM3 7h8v3H3zm10 0h8v3h-8zM12 6.5C10.5 3 7 2.5 7 4.5 7 6 9.5 6.5 12 6.5zm0 0c1.5-3.5 5-4 5-2 0 1.5-2.5 2-5 2z"
    />
  </svg>
);

const BagIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden>
    <path
      fill="currentColor"
      fillRule="evenodd"
      d="M8 7a4 4 0 0 1 8 0h2.2a1 1 0 0 1 1 .9l1 12a1 1 0 0 1-1 1.1H4.8a1 1 0 0 1-1-1.1l1-12a1 1 0 0 1 1-.9zm2 0h4a2 2 0 0 0-4 0zm-1 3a1 1 0 0 0-1 1 4 4 0 0 0 8 0 1 1 0 0 0-2 0 2 2 0 0 1-4 0 1 1 0 0 0-1-1z"
    />
  </svg>
);

/**
 * Daily spin and shop, under the top bar on every screen except play
 * (practice and a live run). While today's
 * spin is unused, its button wiggles every few seconds and wears a dot,
 * like a notification.
 */
export const ActionBar = (p: {
  points: number;
  spinReady: boolean;
  onSpin: () => void;
  onShop: () => void;
}) => (
  <nav className="w-full max-w-[420px] grid grid-cols-2 gap-2 -mt-1">
    <button
      type="button"
      onClick={p.onSpin}
      aria-label={p.spinReady ? 'Daily spin, ready' : 'Daily spin'}
      className={`relative min-h-11 px-3 rounded-md border font-semibold flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-primary ${
        p.spinReady
          ? 'spin-ready border-primary bg-primary text-on-primary'
          : 'border-tile-edge text-text hover:border-primary'
      }`}
    >
      <GiftIcon />
      {p.spinReady ? 'Spin ready!' : 'Daily spin'}
      {p.spinReady && <span className="notif-dot" aria-hidden />}
    </button>
    <button
      type="button"
      onClick={p.onShop}
      className="min-h-11 px-3 rounded-md border border-tile-edge text-text font-semibold flex items-center justify-center gap-2 cursor-pointer hover:border-primary transition-transform active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-primary"
    >
      <BagIcon />
      Shop · <span className="text-primary tabular-nums">{p.points}</span>
    </button>
  </nav>
);
