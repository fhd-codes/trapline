import { NAME_MAX } from './rules.ts';

// Small blocklist, matched per word after normalising leetspeak.
const BLOCKED = [
  'fuck',
  'shit',
  'cunt',
  'bitch',
  'nigger',
  'nigga',
  'faggot',
  'fag',
  'retard',
  'whore',
  'slut',
  'rape',
  'kike',
  'spic',
  'chink',
  'tranny',
  'nazi',
  'hitler',
];

const normalise = (s: string): string =>
  s
    .toLowerCase()
    .replace(/[0@]/g, 'o')
    .replace(/[1!|]/g, 'i')
    .replace(/3/g, 'e')
    .replace(/[4]/g, 'a')
    .replace(/[5$]/g, 's')
    .replace(/7/g, 't');

export type NameResult =
  { ok: true; name: string } | { ok: false; reason: 'too_long' | 'blocked' };

/** Trims, collapses whitespace, strips control chars. Empty → ok with ''. */
export const cleanTrapName = (raw: string): NameResult => {
  const name = raw
    .replace(/\p{Cc}/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  if ([...name].length > NAME_MAX) return { ok: false, reason: 'too_long' };
  // Token match, so "grape" and "spicy" pass. Long words also match as prefixes ("fucking").
  const tokens = normalise(name)
    .split(/[^a-z]+/)
    .filter(Boolean);
  const joined = tokens.join('');
  const hit = BLOCKED.some(
    (w) =>
      tokens.some(
        (t) => t === w || (w.length >= 4 && t.startsWith(w) && w !== 'spic')
      ) ||
      (w.length >= 5 && joined === w)
  );
  if (hit) return { ok: false, reason: 'blocked' };
  return { ok: true, name };
};
