import { existsSync } from 'node:fs';

import { createEnv } from '@t3-oss/env-core';
import { z } from 'zod';

if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

export const env = createEnv({
  server: {
    NODE_ENV: z.enum(['development', 'test', 'production']),
    PORT: z.coerce.number().int().min(1).max(65535),
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url({ protocol: /^https?$/ }),
    BETTER_AUTH_TRUSTED_ORIGINS: z
      .string()
      .transform((value) => value.split(',').map((origin) => origin.trim()))
      .pipe(z.array(z.url()).min(1)),
    GOOGLE_CLIENT_ID: z.string().endsWith('.apps.googleusercontent.com'),
    GOOGLE_CLIENT_SECRET: z.string(),
    SMTP_URL: z.url({ protocol: /^smtps?$/ }),
    MAIL_FROM: z.string(),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
});

// Better Auth marks cookies Secure only when its URL is https.
if (
  env.NODE_ENV === 'production' &&
  !env.BETTER_AUTH_URL.startsWith('https://')
) {
  throw new Error('BETTER_AUTH_URL must be https in production.');
}
