// Entry for the Better Auth CLI (`pnpm auth:migrate`), which needs an exported `auth`.
// The app builds its own instance in AppModule from the DatabaseModule pool.
import { createPool } from '#/core/database/pool.factory';

import { createAuth } from './auth.factory';

export const auth = createAuth(createPool(), {
  // The CLI only reads the schema; it never sends mail.
  send: () => Promise.reject(new Error('The auth CLI does not send mail.')),
});
