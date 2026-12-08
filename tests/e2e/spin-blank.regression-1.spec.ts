// Regression: the daily spin showed a blank disc (and a Spin button) when the
// server's reply had no wheel, e.g. an API older than the page.
// Found by the founder on 2026-12-08 (dev server not restarted after an update).
import { expect, test } from '@playwright/test';

test('a spin reply without a wheel shows an error, not a blank wheel', async ({
  page,
}) => {
  await page.route('**/api/spin', (route) =>
    route.request().method() === 'GET'
      ? route.fulfill({
          json: {
            ready: true,
            slice: null,
            prize: null,
            nextAt: Date.now() + 3_600_000,
            points: 0,
          },
        })
      : route.continue()
  );
  await page.goto('/game.html?as=oldserver');
  await page
    .getByRole('button', { name: /^Daily spin/ })
    .first()
    .click();
  await expect(page.getByRole('heading', { name: 'DAILY SPIN' })).toBeVisible();
  await expect(page.getByText(/Couldn't load today's wheel/)).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Spin', exact: true })
  ).toHaveCount(0);
  await expect(page.locator('.wheel-box')).toHaveCount(0);
});

test('a normal spin reply draws all 16 slices', async ({ page }) => {
  await page.goto('/game.html?as=wheeldraw');
  await page
    .getByRole('button', { name: /^Daily spin/ })
    .first()
    .click();
  await expect(
    page.getByRole('button', { name: 'Spin', exact: true })
  ).toBeVisible();
  await expect(page.locator('.wheel-box path[d^="M100 100"]')).toHaveCount(16);
});
