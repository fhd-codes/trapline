/**
 * Local browser harness (NOT shipped to Reddit). Serves dist/client and the real
 * API routes on an in-memory store, so the whole game can be played and tested
 * in a normal browser without Devvit.
 *
 *   npm run build && npm run dev:local     → http://localhost:5174/game.html?as=alice
 *
 * Dev-only controls:
 *   ?as=<user>           play as that user (cookie-free; every request carries it)
 *   ?as=                 logged out
 *   POST /__dev/seed?n=30          add n bot traps for today (bots also run, to make catches)
 *   POST /__dev/time?days=1        move the server clock forward (to test Reveal / streaks)
 *   POST /__dev/points?as=alice&n=500  give a player shop points
 *   POST /__dev/rand?kind=rare     force today's spin onto a slice kind (rare|empty|points);
 *                                  ?v=0.5 fixes the raw dice; no query unfixes
 *   POST /__dev/reset              wipe everything
 *
 * `npm run dev:watch` runs this under `node --watch`: any server code change
 * restarts it (and clears the in-memory store), so the API never lags behind
 * a freshly built client. `dev:local` (used by the e2e tests) never restarts.
 */
import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { createApi } from '../src/server/game/http.ts';
import { MemoryStore } from '../src/server/game/memoryStore.ts';
import { GameService } from '../src/server/game/service.ts';
import { dailyWheel, rollFor } from '../src/server/core/wheel.ts';
import { runDaily } from '../src/server/game/daily.ts';
import { K } from '../src/server/core/keys.ts';
import { generateMap } from '../src/server/core/mapgen.ts';
import { legalTrapTiles } from '../src/server/core/rules.ts';
import {
  neighbours8,
  wallSet,
  key,
  type Pos,
} from '../src/server/core/grid.ts';
import { mulberry32 } from '../src/server/core/prng.ts';

const store = new MemoryStore();
let offsetDays = 0;
const now = () => new Date(Date.now() + offsetDays * 86_400_000);
let currentUser: string | null = 'alice';
const comments: { parent: string; text: string; as: string }[] = [];

const app = new Hono();

// The page passes ?as= to every fetch via the Referer; take it from there.
app.use('/api/*', async (c, next) => {
  const ref = c.req.header('referer') ?? '';
  const q = new URL(ref || 'http://x/').searchParams;
  currentUser = q.has('as') ? q.get('as') || null : 'alice';
  await next();
});

/** Set by /__dev/rand: fixes every spin's dice so tests can force a rare. */
let forcedRand: number | null = null;

app.route(
  '/api',
  createApi({
    store,
    currentUser: async () => currentUser,
    postId: () => 't3_localpost',
    commentAsUser: async (parent, text) => {
      comments.push({ parent, text, as: currentUser ?? '?' });
      console.log(`[comment as u/${currentUser}] → ${parent}\n${text}\n`);
      return `t1_local${comments.length}`;
    },
    now,
    rand: () => forcedRand ?? Math.random(),
  })
);

const svc = () => new GameService(store, now);

app.post('/__dev/seed', async (c) => {
  const n = Number(c.req.query('n') ?? 30);
  const day = svc().day();
  const m = generateMap(day);
  const legal = legalTrapTiles(m);
  const rng = mulberry32(Date.now() & 0xffff);
  const names = [
    'Pit of Regret',
    'Ankle Biter',
    'Second Guess',
    '',
    'Hot Floor',
    'Nope',
    'Gotcha',
    '',
  ];
  for (let i = 0; i < n; i++) {
    const bot = `bot_${i + 1}`;
    const s = new GameService(store, now);
    // Each bot runs (randomly) then sets a trap, like a real player.
    await s.startRun(bot).catch(() => undefined);
    for (let step = 0; step < 12; step++) {
      const raw = await store.get(`run:${day}:${bot}`);
      if (!raw) break;
      const run = JSON.parse(raw) as { status: string; path: Pos[] };
      if (run.status !== 'active') break;
      const cur = run.path[run.path.length - 1]!;
      const walls = wallSet(m);
      const opts = neighbours8(m, cur).filter((p) => !walls.has(key(p)));
      const pick = opts[Math.floor(rng() * opts.length)]!;
      await s.move(bot, pick).catch(() => undefined);
    }
    const t = legal[Math.floor(rng() * legal.length)]!;
    await s
      .placeTrap(bot, { x: t[0], y: t[1], name: names[i % names.length] })
      .catch(() => undefined);
  }
  return c.json({ ok: true, day, seeded: n });
});

app.post('/__dev/time', async (c) => {
  offsetDays += Number(c.req.query('days') ?? 1);
  await runDaily({
    store,
    createPost: async () => `t3_local${offsetDays}`,
    commentAsApp: async (_p, text) => {
      console.log(`[pinned prompt]\n${text}\n`);
      return `t1_pin${offsetDays}`;
    },
    pin: async () => undefined,
    now,
  });
  return c.json({ ok: true, day: svc().day() });
});

const pinToday = () =>
  runDaily({
    store,
    createPost: async () => 't3_localpost',
    commentAsApp: async () => 't1_pin0',
    pin: async () => undefined,
    now,
  });

app.post('/__dev/reset', async (c) => {
  // Clear in place: the API holds a reference to this store.
  store.strings.clear();
  store.hashes.clear();
  store.zsets.clear();
  offsetDays = 0;
  forcedRand = null;
  comments.length = 0;
  await pinToday();
  return c.json({ ok: true });
});

app.post('/__dev/points', async (c) => {
  const user = c.req.query('as');
  const n = Number(c.req.query('n') ?? 500);
  if (!user || !Number.isFinite(n)) return c.json({ error: 'as and n' }, 400);
  const points = await store.hIncrBy(K.wallet(), user, n);
  return c.json({ ok: true, user, points });
});

app.post('/__dev/rand', (c) => {
  // ?kind=rare|empty|points lands on today's first slice of that kind;
  // ?v=0.5 fixes the raw dice; neither unfixes.
  const v = c.req.query('v');
  const kind = c.req.query('kind');
  if (kind) {
    const w = dailyWheel(svc().day());
    const i = w.findIndex((s) => s.slice.kind === kind);
    if (i < 0) return c.json({ error: 'kind' }, 400);
    forcedRand = rollFor(w, i);
  } else forcedRand = v === undefined ? null : Number(v);
  return c.json({ ok: true, rand: forcedRand });
});

app.get('/__dev/comments', (c) => c.json(comments));

app.use('/*', serveStatic({ root: './dist/client' }));

const port = Number(process.env.PORT ?? 5174);
// Pin today's prompt so score-only comments have a parent, like production.
await pinToday();
serve({ fetch: app.fetch, port });
console.log(
  `TRAPLINE local: http://localhost:${port}/game.html?as=alice  (splash: /splash.html)`
);
