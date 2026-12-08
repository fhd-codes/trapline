import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateMap,
  houseTrapTiles,
  mapProblems,
  SAFETY_MAPS,
  HOUSE_CANDIDATES,
} from './mapgen.ts';
import { addDays } from './dates.ts';
import { legalTrapTiles, trapPlacementError } from './rules.ts';
import { key, pathExists } from './grid.ts';

const DAYS = Array.from({ length: 365 }, (_, i) => addDays('2026-12-01', i));

test('same day always gives the same map', () => {
  for (const d of DAYS.slice(0, 30))
    assert.deepEqual(generateMap(d), generateMap(d));
});

test('different days give different maps', () => {
  const sigs = new Set(DAYS.map((d) => JSON.stringify(generateMap(d))));
  assert.ok(sigs.size > 350, `only ${sigs.size} unique maps in 365 days`);
});

test('every generated map over 365 days passes the validity rules', () => {
  for (const d of DAYS) assert.deepEqual(mapProblems(generateMap(d)), [], d);
});

test('the generator rarely needs the safety fallback', () => {
  const safety = DAYS.filter((d) => generateMap(d).source === 'safety').length;
  assert.ok(safety <= 3, `${safety} fallbacks`);
});

test('safety maps are themselves valid', () => {
  for (const m of SAFETY_MAPS) assert.deepEqual(mapProblems(m), []);
});

test('house trap tiles are legal, distinct and deterministic', () => {
  for (const d of DAYS.slice(0, 60)) {
    const m = generateMap(d);
    const h = houseTrapTiles(m, d);
    assert.equal(h.length, HOUSE_CANDIDATES);
    assert.equal(new Set(h.map(String)).size, h.length);
    for (const p of h) assert.equal(trapPlacementError(m, p), null);
    assert.deepEqual(h, houseTrapTiles(m, d));
  }
});

test('house trap tiles depend on the secret seed, not only the day', () => {
  const m = generateMap(DAYS[0]!);
  const a = houseTrapTiles(m, 'seed-a');
  const b = houseTrapTiles(m, 'seed-b');
  assert.notDeepEqual(a, b);
});

test('no single trap can seal the exit, on any day or safety map', () => {
  for (const m of [...DAYS.map(generateMap), ...SAFETY_MAPS])
    for (const p of legalTrapTiles(m))
      assert.ok(
        pathExists(m, new Set([key(p)])),
        `${key(p)} blocks every route`
      );
});
