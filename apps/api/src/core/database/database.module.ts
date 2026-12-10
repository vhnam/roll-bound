import { Global, Inject, Module, OnApplicationShutdown } from '@nestjs/common';
import { Pool } from 'pg';

import { PG_POOL } from './database.constants';
import { createPool } from './pool.factory';

@Global()
@Module({
  providers: [{ provide: PG_POOL, useFactory: createPool }],
  exports: [PG_POOL],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  // Runs after the HTTP server has closed, so no request still needs a connection.
  async onApplicationShutdown() {
    await this.pool.end();
  }
}
