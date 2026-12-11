import { Module } from '@nestjs/common';
import { Mailer } from '@nestjs/mail';
import { AuthModule as BetterAuthModule } from '@thallesp/nestjs-better-auth';
import { Pool } from 'pg';

import { PG_POOL } from '#/core/database/database.constants';

import { createAuth } from './auth.factory';

@Module({
  imports: [
    BetterAuthModule.forRootAsync({
      inject: [PG_POOL, Mailer],
      useFactory: (pool: Pool, mailer: Mailer) => ({
        auth: createAuth(pool, mailer),
      }),
    }),
  ],
})
export class AuthModule {}
