import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { runDaily } from '../game/daily';
import { dailyDeps, postUrl } from '../reddit';

export const menu = new Hono();

/** Mod menu: make sure today's post exists (same idempotent job as the cron). */
menu.post('/post-create', async (c) => {
  try {
    const r = await runDaily(dailyDeps);
    if (!r.postId)
      return c.json<UiResponse>(
        { showToast: 'Already being created. Try again.' },
        200
      );
    return c.json<UiResponse>({ navigateTo: postUrl(r.postId) }, 200);
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<UiResponse>({ showToast: 'Failed to create post' }, 400);
  }
});
