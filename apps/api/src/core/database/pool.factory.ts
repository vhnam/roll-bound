import { Logger } from '@nestjs/common';
import { Pool } from 'pg';

import { env } from '#/core/config/env';

export function createPool() {
  const pool = new Pool({ connectionString: env.DATABASE_URL });

  // An idle client that loses its connection (e.g. Postgres restarts) emits 'error';
  // unhandled, it crashes the process. The pool replaces the client on the next query.
  pool.on('error', (error) => {
    new Logger('Database').error(`Idle client error: ${error.message}`);
  });

  return pool;
}
