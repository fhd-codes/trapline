import { defineConfig, devices } from '@playwright/test';

/** Browser tests against the local harness (tools/dev-server.ts), not Reddit. */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:5175',
    ...devices['Pixel 7'],
    viewport: { width: 360, height: 740 },
  },
  webServer: {
    command: 'npm run build && PORT=5175 npm run dev:local',
    url: 'http://localhost:5175/game.html',
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
