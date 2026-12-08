import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  dailyWheel,
  MAX_SPIN_POINTS,
  RARE_WEIGHT,
  WHEEL_SIZE,
  rollFor,
} from './wheel.ts';
import { addDays } from './dates.ts';
import { pickSlice } from '../../shared/skins.ts';

const DAYS = Array.from({ length: 60 }, (_, i) => addDays('2026-12-01', i));

test('every daily wheel: 16 slices, one rare, 4-6 empty, points under 100', () => {
  for (const day of DAYS) {
    const w = dailyWheel(day);
    assert.equal(w.length, WHEEL_SIZE, day);
    assert.equal(w.filter((s) => s.slice.kind === 'rare').length, 1, day);
    const empty = w.filter((s) => s.slice.kind === 'empty').length;
    assert.ok(empty >= 4 && empty <= 6, `${day}: ${empty} empty`);
    for (const s of w)
      if (s.slice.kind === 'points') {
        assert.ok(s.slice.amount > 0 && s.slice.amount <= MAX_SPIN_POINTS);
        assert.ok(s.slice.amount < 100);
      }
    const total = w.reduce((n, s) => n + s.weight, 0);
    assert.ok(Math.abs(total - 100) < 1e-9, `${day}: weights sum ${total}`);
    assert.equal(
      w.find((s) => s.slice.kind === 'rare')?.weight,
      RARE_WEIGHT,
      'rare stays 1 in 50'
    );
  }
});

test('the wheel is fixed for a day and changes between days', () => {
  assert.deepEqual(dailyWheel('2026-12-08'), dailyWheel('2026-12-08'));
  const layouts = new Set(DAYS.map((d) => JSON.stringify(dailyWheel(d))));
  assert.ok(layouts.size > 55, `only ${layouts.size} layouts in 60 days`);
});

test('bigger amounts are less likely', () => {
  for (const day of DAYS) {
    const pts = dailyWheel(day).flatMap((s) =>
      s.slice.kind === 'points' ? [{ amount: s.slice.amount, w: s.weight }] : []
    );
    pts.sort((a, b) => a.amount - b.amount);
    for (let i = 1; i < pts.length; i++)
      assert.ok(pts[i]!.w < pts[i - 1]!.w, day);
  }
});

test('rollFor lands on the slice it names', () => {
  for (const day of DAYS.slice(0, 10)) {
    const w = dailyWheel(day);
    const weights = w.map((s) => s.weight);
    w.forEach((_, i) => assert.equal(pickSlice(weights, rollFor(w, i)), i));
  }
});
