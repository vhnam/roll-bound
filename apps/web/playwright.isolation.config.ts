import { defineConfig } from '@playwright/test';

import base from './playwright.config';

const [api, web] = base.webServer as Extract<
  typeof base.webServer,
  readonly unknown[]
>;

// WS9 and WS10 need a production build, so these run apart. Stop the dev web app first too.
export default defineConfig({
  ...base,
  testMatch: '**/resource-isolation.spec.ts',
  testIgnore: [],
  webServer: [
    api!,
    {
      ...web!,
      command: 'pnpm build && pnpm start',
      env: { NODE_ENV: 'production' },
      reuseExistingServer: false,
      timeout: 300_000,
    },
  ],
});
