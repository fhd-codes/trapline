/**
 * The shop catalog, shared by client and server so ids and prices can't
 * drift. Two kinds: token skins (how you look on the board and leaderboards)
 * and trap sounds (what plays when your trap catches someone). Every trap
 * sound runs 2-3 seconds so the person caught can tell whose it was.
 */
export const SKINS = [
  { id: 'lantern', name: 'Lantern', price: 0 },
  { id: 'candle', name: 'Candle', price: 150 },
  { id: 'torch', name: 'Torch', price: 300 },
  { id: 'firefly', name: 'Firefly', price: 500 },
  { id: 'moon', name: 'Moon', price: 800 },
  { id: 'ghost', name: 'Ghost', price: 1000 },
  { id: 'crown', name: 'Crown', price: 1500 },
  { id: 'comet', name: 'Comet', price: 2000 },
] as const;

/**
 * Rare skins: never for sale. Only the daily spin gives one, and only for a
 * day or two. They show in the shop so players know what to hope for.
 */
export const RARE_SKINS = [
  { id: 'phoenix', name: 'Phoenix' },
  { id: 'crystal', name: 'Crystal' },
  { id: 'aurora', name: 'Aurora' },
] as const;

export const TRAP_SOUNDS = [
  { id: 'snap', name: 'Snap', price: 0 },
  { id: 'beep', name: 'Beep', price: 100 },
  { id: 'chime', name: 'Wind Chime', price: 150 },
  { id: 'buzzer', name: 'Buzzer', price: 150 },
  { id: 'boing', name: 'Boing', price: 200 },
  { id: 'whistle', name: 'Whistle', price: 200 },
  { id: 'siren', name: 'Siren', price: 250 },
  { id: 'kazoo', name: 'Kazoo', price: 250 },
  { id: 'honk', name: 'Honk', price: 300 },
  { id: 'squeak', name: 'Squeak', price: 300 },
  { id: 'doorbell', name: 'Doorbell', price: 300 },
  { id: 'cuckoo', name: 'Cuckoo', price: 350 },
  { id: 'laser', name: 'Laser', price: 350 },
  { id: 'boom', name: 'Boom', price: 400 },
  { id: 'bubbles', name: 'Bubbles', price: 400 },
  { id: 'drip', name: 'Cave Drip', price: 400 },
  { id: 'creak', name: 'Creaky Door', price: 450 },
  { id: 'thunder', name: 'Thunder', price: 450 },
  { id: 'slide', name: 'Slide Whistle', price: 500 },
  { id: 'frog', name: 'Frog', price: 500 },
  { id: 'owl', name: 'Owl', price: 550 },
  { id: 'meow', name: 'Meow', price: 550 },
  { id: 'gong', name: 'Gong', price: 600 },
  { id: 'woof', name: 'Woof', price: 600 },
  { id: 'quack', name: 'Quack', price: 600 },
  { id: 'crickets', name: 'Crickets', price: 650 },
  { id: 'howl', name: 'Howl', price: 700 },
  { id: 'wahwah', name: 'Sad Trombone', price: 700 },
  { id: 'fanfare', name: 'Fanfare', price: 750 },
  { id: 'tada', name: 'Ta-da', price: 750 },
  { id: 'harp', name: 'Harp', price: 800 },
  { id: 'musicbox', name: 'Music Box', price: 800 },
  { id: 'organ', name: 'Pipe Organ', price: 850 },
  { id: 'theremin', name: 'Theremin', price: 850 },
  { id: 'alarm', name: 'Alarm Clock', price: 900 },
  { id: 'ringring', name: 'Ring Ring', price: 900 },
  { id: 'robot', name: 'Robot', price: 950 },
  { id: 'powerdown', name: 'Power Down', price: 950 },
  { id: 'powerup', name: 'Power Up', price: 1000 },
  { id: 'coins', name: 'Coin Shower', price: 1000 },
  { id: 'treasure', name: 'Treasure', price: 1100 },
  { id: 'heartbeat', name: 'Heartbeat', price: 1100 },
  { id: 'ticktock', name: 'Tick Tock', price: 1200 },
  { id: 'chains', name: 'Chains', price: 1200 },
  { id: 'cackle', name: 'Cackle', price: 1300 },
  { id: 'bats', name: 'Bats', price: 1300 },
  { id: 'spooky', name: 'Spooky Wail', price: 1400 },
  { id: 'drumroll', name: 'Drum Roll', price: 1400 },
  { id: 'airhorn', name: 'Air Horn', price: 1500 },
  { id: 'scratch', name: 'Record Scratch', price: 1500 },
  { id: 'sproing', name: 'Sproing', price: 1600 },
  { id: 'warp', name: 'Warp', price: 1700 },
  { id: 'sonar', name: 'Sonar', price: 1800 },
  { id: 'zap', name: 'Zap', price: 1900 },
  { id: 'roar', name: 'Roar', price: 2000 },
  { id: 'choir', name: 'Choir', price: 2200 },
  { id: 'victory', name: 'Victory', price: 2400 },
  { id: 'quake', name: 'Earthquake', price: 2600 },
  { id: 'meteor', name: 'Meteor', price: 2800 },
  { id: 'royal', name: 'Royal Herald', price: 3000 },
] as const;

