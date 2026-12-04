import { Hono } from 'hono';
import type { TaskRequest, TaskResponse } from '@devvit/web/server';

export const scheduler = new Hono();

// #5 fills this in: create today's post (idempotent), seed house traps, pin the prompt comment.
scheduler.post('/daily', async (c) => {
  await c.req.json<TaskRequest>();
  console.log(`[scheduler] daily tick ${new Date().toISOString()}`);
  return c.json<TaskResponse>({ status: 'ok' }, 200);
});
