import type { MouseEvent, ReactNode } from 'react';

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