export type RareSkinId = (typeof RARE_SKINS)[number]['id'];
export type SkinId = (typeof SKINS)[number]['id'] | RareSkinId;
export type TrapSoundId = (typeof TRAP_SOUNDS)[number]['id'];
export type ItemId = SkinId | TrapSoundId;
export type ItemKind = 'skin' | 'sound';

export const DEFAULT_SKIN: SkinId = 'lantern';
export const DEFAULT_TRAP_SOUND: TrapSoundId = 'snap';

export const isRareSkinId = (v: unknown): v is RareSkinId =>
  typeof v === 'string' && RARE_SKINS.some((s) => s.id === v);

export const isSkinId = (v: unknown): v is SkinId =>
  (typeof v === 'string' && SKINS.some((s) => s.id === v)) || isRareSkinId(v);

export const isTrapSoundId = (v: unknown): v is TrapSoundId =>
  typeof v === 'string' && TRAP_SOUNDS.some((s) => s.id === v);

export const isItemId = (v: unknown): v is ItemId =>
  isSkinId(v) || isTrapSoundId(v);

export const itemKind = (id: ItemId): ItemKind =>
  isSkinId(id) ? 'skin' : 'sound';

export const itemPrice = (id: ItemId): number =>
  [...SKINS, ...TRAP_SOUNDS].find((s) => s.id === id)?.price ?? 0;

// ---------- daily spin ----------

export const DAY_MS = 86_400_000;

export type SpinSlice =
  { kind: 'points'; amount: number } | { kind: 'empty' } | { kind: 'rare' };

/**
 * The wheel, clockwise from the top. Weights are out of 100: one spin in
 * three is empty, and a rare skin is one in fifty.
 */
export const SPIN_WHEEL: readonly { slice: SpinSlice; weight: number }[] = [
  { slice: { kind: 'points', amount: 50 }, weight: 20 },
  { slice: { kind: 'empty' }, weight: 16 },
  { slice: { kind: 'points', amount: 100 }, weight: 14 },
  { slice: { kind: 'points', amount: 25 }, weight: 20 },
  { slice: { kind: 'rare' }, weight: 2 },
  { slice: { kind: 'points', amount: 200 }, weight: 8 },
  { slice: { kind: 'empty' }, weight: 16 },
  { slice: { kind: 'points', amount: 500 }, weight: 4 },
];

/** A slice index for r in [0, 1), by weight. */
export const pickSlice = (r: number): number => {
  const total = SPIN_WHEEL.reduce((n, s) => n + s.weight, 0);
  let x = r * total;
  for (let i = 0; i < SPIN_WHEEL.length; i++) {
    x -= SPIN_WHEEL[i]!.weight;
    if (x < 0) return i;
  }
  return SPIN_WHEEL.length - 1;
};

/** Kept for callers that only deal in skins. */
export const skinPrice = (id: SkinId): number => itemPrice(id);
