import { Hono } from 'hono';
import type { TaskResponse } from '@devvit/web/server';
import { runDaily } from '../game/daily';
import { dailyDeps } from '../reddit';

export const scheduler = new Hono();

/** Cron 0 0 * * * (UTC): today's post + pinned prompt. Idempotent. */
scheduler.post('/daily', async (c) => {
  try {
    const r = await runDaily(dailyDeps);
    console.log(
      `[scheduler] daily ${r.day}: post ${r.postId} created=${r.created} pin=${r.pinId}`
    );
    return c.json<TaskResponse>({ status: 'ok' }, 200);
  } catch (err) {
    console.error('[scheduler] daily failed', err);
    return c.json<TaskResponse>({ status: 'error' }, 500);
  }
});
