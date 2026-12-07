import { Hono } from 'hono';
import { context } from '@devvit/web/server';
import type { HealthResponse } from '../../shared/api';

export const api = new Hono();

// Real routes (/today, /run/*, /trap, /reveal, /leaderboard, /share-catch) arrive in #3.
api.get('/health', (c) =>
  c.json<HealthResponse>({ ok: true, postId: context.postId ?? null })
);
