import { expect, test } from '@playwright/test';
import { playRun, reset, seed } from './helpers';

test.beforeEach(async ({ page }) => {
  await reset(page);
});

test('new player: splash → practice → run → result card → set trap → home', async ({
  page,
}) => {
  await seed(page, 20);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));

  await page.goto('/splash.html?as=newbie');
  await expect(page.getByRole('heading', { name: 'TRAPLINE' })).toBeVisible();
  await expect(page.getByText(/runs · .* traps set today/)).toBeVisible();
  await page.getByRole('button', { name: 'Play (1 min)' }).click();

  // Practice board: 3×3, reach the exit.
  await expect(page.getByRole('heading', { name: 'PRACTICE' })).toBeVisible();
  await page.getByRole('button', { name: /Column 2, row 2/ }).click();
  await page.getByRole('button', { name: /Column 3, row 2/ }).click();
  await page.getByRole('button', { name: "Play today's board" }).click();

  const outcome = await playRun(page);
  if (outcome === 'CAUGHT') {
    // The hero moment: a real owner is named.
    await expect(page.getByText(/u\/bot_\d+|the Dungeon/)).toBeVisible();
    await expect(page.getByText(/caught today/)).toBeVisible();
  }
  await page.getByRole('button', { name: 'Set yours →' }).click();

  await expect(
    page.getByRole('heading', { name: 'SET YOUR TRAP' })
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tap a tile' })).toBeDisabled();
  await page.locator('[role=grid] button:not([disabled])').nth(8).click();
  await page.getByRole('textbox').fill('Ankle Biter');
  await page.getByRole('button', { name: 'Arm trap' }).click();

  await expect(page.getByText('“Ankle Biter”')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Comment my catch' })
  ).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Runners' })).toBeVisible();
  await expect(page.getByText(/Next board in/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('acceptance #1: one run a day — reloading never offers a second run', async ({
  page,
}) => {
  await page.goto('/game.html?as=once');
  await page.getByRole('button', { name: /real traps/ }).click();
  await playRun(page);
  await page.reload();
  await expect(
    page.getByRole('heading', { name: /CAUGHT|ESCAPED/ })
  ).toBeVisible();
  await expect(page.getByText('traps hidden')).toHaveCount(0);
});

test('acceptance #1: a stale tab that opens the board after the run gets 409 and lands on Home', async ({
  page,
}) => {
  // Tab 1 sits on the practice board; the run hasn't started yet.
  await page.goto('/game.html?as=twotabs');
  await expect(page.getByRole('heading', { name: 'PRACTICE' })).toBeVisible();

  // Same player finishes today's run in another tab.
  const other = await page.context().newPage();
  await other.goto('/game.html?as=twotabs');
  await other.getByRole('button', { name: /real traps/ }).click();
  await playRun(other);

  // Back in the stale tab: the auto-start is refused and the player is sent Home.
  await page.getByRole('button', { name: /real traps/ }).click();
  await expect(
    page.getByRole('button', { name: 'Set your trap →' })
  ).toBeVisible();
  await expect(page.getByText('traps hidden')).toHaveCount(0);
});

test('acceptance #9: on a 360px phone every tile is ≥ 44px and the grid fits without scrolling', async ({
  page,
}) => {
  await page.goto('/game.html?as=sizes');
  await page.getByRole('button', { name: /real traps/ }).click();
  const tiles = page.locator('[role=grid] button');
  await expect(tiles).toHaveCount(49);
  const boxes = await tiles.evaluateAll((els) =>
    els.map((e) => e.getBoundingClientRect())
  );
  for (const b of boxes) {
    expect(b.width).toBeGreaterThanOrEqual(44);
    expect(b.height).toBeGreaterThanOrEqual(44);
    expect(b.right).toBeLessThanOrEqual(360);
  }
  const bottom = Math.max(...boxes.map((b) => b.bottom));
  expect(bottom).toBeLessThanOrEqual(740);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth)
  ).toBeLessThanOrEqual(360);
});

test('acceptance #11: prefers-reduced-motion turns the pulse and shake off', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/game.html?as=calm');
  await page.getByRole('button', { name: /real traps/ }).click();
  const anim = await page
    .locator('.tile-reachable')
    .first()
    .evaluate((e) => getComputedStyle(e).animationName);
  expect(anim).toBe('none');
});

test('the inline splash fits a short feed card', async ({ page }) => {
  for (const h of [320, 420]) {
    await page.setViewportSize({ width: 360, height: h });
    await page.goto('/splash.html?as=feed');
    const btn = await page.getByRole('button', { name: /Play/ }).boundingBox();
    expect(btn).not.toBeNull();
    expect(btn!.y + btn!.height).toBeLessThanOrEqual(h);
  }
});

