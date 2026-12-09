// Entry for the Better Auth CLI (`pnpm auth:migrate`), which needs an exported `auth`.
// The app builds its own instance in AppModule from the DatabaseModule pool.
import { createPool } from '../../core/database/pool';
import { createAuth } from './auth';

export const auth = createAuth(createPool());
