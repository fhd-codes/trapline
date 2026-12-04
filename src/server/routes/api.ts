import { context, reddit, redis } from '@devvit/web/server';
import { createApi } from '../game/http';
import type { Store } from '../game/store';

type ThingId = `t3_${string}` | `t1_${string}`;
const isThingId = (id: string): id is ThingId =>
  id.startsWith('t3_') || id.startsWith('t1_');

// Compile-time check that Devvit Redis satisfies the Store the game is written against.
const store: Store = redis;

export const api = createApi({
  store,
  currentUser: async () => (await reddit.getCurrentUsername()) ?? null,
  postId: () => context.postId ?? null,
  commentAsUser: async (parentId, text) => {
    if (!isThingId(parentId)) throw new Error(`bad parent id ${parentId}`);
    const comment = await reddit.submitComment({
      id: parentId,
      text,
      runAs: 'USER',
    });
    return comment.id;
  },
});