test('comment my catch posts as the player, under the pinned prompt', async ({
  page,
}) => {
  await page.goto('/game.html?as=sharer');
  await page.getByRole('button', { name: /real traps/ }).click();
  await playRun(page);
  await page.getByRole('button', { name: 'Set yours →' }).click();
  await page.locator('[role=grid] button:not([disabled])').first().click();
  await page.getByRole('button', { name: 'Arm trap' }).click();
  await page.getByRole('button', { name: 'Comment my catch' }).click();
  await expect(page.getByRole('button', { name: 'Commented ✓' })).toBeVisible();
  const comments = (await (
    await page.request.get('/__dev/comments')
  ).json()) as {
    parent: string;
    as: string;
    text: string;
  }[];
  expect(comments.at(-1)).toMatchObject({ parent: 't1_pin0', as: 'sharer' });
  expect(comments.at(-1)?.text).toMatch(/^My trap caught 0 today\.$/);
});

test("next day: yesterday's Reveal shows the heatmap and the traps", async ({
  page,
}) => {
  await seed(page, 15);
  await page.goto('/game.html?as=revealer');
  await page.getByRole('button', { name: /real traps/ }).click();
  await playRun(page);
  await page.getByRole('button', { name: 'Set yours →' }).click();
  await page.locator('[role=grid] button:not([disabled])').first().click();
  await page.getByRole('button', { name: 'Arm trap' }).click();
  await page.request.post('/__dev/time?days=1');
  await page.reload();
  // New day: a fresh run starts on its own; streak carried in the top bar.
  await expect(page.getByText('traps hidden')).toBeVisible();
  await playRun(page);
  await page.getByRole('button', { name: 'Set yours →' }).click();
  await page.locator('[role=grid] button:not([disabled])').first().click();
  await page.getByRole('button', { name: 'Arm trap' }).click();
  await expect(page.getByLabel('Streak 2 days')).toBeVisible();
  await page.getByRole('button', { name: "Yesterday's Reveal" }).click();
  await expect(page.getByRole('heading', { name: 'REVEAL' })).toBeVisible();
  await expect(page.getByText(/\d+ runs/)).toBeVisible();
  const lit = await page
    .locator('[role=grid] button[aria-label*="steps"]')
    .count();
  expect(lit).toBe(
    49 - (await page.locator('[role=grid] button[aria-label*="wall"]').count())
  );
});

test('logged-out visitors get a login prompt, not a broken game', async ({
  page,
}) => {
  await page.goto('/game.html?as=');
  await expect(page.getByText("Log in to run today's board.")).toBeVisible();
  await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible();
});

test('How to play opens from practice and mid-run, and the run survives it', async ({
  page,
}) => {
  await page.goto('/game.html?as=learner');
  // The practice board's own link (the top bar has one too).
  await page.getByRole('button', { name: 'How to play' }).last().click();
  await expect(
    page.getByRole('heading', { name: 'HOW TO PLAY' })
  ).toBeVisible();
  await expect(page.getByText('Two traps touch this tile.')).toBeVisible();
  await page.getByRole('button', { name: 'Got it' }).click();
  await expect(page.getByRole('heading', { name: 'PRACTICE' })).toBeVisible();

  await page.getByRole('button', { name: /real traps/ }).click();
  await page
    .getByRole('button', { name: /tap to step/ })
    .first()
    .click();
  await expect(page.getByText(/Steps 1 ·/)).toBeVisible();

  await page.getByRole('button', { name: 'How to play' }).click();
  await expect(
    page.getByRole('heading', { name: 'HOW TO PLAY' })
  ).toBeVisible();
  await expect(page.getByRole('grid', { name: "Today's board" })).toBeHidden();
  await page.getByRole('button', { name: 'Got it' }).click();
  await expect(page.getByText(/Steps 1 ·/)).toBeVisible();
});

test('the run starts on arrival, shows the trap count, and marks score at the end', async ({
  page,
}) => {
  await page.goto('/game.html?as=marker');
  await page.getByRole('button', { name: /real traps/ }).click();
  // No Start button: the run is live as soon as the board shows.
  await expect(page.getByText('6 traps hidden')).toBeVisible();
  await expect(page.getByText(/Steps 0 ·/)).toBeVisible();

  // Mark two tiles, unmark one, and check a marked tile can't be stepped on.
  await page.getByRole('radio', { name: 'Mark trap' }).click();
  const markable = page.getByRole('button', { name: /tap to mark$/ });
  await markable.nth(5).click();
  await expect(page.getByText(/Marked 1\/6/)).toBeVisible();
  await markable.nth(8).click();
  await expect(page.getByText(/Marked 2\/6/)).toBeVisible();
  await page
    .getByRole('button', { name: /tap to unmark/ })
    .first()
    .click();
  await expect(page.getByText(/Marked 1\/6/)).toBeVisible();
  await page.getByRole('radio', { name: 'Step' }).click();
  await expect(
    page.getByRole('button', { name: /marked.*tap to step/ })
  ).toHaveCount(0);

  const outcome = await playRun(page);
  expect(['CAUGHT', 'ESCAPED']).toContain(outcome);
  await expect(page.getByText(/Marked \d of 6 traps right/)).toBeVisible();
});

