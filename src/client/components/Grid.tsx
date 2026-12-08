import type { CSSProperties, ReactNode } from 'react';
import type { MapView, Pos, SkinId } from '../../shared/api';
import { SkinIcon } from './SkinIcon';
import { dangerClass } from '../lib/rules';

export type GridMode = 'run' | 'mark' | 'place' | 'reveal' | 'static';

export type GridProps = {
  map: MapView;
  mode: GridMode;
  path?: Pos[];
  dangers?: number[];
  /** The tile that caught you (shown red). */
  caught?: Pos | null;
  /** Placement: the chosen tile, and which tiles are legal. */
  selected?: Pos | null;
  isLegal?: (p: Pos) => boolean;
  /** Reveal: steps per tile and traps sized by catches. */
  heat?: Record<string, number>;
  traps?: { x: number; y: number; catches: number }[];
  /** Your token's skin (the shop). Default: the lantern dot. */
  skin?: SkinId;
  /** Your private marks (suspected traps) during a run. */
  marks?: Pos[];
  /** Your own trap, outlined (home/placement). */
  mine?: Pos | null;
  onTap?: (p: Pos) => void;
  busy?: boolean;
  label: string;
};

const k = (x: number, y: number) => `${x},${y}`;

/** A mark: "!" in a Snare Red ring. Deliberately not a flag (DESIGN.md). */
const Mark = () => (
  <span
    className="mark-pop flex items-center justify-center w-3/5 h-3/5 rounded-full border-2 border-accent text-accent font-extrabold text-[clamp(0.8rem,4vw,1.1rem)] leading-none"
    aria-hidden
  >
    !
  </span>
);

const Skull = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden>
    <path
      fill="currentColor"
      d="M12 2a8 8 0 0 0-8 8c0 2.6 1.2 4.6 3 5.8V19a1 1 0 0 0 1 1h1v-2h2v2h2v-2h2v2h1a1 1 0 0 0 1-1v-3.2c1.8-1.2 3-3.2 3-5.8a8 8 0 0 0-8-8Zm-3 7.5a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5Zm6 0a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5Z"
    />
  </svg>
);

