import { key, type Pos } from './grid.ts';

export const TILE_POINTS = 10;
export const ESCAPE_BONUS = 100;
export const PAR_MOVES = 40;
export const TRAPPER_DRAW_FLOOR = 5;
/** Marks: +right, -wrong (so guessing doesn't pay), bonus for marking every trap. */
export const MARK_RIGHT = 20;
export const MARK_WRONG = 10;
export const MARK_ALL_BONUS = 50;

/** path includes the start tile; moves = path.length - 1. */
export const runScore = (path: readonly Pos[], escaped: boolean): number => {
  const unique = new Set(path.map(key)).size;
  const moves = Math.max(0, path.length - 1);
  return (
    TILE_POINTS * unique +
    (escaped ? ESCAPE_BONUS + Math.max(0, PAR_MOVES - moves) : 0)
  );
};

/**
 * Points for a finished run's marks. Never negative: a bad guess can cost you
 * mark points, not path points. All traps marked right earns the bonus.
 */
export const markScore = (
  marks: readonly Pos[],
  traps: readonly { x: number; y: number }[]
): { right: number; placed: number; points: number } => {
  const trapTiles = new Set(traps.map((t) => key([t.x, t.y])));
  const right = marks.filter((m) => trapTiles.has(key(m))).length;
  const wrong = marks.length - right;
  const all = traps.length > 0 && right === traps.length;
  const points = Math.max(
    0,
    right * MARK_RIGHT - wrong * MARK_WRONG + (all ? MARK_ALL_BONUS : 0)
  );
  return { right, placed: marks.length, points };
};

/** catches / max(draws, 5) × 1000. The floor stops a 1/1 trap topping the board. */
export const trapperScore = (catches: number, draws: number): number =>
  Math.round((catches / Math.max(draws, TRAPPER_DRAW_FLOOR)) * 1000);

export type Streak = { last: string; count: number };

/** +1 on consecutive UTC days, same day = unchanged, otherwise reset to 1. */
export const nextStreak = (prev: Streak | null, today: string): Streak => {
  if (!prev) return { last: today, count: 1 };
  if (prev.last === today) return prev;
  const gap =
    (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${prev.last}T00:00:00Z`)) /
    86_400_000;
  return { last: today, count: gap === 1 ? prev.count + 1 : 1 };
};
