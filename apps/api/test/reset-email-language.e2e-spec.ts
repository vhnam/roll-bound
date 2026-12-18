import { randomUUID } from 'node:crypto';

import { INestApplication } from '@nestjs/common';
import { InMemoryMailTransport, MailTransport } from '@nestjs/mail';
import { Test } from '@nestjs/testing';
import type { Pool } from 'pg';
import request from 'supertest';
import { App } from 'supertest/types';

import { LANGUAGE_COOKIE } from '@roll-bound/contracts';

import { AppModule } from '#/app.module';
import { env } from '#/core/config/env';
import { PG_POOL } from '#/core/database/database.constants';

// LG2: the reset email speaks the account's language, else the cookie, else Accept-Language.
describe('Reset email language (e2e)', () => {
  let app: INestApplication<App>;
  const origin = env.BETTER_AUTH_TRUSTED_ORIGINS[0];
  const password = 'first-password';
  const emails: string[] = [];
  const mailbox = new InMemoryMailTransport();

  const post = (path: string, body: object) =>
    request(app.getHttpServer())
      .post(`/api/auth${path}`)
      .set('Origin', origin)
      .send(body);

  async function signUp(language?: string) {
    const email = `e2e-${randomUUID()}@example.com`;
    emails.push(email);
    await post('/sign-up/email', { name: 'E2E', email, password }).expect(200);
    if (language) {
      await app
        .get<Pool>(PG_POOL)
        .query('UPDATE "user" SET language = $1 WHERE email = $2', [
          language,
          email,
        ]);
    }
    return email;
  }

  async function resetSubject(
    email: string,
    headers: Record<string, string> = {}
  ) {
    mailbox.clear();
    await post('/request-password-reset', {
      email,
      redirectTo: `${origin}/auth/reset-password`,
    })
      .set(headers)
      .expect(200);
    // The api sends without awaiting, so the mail can land just after the response.
    return (await vi.waitFor(() => mailbox.assertSent({ to: email }))).subject;
  }

  const ENGLISH = 'Reset your Rollbound password';
  // cspell:disable-next-line
  const VIETNAMESE = 'Đặt lại mật khẩu Rollbound';

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(MailTransport)
      .useValue(mailbox)
      .compile();
    app = moduleFixture.createNestApplication({ bodyParser: false });
    await app.init();
  });

  afterAll(async () => {
    await app
      .get<Pool>(PG_POOL)
      .query('DELETE FROM "user" WHERE email = ANY($1)', [emails]);
    await app.close();
  });

  it('LG2: is Vietnamese for an account that chose Tiếng Việt', async () => {
    const email = await signUp('vi');
    // The account wins over a browser that asks for English.
    expect(await resetSubject(email, { 'accept-language': 'en-US' })).toBe(
      VIETNAMESE
    );
  });

  it('is English for an account that chose English, whatever the browser asks', async () => {
    const email = await signUp('en');
    expect(
      await resetSubject(email, {
        cookie: `${LANGUAGE_COOKIE}=vi`,
        'accept-language': 'vi',
      })
    ).toBe(ENGLISH);
  });

  it('follows the cookie when the account has no language', async () => {
    const email = await signUp();
    expect(
      await resetSubject(email, {
        cookie: `${LANGUAGE_COOKIE}=vi`,
        'accept-language': 'en',
      })
    ).toBe(VIETNAMESE);
  });

  it('follows Accept-Language when there is no language and no cookie', async () => {
    const email = await signUp();
    expect(
      await resetSubject(email, { 'accept-language': 'vi-VN,vi;q=0.9' })
    ).toBe(VIETNAMESE);
    expect(await resetSubject(email)).toBe(ENGLISH);
  });
});
