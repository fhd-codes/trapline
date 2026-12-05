import type { Rng } from './prng.ts';
import { key, pathExists, type GameMap, type Pos } from './grid.ts';
import { TRAPS_PER_RUN, WEIGHT_CAP_MEDIAN_MULT } from './rules.ts';

export type PoolTrap = {
  id: string;
  owner: string;
  x: number;
  y: number;
  catches: number;
  draws: number;
};

export type SampledTrap = { id: string; x: number; y: number; house: boolean };

/** House trap ids look like `house:x,y`. Owner shown as "the Dungeon". */
export const HOUSE_OWNER = 'the Dungeon';
export const HOUSE_PREFIX = 'house:';
export const houseId = (p: Pos): string => `${HOUSE_PREFIX}${p[0]},${p[1]}`;

const median = (xs: number[]): number => {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
};

/**
 * Raw weight = (catches+1)/(draws+2): a Bayesian catch rate, so deadly traps
 * get drawn more. Capped at 3× the pool median so one trap can't dominate.
 */
export const trapWeights = (pool: readonly PoolTrap[]): number[] => {
  const raw = pool.map((t) => (t.catches + 1) / (t.draws + 2));
  const cap = WEIGHT_CAP_MEDIAN_MULT * median(raw);
  return raw.map((w) => Math.min(w, cap));
};

/**
 * Pick this run's traps. Weighted draw without replacement from the player pool
 * (excluding the runner's own traps), then house traps. A trap is accepted only
 * if its tile is new and a trap-free start→exit route still exists, so every
 * run is solvable by construction.
 */
export const sampleTraps = (
  m: GameMap,
  pool: readonly PoolTrap[],
  house: readonly Pos[],
  runner: string,
  rng: Rng,
  count: number = TRAPS_PER_RUN
): SampledTrap[] => {
  const chosen: SampledTrap[] = [];
  const tiles = new Set<string>();

  const tryAdd = (t: SampledTrap): void => {
    const k = key([t.x, t.y]);
    if (tiles.has(k)) return;
    tiles.add(k);
    if (!pathExists(m, tiles)) {
      tiles.delete(k);
      return;
    }
    chosen.push(t);
  };

  const candidates = pool.filter((t) => t.owner !== runner);
  const weights = trapWeights(candidates);
  while (chosen.length < count && candidates.length > 0) {
    const total = weights.reduce((a, b) => a + b, 0);
    let r = rng() * total;
    let i = 0;
    while (i < weights.length - 1 && r >= weights[i]!) r -= weights[i++]!;
    const [t] = candidates.splice(i, 1);
    weights.splice(i, 1);
    tryAdd({ id: t!.id, x: t!.x, y: t!.y, house: false });
  }

  for (const p of house) {
    if (chosen.length >= count) break;
    tryAdd({ id: houseId(p), x: p[0], y: p[1], house: true });
  }
  return chosen;
};
