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
  /** hash username → claim time in ms (one run per user per day, hSetNX) */
  runClaim: (day: string) => `runClaim:${day}`,
  /** hash day → random secret seed for that day's house traps (hSetNX) */
  houseSeed: () => 'houseSeed',
  /** hash 'lock' → ms; held while today's post is being created */
  dailyLock: (day: string) => `dailyLock:${day}`,
  run: (day: string, user: string) => `run:${day}:${user}`,
  heat: (day: string) => `heat:${day}`,
  runs: (day: string) => `runs:${day}`,
  lbRunner: (week: string) => `lb:runner:${week}`,
  lbTrapper: (week: string) => `lb:trapper:${week}`,
  streak: (user: string) => `streak:${user}`,
  seen: (day: string, user: string) => `seen:${day}:${user}`,
  tutorial: (user: string) => `tutorial:${user}`,
  /** hash username → spendable points (lifetime run scores minus purchases) */
  wallet: () => 'wallet',
  /** hash itemId → purchase time in ms (hSetNX: one purchase per item) */
  owned: (user: string) => `skins:${user}`,
  /** hash username → equipped skinId */
  equipped: () => 'skin',
  /** hash username → equipped trap sound id */
  trapSound: () => 'trapSound',
  /**
   * hash username → how the run finished ('dead' | 'escaped' | 'ended').
   * hSetNX: the one request that settles a run is the one that pays it.
   */
  settled: (day: string) => `settled:${day}`,
  /** hash username → JSON SpinRecord (one spin per user per day, hSetNX) */
  spin: (day: string) => `spin:${day}`,
  /** hash rareSkinId → ms the loan ends (rare skins from the daily spin) */
  rentals: (user: string) => `rentals:${user}`,
} as const;

export const catchesField = (trapId: string) => `${trapId}:c`;
export const drawsField = (trapId: string) => `${trapId}:d`;
