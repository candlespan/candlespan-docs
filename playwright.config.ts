import { defineConfig, devices } from '@playwright/test'

const url = 'http://localhost:5192'

/** The site as it was built: `npm run build` first. */
export default defineConfig({
  testDir: 'test',
  testMatch: '*.spec.ts',
  timeout: 60_000,
  // The first chart takes long without a graphics card.
  expect: { timeout: 20_000 },
  use: { baseURL: url },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
  ],
  webServer: { command: 'node test/serve.ts 5192', url, timeout: 30_000 },
})
