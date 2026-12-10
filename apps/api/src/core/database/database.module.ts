import { Global, Inject, Module, OnApplicationShutdown } from '@nestjs/common';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import { PG_POOL } from './database.constants';
import { createPool } from './pool.factory';

@Global()
@Module({
  imports: [
    // Drizzle queries go through the same pool as Better Auth; inject the database with @InjectDrizzle().
    DrizzleModule.forRootAsync({
      useFactory: (pool: Pool) => ({
        db: drizzle({ client: pool }),
        // This module ends the pool below; Drizzle closing it too would end it twice.
        autoCloseConnection: false,
      }),
      inject: [PG_POOL],
    }),
  ],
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
