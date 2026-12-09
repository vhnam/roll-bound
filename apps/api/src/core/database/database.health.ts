import { Inject, Injectable } from '@nestjs/common';
import { HealthIndicatorService } from '@nestjs/terminus';
import { Pool } from 'pg';

import { PG_POOL } from './database.constants';

@Injectable()
export class DatabaseHealthIndicator {
  constructor(
    private readonly indicators: HealthIndicatorService,
    @Inject(PG_POOL) private readonly pool: Pool
  ) {}

  isHealthy(key: string) {
    // Return nothing from attempt(): its result is copied into the response body.
    return this.indicators
      .check(key)
      .attempt(async () => {
        await this.pool.query('select 1');
      })
      .withTimeout('1s');
  }
}
