/**
 * The shop catalog, shared by client and server so ids and prices can't
 * drift. Two kinds: token skins (how you look on the board and leaderboards)
 * and trap sounds (what plays when your trap catches someone).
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

export const TRAP_SOUNDS = [
  { id: 'snap', name: 'Snap', price: 0 },
  { id: 'beep', name: 'Beep', price: 100 },
  { id: 'boing', name: 'Boing', price: 200 },
  { id: 'honk', name: 'Honk', price: 300 },
  { id: 'squeak', name: 'Squeak', price: 300 },
  { id: 'boom', name: 'Boom', price: 400 },
  { id: 'gong', name: 'Gong', price: 600 },
] as const;

export type SkinId = (typeof SKINS)[number]['id'];
export type TrapSoundId = (typeof TRAP_SOUNDS)[number]['id'];
export type ItemId = SkinId | TrapSoundId;
export type ItemKind = 'skin' | 'sound';

export const DEFAULT_SKIN: SkinId = 'lantern';
export const DEFAULT_TRAP_SOUND: TrapSoundId = 'snap';

export const isSkinId = (v: unknown): v is SkinId =>
  typeof v === 'string' && SKINS.some((s) => s.id === v);

export const isTrapSoundId = (v: unknown): v is TrapSoundId =>
  typeof v === 'string' && TRAP_SOUNDS.some((s) => s.id === v);

export const isItemId = (v: unknown): v is ItemId =>
  isSkinId(v) || isTrapSoundId(v);

export const itemKind = (id: ItemId): ItemKind =>
  isSkinId(id) ? 'skin' : 'sound';

export const itemPrice = (id: ItemId): number =>
  [...SKINS, ...TRAP_SOUNDS].find((s) => s.id === id)?.price ?? 0;

/** Kept for callers that only deal in skins. */
export const skinPrice = (id: SkinId): number => itemPrice(id);
