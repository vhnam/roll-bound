import { createEnv } from '@t3-oss/env-core';
import { z } from 'zod';

export const env = createEnv({
  server: {
    NODE_ENV: z.enum(['development', 'test', 'production']),
    // Next.js build folder: the server boundary check builds into its own.
    NEXT_DIST_DIR: z.string().min(1),
  },
  clientPrefix: 'NEXT_PUBLIC_',
  client: {
    // Origin of this site, for the share image's address.
    NEXT_PUBLIC_SITE_URL: z.url().optional(),
    NEXT_PUBLIC_WEB_URL: z.url(),
    NEXT_PUBLIC_SUPPORT_EMAIL: z.email(),
  },
  // Next.js inlines a NEXT_PUBLIC_ value only where the code names it in full, so list every variable here.
  runtimeEnv: {
    NODE_ENV: process.env.NODE_ENV,
    NEXT_DIST_DIR: process.env.NEXT_DIST_DIR,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_WEB_URL: process.env.NEXT_PUBLIC_WEB_URL,
    NEXT_PUBLIC_SUPPORT_EMAIL: process.env.NEXT_PUBLIC_SUPPORT_EMAIL,
  },
  emptyStringAsUndefined: true,
});