test('shop: a finished run fills the wallet; skins can be bought and worn', async ({
  page,
}) => {
  await page.goto('/game.html?as=shopper');
  await page.getByRole('button', { name: /real traps/ }).click();
  await playRun(page);
  const score = Number(
    (await page
      .getByText('Score', { exact: true })
      .locator('..')
      .locator('span')
      .first()
      .textContent()) ?? 0
  );
  await page.getByRole('button', { name: 'Set yours →' }).click();
  await page.locator('[role=grid] button:not([disabled])').first().click();
  await page.getByRole('button', { name: 'Arm trap' }).click();

  await page.getByRole('button', { name: /^Shop/ }).click();
  await expect(page.getByRole('heading', { name: 'SHOP' })).toBeVisible();
  const wallet = page.locator('.points-glow');
  await expect(wallet).toHaveText(`${score}`);
  await expect(
    page.getByRole('button', { name: 'Wearing', exact: true })
  ).toBeVisible();
  if (score >= 150) {
    await page.getByRole('button', { name: 'Buy' }).first().click();
    await expect(wallet).toHaveText(`${score - 150}`);
    await expect(
      page.getByRole('button', { name: 'Wear', exact: true })
    ).toBeVisible(); // the lantern, now off
  } else {
    await expect(
      page.getByRole('button', { name: `Need ${150 - score}` })
    ).toBeDisabled();
  }
  await page.getByRole('button', { name: '← Back' }).click();
  await expect(page.getByRole('tab', { name: 'Runners' })).toBeVisible();
});

test('a bought skin replaces the lantern on the board and shows on the leaderboard', async ({
  page,
}) => {
  await page.request.post('/__dev/points?as=crowned&n=1500');
  await page.goto('/game.html?as=crowned');
  await page.getByRole('button', { name: /real traps/ }).click();
  await playRun(page);
  await page.getByRole('button', { name: 'Set yours →' }).click();
  await page.locator('[role=grid] button:not([disabled])').first().click();
  await page.getByRole('button', { name: 'Arm trap' }).click();
  await page.getByRole('button', { name: /^Shop/ }).click();
  await page
    .getByRole('listitem')
    .filter({ hasText: 'Crown' })
    .getByRole('button', { name: 'Buy', exact: true })
    .click();
  await expect(
    page
      .getByRole('listitem')
      .filter({ hasText: 'Crown' })
      .getByRole('button', { name: 'Wearing' })
  ).toBeVisible();
  await page.getByRole('button', { name: '← Back' }).click();
  await expect(page.getByRole('img', { name: 'crown' })).toBeVisible();

  // Next day: the token on the board is the crown glyph, not the round dot.
  await page.request.post('/__dev/time?days=1');
  await page.reload();
  await expect(page.getByText('6 traps hidden')).toBeVisible();
  const token = page.locator('.lantern').first();
  await expect(token).toHaveClass(/lantern-skin/);
  await expect(token).toHaveCSS('border-radius', '0px');
});

