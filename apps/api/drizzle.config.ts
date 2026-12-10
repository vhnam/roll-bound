import { defineConfig } from 'drizzle-kit';

import { env } from './src/core/config/env';

// Drizzle owns only the tables declared in *.table.ts files. Better Auth's tables stay with
// `pnpm auth:migrate`, so never run `drizzle-kit push`: it would offer to drop them.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/modules/**/*.table.ts',
  out: './migrations',
  dbCredentials: { url: env.DATABASE_URL },
});
