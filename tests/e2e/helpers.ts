import { expect, type Page } from '@playwright/test';

export const reset = async (page: Page) => {
  await page.request.post('/__dev/reset');
};

export const seed = async (page: Page, n = 20) => {
  await page.request.post(`/__dev/seed?n=${n}`);
};

/** Take greedy steps toward the right-hand exit until the run ends. */
export const playRun = async (page: Page): Promise<'CAUGHT' | 'ESCAPED'> => {
  const heading = page.getByRole('heading', { name: /CAUGHT|ESCAPED/ });
  const steps = page.getByRole('button', { name: /tap to step/ });
  for (let i = 0; i < 40; i++) {
    // Wait until the last move has resolved: either more steps or the result card.
    await expect(steps.first().or(heading)).toBeVisible({ timeout: 5000 });
    if (await heading.isVisible()) break;
    const labels = await steps.evaluateAll((els) =>
      els.map((e) => e.getAttribute('aria-label') ?? '')
    );
    let best = 0;
    let bestScore = -1;
    labels.forEach((l, idx) => {
      const col = Number(/Column (\d)/.exec(l)?.[1] ?? 0);
      const s =
        col * 10 +
        (l.includes('hidden') ? 5 : 0) +
        (l.includes('exit') ? 100 : 0);
      if (s > bestScore) {
        bestScore = s;
        best = idx;
      }
    });
    await steps.nth(best).click();
  }
  await expect(heading).toBeVisible({ timeout: 5000 });
  return ((await heading.textContent()) ?? '').trim() as 'CAUGHT' | 'ESCAPED';
};
