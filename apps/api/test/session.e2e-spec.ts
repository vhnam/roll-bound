import { randomUUID } from 'node:crypto';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Pool } from 'pg';
import request from 'supertest';
import { App } from 'supertest/types';

import { AppModule } from '../src/app.module';
import { env } from '../src/core/config/env';
import { PG_POOL } from '../src/core/database/database.constants';

// Moves the session's expiry instead of waiting for Better Auth's renewal age (1 day) or lifetime (7 days).
describe('Session renewal and expiry (e2e)', () => {
  let app: INestApplication<App>;
  let pool: Pool;
  const email = `session-${randomUUID()}@example.com`;
  let userId: string;
  let cookie: string[];

  const getSession = (query = '') =>
    request(app.getHttpServer())
      .get(`/api/auth/get-session${query}`)
      .set('Cookie', cookie);
  const expiresAt = async () => {
    const { rows } = await pool.query<{ expiresAt: Date }>(
      'SELECT "expiresAt" FROM session WHERE "userId" = $1',
      [userId]
    );
    return rows[0]!.expiresAt.valueOf();
  };
  const setExpiresAt = (date: Date) =>
    pool.query('UPDATE session SET "expiresAt" = $1 WHERE "userId" = $2', [
      date,
      userId,
    ]);
  const sessionCookie = (res: request.Response) =>
    ((res.headers['set-cookie'] as unknown as string[] | undefined) ?? []).find(
      (c) => c.includes('session_token=')
    );
  const inOneHour = () => new Date(Date.now() + 60 * 60 * 1000);

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication({ bodyParser: false });
    await app.init();
    pool = app.get<Pool>(PG_POOL);

    const res = await request(app.getHttpServer())
      .post('/api/auth/sign-up/email')
      .set('Origin', env.BETTER_AUTH_TRUSTED_ORIGINS[0])
      .send({ name: 'Session', email, password: 'session-password' })
      .expect(200);
    userId = res.body.user.id;
    cookie = res.headers['set-cookie'] as unknown as string[];
  });

  afterAll(async () => {
    await pool.query('DELETE FROM "user" WHERE email = $1', [email]);
    await app.close();
  });

  it('does not renew on a read-only lookup (Server Components)', async () => {
    const before = inOneHour();
    await setExpiresAt(before);

    const res = await getSession('?disableRefresh=true').expect(200);
    expect(res.body.user.id).toBe(userId);
    expect(sessionCookie(res)).toBeUndefined();
    expect(await expiresAt()).toBe(before.valueOf());
  });

  it('renews a session past its renewal age and sets the cookie again', async () => {
    await setExpiresAt(inOneHour());

    const res = await getSession().expect(200);
    expect(res.body.user.id).toBe(userId);
    expect(sessionCookie(res)).toMatch(/Max-Age=604800/);
    const sixDays = 6 * 24 * 60 * 60 * 1000;
    expect(await expiresAt()).toBeGreaterThan(Date.now() + sixDays);
  });

  it('treats an expired session as signed out', async () => {
    await setExpiresAt(new Date(Date.now() - 60 * 1000));

    const res = await getSession().expect(200);
    expect(res.body).toBeNull();
  });
});
