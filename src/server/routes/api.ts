import { context, reddit } from '@devvit/web/server';
import { createApi } from '../game/http';
import { currentUser, isThingId, store } from '../reddit';

export const api = createApi({
  store,
  currentUser,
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
