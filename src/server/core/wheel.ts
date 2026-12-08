import { RARE_SKINS, type SpinSlice } from '../../shared/skins.ts';
import { hashString, mulberry32, randInt, shuffle } from './prng.ts';

/**
 * Today's spin wheel. Every UTC day gets its own layout from the date alone:
 * 16 slices; two characters to win (one lent for a day, one for two days);
 * 4-6 empty; the rest points between 5 and 95 (always under 100). Bigger
 * amounts and the longer loan are less likely.
 */
export const WHEEL_SIZE = 16;
export const MAX_SPIN_POINTS = 95;
const AMOUNTS = [5, 10, 15, 20, 25, 30, 35, 40, 50, 60, 75, 95] as const;

/** Chance out of 100 for each character slice, and for all empties together. */
export const RARE_WEIGHT = { 1: 2, 2: 1 } as const;
export const EMPTY_WEIGHT = 30;

export type WheelSlice = { slice: SpinSlice; weight: number };

export const dailyWheel = (day: string): WheelSlice[] => {
  const rng = mulberry32(hashString(`wheel:${day}`));
  const empties = randInt(rng, 4, 6);
  const amounts = shuffle(rng, AMOUNTS).slice(0, WHEEL_SIZE - 2 - empties);
  const [oneDay, twoDay] = shuffle(rng, RARE_SKINS);
  // Points share what's left, each in proportion to 1/amount.
  const inv = amounts.map((a) => 1 / a);
  const invSum = inv.reduce((s, x) => s + x, 0);
  const pointsWeight = 100 - RARE_WEIGHT[1] - RARE_WEIGHT[2] - EMPTY_WEIGHT;
  const slices: WheelSlice[] = [
    {
      slice: { kind: 'rare', skin: oneDay!.id, days: 1 },
      weight: RARE_WEIGHT[1],
    },
    {
      slice: { kind: 'rare', skin: twoDay!.id, days: 2 },
      weight: RARE_WEIGHT[2],
    },
    ...Array.from({ length: empties }, () => ({
      slice: { kind: 'empty' } as const,
      weight: EMPTY_WEIGHT / empties,
    })),
    ...amounts.map((amount, i) => ({
      slice: { kind: 'points', amount } as const,
      weight: (pointsWeight * inv[i]!) / invSum,
    })),
  ];
  return shuffle(rng, slices);
};

/** A dice roll in [0, 1) that lands in the middle of slice i. Tests and dev only. */
export const rollFor = (wheel: readonly WheelSlice[], i: number): number => {
  const total = wheel.reduce((n, s) => n + s.weight, 0);
  const before = wheel.slice(0, i).reduce((n, s) => n + s.weight, 0);
  return (before + wheel[i]!.weight / 2) / total;
};