test('sound toggle is remembered; trap sounds can be previewed and bought; the token glides', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.request.post('/__dev/points?as=dj&n=1000');
  await page.goto('/game.html?as=dj');
  await page.getByRole('button', { name: /real traps/ }).click();

  // The token is one element that moves with a transform transition.
  const track = page.locator('.token-track');
  await expect(track).toHaveCount(1);
  const before = await track.evaluate((e) => getComputedStyle(e).transform);
  expect(
    await track.evaluate((e) => getComputedStyle(e).transitionDuration)
  ).not.toBe('0s');
  await page
    .getByRole('button', { name: /tap to step/ })
    .first()
    .click();
  await expect
    .poll(() => track.evaluate((e) => getComputedStyle(e).transform))
    .not.toBe(before);

  // Mute, reload, still muted.
  await page.getByRole('button', { name: 'Mute sound' }).click();
  await page.reload();
  await expect(
    page.getByRole('button', { name: 'Turn sound on' })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Turn sound on' }).click();

  await playRun(page);
  await page.getByRole('button', { name: 'Set yours →' }).click();
  await page.locator('[role=grid] button:not([disabled])').first().click();
  await page.getByRole('button', { name: 'Arm trap' }).click();
  await page.getByRole('button', { name: /^Shop/ }).click();
  await page.getByRole('tab', { name: 'Trap sounds' }).click();
  await page.getByRole('button', { name: 'Play Boom' }).click();
  const boom = page.getByRole('listitem').filter({ hasText: 'Boom' });
  await boom.getByRole('button', { name: 'Buy', exact: true }).click();
  await expect(boom.getByRole('button', { name: 'Armed' })).toBeVisible();
  // Buying a sound doesn't change the skin.
  await page.getByRole('tab', { name: 'Skins' }).click();
  await expect(
    page
      .getByRole('listitem')
      .filter({ hasText: 'Lantern' })
      .getByRole('button', { name: 'Wearing' })
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test.afterEach(async ({ request }) => {
  // The spin test fixes the dice; never let that leak into another test.
  await request.post('/__dev/rand');
});

test('daily spin: icons while playing, full row after; nudges until used; a rare skin is worn', async ({
  page,
}) => {
  await page.request.post('/__dev/rand?kind=rare');
  await page.goto('/game.html?as=spinner');
  const row = page.getByRole('navigation');
  const spinBtn = row.getByRole('button', { name: /^Daily spin/ });
  const shopBtn = row.getByRole('button', { name: /^Shop/ });
  // While playing: no full row, just small icons in the top bar.
  await expect(page.getByRole('heading', { name: 'PRACTICE' })).toBeVisible();
  await expect(row).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Daily spin, ready', exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Shop', exact: true })
  ).toBeVisible();
  await page.getByRole('button', { name: /real traps/ }).click();
  await expect(page.getByText('6 traps hidden')).toBeVisible();
  await expect(row).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Shop', exact: true })
  ).toBeVisible();
  await playRun(page);

  // After the run it's back, nudging.
  await expect(spinBtn).toHaveClass(/spin-ready/);
  await spinBtn.click();
  await expect(page.getByRole('heading', { name: 'DAILY SPIN' })).toBeVisible();
  await page.getByRole('button', { name: 'Spin', exact: true }).click();
  await expect(page.getByText(/^RARE: /)).toBeVisible({ timeout: 10000 });
  await expect(spinBtn).not.toHaveClass(/spin-ready/);
  await expect(page.getByText(/Next spin in/)).toBeVisible();
  await page.getByRole('button', { name: '← Back' }).click();

  // The rare skin is on: the shop shows it worn.
  await shopBtn.click();
  await expect(
    page
      .getByRole('listitem')
      .filter({ hasText: 'RARE' })
      .getByRole('button', { name: 'Wearing' })
  ).toBeVisible();
  // Spinning again the same day is refused.
  const again = await page.request.post('/api/spin', {
    headers: { referer: page.url() },
  });
  expect(again.status()).toBe(409);
});

test('the Shop icon mid-run ends the run (after a confirm), scores it, and opens the Shop', async ({
  page,
}) => {
  await page.goto('/game.html?as=leaver');
  await page.getByRole('button', { name: /real traps/ }).click();
  await expect(page.getByText('6 traps hidden')).toBeVisible();
  // One safe step (traps never sit next to the start).
  await page
    .getByRole('button', { name: /tap to step/ })
    .first()
    .click();
  await expect(page.getByText(/touching you/)).toBeVisible();
  const shopIcon = page.getByRole('button', { name: 'Shop', exact: true });

  // Keyboard: focus moves into the sheet, Tab stays inside, Escape cancels.
  await shopIcon.click();
  await expect(
    page.getByRole('button', { name: 'End run & open Shop' })
  ).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('button', { name: 'Keep playing' })
  ).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('button', { name: 'End run & open Shop' })
  ).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(shopIcon).toBeFocused();

  // Keep playing: nothing changes.
  await shopIcon.click();
  await expect(page.getByRole('dialog')).toContainText('END THIS RUN?');
  await page.getByRole('button', { name: 'Keep playing' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: /tap to step/ }).first()
  ).toBeVisible();

  // End it: the Shop opens over a RUN ENDED card, the run's tiles banked.
  await shopIcon.click();
  await page.getByRole('button', { name: 'End run & open Shop' }).click();
  await expect(page.getByRole('heading', { name: 'SHOP' })).toBeVisible();
  await expect(page.locator('.points-glow')).toHaveText('20');
  await page.getByRole('button', { name: '← Back' }).click();
  await expect(page.getByRole('heading', { name: 'RUN ENDED' })).toBeVisible();
  await expect(page.getByText('You walked out. Points banked.')).toBeVisible();
  // No second run today.
  await page.reload();
  await expect(page.getByText('6 traps hidden')).toHaveCount(0);
});
