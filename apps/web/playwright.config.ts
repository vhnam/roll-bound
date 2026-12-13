import { defineConfig, devices } from '@playwright/test';

import { env } from './src/server/env';

// Needs Postgres and Mailpit from the api: `pnpm --filter @roll-bound/api db:up`. Run through `pnpm test:e2e`: it takes its ports from e2e/e2e.env.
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
      // These win over the api's .env; PORT must, or the web's own would be inherited.
      env: {
        PORT: new URL(env.API_URL).port,
        BETTER_AUTH_URL: env.WEB_URL,
        BETTER_AUTH_TRUSTED_ORIGINS: env.WEB_URL,
      },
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
