import { defineConfig, devices } from '@playwright/test';

import { env } from './src/server/env';

// Needs Postgres and Mailpit from the api: `pnpm --filter @roll-bound/api db:up`. Stop the dev api first: its port is the one the tests start the api on.
export default defineConfig({
  testDir: './e2e',
  // Needs a production build: playwright.isolation.config.ts.
  testIgnore: '**/resource-isolation.spec.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${env.PORT}`,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      // Against the e2e database (`pnpm --filter @roll-bound/api db:e2e:setup` makes it).
      command: 'pnpm --filter @roll-bound/api start:e2e',
      url: `${env.API_URL}/health`,
      // The web's PORT is in this process's env and would win over the api's .env.
      env: { PORT: new URL(env.API_URL).port },
      // Never reuse a running api: it may be the dev one, and the tests would write into the dev database.
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: 'pnpm dev',
      url: `http://localhost:${env.PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
