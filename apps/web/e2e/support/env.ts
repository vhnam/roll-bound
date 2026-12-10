import { createEnv } from '@t3-oss/env-core';
import { z } from 'zod';

// Variables only the e2e tests read; the app's own are in src/shared/lib/env.ts.
export const e2eEnv = createEnv({
  server: {
    MAILPIT_URL: z.url(),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
});