export const Grid = (p: GridProps) => {
  const { map } = p;
  const walls = new Set(map.walls.map(([x, y]) => k(x, y)));
  const visited = new Map<string, number>();
  (p.path ?? []).forEach(([x, y], i) =>
    visited.set(k(x, y), p.dangers?.[i] ?? 0)
  );
  const cur = p.path?.[p.path.length - 1];
  const maxHeat = Math.max(1, ...Object.values(p.heat ?? {}));
  const trapAt = new Map((p.traps ?? []).map((t) => [k(t.x, t.y), t]));
  const maxCatch = Math.max(1, ...(p.traps ?? []).map((t) => t.catches));
  const marked = new Set((p.marks ?? []).map(([x, y]) => k(x, y)));

  const cells = [];
  for (let y = 0; y < map.h; y++) {
    for (let x = 0; x < map.w; x++) {
      const id = k(x, y);
      const isWall = walls.has(id);
      const isExit = x === map.exit[0] && y === map.exit[1];
      const isStart = x === map.start[0] && y === map.start[1];
      const isCaught =
        p.caught != null && p.caught[0] === x && p.caught[1] === y;
      const seen = visited.get(id);
      const adjacent =
        cur !== undefined &&
        Math.max(Math.abs(cur[0] - x), Math.abs(cur[1] - y)) === 1;
      const isMarked = marked.has(id);
      const reachable =
        p.mode === 'run' && adjacent && !isWall && !isMarked && !p.busy;
      const markable =
        p.mode === 'mark' &&
        !isWall &&
        !isExit &&
        !isStart &&
        visited.get(id) === undefined &&
        !p.busy;
      const legal =
        p.mode === 'place' && !isWall && (p.isLegal?.([x, y]) ?? true);
      const isSel =
        p.selected != null && p.selected[0] === x && p.selected[1] === y;
      const isMine = p.mine != null && p.mine[0] === x && p.mine[1] === y;
      const tappable = reachable || legal || markable;

      let cls =
        'relative aspect-square rounded-sm flex items-center justify-center select-none transition-transform duration-[120ms] outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary ';
      let content: ReactNode = null;
      let desc: string;

      if (isWall) {
        cls += 'tile-wall';
        desc = 'wall';
      } else if (isCaught) {
        cls += 'bg-accent text-on-accent tile-snap';
        content = <Skull className="w-3/5 h-3/5" />;
        desc = 'trap that caught you';
      } else if (p.mode === 'reveal') {
        const h = p.heat?.[id] ?? 0;
        cls += 'bg-surface border border-tile-edge';
        const t = trapAt.get(id);
        content = (
          <>
            <span
              className="absolute inset-0 rounded-sm bg-primary"
              style={{ opacity: h ? 0.12 + 0.7 * (h / maxHeat) : 0 }}
            />
            {t && (
              <span
                className="relative rounded-full bg-accent"
                style={{
                  width: `${30 + 50 * (t.catches / maxCatch)}%`,
                  aspectRatio: '1',
                }}
              />
            )}
          </>
        );
        desc = `${h} steps${t ? `, trap caught ${t.catches}` : ''}`;
      } else if (seen !== undefined) {
        cls += 'bg-surface border border-tile-edge';
        content = (
          <span
            className={`num-pop font-extrabold text-[clamp(1rem,5vw,1.5rem)] ${dangerClass(seen)}`}
          >
            {seen}
          </span>
        );
        desc = `visited, ${seen} traps nearby`;
      } else {
        cls += 'bg-tile-hidden border border-tile-edge tile-raised';
        desc = 'hidden';
      }

      if (p.mode === 'place' && !isWall && !isCaught) {
        if (isSel) {
          cls += ' !bg-accent text-on-accent';
          content = <Skull className="w-3/5 h-3/5" />;
        } else if (legal) cls += ' tile-place';
        else cls += ' opacity-40';
      }
      if (isMine && !isSel) {
        cls += ' ring-2 ring-accent ring-inset';
        desc += ', your trap';
      }
      if (isMarked && seen === undefined && !isCaught) {
        content = <Mark />;
        desc += ', marked';
      }
      if (reachable) cls += ' tile-reachable';
      if (markable) cls += ' tile-markable';
      if (tappable) cls += ' cursor-pointer active:scale-[0.96]';
      if (isExit && !isCaught) {
        content = content ?? (
          <span className="text-[0.6rem] font-semibold tracking-[0.06em] text-primary">
            EXIT
          </span>
        );
        cls += ' tile-exit';
        desc = `exit, ${desc}`;
      }
      if (isStart) desc = `start, ${desc}`;

      cells.push(
        <button
          key={id}
          type="button"
          className={cls}
          disabled={!tappable}
          aria-label={`Column ${x + 1}, row ${y + 1}: ${desc}${reachable ? ', tap to step' : ''}${markable ? (isMarked ? ', tap to unmark' : ', tap to mark') : ''}`}
          onClick={() => tappable && p.onTap?.([x, y])}
        >
          {content}
        </button>
      );
    }
  }

  // One token for the whole board, so it can glide from tile to tile.
  const caughtHere =
    cur !== undefined &&
    p.caught != null &&
    p.caught[0] === cur[0] &&
    p.caught[1] === cur[1];
  const showToken =
    cur !== undefined &&
    !caughtHere &&
    p.mode !== 'place' &&
    p.mode !== 'reveal';

  return (
    <div className="relative w-full max-w-[420px] mx-auto">
      <div
        role="grid"
        aria-label={p.label}
        className="grid gap-1 w-full"
        style={{ gridTemplateColumns: `repeat(${map.w}, minmax(0, 1fr))` }}
      >
        {cells}
      </div>
      {showToken && (
        <div
          className="token-track"
          aria-hidden
          style={
            {
              '--w': map.w,
              '--x': cur[0],
              '--y': cur[1],
            } as CSSProperties
          }
        >
          {p.skin && p.skin !== 'lantern' ? (
            <span className="lantern lantern-skin">
              <SkinIcon skin={p.skin} className="w-full h-full" />
            </span>
          ) : (
            <span className="lantern" />
          )}
        </div>
      )}
    </div>
  );
};
