import { randomUUID } from 'node:crypto';

import { INestApplication } from '@nestjs/common';
import { InMemoryMailTransport, MailTransport } from '@nestjs/mail';
import { Test } from '@nestjs/testing';
import type { Pool } from 'pg';
import request from 'supertest';
import { App } from 'supertest/types';

import { AppModule } from '../src/app.module';
import { env } from '../src/core/config/env';
import { PG_POOL } from '../src/core/database/database.constants';

// One user walks the whole flow, so the tests run in order and share state.
describe('Authentication (e2e)', () => {
  let app: INestApplication<App>;
  const origin = env.BETTER_AUTH_TRUSTED_ORIGINS[0];
  const email = `e2e-${randomUUID()}@example.com`;
  const password = 'first-password';
  const newPassword = 'second-password';
  let sessionCookie: string[];
  let resetToken: string;

  // Better Auth refuses cookie-bearing POSTs whose Origin is not trusted.
  const post = (path: string, body: object, cookie?: string[]) => {
    const req = request(app.getHttpServer())
      .post(`/api/auth${path}`)
      .set('Origin', origin)
      .send(body);
    return cookie ? req.set('Cookie', cookie) : req;
  };
  const getSession = (cookie: string[]) =>
    request(app.getHttpServer())
      .get('/api/auth/get-session')
      .set('Cookie', cookie);
  const cookieOf = (res: request.Response) =>
    res.headers['set-cookie'] as unknown as string[];

  const mailbox = new InMemoryMailTransport();

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(MailTransport)
      .useValue(mailbox)
      .compile();
    // Same as main.ts: Better Auth reads the raw body itself.
    app = moduleFixture.createNestApplication({ bodyParser: false });
    await app.init();
  });

  afterAll(async () => {
    await app
      .get<Pool>(PG_POOL)
      .query('DELETE FROM "user" WHERE email = $1', [email]);
    await app.close();
  });

  it('registers and returns a session', async () => {
    const res = await post('/sign-up/email', {
      name: 'E2E',
      email,
      password,
    }).expect(200);
    expect(res.body.user.email).toBe(email);

    const session = await getSession(cookieOf(res)).expect(200);
    expect(session.body.user.email).toBe(email);
  });

  it('rejects a duplicate email', () => {
    return post('/sign-up/email', { name: 'E2E', email, password }).expect(422);
  });

  it('rejects a wrong password', () => {
    return post('/sign-in/email', { email, password: 'wrong-pass' }).expect(
      401
    );
  });

  it('logs in and out', async () => {
    const res = await post('/sign-in/email', { email, password }).expect(200);
    const cookie = cookieOf(res);

    await post('/sign-out', {}, cookie).expect(200);
    const session = await getSession(cookie).expect(200);
    expect(session.body).toBeNull();
  });

  it('answers the same for an unknown email and sends nothing', async () => {
    mailbox.clear();
    await post('/request-password-reset', {
      email: `nobody-${randomUUID()}@example.com`,
      redirectTo: `${origin}/auth/reset-password`,
    }).expect(200);
    mailbox.assertNotSent();
  });

  it('emails a reset link that redirects to the web page with a token', async () => {
    // A live session, to check that the reset revokes it.
    const signIn = await post('/sign-in/email', { email, password }).expect(
      200
    );
    sessionCookie = cookieOf(signIn);

    mailbox.clear();
    const redirectTo = `${origin}/auth/reset-password`;
    await post('/request-password-reset', { email, redirectTo }).expect(200);

    // The api sends without awaiting, so the mail can land just after the response.
    const mail = await vi.waitFor(() => mailbox.assertSent({ to: email }));
    expect(mailbox.mails).toHaveLength(1);
    const link = new URL(mail.text!.match(/https?:\/\/\S+/)![0]);

    const res = await request(app.getHttpServer())
      .get(link.pathname + link.search)
      .expect(302);
    const location = new URL(res.headers.location);
    expect(`${location.origin}${location.pathname}`).toBe(redirectTo);
    resetToken = location.searchParams.get('token')!;
    expect(resetToken).toBeTruthy();
  });

  it('resets the password and signs out every session', async () => {
    await post('/reset-password', { token: resetToken, newPassword }).expect(
      200
    );

    const session = await getSession(sessionCookie).expect(200);
    expect(session.body).toBeNull();
  });

  it('accepts only the new password', async () => {
    await post('/sign-in/email', { email, password }).expect(401);
    await post('/sign-in/email', { email, password: newPassword }).expect(200);
  });

  it('does not accept the same reset token twice', () => {
    return post('/reset-password', {
      token: resetToken,
      newPassword: 'third-password',
    }).expect(400);
  });

  it('deletes the account only with the right password', async () => {
    const res = await post('/sign-in/email', {
      email,
      password: newPassword,
    }).expect(200);
    const cookie = cookieOf(res);

    await post('/delete-user', { password: 'wrong-password' }, cookie).expect(
      400
    );
    await post('/delete-user', { password: newPassword }, cookie).expect(200);
    await post('/sign-in/email', { email, password: newPassword }).expect(401);
  });

  it('redirects a bad reset link with an error', async () => {
    const callbackURL = encodeURIComponent(`${origin}/auth/reset-password`);
    const res = await request(app.getHttpServer())
      .get(`/api/auth/reset-password/not-a-token?callbackURL=${callbackURL}`)
      .expect(302);
    expect(new URL(res.headers.location).searchParams.get('error')).toBe(
      'INVALID_TOKEN'
    );
  });
});
