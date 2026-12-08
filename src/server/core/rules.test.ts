import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateMap } from './mapgen.ts';
import { danger, moveError, trapPlacementError } from './rules.ts';
import { markScore, runScore, trapperScore, nextStreak } from './scoring.ts';
import { isoWeek, addDays, dayKey } from './dates.ts';
import { cleanTrapName } from './names.ts';
import { key, type GameMap } from './grid.ts';

const m: GameMap = {
  w: 7,
  h: 7,
  start: [0, 3],
  exit: [6, 3],
  walls: [[3, 3]],
  source: 'safety',
};

test('acceptance #6: illegal placements', () => {
  assert.equal(trapPlacementError(m, [0, 3]), 'start');
  assert.equal(trapPlacementError(m, [6, 3]), 'exit');
  assert.equal(trapPlacementError(m, [3, 3]), 'wall');
  assert.equal(trapPlacementError(m, [1, 2]), 'near_start');
  assert.equal(trapPlacementError(m, [7, 0]), 'out_of_bounds');
  assert.equal(trapPlacementError(m, [1.5, 0]), 'out_of_bounds');
  assert.equal(trapPlacementError(m, [2, 3]), null);
  assert.equal(trapPlacementError(m, [5, 3]), null, 'next to exit is fine');
});

test('moves: 8-neighbour, no walls, no jumps', () => {
  assert.equal(moveError(m, [0, 3], [1, 4]), null);
  assert.equal(moveError(m, [0, 3], [2, 3]), 'not_adjacent');
  assert.equal(moveError(m, [0, 3], [0, 3]), 'not_adjacent');
  assert.equal(moveError(m, [2, 3], [3, 3]), 'wall');
  assert.equal(moveError(m, [0, 3], [-1, 3]), 'out_of_bounds');
});

test('danger counts sampled traps in the 8 neighbours', () => {
  const traps = new Set([key([2, 2]), key([2, 4]), key([4, 4])]);
  assert.equal(danger(m, [1, 3], traps), 2);
  assert.equal(danger(m, [3, 4], traps), 2);
  assert.equal(danger(m, [0, 0], traps), 0);
});

test('run score', () => {
  assert.equal(
    runScore(
      [
        [0, 3],
        [1, 3],
        [0, 3],
      ],
      false
    ),
    20,
    'revisits count once'
  );
  const path = [
    [0, 3],
    [1, 3],
    [2, 3],
    [3, 2],
    [4, 3],
    [5, 3],
    [6, 3],
  ] as const;
  assert.equal(runScore(path, true), 70 + 100 + 34);
});

test('trapper score floors draws at 5', () => {
  assert.equal(trapperScore(1, 1), 200);
  assert.equal(trapperScore(10, 20), 500);
  assert.equal(trapperScore(0, 0), 0);
});

test('streak', () => {
  assert.deepEqual(nextStreak(null, '2026-12-04'), {
    last: '2026-12-04',
    count: 1,
  });
  assert.deepEqual(nextStreak({ last: '2026-12-03', count: 4 }, '2026-12-04'), {
    last: '2026-12-04',
    count: 5,
  });
  assert.deepEqual(nextStreak({ last: '2026-12-04', count: 4 }, '2026-12-04'), {
    last: '2026-12-04',
    count: 4,
  });
  assert.deepEqual(nextStreak({ last: '2026-12-01', count: 4 }, '2026-12-04'), {
    last: '2026-12-04',
    count: 1,
  });
  assert.equal(
    nextStreak({ last: '2026-12-31', count: 1 }, '2027-01-01').count,
    2,
    'year rollover'
  );
});

test('dates', () => {
  assert.equal(isoWeek('2026-12-04'), '2026-W49');
  assert.equal(isoWeek('2027-01-01'), '2026-W53');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(dayKey(new Date('2026-12-04T23:59:59Z')), '2026-12-04');
});

test('trap names', () => {
  assert.deepEqual(cleanTrapName('  Grape   Juice '), {
    ok: true,
    name: 'Grape Juice',
  });
  assert.deepEqual(cleanTrapName('spicy floor'), {
    ok: true,
    name: 'spicy floor',
  });
  assert.deepEqual(cleanTrapName(''), { ok: true, name: '' });
  assert.equal(
    cleanTrapName('f u c k').ok,
    true,
    'spaced letters pass (accepted limitation)'
  );
  assert.deepEqual(cleanTrapName('sh1t pit'), { ok: false, reason: 'blocked' });
  assert.deepEqual(cleanTrapName('FUCKING floor'), {
    ok: false,
    reason: 'blocked',
  });
  assert.deepEqual(cleanTrapName('x'.repeat(25)), {
    ok: false,
    reason: 'too_long',
  });
});

test('generated map start sits in column 0, exit in column 6', () => {
  const g = generateMap('2026-12-08');
  assert.equal(g.start[0], 0);
  assert.equal(g.exit[0], 6);
});

test('mark score: +20 right, -10 wrong, +50 all, floored at 0', () => {
  const traps = [
    { x: 1, y: 1 },
    { x: 2, y: 2 },
  ];
  assert.deepEqual(markScore([], traps), { right: 0, placed: 0, points: 0 });
  assert.deepEqual(markScore([[1, 1]], traps), {
    right: 1,
    placed: 1,
    points: 20,
  });
  assert.deepEqual(
    markScore(
      [
        [1, 1],
        [3, 3],
      ],
      traps
    ),
    { right: 1, placed: 2, points: 10 }
  );
  assert.deepEqual(
    markScore(
      [
        [3, 3],
        [4, 4],
      ],
      traps
    ),
    { right: 0, placed: 2, points: 0 }
  );
  assert.deepEqual(
    markScore(
      [
        [1, 1],
        [2, 2],
      ],
      traps
    ),
    { right: 2, placed: 2, points: 90 }
  );
});
