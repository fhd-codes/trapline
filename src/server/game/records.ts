import type { Pos, RunStatus, SpinPrize } from '../../shared/api.ts';
import { isRareSkinId } from '../../shared/skins.ts';
import type { SampledTrap } from '../core/sampling.ts';
import type { Streak } from '../core/scoring.ts';

/**
 * What the game stores in Redis as JSON, with decoders. Decoders narrow with
 * type guards instead of casting (AGENTS.md: never cast) and throw on a
 * malformed record, so corrupt data surfaces as a 500, never as "not played".
 */

/** Stored per trap. Immutable after creation; stats live in trapStats. */
export type TrapRecord = {
  owner: string;
  x: number;
  y: number;
  name: string;
  createdAt: number;
};

/** Stored per run. `traps` stays on the server, never sent while the run is active. */
export type RunRecord = {
  status: RunStatus;
  traps: SampledTrap[];
  path: Pos[];
  dangers: number[];
  score: number;
  killedById?: string;
  /** The runner's private marks. Optional: runs stored before marks existed have none. */
  marks?: Pos[];
};

type Obj = Record<string, unknown>;

export const isObj = (v: unknown): v is Obj =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export const isPos = (v: unknown): v is Pos =>
  Array.isArray(v) &&
  v.length === 2 &&
  typeof v[0] === 'number' &&
  typeof v[1] === 'number';

const isRunStatus = (v: unknown): v is RunStatus =>
  v === 'active' || v === 'dead' || v === 'escaped' || v === 'ended';

const isSampledTrap = (v: unknown): v is SampledTrap =>
  isObj(v) &&
  typeof v.id === 'string' &&
  typeof v.x === 'number' &&
  typeof v.y === 'number' &&
  typeof v.house === 'boolean';

export const isTrapRecord = (v: unknown): v is TrapRecord =>
  isObj(v) &&
  typeof v.owner === 'string' &&
  typeof v.x === 'number' &&
  typeof v.y === 'number' &&
  typeof v.name === 'string' &&
  typeof v.createdAt === 'number';

export const isStreak = (v: unknown): v is Streak =>
  isObj(v) && typeof v.last === 'string' && typeof v.count === 'number';

export const isRunRecord = (v: unknown): v is RunRecord =>
  isObj(v) &&
  isRunStatus(v.status) &&
  Array.isArray(v.traps) &&
  v.traps.every(isSampledTrap) &&
  Array.isArray(v.path) &&
  v.path.every(isPos) &&
  Array.isArray(v.dangers) &&
  v.dangers.every((d) => typeof d === 'number') &&
  typeof v.score === 'number' &&
  (v.killedById === undefined || typeof v.killedById === 'string') &&
  (v.marks === undefined || (Array.isArray(v.marks) && v.marks.every(isPos)));

/** Parse a stored JSON value that must be present; throws when malformed. */
export const decodeOne = <T>(raw: string, guard: (v: unknown) => v is T): T => {
  const v: unknown = JSON.parse(raw);
  if (!guard(v)) throw new Error('corrupt stored record');
  return v;
};

/** Parse a stored JSON value; null when absent, throws when malformed. */
export const decode = <T>(
  raw: string | undefined | null,
  guard: (v: unknown) => v is T
): T | null => (raw ? decodeOne(raw, guard) : null);

/** Today's daily-spin result: which slice and what it paid. */
export type SpinRecord = { slice: number; prize: SpinPrize };

export const isSpinRecord = (v: unknown): v is SpinRecord =>
  isObj(v) &&
  typeof v.slice === 'number' &&
  isObj(v.prize) &&
  (v.prize.kind === 'empty' ||
    (v.prize.kind === 'points' && typeof v.prize.amount === 'number') ||
    (v.prize.kind === 'rare' &&
      isRareSkinId(v.prize.skin) &&
      typeof v.prize.until === 'number'));
