import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from './prng.ts';
import { generateMap, houseTrapTiles } from './mapgen.ts';
import { addDays } from './dates.ts';
import { key, pathExists, shortestPath } from './grid.ts';
import { legalTrapTiles, danger, TRAPS_PER_RUN } from './rules.ts';
import { sampleTraps, trapWeights, type PoolTrap } from './sampling.ts';

const randomPool = (seed: number, day: string, n: number): PoolTrap[] => {
  const rng = mulberry32(seed);
  const legal = legalTrapTiles(generateMap(day));
  return Array.from({ length: n }, (_, i) => {
    const p = legal[Math.floor(rng() * legal.length)]!;
    const draws = Math.floor(rng() * 50);
    return {
      id: `t${i}`,
      owner: `u${i % 40}`,
      x: p[0],
      y: p[1],
      draws,
      catches: Math.floor(rng() * (draws + 1)),
    };
  });
};

test('acceptance #3: 1,000 runs per map, always a trap-free route and 6 traps', () => {
  for (let d = 0; d < 30; d++) {
    const day = addDays('2026-12-01', d);
    const m = generateMap(day);
    const house = houseTrapTiles(m, day);
    for (let r = 0; r < 1000; r++) {
      const pool = randomPool(d * 10_000 + r, day, r % 60);
      const picked = sampleTraps(m, pool, house, 'runner', mulberry32(r));
      assert.equal(picked.length, TRAPS_PER_RUN, `${day} run ${r}`);
      const tiles = new Set(picked.map((t) => key([t.x, t.y])));
      assert.equal(tiles.size, picked.length, 'distinct tiles');
      assert.ok(pathExists(m, tiles), `${day} run ${r} unsolvable`);
      assert.equal(danger(m, m.start, tiles), 0, 'no trap touches the start');
    }
  }
});

test('worst case: every player traps the shortest route, runs still have a way out', () => {
  for (let d = 0; d < 365; d++) {
    const day = addDays('2026-12-01', d);
    const m = generateMap(day);
    const route = shortestPath(m)!.slice(1, -1);
    // 200 players, all on the shortest route, all looking deadly (drawn first).
    const pool: PoolTrap[] = Array.from({ length: 200 }, (_, i) => {
      const p = route[i % route.length]!;
      return {
        id: `g${i}`,
        owner: `g${i}`,
        x: p[0],
        y: p[1],
        catches: 50,
        draws: 50,
      };
    });
    for (let r = 0; r < 10; r++) {
      const picked = sampleTraps(
        m,
        pool,
        houseTrapTiles(m, day),
        'runner',
        mulberry32(r)
      );
      const tiles = new Set(picked.map((t) => key([t.x, t.y])));
      assert.equal(picked.length, TRAPS_PER_RUN, `${day} run ${r}`);
      assert.ok(pathExists(m, tiles), `${day} run ${r} has no way out`);
    }
  }
});

test('acceptance #5: empty pool still gives 6 house traps', () => {
  const day = '2026-12-05';
  const m = generateMap(day);
  const picked = sampleTraps(
    m,
    [],
    houseTrapTiles(m, day),
    'me',
    mulberry32(1)
  );
  assert.equal(picked.length, 6);
  assert.ok(picked.every((t) => t.house));
});

test('a runner never draws their own trap', () => {
  const day = '2026-12-05';
  const m = generateMap(day);
  const pool = randomPool(7, day, 30).map((t, i) => ({
    ...t,
    owner: i < 25 ? 'me' : t.owner,
  }));
  for (let r = 0; r < 200; r++) {
    const ids = sampleTraps(
      m,
      pool,
      houseTrapTiles(m, day),
      'me',
      mulberry32(r)
    ).map((t) => t.id);
    for (const id of ids)
      assert.ok(!pool.find((t) => t.id === id && t.owner === 'me'));
  }
});

test('weights are capped at 3× median', () => {
  const pool: PoolTrap[] = [
    { id: 'a', owner: 'a', x: 3, y: 3, catches: 0, draws: 20 },
    { id: 'b', owner: 'b', x: 3, y: 4, catches: 0, draws: 20 },
    { id: 'c', owner: 'c', x: 3, y: 5, catches: 50, draws: 50 },
  ];
  const w = trapWeights(pool);
  const med = 1 / 22;
  assert.ok(Math.abs(w[2]! - 3 * med) < 1e-9);
});

test('deadlier traps are drawn more often', () => {
  const day = '2026-12-05';
  const m = generateMap(day);
  const legal = legalTrapTiles(m);
  const pool: PoolTrap[] = legal.slice(0, 20).map((p, i) => ({
    id: `t${i}`,
    owner: `u${i}`,
    x: p[0],
    y: p[1],
    draws: 20,
    catches: i === 0 ? 8 : 1,
  }));
  let hits = 0;
  for (let r = 0; r < 2000; r++)
    if (sampleTraps(m, pool, [], 'x', mulberry32(r)).some((t) => t.id === 't0'))
      hits++;
  // uniform would give 6/20 = 30%
  assert.ok(hits / 2000 > 0.45, `t0 drawn ${hits / 2000}`);
});
