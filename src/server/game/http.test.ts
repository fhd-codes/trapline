import { test } from 'node:test';
import { Hono } from 'hono';
import assert from 'node:assert/strict';
import { createApi } from './http.ts';
import { MemoryStore } from './memoryStore.ts';
import { GameService } from './service.ts';
import { K } from '../core/keys.ts';
import { generateMap } from '../core/mapgen.ts';
import { key, neighbours8, wallSet, type Pos } from '../core/grid.ts';
import { legalTrapTiles } from '../core/rules.ts';
import { HOUSE_OWNER } from '../core/sampling.ts';
import { dailyWheel, rollFor } from '../core/wheel.ts';
import type {
  ShopResponse,
  SpinResponse,
  ApiError,
  MarkResponse,
  LeaderboardResponse,
  MoveResponse,
  RevealResponse,
  RunStartResponse,
  RunView,
  ShareResponse,
  TodayResponse,
} from '../../shared/api.ts';

const DAY = '2026-12-05';
const NOW = new Date(`${DAY}T12:00:00Z`);

/** A dice roll that lands on today's first slice of this kind (and amount). */
const rollTo = (kind: 'points' | 'empty' | 'rare', day = DAY) => {
  const w = dailyWheel(day);
  const i = w.findIndex((s) => s.slice.kind === kind);
  return { roll: rollFor(w, i), slice: i, prize: w[i]!.slice };
};

type Harness = ReturnType<typeof harness>;

