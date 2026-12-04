import { hashString, mulberry32, randInt, shuffle, type Rng } from './prng.ts';
import {
  chebyshev,
  key,
  pathExists,
  shortestPath,
  type GameMap,
  type Pos,
} from './grid.ts';
import { legalTrapTiles } from './rules.ts';

export const SIZE = 7;
export const WALLS_MIN = 7;
export const WALLS_MAX = 11;
export const PATH_MIN_MOVES = 7;
export const PATH_MAX_MOVES = 10;
export const MIN_LEGAL_TRAP_TILES = 30;
export const MAX_TRIES = 50;
export const HOUSE_CANDIDATES = 12;

/** Hand-made fallback maps (used only if 50 generator tries fail). */
export const SAFETY_MAPS: GameMap[] = [
  {
    w: 7,
    h: 7,
    start: [0, 3],
    exit: [6, 3],
    source: 'safety',
    walls: [
      [2, 1],
      [2, 2],
      [2, 3],
      [2, 4],
      [2, 5],
      [4, 2],
      [4, 3],
      [4, 4],
    ],
  },
  {
    w: 7,
    h: 7,
    start: [0, 1],
    exit: [6, 5],
    source: 'safety',
    walls: [
      [3, 1],
      [3, 2],
      [3, 3],
      [3, 4],
      [3, 5],
      [1, 4],
      [1, 5],
    ],
  },
  {
    w: 7,
    h: 7,
    start: [0, 5],
    exit: [6, 1],
    source: 'safety',
    walls: [
      [3, 1],
      [3, 2],
      [3, 3],
      [3, 4],
      [3, 5],
      [5, 4],
      [5, 5],
    ],
  },
];

export type ValidityProblem =
  | 'no_path'
  | 'path_too_short'
  | 'path_too_long'
  | 'single_route'
  | 'few_trap_tiles';

/** Validity rules from spec 0001 "Map generation". Empty array = valid. */
export const mapProblems = (m: GameMap): ValidityProblem[] => {
  const path = shortestPath(m);
  if (!path) return ['no_path'];
  const problems: ValidityProblem[] = [];
  const moves = path.length - 1;
  if (moves < PATH_MIN_MOVES) problems.push('path_too_short');
  if (moves > PATH_MAX_MOVES) problems.push('path_too_long');
  // Two disjoint routes: block the shortest path's interior, a route must remain.
  const interior = new Set(path.slice(1, -1).map(key));
  if (!pathExists(m, interior)) problems.push('single_route');
  if (legalTrapTiles(m).length < MIN_LEGAL_TRAP_TILES)
    problems.push('few_trap_tiles');
  return problems;
};

/**
 * Walls come as short segments (2–3 tiles, straight or diagonal) in the inner
 * columns, so routes bend instead of running straight across.
 */
const tryGenerate = (rng: Rng): GameMap => {
  const start: Pos = [0, randInt(rng, 0, SIZE - 1)];
  const exit: Pos = [SIZE - 1, randInt(rng, 0, SIZE - 1)];
  const free = (p: Pos): boolean =>
    p[0] >= 1 &&
    p[0] <= SIZE - 2 &&
    p[1] >= 0 &&
    p[1] < SIZE &&
    chebyshev(p, start) > 1 &&
    chebyshev(p, exit) > 1;
  const target = randInt(rng, WALLS_MIN, WALLS_MAX);
  const walls = new Map<string, Pos>();
  const DIRS: Pos[] = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let guard = 0; walls.size < target && guard < 40; guard++) {
    const origin: Pos = [randInt(rng, 1, SIZE - 2), randInt(rng, 0, SIZE - 1)];
    const dir = DIRS[randInt(rng, 0, DIRS.length - 1)]!;
    const len = randInt(rng, 2, 3);
    for (let i = 0; i < len && walls.size < target; i++) {
      const p: Pos = [origin[0] + dir[0] * i, origin[1] + dir[1] * i];
      if (free(p)) walls.set(key(p), p);
    }
  }
  return {
    w: SIZE,
    h: SIZE,
    start,
    exit,
    walls: [...walls.values()],
    source: 'gen',
  };
};

export const daySeed = (day: string): number => hashString(`trapline:${day}`);

/** Days since 2026-01-01 (UTC). Used for fallback-map rotation. */
export const dayIndex = (day: string): number =>
  Math.floor(
    (Date.parse(`${day}T00:00:00Z`) - Date.parse('2026-01-01T00:00:00Z')) /
      86_400_000
  );

/** The day's map. Pure and deterministic: everyone gets the same board for `day`. */
export const generateMap = (day: string): GameMap => {
  const seed = daySeed(day);
  for (let n = 0; n < MAX_TRIES; n++) {
    const m = tryGenerate(mulberry32(seed + n));
    if (mapProblems(m).length === 0) return m;
  }
  console.warn(`[mapgen] ${day}: ${MAX_TRIES} tries failed, using safety map`);
  const i =
    ((dayIndex(day) % SAFETY_MAPS.length) + SAFETY_MAPS.length) %
    SAFETY_MAPS.length;
  return SAFETY_MAPS[i]!;
};

/**
 * House traps ("the Dungeon"): an ordered list of legal tiles that fill runs
 * when the player pool is thin. The list is longer than TRAPS_PER_RUN so the
 * sampler can skip any that would block every route.
 *
 * `seed` must be secret (the server keeps a random one per day): the map is
 * public and so is this code, so a seed derived from the date alone would let
 * anyone compute today's house traps.
 */
export const houseTrapTiles = (m: GameMap, seed: string): Pos[] => {
  const rng = mulberry32(hashString(`trapline:house:${seed}`));
  return shuffle(rng, legalTrapTiles(m)).slice(0, HOUSE_CANDIDATES);
};
