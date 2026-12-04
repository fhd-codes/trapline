import { context, reddit, redis } from '@devvit/web/server';
import type { Store } from './game/store';
import type { DailyDeps } from './game/daily';

type ThingId = `t3_${string}` | `t1_${string}`;
export const isThingId = (id: string): id is ThingId =>
  id.startsWith('t3_') || id.startsWith('t1_');

export const isCommentId = (id: string): id is `t1_${string}` =>
  id.startsWith('t1_');

// Compile-time check that Devvit Redis satisfies the Store the game is written against.
export const store: Store = redis;

export const currentUser = async (): Promise<string | null> =>
  (await reddit.getCurrentUsername()) ?? null;

export const dailyDeps: DailyDeps = {
  store,
  createPost: async (title) => {
    const post = await reddit.submitCustomPost({ title });
    return post.id;
  },
  commentAsApp: async (postId, text) => {
    if (!isThingId(postId)) throw new Error(`bad post id ${postId}`);
    const c = await reddit.submitComment({ id: postId, text, runAs: 'APP' });
    return c.id;
  },
  pin: async (commentId) => {
    if (!isCommentId(commentId)) return;
    const c = await reddit.getCommentById(commentId);
    await c.distinguish(true);
  },
};

export const postUrl = (postId: string): string =>
  `https://reddit.com/r/${context.subredditName}/comments/${postId}`;
