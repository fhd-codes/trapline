import { Hono } from 'hono';
import type { TriggerResponse } from '@devvit/web/shared';
import { runDaily } from '../game/daily';
import { dailyDeps } from '../reddit';

export const triggers = new Hono();

/** On install, post today's board right away instead of waiting for midnight UTC. */
triggers.post('/on-app-install', async (c) => {
  try {
    const r = await runDaily(dailyDeps);
    return c.json<TriggerResponse>(
      { status: 'success', message: `daily ${r.day}: ${r.postId}` },
      200
    );
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<TriggerResponse>(
      { status: 'error', message: 'Failed to create post' },
      400
    );
  }
});
