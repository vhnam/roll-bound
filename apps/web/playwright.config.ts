import { defineConfig, devices } from '@playwright/test';
import { env } from './src/shared/lib/env';

// Needs Postgres and Mailpit from the api: `pnpm --filter @roll-bound/api db:up`.
export default defineConfig({
  testDir: './e2e',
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
      command: 'pnpm --filter @roll-bound/api start',
      url: `${env.NEXT_PUBLIC_API_URL}/health`,
      // The web's PORT is in this process's env and would win over the api's .env.
      env: { PORT: new URL(env.NEXT_PUBLIC_API_URL).port },
      reuseExistingServer: !process.env.CI,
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
