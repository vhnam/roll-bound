import { createEnv } from '@t3-oss/env-core';
import { z } from 'zod';

export const env = createEnv({
  server: {
    NODE_ENV: z.enum(['development', 'test', 'production']),
    PORT: z.coerce.number().int().min(1).max(65535),
    // Where the auth proxy reaches the api; the browser never sees it.
    API_URL: z.url(),
    // This app's public origin; the auth proxy refuses POSTs from any other.
    WEB_URL: z.url(),
    // Next.js build folder: the e2e run and the bundle check use their own (Next allows one dev server per folder).
    NEXT_DIST_DIR: z.string().min(1),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
});
