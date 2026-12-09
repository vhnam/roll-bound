import { createEnv } from '@t3-oss/env-core';
import { z } from 'zod';

export const env = createEnv({
  server: {
    NODE_ENV: z.enum(['development', 'test', 'production']),
  },
  clientPrefix: 'NEXT_PUBLIC_',
  client: {},
  // Next.js inlines a NEXT_PUBLIC_ value only where the code names it in full, so list every variable here.
  runtimeEnv: {
    NODE_ENV: process.env.NODE_ENV,
  },
  emptyStringAsUndefined: true,
});