const harness = (now: Date = NOW) => {
  const store = new MemoryStore();
  let clock = now;
  /** Dice for the daily spin: each call takes the next roll (0.5 when empty). */
  const rolls: number[] = [];
  let user: string | null = 'alice';
  const comments: { parent: string; text: string; as: string }[] = [];
  let commentFails = false;
  const api = new Hono();
  api.route(
    '/api',
    createApi({
      store,
      currentUser: async () => user,
      postId: () => 't3_today',
      commentAsUser: async (parent, text) => {
        if (commentFails) throw new Error('user action denied');
        comments.push({ parent, text, as: user ?? '?' });
        return `t1_c${comments.length}`;
      },
      now: () => clock,
      rand: () => rolls.shift() ?? 0.5,
    })
  );
  const call = async <T>(
    method: 'GET' | 'POST',
    path: string,
    body?: unknown
  ) => {
    const res = await api.request(path, {
      method,
      headers: { 'content-type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return { status: res.status, body: (await res.json()) as T };
  };
  return {
    store,
    comments,
    rolls,
    setNow(d: Date) {
      clock = d;
    },
    as(u: string | null) {
      user = u;
    },
    failComments() {
      commentFails = true;
    },
    get: <T>(path: string) => call<T>('GET', path),
    post: <T>(path: string, body?: unknown) =>
      call<T>('POST', path, body ?? {}),
  };
};

/** Server-side peek at a run's traps (tests only: the client never sees these). */
const runTraps = (
  h: Harness,
  user: string
): { id: string; x: number; y: number }[] =>
  (
    JSON.parse(h.store.strings.get(K.run(DAY, user))!) as {
      traps: { id: string; x: number; y: number }[];
    }
  ).traps;

/** BFS a step list from the start to `goal`, avoiding walls and `avoid` tiles. */
const route = (goal: Pos, avoid: Set<string>): Pos[] => {
  const m = generateMap(DAY);
  const walls = wallSet(m);
  const prev = new Map<string, Pos | null>([[key(m.start), null]]);
  const q: Pos[] = [m.start];
  while (q.length) {
    const cur = q.shift()!;
    if (key(cur) === key(goal)) {
      const out: Pos[] = [];
      for (let p: Pos | null = cur; p; p = prev.get(key(p)) ?? null)
        out.unshift(p);
      return out.slice(1);
    }
    for (const n of neighbours8(m, cur)) {
      const k = key(n);
      if (prev.has(k) || walls.has(k) || (avoid.has(k) && k !== key(goal)))
        continue;
      prev.set(k, cur);
      q.push(n);
    }
  }
  throw new Error('no route');
};

const finishRunByEscaping = async (h: Harness, user: string) => {
  h.as(user);
  await h.post('/api/run/start');
  const m = generateMap(DAY);
  const avoid = new Set(runTraps(h, user).map((t) => key([t.x, t.y])));
  let last: MoveResponse | undefined;
  for (const step of route(m.exit, avoid))
    last = (await h.post<MoveResponse>('/api/run/move', { to: step })).body;
  assert.equal(last?.status, 'escaped');
};

const RUN_KEYS = new Set([
  'status',
  'path',
  'dangers',
  'score',
  'marks',
  'markResult',
  'killedBy',
]);

test('logged-out players can look but not play', async () => {
  const h = harness();
  h.as(null);
  const today = await h.get<TodayResponse>('/api/today');
  assert.equal(today.status, 200);
  assert.equal(today.body.user, null);
  assert.equal((await h.post('/api/run/start')).status, 401);
  assert.equal((await h.post('/api/trap', { x: 3, y: 3 })).status, 401);
});

test("acceptance #1: second run the same day is 409 and /today shows it's played", async () => {
  const h = harness();
  assert.equal((await h.post('/api/run/start')).status, 200);
  const again = await h.post<ApiError>('/api/run/start');
  assert.equal(again.status, 409);
  assert.equal(again.body.error, 'already_played');
  const today = await h.get<TodayResponse>('/api/today');
  assert.equal(today.body.me.played, true);
  assert.equal(today.body.me.streak, 1);
});

test('acceptance #2: no unrevealed trap position reaches the client during a run', async () => {
  const h = harness();
  const start = await h.post<RunStartResponse>('/api/run/start');
  const responses: unknown[] = [
    start.body,
    (await h.get<TodayResponse>('/api/today')).body,
  ];
  const m = generateMap(DAY);
  const avoid = new Set(runTraps(h, 'alice').map((t) => key([t.x, t.y])));
  for (const step of route(m.exit, avoid).slice(0, -1)) {
    const r = await h.post<MoveResponse>('/api/run/move', { to: step });
    assert.equal(r.body.status, 'alive');
    responses.push(r.body);
  }
  const runs: RunView[] = [
    start.body.run,
    ...responses.slice(2).map((r) => (r as MoveResponse).run),
  ];
  for (const run of runs) {
    for (const k of Object.keys(run))
      assert.ok(RUN_KEYS.has(k), `unexpected run field ${k}`);
    assert.equal(run.killedBy, undefined);
    assert.equal(run.markResult, undefined, 'mark results only after the run');
  }
  for (const r of responses)
    assert.ok(!JSON.stringify(r).includes('"traps":['));
});

test('moves: bad input is 400, jumps are 400, moving after the run ends is 409', async () => {
  const h = harness();
  assert.equal(
    (await h.post('/api/run/move', { to: [1, 1] })).status,
    404,
    'no run yet'
  );
  await h.post('/api/run/start');
  assert.equal((await h.post('/api/run/move', { to: 'x' })).status, 400);
  const m = generateMap(DAY);
  const jump = await h.post<ApiError>('/api/run/move', {
    to: [m.start[0] + 2, m.start[1]],
  });
  assert.equal(jump.status, 400);
  assert.equal(jump.body.error, 'not_adjacent');
  // Finish alice's run, then try again.
  const avoid = new Set(runTraps(h, 'alice').map((t) => key([t.x, t.y])));
  for (const step of route(m.exit, avoid))
    await h.post('/api/run/move', { to: step });
  assert.equal((await h.post('/api/run/move', { to: m.start })).status, 409);
});

test('trap placement: run first, legal tiles only (#6), one per day, names filtered', async () => {
  const h = harness();
  const m = generateMap(DAY);
  assert.equal(
    (await h.post<ApiError>('/api/trap', { x: 3, y: 3 })).body.error,
    'run_first'
  );
  await finishRunByEscaping(h, 'alice');
  for (const [p, err] of [
    [m.start, 'start'],
    [m.exit, 'exit'],
    [m.walls[0]!, 'wall'],
    [[m.start[0] + 1, m.start[1]], 'near_start'],
  ] as const) {
    const r = await h.post<ApiError>('/api/trap', { x: p[0], y: p[1] });
    assert.equal(r.status, 400);
    assert.equal(r.body.error, err);
  }
  const legal = legalTrapTiles(m)[0]!;
  const rude = await h.post<ApiError>('/api/trap', {
    x: legal[0],
    y: legal[1],
    name: 'sh1t pit',
  });
  assert.equal(rude.body.error, 'name_blocked');
  assert.equal(
    (
      await h.post('/api/trap', {
        x: legal[0],
        y: legal[1],
        name: 'Ankle Biter',
      })
    ).status,
    200
  );
  assert.equal(
    (await h.post<ApiError>('/api/trap', { x: legal[0], y: legal[1] })).status,
    409
  );
});

test("acceptance #4: B dies on A's trap → A's catches +1 and A sees +1 since you left", async () => {
  const h = harness();
  const m = generateMap(DAY);
  await finishRunByEscaping(h, 'alice');
  // A trap tile far from the start so the route has room.
  const tile = legalTrapTiles(m).sort((a, b) => b[0] - a[0])[3]!;
  await h.post('/api/trap', { x: tile[0], y: tile[1], name: 'Ankle Biter' });
  h.as('alice');
  assert.equal(
    (await h.get<TodayResponse>('/api/today')).body.me.trap?.newSinceSeen,
    0
  );

  h.as('bob');
  await h.post('/api/run/start');
  const traps = runTraps(h, 'bob');
  assert.ok(
    traps.some((t) => t.id === 't:alice'),
    "alice's trap is in bob's run"
  );
  const others = new Set(
    traps.filter((t) => t.id !== 't:alice').map((t) => key([t.x, t.y]))
  );
  let last: MoveResponse | undefined;
  for (const step of route(tile, others))
    last = (await h.post<MoveResponse>('/api/run/move', { to: step })).body;
  assert.equal(last?.status, 'dead');
  if (last?.status !== 'dead') return;
  assert.equal(last.trap.owner, 'alice');
  assert.equal(last.trap.name, 'Ankle Biter');
  assert.equal(last.trap.catches, 1);
  assert.deepEqual(
    [last.trap.x, last.trap.y],
    tile,
    'the death trap is revealed'
  );

  h.as('alice');
  const today = await h.get<TodayResponse>('/api/today');
  assert.equal(today.body.me.trap?.catches, 1);
  assert.equal(today.body.me.trap?.draws, 1);
  assert.equal(today.body.me.trap?.newSinceSeen, 1);
  const again = await h.get<TodayResponse>('/api/today');
  assert.equal(
    again.body.me.trap?.newSinceSeen,
    0,
    'seen resets after viewing'
  );

  const lb = await h.get<LeaderboardResponse>('/api/leaderboard?board=trapper');
  assert.equal(lb.body.top[0]?.user, 'alice');
  assert.equal(lb.body.top[0]?.score, 200, '1 catch / max(1 draw, 5) × 1000');
  assert.equal(lb.body.me?.rank, 1);
});

test("a runner's escape lands on the weekly runner board", async () => {
  const h = harness();
  await finishRunByEscaping(h, 'alice');
  await finishRunByEscaping(h, 'bob');
  const lb = await h.get<LeaderboardResponse>('/api/leaderboard?board=runner');
  assert.equal(lb.body.week, '2026-W49');
  assert.equal(lb.body.top.length, 2);
  assert.ok(lb.body.top[0]!.score >= lb.body.top[1]!.score);
  assert.equal((await h.get('/api/leaderboard?board=nope')).status, 400);
});

test('reveal: past days only, with heat, traps and top 3', async () => {
  const h = harness();
  await finishRunByEscaping(h, 'alice');
  const m = generateMap(DAY);
  const tile = legalTrapTiles(m)[5]!;
  await h.post('/api/trap', { x: tile[0], y: tile[1] });
  assert.equal(
    (await h.get('/api/reveal/' + DAY)).status,
    403,
    'today stays hidden'
  );
  assert.equal((await h.get('/api/reveal/not-a-day')).status, 400);

  const tomorrow = harness(new Date('2026-12-06T08:00:00Z'));
  tomorrow.store.strings = h.store.strings;
  tomorrow.store.hashes = h.store.hashes;
  tomorrow.store.zsets = h.store.zsets;
  const r = await tomorrow.get<RevealResponse>('/api/reveal/' + DAY);
  assert.equal(r.status, 200);
  assert.equal(r.body.runs, 1);
  assert.equal(r.body.heat[key(m.start)], 1);
  const players = r.body.traps.filter((t) => t.owner !== HOUSE_OWNER);
  assert.deepEqual(
    players.map((t) => [t.x, t.y]),
    [tile]
  );
  // Alice's run was filled by house traps: they show too, with their draws.
  const house = r.body.traps.filter((t) => t.owner === HOUSE_OWNER);
  assert.ok(house.length > 0, 'house traps are revealed');
  for (const t of house) assert.equal(t.draws, 1);
  assert.ok(r.body.top3.every((t) => t.owner !== HOUSE_OWNER));
});

test('acceptance #8: share-catch posts as the user, score-only replies to the pin', async () => {
  const h = harness();
  assert.equal(
    (await h.post<ApiError>('/api/share-catch')).body.error,
    'no_trap'
  );
  await finishRunByEscaping(h, 'alice');
  const tile = legalTrapTiles(generateMap(DAY))[2]!;
  await h.post('/api/trap', { x: tile[0], y: tile[1], name: 'The *Floor*' });

  assert.equal(
    (await h.post<ApiError>('/api/share-catch')).body.error,
    'no_pinned_prompt'
  );
  await h.store.set(K.pin(DAY), 't1_pin');

  const reply = await h.post<ShareResponse>('/api/share-catch');
  assert.equal(reply.body.placement, 'reply');
  assert.deepEqual(h.comments[0], {
    parent: 't1_pin',
    text: 'My trap "The \\*Floor\\*" caught 0 today.',
    as: 'alice',
  });

  const top = await h.post<ShareResponse>('/api/share-catch', {
    message: 'Come at me',
  });
  assert.equal(top.body.placement, 'top-level');
  assert.equal(h.comments[1]?.parent, 't3_today');
  assert.ok(h.comments[1]?.text.startsWith('Come at me\n\n'));
});

test('share-catch never falls back to the app account', async () => {
  const h = harness();
  await finishRunByEscaping(h, 'alice');
  const tile = legalTrapTiles(generateMap(DAY))[2]!;
  await h.post('/api/trap', { x: tile[0], y: tile[1] });
  await h.store.set(K.pin(DAY), 't1_pin');
  h.failComments();
  const r = await h.post<ApiError>('/api/share-catch');
  assert.equal(r.status, 502);
  assert.equal(r.body.error, 'comment_failed');
  assert.equal(h.comments.length, 0);
});

test('a start that crashed after the claim does not lock the player out', async () => {
  const h = harness();
  await h.store.hSetNX(K.runClaim(DAY), 'alice', '1');
  assert.equal((await h.post('/api/run/start')).status, 200);
  assert.equal((await h.post('/api/run/start')).status, 409);
});

test('a double tap on start samples one run and counts it once', async () => {
  const h = harness();
  const [a, b] = await Promise.all([
    h.post('/api/run/start'),
    h.post('/api/run/start'),
  ]);
  assert.deepEqual([a.status, b.status].sort(), [200, 409]);
  assert.equal(await h.store.get(K.runs(DAY)), '1');
});

test('a fresh claim with no run yet (start in flight) is not retried', async () => {
  const h = harness();
  const now = NOW.getTime();
  await h.store.hSetNX(K.runClaim(DAY), 'alice', String(now));
  assert.equal((await h.post('/api/run/start')).status, 409);
});

test('tutorial flag persists', async () => {
  const h = harness();
  assert.equal(
    (await h.get<TodayResponse>('/api/today')).body.me.tutorialDone,
    false
  );
  await h.post('/api/tutorial/done');
  assert.equal(
    (await h.get<TodayResponse>('/api/today')).body.me.tutorialDone,
    true
  );
});

test('marks: toggle, private, max 6, legal tiles only, and no stepping on one', async () => {
  const h = harness();
  const m = generateMap(DAY);
  assert.equal(
    (await h.post('/api/run/mark', { at: [3, 3] })).status,
    404,
    'no run yet'
  );
  await h.post('/api/run/start');
  const traps = runTraps(h, 'alice');
  const trapKeys = new Set(traps.map((t) => key([t.x, t.y])));
  const free = legalTrapTiles(m).filter((p) => !trapKeys.has(key(p)));

  const bad = async (at: unknown, code: string) => {
    const r = await h.post<ApiError>('/api/run/mark', { at });
    assert.equal(r.status, 400, code);
    assert.equal(r.body.error, code);
  };
  await bad('x', 'bad_request');
  await bad(m.start, 'start');
  await bad(m.exit, 'exit');
  await bad(m.walls[0], 'wall');
  await bad([9, 9], 'out_of_bounds');

  // Toggle on and off; the response never says whether a mark is right.
  const on = await h.post<MarkResponse>('/api/run/mark', { at: free[0] });
  assert.deepEqual(on.body, { marks: [free[0]] });
  const off = await h.post<MarkResponse>('/api/run/mark', { at: free[0] });
  assert.deepEqual(off.body, { marks: [] });

  for (let i = 0; i < 6; i++)
    assert.equal((await h.post('/api/run/mark', { at: free[i] })).status, 200);
  await bad(free[6], 'marks_full');

  // A marked neighbour of the start can't be stepped on.
  const near = neighbours8(m, m.start).find(
    (p) => !wallSet(m).has(key(p)) && !trapKeys.has(key(p))
  )!;
  await h.post('/api/run/mark', { at: free[0] }); // free a slot
  const marked = await h.post<MarkResponse>('/api/run/mark', { at: near });
  assert.equal(marked.status, 200);
  const step = await h.post<ApiError>('/api/run/move', { to: near });
  assert.equal(step.status, 400);
  assert.equal(step.body.error, 'marked');

  // Marks never show up for anyone else.
  h.as('bob');
  await h.post('/api/run/start');
  const bobView = await h.get<TodayResponse>('/api/today');
  assert.deepEqual(bobView.body.me.run?.marks, []);
});

test('marks score at the end: +20 right, -10 wrong, +50 for all six, never negative', async () => {
  const h = harness();
  const m = generateMap(DAY);
  await h.post('/api/run/start');
  const traps = runTraps(h, 'alice');
  assert.equal(traps.length, 6);
  // Mark all six traps, then escape around them.
  for (const t of traps) await h.post('/api/run/mark', { at: [t.x, t.y] });
  const avoid = new Set(traps.map((t) => key([t.x, t.y])));
  let last: MoveResponse | undefined;
  for (const s of route(m.exit, avoid))
    last = (await h.post<MoveResponse>('/api/run/move', { to: s })).body;
  assert.equal(last?.status, 'escaped');
  assert.deepEqual(last!.run.markResult, {
    right: 6,
    placed: 6,
    points: 6 * 20 + 50,
  });
  const path = last!.run.path;
  const base =
    10 * new Set(path.map(key)).size +
    100 +
    Math.max(0, 40 - (path.length - 1));
  assert.equal(last!.run.score, base + 170);

  // Wrong guesses only: mark points floor at 0, path points stay.
  h.as('carol');
  await h.post('/api/run/start');
  const cTraps = new Set(runTraps(h, 'carol').map((t) => key([t.x, t.y])));
  const wrong = legalTrapTiles(m)
    .filter((p) => !cTraps.has(key(p)))
    .slice(0, 3);
  for (const p of wrong) await h.post('/api/run/mark', { at: p });
  const wrongKeys = new Set(wrong.map(key));
  let end: MoveResponse | undefined;
  for (const s of route(m.exit, new Set([...cTraps, ...wrongKeys])))
    end = (await h.post<MoveResponse>('/api/run/move', { to: s })).body;
  assert.equal(end?.status, 'escaped');
  assert.deepEqual(end!.run.markResult, { right: 0, placed: 3, points: 0 });
});

test('shop: runs earn points, skins cost points, the leaderboard is untouched', async () => {
  const h = harness();
  const empty = await h.get<ShopResponse>('/api/shop');
  assert.equal(empty.body.points, 0);
  assert.equal(empty.body.equipped, 'lantern');
  assert.ok(
    empty.body.items.find((i) => i.id === 'lantern')!.owned,
    'default is free'
  );
  assert.equal((await h.get('/api/shop')).status, 200);

  const broke = await h.post<ApiError>('/api/shop/buy', { id: 'candle' });
  assert.equal(broke.status, 400);
  assert.equal(broke.body.error, 'not_enough_points');
  assert.equal(
    (await h.post<ApiError>('/api/shop/buy', { id: 'nope' })).status,
    400
  );
  assert.equal(
    (await h.post<ApiError>('/api/shop/buy', { id: 'lantern' })).status,
    409
  );
  assert.equal(
    (await h.post<ApiError>('/api/shop/equip', { id: 'moon' })).status,
    409
  );

  // Earn points by finishing a run: the run's score lands in the wallet.
  await finishRunByEscaping(h, 'alice');
  const lbBefore = await h.get<LeaderboardResponse>(
    '/api/leaderboard?board=runner'
  );
  const earned = (await h.get<ShopResponse>('/api/shop')).body.points;
  assert.equal(earned, lbBefore.body.me!.score);
  assert.ok(earned >= 150, `escape earns enough for a candle (${earned})`);

  // Two quick taps: exactly one purchase, points spent once.
  const [a, b] = await Promise.all([
    h.post<ShopResponse>('/api/shop/buy', { id: 'candle' }),
    h.post<ShopResponse>('/api/shop/buy', { id: 'candle' }),
  ]);
  // The loser is told it's owned or that the points are gone: never charged twice.
  const statuses = [a.status, b.status].sort();
  assert.equal(statuses[0], 200);
  assert.ok([400, 409].includes(statuses[1]!), `second tap: ${statuses[1]}`);
  const after = (await h.get<ShopResponse>('/api/shop')).body;
  assert.equal(after.points, earned - 150);
  assert.equal(after.equipped, 'candle', 'a purchase is worn straight away');
  assert.ok(after.items.find((i) => i.id === 'candle')!.owned);

  // Spending points never changes the weekly board.
  const lbAfter = await h.get<LeaderboardResponse>(
    '/api/leaderboard?board=runner'
  );
  assert.equal(lbAfter.body.me!.score, lbBefore.body.me!.score);
  assert.equal(lbAfter.body.top[0]!.skin, 'candle');
  assert.equal(
    (await h.get<TodayResponse>('/api/today')).body.me.skin,
    'candle'
  );

  // Switch back to the free lantern and again to the owned candle.
  assert.equal(
    (await h.post<ShopResponse>('/api/shop/equip', { id: 'lantern' })).body
      .equipped,
    'lantern'
  );
  assert.equal(
    (await h.post<ShopResponse>('/api/shop/equip', { id: 'candle' })).body
      .equipped,
    'candle'
  );

  h.as(null);
  assert.equal((await h.get('/api/shop')).status, 401);
});

test("trap sounds: the setter's bought sound plays for whoever their trap catches", async () => {
  const h = harness();
  const m = generateMap(DAY);
  await finishRunByEscaping(h, 'alice');
  const tile = legalTrapTiles(m).sort((a, b) => b[0] - a[0])[3]!;
  await h.post('/api/trap', { x: tile[0], y: tile[1] });

  // Alice buys and equips Boom (points granted directly for the test).
  await h.store.hIncrBy(K.wallet(), 'alice', 1000);
  const bought = await h.post<ShopResponse>('/api/shop/buy', { id: 'boom' });
  assert.equal(bought.status, 200);
  assert.equal(bought.body.equippedSound, 'boom');
  assert.equal(
    bought.body.equipped,
    'lantern',
    'buying a sound leaves the skin alone'
  );
  assert.ok(
    bought.body.items.some(
      (i) => i.id === 'boom' && i.kind === 'sound' && i.owned
    )
  );

  h.as('bob');
  await h.post('/api/run/start');
  const others = new Set(
    runTraps(h, 'bob')
      .filter((t) => t.id !== 't:alice')
      .map((t) => key([t.x, t.y]))
  );
  let last: MoveResponse | undefined;
  for (const step of route(tile, others))
    last = (await h.post<MoveResponse>('/api/run/move', { to: step })).body;
  assert.equal(last?.status, 'dead');
  if (last?.status !== 'dead') return;
  assert.equal(last.trap.owner, 'alice');
  assert.equal(last.trap.sound, 'boom');
  assert.equal(
    (await h.get<TodayResponse>('/api/today')).body.me.run?.killedBy?.sound,
    'boom'
  );

  // Sounds can't be equipped before they're bought.
  assert.equal((await h.post('/api/shop/equip', { id: 'gong' })).status, 409);
});

test('house traps play the default snap', async () => {
  const h = harness();
  await h.post('/api/run/start');
  const house = runTraps(h, 'alice')[0]!;
  const others = new Set(
    runTraps(h, 'alice')
      .slice(1)
      .map((t) => key([t.x, t.y]))
  );
  let last: MoveResponse | undefined;
  for (const step of route([house.x, house.y], others))
    last = (await h.post<MoveResponse>('/api/run/move', { to: step })).body;
  assert.equal(last?.status, 'dead');
  if (last?.status === 'dead') assert.equal(last.trap.sound, 'snap');
});

test('daily spin: once a day, pays points, and unlocks again tomorrow', async () => {
  const h = harness();
  assert.equal(
    (await h.get<TodayResponse>('/api/today')).body.me.spinReady,
    true
  );
  const before = await h.get<SpinResponse>('/api/spin');
  assert.equal(before.body.ready, true);
  assert.equal(before.body.prize, null);
  assert.equal(before.body.nextAt, Date.parse('2026-12-06T00:00:00Z'));

  assert.equal(before.body.wheel.length, 16);
  const pts = rollTo('points');
  const amount = pts.prize.kind === 'points' ? pts.prize.amount : -1;
  assert.ok(amount > 0 && amount < 100);
  h.rolls.push(pts.roll);
  const spun = await h.post<SpinResponse>('/api/spin');
  assert.equal(spun.status, 200);
  assert.deepEqual(spun.body.prize, { kind: 'points', amount });
  assert.equal(spun.body.slice, pts.slice);
  assert.deepEqual(spun.body.wheel[pts.slice], pts.prize);
  assert.equal(spun.body.ready, false);
  assert.equal(spun.body.points, amount);

  const again = await h.post<ApiError>('/api/spin');
  assert.equal(again.status, 409);
  assert.equal(again.body.error, 'already_spun');
  const today = await h.get<TodayResponse>('/api/today');
  assert.equal(today.body.me.spinReady, false);
  assert.equal(today.body.me.points, amount);

  h.setNow(new Date('2026-12-06T09:00:00Z'));
  assert.notDeepEqual(
    (await h.get<SpinResponse>('/api/spin')).body.wheel,
    before.body.wheel,
    'a new day brings a new wheel'
  );
  assert.equal(
    (await h.get<TodayResponse>('/api/today')).body.me.spinReady,
    true
  );

  h.as(null);
  assert.equal((await h.post('/api/spin')).status, 401);
});

test('daily spin: an empty slice pays nothing', async () => {
  const h = harness();
  h.rolls.push(rollTo('empty').roll);
  const spun = await h.post<SpinResponse>('/api/spin');
  assert.deepEqual(spun.body.prize, { kind: 'empty' });
  assert.equal(spun.body.points, 0);
});

test('daily spin: a character slice lends that character for its days, worn, then taken back', async () => {
  const h = harness();
  const wheel = dailyWheel(DAY);
  const rares = wheel.flatMap((w, i) =>
    w.slice.kind === 'rare' ? [{ i, ...w.slice }] : []
  );
  assert.deepEqual(
    rares.map((r) => r.days).sort(),
    [1, 2],
    'one 1-day and one 2-day character each day'
  );
  assert.notEqual(rares[0]!.skin, rares[1]!.skin);
  // Land on the 2-day character.
  const two = rares.find((r) => r.days === 2)!;
  const skin = two.skin;
  const other = ['phoenix', 'crystal', 'aurora'].find(
    (id) => !rares.some((r) => r.skin === id)
  )!;
  h.rolls.push(rollFor(wheel, two.i));
  const spun = await h.post<SpinResponse>('/api/spin');
  assert.equal(spun.body.slice, two.i);
  const until = NOW.getTime() + 2 * 86_400_000;
  assert.deepEqual(spun.body.prize, { kind: 'rare', skin, until });
  assert.equal((await h.get<TodayResponse>('/api/today')).body.me.skin, skin);
  const shop = await h.get<ShopResponse>('/api/shop');
  const lent = shop.body.items.find((i) => i.id === skin);
  assert.equal(lent?.rare, true);
  assert.equal(lent?.owned, true);
  assert.equal(lent?.until, until);
  assert.equal(
    shop.body.items.find((i) => i.id === other)?.owned,
    false,
    'other rare skins stay locked'
  );

  // Rare skins can't be bought, or worn without a loan.
  assert.equal((await h.post('/api/shop/buy', { id: other })).status, 400);
  assert.equal((await h.post('/api/shop/equip', { id: other })).status, 409);
  // Switch away and back while the loan lasts.
  assert.equal(
    (await h.post('/api/shop/equip', { id: 'lantern' })).status,
    200
  );
  assert.equal((await h.post('/api/shop/equip', { id: skin })).status, 200);

  // After the loan: back to the lantern, and it can't be re-equipped.
  h.setNow(new Date(until + 1));
  assert.equal(
    (await h.get<TodayResponse>('/api/today')).body.me.skin,
    'lantern'
  );
  assert.equal((await h.post('/api/shop/equip', { id: skin })).status, 409);
});

test('daily spin: the 1-day character is lent for exactly one day', async () => {
  const h = harness();
  const wheel = dailyWheel(DAY);
  const i = wheel.findIndex(
    (w) => w.slice.kind === 'rare' && w.slice.days === 1
  );
  const slice = wheel[i]!.slice;
  h.rolls.push(rollFor(wheel, i));
  const spun = await h.post<SpinResponse>('/api/spin');
  assert.deepEqual(spun.body.prize, {
    kind: 'rare',
    skin: slice.kind === 'rare' ? slice.skin : '',
    until: NOW.getTime() + 86_400_000,
  });
});

// Regression: end a run early (Shop/Spin mid-run) scores it and closes it.
test('ending a run early banks its score, credits no trap, and blocks more moves', async () => {
  const h = harness();
  const start = await h.post<RunStartResponse>('/api/run/start');
  const [sx, sy] = start.body.run.path[0]!;
  const m = generateMap(DAY);
  const walls = wallSet(m);
  const step = neighbours8(m, [sx, sy]).find((p) => !walls.has(key(p)))!;
  const moved = await h.post<MoveResponse>('/api/run/move', { to: step });
  assert.equal(moved.body.status, 'alive');

  const ended = await h.post<{ run: RunView }>('/api/run/end');
  assert.equal(ended.status, 200);
  assert.equal(ended.body.run.status, 'ended');
  assert.equal(ended.body.run.score, 20, 'two tiles, no escape bonus');
  assert.equal(ended.body.run.killedBy, undefined);
  const today = await h.get<TodayResponse>('/api/today');
  assert.equal(today.body.me.points, 20);
  assert.equal(today.body.me.run?.status, 'ended');
  assert.equal(
    (await h.post<ApiError>('/api/run/move', { to: [sx, sy] })).status,
    409
  );
  assert.equal((await h.post<ApiError>('/api/run/end')).status, 409);
  // The day's one run is used up, and the trap can now be set.
  assert.equal((await h.post('/api/run/start')).status, 409);
  const lb = await h.get<LeaderboardResponse>('/api/leaderboard?board=runner');
  assert.equal(lb.body.me?.score, 20);
});

test('ending a run needs a live run and a login', async () => {
  const h = harness();
  assert.equal((await h.post('/api/run/end')).status, 404);
  h.as(null);
  assert.equal((await h.post('/api/run/end')).status, 401);
});

// Regression: review finding (wheel v2) — a spin stored under the old fixed
// wheel rested on the wrong slice of the new daily wheel.
test('daily spin: a result from an older wheel layout is matched by prize, not index', async () => {
  const h = harness();
  const wheel = dailyWheel(DAY).map((w) => w.slice);
  const pts = wheel.findIndex((s) => s.kind === 'points');
  const prize = wheel[pts]!;
  // Same prize, stale index (one past it); and a prize today's wheel lacks.
  const wrong = (pts + 1) % wheel.length;
  await h.store.hSet(K.spin(DAY), {
    alice: JSON.stringify({ slice: wrong, prize }),
    bob: JSON.stringify({ slice: 7, prize: { kind: 'points', amount: 500 } }),
  });
  const a = (await h.get<SpinResponse>('/api/spin')).body;
  assert.equal(a.slice, pts);
  assert.deepEqual(a.wheel[a.slice!], prize);
  h.as('bob');
  const b = (await h.get<SpinResponse>('/api/spin')).body;
  assert.equal(b.slice, null, 'no 500 slice on the new wheel: rest at the top');
  assert.deepEqual(b.prize, { kind: 'points', amount: 500 });
  assert.equal(b.ready, false);
});

// Regression: review finding (wheel v2) — a spin a moment before midnight
// answered with the next day's wheel, no prize and ready: true.
test('daily spin: a spin made just before midnight answers for its own day', async () => {
  const store = new MemoryStore();
  const before = new Date('2026-12-05T23:59:59.999Z');
  const after = new Date('2026-12-06T00:00:00.001Z');
  let calls = 0;
  // The first clock read (deciding the day) is before midnight; every later
  // read is after it.
  const game = new GameService(
    store,
    () => (calls++ === 0 ? before : after),
    undefined,
    () => rollTo('points').roll
  );
  const res = await game.spin('alice');
  assert.equal(res.ready, false);
  assert.deepEqual(
    res.wheel,
    dailyWheel(DAY).map((w) => w.slice)
  );
  assert.equal(res.slice, rollTo('points').slice);
  assert.deepEqual(res.prize, rollTo('points').prize);
  assert.equal(res.nextAt, Date.parse('2026-12-06T00:00:00Z'));
});

// Regression: review finding (end-run) — a finishing move and an end-run
// racing each other both saw the run active and both paid it.
test('a run is paid once: a racing finish and end-run cannot both settle it', async () => {
  // The end-run loses to a trap step that settled first.
  const h = harness();
  await h.post('/api/run/start');
  await h.store.hSet(K.settled(DAY), { alice: 'dead' });
  assert.equal((await h.post<ApiError>('/api/run/end')).status, 409);
  assert.equal(
    (await h.get<TodayResponse>('/api/today')).body.me.points,
    0,
    'the losing end-run pays nothing'
  );

  // A trap step loses to an end-run that settled first.
  const h2 = harness();
  h2.as('bob');
  await h2.post('/api/run/start');
  const trap = runTraps(h2, 'bob')[0]!;
  const others = new Set(
    runTraps(h2, 'bob')
      .slice(1)
      .map((t) => key([t.x, t.y]))
  );
  const steps = route([trap.x, trap.y], others);
  for (const s of steps.slice(0, -1))
    assert.equal(
      (await h2.post<MoveResponse>('/api/run/move', { to: s })).body.status,
      'alive'
    );
  await h2.store.hSet(K.settled(DAY), { bob: 'ended' });
  const last = await h2.post<ApiError>('/api/run/move', {
    to: steps[steps.length - 1],
  });
  assert.equal(last.status, 409);
  assert.equal(last.body.error, 'run_over');
  assert.equal(
    (await h2.get<TodayResponse>('/api/today')).body.me.points,
    0,
    'no catch score paid'
  );
});

// Regression: review finding (end-run) — ending early scored like a catch,
// so a player facing a trap could bail and deny its owner the catch for free.
test('ending a run early banks tiles only: no mark points, no mark result', async () => {
  const h = harness();
  await h.post('/api/run/start');
  // Mark every trap: a catch now would score +20 each and the +50 bonus.
  for (const t of runTraps(h, 'alice'))
    assert.equal(
      (await h.post('/api/run/mark', { at: [t.x, t.y] })).status,
      200
    );
  const ended = await h.post<{ run: RunView }>('/api/run/end');
  assert.equal(ended.body.run.score, 10, 'just the start tile');
  assert.equal(ended.body.run.markResult, undefined);
  assert.equal((await h.get<TodayResponse>('/api/today')).body.me.points, 10);
});
