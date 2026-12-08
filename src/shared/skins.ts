/**
 * Token skins, bought with points in the shop. Shared by client and server so
 * prices and ids can't drift. Every skin is an amber glyph: DESIGN.md keeps
 * amber for "you", so skins change the shape, never the colour.
 */
export const SKINS = [
  { id: 'lantern', name: 'Lantern', price: 0 },
  { id: 'candle', name: 'Candle', price: 150 },
  { id: 'torch', name: 'Torch', price: 300 },
  { id: 'firefly', name: 'Firefly', price: 500 },
  { id: 'moon', name: 'Moon', price: 800 },
  { id: 'crown', name: 'Crown', price: 1500 },
] as const;

export type SkinId = (typeof SKINS)[number]['id'];
export const DEFAULT_SKIN: SkinId = 'lantern';

export const isSkinId = (v: unknown): v is SkinId =>
  typeof v === 'string' && SKINS.some((s) => s.id === v);

export const skinPrice = (id: SkinId): number =>
  SKINS.find((s) => s.id === id)?.price ?? 0;
