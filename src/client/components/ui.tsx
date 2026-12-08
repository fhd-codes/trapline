import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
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

/**
 * Leaving a live run for the Shop or the daily spin ends it: one run a day,
 * so ask first. The run keeps the points it has.
 */
export const ConfirmLeave = (p: {
  target: 'shop' | 'spin';
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) => {
  const box = useRef<HTMLDivElement | null>(null);
  // Focus moves in on open and back to the opener on close.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    box.current?.querySelector<HTMLButtonElement>('button')?.focus();
    return () => opener?.focus();
  }, []);
  // Escape cancels; Tab cycles inside the sheet, never to the board behind.
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      p.onCancel();
    } else if (e.key === 'Tab') {
      const items = [
        ...(box.current?.querySelectorAll<HTMLButtonElement>(
          'button:not([disabled])'
        ) ?? []),
      ];
      if (items.length === 0) return;
      const i = items.indexOf(document.activeElement as HTMLButtonElement);
      const next = e.shiftKey
        ? (i <= 0 ? items.length : i) - 1
        : (i + 1) % items.length;
      e.preventDefault();
      items[next]!.focus();
    }
  };
  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/60 p-3"
      onClick={p.onCancel}
    >
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-labelledby="leave-title"
        className="rise w-full max-w-[420px] rounded-lg bg-surface p-5 flex flex-col gap-3 text-center"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={onKey}
      >
        <h2 id="leave-title" className="font-display text-2xl">
          END THIS RUN?
        </h2>
        <p className="text-text-muted">
          Opening the {p.target === 'shop' ? 'Shop' : 'Daily spin'} ends today's
          run now. You keep the points you've earned. One run a day.
        </p>
        <PrimaryButton onClick={p.onConfirm} disabled={p.busy}>
          {p.target === 'shop' ? 'End run & open Shop' : 'End run & spin'}
        </PrimaryButton>
        <GhostButton onClick={p.onCancel} disabled={p.busy} className="w-full">
          Keep playing
        </GhostButton>
      </div>
    </div>
  );
};

/** Small Spin/Shop icons for the top bar while playing (practice, a run). */
export type QuickActions = {
  spinReady: boolean;
  /** Off while a run is starting or finishing: nothing to act on yet. */
  disabled?: boolean;
  onSpin: () => void;
  onShop: () => void;
};

const iconBtn =
  'relative min-w-10 min-h-11 -my-2 flex items-center justify-center cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-primary group';
const iconFace =
  'w-8 h-8 rounded-full border flex items-center justify-center group-hover:border-primary';

export const TopBar = (p: {
  board: number;
  streak: number;
  trapCatches: number | null;
  onHelp: () => void;
  quick?: QuickActions | null;
}) => (
  <header className="flex items-center justify-between w-full max-w-[420px] text-sm text-text-muted py-2">
    <span className="whitespace-nowrap">
      <span className="font-display text-text text-base">TRAPLINE</span> #
      {p.board}
    </span>
    <span className="flex items-center gap-2 whitespace-nowrap">
      <span
        aria-label={`Streak ${p.streak} days`}
        className="flex items-center gap-0.5"
      >
        {/* With the play icons up, narrow phones get a flame, not the word. */}
        <span className={p.quick ? 'max-[399px]:hidden' : ''}>Streak </span>
        {p.quick && (
          <svg
            viewBox="0 0 24 24"
            className="w-4 h-4 text-primary min-[400px]:hidden"
            aria-hidden
          >
            <path
              fill="currentColor"
              d="M12 2c1 4-3 5-3 9a3 3 0 0 0 6 0c0-1-.4-2-1-3 3 1 5 4 5 7a7 7 0 0 1-14 0c0-6 7-8 7-13z"
            />
          </svg>
        )}
        <b className="text-primary">{p.streak}</b>
      </span>
      {p.trapCatches !== null && (
        <span aria-label={`Your trap caught ${p.trapCatches}`}>
          Trap <b className="text-accent">{p.trapCatches}</b>
        </span>
      )}
      {p.quick && (
        <span className="flex items-center">
          <button
            type="button"
            onClick={p.quick.onSpin}
            disabled={p.quick.disabled}
            aria-label={p.quick.spinReady ? 'Daily spin, ready' : 'Daily spin'}
            className={`${iconBtn} disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            <span
              className={`${iconFace} ${p.quick.spinReady ? 'spin-ready border-primary bg-primary text-on-primary' : 'border-tile-edge text-text'}`}
            >
              <GiftIcon small />
            </span>
            {p.quick.spinReady && (
              <span className="notif-dot notif-dot-sm" aria-hidden />
            )}
          </button>
          <button
            type="button"
            onClick={p.quick.onShop}
            disabled={p.quick.disabled}
            aria-label="Shop"
            className={`${iconBtn} disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            <span className={`${iconFace} border-tile-edge text-text`}>
              <BagIcon small />
            </span>
          </button>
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

const GiftIcon = ({ small = false }: { small?: boolean }) => (
  <svg
    viewBox="0 0 24 24"
    className={`${small ? 'w-4 h-4' : 'w-5 h-5'} shrink-0`}
    aria-hidden
  >
    <path
      fill="currentColor"
      d="M4 11h7v10H5a1 1 0 0 1-1-1zm9 0h7v9a1 1 0 0 1-1 1h-6zM3 7h8v3H3zm10 0h8v3h-8zM12 6.5C10.5 3 7 2.5 7 4.5 7 6 9.5 6.5 12 6.5zm0 0c1.5-3.5 5-4 5-2 0 1.5-2.5 2-5 2z"
    />
  </svg>
);

const BagIcon = ({ small = false }: { small?: boolean }) => (
  <svg
    viewBox="0 0 24 24"
    className={`${small ? 'w-4 h-4' : 'w-5 h-5'} shrink-0`}
    aria-hidden
  >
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
