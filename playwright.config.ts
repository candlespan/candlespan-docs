import { defineConfig, devices } from '@playwright/test'

const url = 'http://localhost:5192'

/** The site as it was built: `npm run build` first. */
export default defineConfig({
  testDir: 'test',
  testMatch: '*.spec.ts',
  timeout: 60_000,
  // The first chart takes long without a graphics card.
  expect: { timeout: 20_000 },
  // A forgotten `test.only` would leave out all other tests and be green.
  forbidOnly: !!process.env.CI,
  // On GitHub the logs need a login, and annotations do not: they name each test that failed.
  reporter: process.env.GITHUB_ACTIONS ? [['dot'], ['github']] : undefined,
  use: { baseURL: url },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    // Firefox on Linux tests the driver once as it starts, and has no WebGL 2 until it ends when that takes some seconds, as on a
    // busy machine.
    { name: 'firefox', use: { ...devices['Desktop Firefox'], launchOptions: { firefoxUserPrefs: { 'webgl.force-enabled': true } } } },
    { name: 'webkit', use: devices['Desktop Safari'] },
  ],
  webServer: { command: 'node test/serve.ts 5192', url, timeout: 30_000 },
})
