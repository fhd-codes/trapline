import { reddit } from '@devvit/web/server';

// Placeholder until #5 (scheduler): the daily, idempotent version replaces this.
export const createPost = async () => {
  return await reddit.submitCustomPost({ title: 'TRAPLINE: today’s board' });
};
