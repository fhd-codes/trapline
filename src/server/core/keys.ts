/** Every Redis key in one place (spec 0001 "Data model"). */
export const K = {
  post: (day: string) => `post:${day}`,
  pin: (day: string) => `pin:${day}`,
  /** hash trapId → JSON TrapRecord (immutable after creation) */
  traps: (day: string) => `traps:${day}`,
  /** hash `${trapId}:c` / `${trapId}:d` → catches / draws (atomic hIncrBy) */
  trapStats: (day: string) => `trapStats:${day}`,
  /** hash username → trapId (one trap per user per day, hSetNX) */
  trapByUser: (day: string) => `trapByUser:${day}`,
  /** hash username → '1' (one run per user per day, hSetNX) */
  runClaim: (day: string) => `runClaim:${day}`,
  run: (day: string, user: string) => `run:${day}:${user}`,
  heat: (day: string) => `heat:${day}`,
  runs: (day: string) => `runs:${day}`,
  lbRunner: (week: string) => `lb:runner:${week}`,
  lbTrapper: (week: string) => `lb:trapper:${week}`,
  streak: (user: string) => `streak:${user}`,
  seen: (day: string, user: string) => `seen:${day}:${user}`,
  tutorial: (user: string) => `tutorial:${user}`,
} as const;

export const catchesField = (trapId: string) => `${trapId}:c`;
export const drawsField = (trapId: string) => `${trapId}:d`;
