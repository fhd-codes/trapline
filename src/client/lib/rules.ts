import type { MapView, Pos } from '../../shared/api';

/** Mirrors server placement rules so the UI can grey out illegal tiles. The server still decides. */
export const isLegalTrapTile = (m: MapView, p: Pos): boolean => {
  const [x, y] = p;
  if (m.walls.some(([wx, wy]) => wx === x && wy === y)) return false;
  if (x === m.exit[0] && y === m.exit[1]) return false;
  return Math.max(Math.abs(x - m.start[0]), Math.abs(y - m.start[1])) > 1;
};

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
export const prettyDay = (day: string): string => {
  const [, m, d] = day.split('-').map(Number);
  return `${MONTHS[(m ?? 1) - 1]} ${d}`;
};

/** Board number since launch day (Dec 1, 2026 = #1). */
export const boardNumber = (day: string): number =>
  Math.floor(
    (Date.parse(`${day}T00:00:00Z`) - Date.parse('2026-12-01T00:00:00Z')) /
      86_400_000
  ) + 1;

export const yesterday = (day: string): string =>
  new Date(Date.parse(`${day}T00:00:00Z`) - 86_400_000)
    .toISOString()
    .slice(0, 10);

export const ownerLabel = (owner: string): string =>
  owner === 'the Dungeon' ? 'the Dungeon' : `u/${owner}`;

/** DESIGN.md danger ramp: 0 muted, 1 success, 2 primary, 3+ accent (always with the numeral). */
export const dangerClass = (n: number): string =>
  n <= 0
    ? 'text-text-muted'
    : n === 1
      ? 'text-success'
      : n === 2
        ? 'text-primary'
        : 'text-accent';

/** Traps in every run. Mirrors TRAPS_PER_RUN in src/server/core/rules.ts. */
export const TRAPS_PER_RUN = 6;
