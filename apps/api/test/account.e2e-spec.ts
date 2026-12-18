import { randomUUID } from 'node:crypto';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Pool } from 'pg';
import request from 'supertest';
import { App } from 'supertest/types';

import { ERROR_CODES, RESTORED_COOKIE } from '@roll-bound/contracts';

import { AppModule } from '#/app.module';
import { env } from '#/core/config/env';
import { PG_POOL } from '#/core/database/database.constants';

describe('Account management (e2e)', () => {
  let app: INestApplication<App>;
  let pool: Pool;
  const origin = env.BETTER_AUTH_TRUSTED_ORIGINS[0];
  const emails: string[] = [];
  const password = 'account-password';

  const post = (path: string, cookie: string[] = []) =>
    request(app.getHttpServer())
      .post(path)
      .set('Origin', origin)
      .set('Cookie', cookie);
  const createPassword = (cookie: string[], newPassword: string) =>
    request(app.getHttpServer())
      .put('/api/account/password')
      .set('Origin', origin)
      .set('Cookie', cookie)
      .send({ newPassword });
  const cookieOf = (res: request.Response) =>
    res.headers['set-cookie'] as unknown as string[];
  const signIn = (email: string, secret = password) =>
    post('/api/auth/sign-in/email').send({ email, password: secret });
  const session = async (cookie: string[]) => {
    const res = await request(app.getHttpServer())
      .get('/api/auth/get-session')
      .set('Cookie', cookie)
      .expect(200);
    return res.body;
  };

  async function newAccount() {
    const email = `account-${randomUUID()}@example.com`;
    emails.push(email);
    const res = await post('/api/auth/sign-up/email')
      .send({ name: 'Account', email, password })
      .expect(200);
    return { email, cookie: cookieOf(res), id: res.body.user.id as string };
  }

  // An account made through Google has a session and no password row.
  const dropPassword = (userId: string) =>
    pool.query(
      `DELETE FROM account WHERE "userId" = $1 AND "providerId" = 'credential'`,
      [userId]
    );
  const archivedAt = async (userId: string) => {
    const { rows } = await pool.query(
      'SELECT "archivedAt" FROM "user" WHERE id = $1',
      [userId]
    );
    return rows[0]?.archivedAt;
  };

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication({ bodyParser: false });
    await app.init();
    pool = app.get<Pool>(PG_POOL);
  });

  afterAll(async () => {
    await pool.query('DELETE FROM "user" WHERE email = ANY($1)', [emails]);
    await app.close();
  });

  it('AC4: creates a first password and signs out the other sessions', async () => {
    const { email, cookie, id } = await newAccount();
    const other = cookieOf(await signIn(email).expect(200));
    await dropPassword(id);

    await createPassword(cookie, 'created-password').expect(204);

    await signIn(email, 'created-password').expect(200);
    expect(await session(other)).toBeNull();
    expect(await session(cookie)).not.toBeNull();
  });

  it('AC5: refuses to create a password over an existing one', async () => {
    const { email, cookie } = await newAccount();
    const res = await createPassword(cookie, 'another-password').expect(409);
    expect(res.body.code).toBe(ERROR_CODES.PASSWORD_ALREADY_SET);
    await signIn(email).expect(200);
  });

  it('AC6: needs a session, and a valid password', async () => {
    await createPassword([], 'another-password').expect(401);
    const { cookie } = await newAccount();
    await createPassword(cookie, 'short').expect(400);
  });

  it('AC11: archive ends every session and the next sign-in restores', async () => {
    const { email, cookie, id } = await newAccount();

    await post('/api/account/archive', cookie).expect(204);
    expect(await session(cookie)).toBeNull();
    expect(await archivedAt(id)).not.toBeNull();

    const restored = await signIn(email).expect(200);
    expect(cookieOf(restored).join()).toContain(`${RESTORED_COOKIE}=1`);
    expect(await archivedAt(id)).toBeNull();
    const again = await signIn(email).expect(200);
    expect(cookieOf(again).join()).not.toContain(RESTORED_COOKIE);
  });

  it('AC13: an account with a password cannot be deleted without it', async () => {
    const { email, cookie } = await newAccount();
    const res = await post('/api/auth/delete-user', cookie)
      .send({})
      .expect(400);
    expect(res.body.code).toBe(ERROR_CODES.PASSWORD_REQUIRED);
    await signIn(email).expect(200);
  });

  it('AC14: an administrator cannot delete the account, even with the password', async () => {
    const { email, cookie, id } = await newAccount();
    await pool.query(`UPDATE "user" SET role = 'admin' WHERE id = $1`, [id]);

    const res = await post('/api/auth/delete-user', cookie)
      .send({ password })
      .expect(403);
    expect(res.body.code).toBe(ERROR_CODES.ADMIN_DELETE_BLOCKED);
    await signIn(email).expect(200);
  });

  it('LG1: saves the caller language and rejects an unknown one', async () => {
    const { cookie } = await newAccount();
    const put = (body: object, headers: string[] = cookie) =>
      request(app.getHttpServer())
        .put('/api/account/language')
        .set('Origin', origin)
        .set('Cookie', headers)
        .send(body);

    await put({ language: 'vi' }).expect(204);
    expect((await session(cookie)).user.language).toBe('vi');

    await put({ language: 'fr' }).expect(400);
    await put({}, []).expect(401);
    expect((await session(cookie)).user.language).toBe('vi');
  });

  it('AC12: deletes the account and what it owns', async () => {
    const { email, cookie, id } = await newAccount();
    await pool.query(
      `INSERT INTO gear_id_reservations (owner_id, collection, item_id) VALUES ($1, 'cameras', $2)`,
      [id, randomUUID()]
    );

    await post('/api/auth/delete-user', cookie).send({ password }).expect(200);

    await signIn(email).expect(401);
    const { rowCount } = await pool.query(
      'SELECT 1 FROM gear_id_reservations WHERE owner_id = $1',
      [id]
    );
    expect(rowCount).toBe(0);
  });
});
