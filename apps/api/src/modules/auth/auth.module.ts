import { Module } from '@nestjs/common';
import { AuthModule as BetterAuthModule } from '@thallesp/nestjs-better-auth';
import { Pool } from 'pg';
import { PG_POOL } from '../../core/database/database.constants';
import { createAuth } from './auth';

@Module({
  imports: [
    BetterAuthModule.forRootAsync({
      inject: [PG_POOL],
      useFactory: (pool: Pool) => ({ auth: createAuth(pool) }),
    }),
  ],
})
export class AuthModule {}
