import { existsSync } from 'node:fs';
import { createEnv } from '@t3-oss/env-core';
import { z } from 'zod';

// Variables already set (by the shell or the host) win over .env; production has no file.
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

export const env = createEnv({
  server: {
    NODE_ENV: z.enum(['development', 'test', 'production']),
    PORT: z.coerce.number().int().positive(),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
});
