// Regression: ISSUE-001 — the spun wheel's rotated corners widened the page on phones
// Found by /qa on 2026-12-08
// Report: .gstack/qa-reports/run-20261208T135356Z/qa-report-localhost-5176-2026-12-08.md
import { expect, test } from '@playwright/test';
import { playRun } from './helpers';

test.use({ viewport: { width: 375, height: 667 } });

test.afterEach(async ({ request }) => {
  await request.post('/__dev/rand');
});

test('a spun wheel never makes a phone screen scroll sideways', async ({
  page,
}) => {
  await page.goto('/game.html?as=tilted');
  // Pick a slice kind whose first slice rests off the 90° marks (index % 4 != 0).
  const { wheel } = (await (
    await page.request.get('/api/spin', { headers: { referer: page.url() } })
  ).json()) as { wheel: { kind: string }[] };
  const kind = ['points', 'empty', 'rare'].find(
    (k) => wheel.findIndex((s) => s.kind === k) % 4 !== 0
  );
  expect(kind).toBeDefined();
  await page.request.post(`/__dev/rand?kind=${kind}`);

  await page.getByRole('button', { name: /real traps/ }).click();
  await playRun(page);
  await page.getByRole('button', { name: /^Daily spin/ }).click();
  await page.getByRole('button', { name: 'Spin', exact: true }).click();
  await expect(page.getByText(/Next spin in/)).toBeVisible({ timeout: 10000 });
  const width = await page.evaluate(
    () => document.documentElement.scrollWidth - innerWidth
  );
  expect(width).toBeLessThanOrEqual(0);
});
