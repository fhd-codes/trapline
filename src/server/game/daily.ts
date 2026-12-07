import type { Store } from './store.ts';
import { K } from '../core/keys.ts';
import { addDays } from '../core/dates.ts';
import { GameService, escapeMd } from './service.ts';
import type { RevealTrap } from '../../shared/api.ts';

/** What the daily job needs from Reddit. Real Devvit in prod, fakes in tests. */
export type DailyDeps = {
  store: Store;
  createPost: (title: string) => Promise<string>;
  /** App-account comment: the pinned prompt is the app's own (allowed by the score-comment guide). */
  commentAsApp: (postId: string, text: string) => Promise<string>;
  /** Distinguish + sticky. */
  pin: (commentId: string) => Promise<void>;
  now?: () => Date;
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
  return `${MONTHS[m! - 1]} ${d}`;
};

export const postTitle = (day: string): string =>
  `TRAPLINE · ${prettyDay(day)}: Where will Reddit step? Trap it.`;

export const promptText = (day: string, yesterdayTop: RevealTrap[]): string => {
  const lines = [
    `**Today's board is live (${prettyDay(day)}).** Run it, then set your trap.`,
    '',
    'Caught someone? Tap **Comment my catch** in the game and your catch lands here as a reply.',
  ];
  if (yesterdayTop.length) {
    lines.push('', `**Yesterday's deadliest traps**`, '');
    yesterdayTop.forEach((t, i) => {
      const name = t.name ? `"${escapeMd(t.name)}"` : 'an unnamed trap';
      lines.push(`${i + 1}. u/${t.owner}: ${name}, ${t.catches} caught`);
    });
  }
  return lines.join('\n');
};

export type DailyResult = {
  day: string;
  postId: string;
  created: boolean;
  pinId: string | null;
};

/**
 * Create today's post and its pinned prompt. Idempotent: a second trigger (cron
 * retry, mod menu, install) finds `post:{day}` and only fills in what's missing.
 */
export const runDaily = async (deps: DailyDeps): Promise<DailyResult> => {
  const now = deps.now ?? (() => new Date());
  const game = new GameService(deps.store, now);
  const day = game.day();

  let postId = await deps.store.get(K.post(day));
  let created = false;
  if (!postId) {
    // Lock so two concurrent triggers can't both create a post. Released if
    // createPost fails, so a later trigger (cron retry, mod menu) can try again.
    if (
      (await deps.store.hSetNX(
        K.dailyLock(day),
        'lock',
        String(now().getTime())
      )) === 0
    ) {
      return { day, postId: '', created: false, pinId: null };
    }
    try {
      postId = await deps.createPost(postTitle(day));
    } catch (err) {
      await deps.store.del(K.dailyLock(day));
      throw err;
    }
    await deps.store.set(K.post(day), postId);
    created = true;
  }

  let pinId = (await deps.store.get(K.pin(day))) ?? null;
  if (!pinId) {
    const top: RevealTrap[] = await game
      .reveal(addDays(day, -1))
      .then((r) => r.top5)
      .catch(() => []);
    pinId = await deps.commentAsApp(postId, promptText(day, top));
    await deps.store.set(K.pin(day), pinId);
    try {
      await deps.pin(pinId);
    } catch (err) {
      console.error('[daily] could not sticky the prompt', err);
    }
  }
  return { day, postId, created, pinId };
};
