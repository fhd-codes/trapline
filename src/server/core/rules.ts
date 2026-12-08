import {
  chebyshev,
  key,
  neighbours8,
  samePos,
  wallSet,
  type GameMap,
  type Pos,
} from './grid.ts';

/** Tuning knobs (spec: "tune through constants in rules.ts"). */
export const TRAPS_PER_RUN = 6;
export const WEIGHT_CAP_MEDIAN_MULT = 3;
export const NAME_MAX = 24;
/** One mark per trap in the run. */
export const MARKS_MAX = TRAPS_PER_RUN;

export type PlacementError =
  'out_of_bounds' | 'wall' | 'start' | 'exit' | 'near_start';

/** Where a player may arm a trap. Returns null when legal. */
export const trapPlacementError = (
  m: GameMap,
  p: Pos
): PlacementError | null => {
  if (!Number.isInteger(p[0]) || !Number.isInteger(p[1]))
    return 'out_of_bounds';
  if (p[0] < 0 || p[1] < 0 || p[0] >= m.w || p[1] >= m.h)
    return 'out_of_bounds';
  if (wallSet(m).has(key(p))) return 'wall';
  if (samePos(p, m.start)) return 'start';
  if (samePos(p, m.exit)) return 'exit';
  if (chebyshev(p, m.start) <= 1) return 'near_start';
  return null;
};

export const legalTrapTiles = (m: GameMap): Pos[] => {
  const out: Pos[] = [];
  for (let x = 0; x < m.w; x++)
    for (let y = 0; y < m.h; y++)
      if (trapPlacementError(m, [x, y]) === null) out.push([x, y]);
  return out;
};

/** Danger number: how many of this run's traps touch the tile (8 neighbours). */
export const danger = (
  m: GameMap,
  at: Pos,
  traps: ReadonlySet<string>
): number => neighbours8(m, at).filter((n) => traps.has(key(n))).length;

export type MarkError = 'out_of_bounds' | 'wall' | 'start' | 'exit' | 'visited';

/** Where a runner may mark a suspected trap: any unvisited open tile. Null when legal. */
export const markError = (
  m: GameMap,
  p: Pos,
  visited: readonly Pos[]
): MarkError | null => {
  if (!Number.isInteger(p[0]) || !Number.isInteger(p[1]))
    return 'out_of_bounds';
  if (p[0] < 0 || p[1] < 0 || p[0] >= m.w || p[1] >= m.h)
    return 'out_of_bounds';
  if (wallSet(m).has(key(p))) return 'wall';
  if (samePos(p, m.start)) return 'start';
  if (samePos(p, m.exit)) return 'exit';
  if (visited.some((v) => samePos(v, p))) return 'visited';
  return null;
};

export type MoveError = 'not_adjacent' | 'wall' | 'out_of_bounds';

export const moveError = (m: GameMap, from: Pos, to: Pos): MoveError | null => {
  if (!Number.isInteger(to[0]) || !Number.isInteger(to[1]))
    return 'out_of_bounds';
  if (to[0] < 0 || to[1] < 0 || to[0] >= m.w || to[1] >= m.h)
    return 'out_of_bounds';
  if (chebyshev(from, to) !== 1) return 'not_adjacent';
  if (wallSet(m).has(key(to))) return 'wall';
  return null;
};
