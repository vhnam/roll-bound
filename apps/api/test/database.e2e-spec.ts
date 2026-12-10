import { INestApplication } from '@nestjs/common';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Test } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import { Pool } from 'pg';

import { AppModule } from '@/app.module';
import { Database, PG_POOL } from '@/core/database/database.constants';

describe('Database (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('runs Drizzle queries on the shared pg pool', async () => {
    const db = app.get<Database>(getDrizzleToken());

    expect(db.$client).toBe(app.get(PG_POOL));
    const result = await db.execute<{ one: number }>(sql`select 1 as one`);
    expect(result.rows).toEqual([{ one: 1 }]);
    await app.close();
  });

  // Nest only logs shutdown errors, so count the calls: Drizzle must leave the pool to DatabaseModule.
  it('closes the pool once on shutdown', async () => {
    const end = vi.spyOn(app.get<Pool>(PG_POOL), 'end');

    await app.close();

    expect(end).toHaveBeenCalledTimes(1);
  });
});
