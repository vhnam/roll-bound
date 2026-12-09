import { randomUUID } from 'node:crypto';

import { Controller, Get, INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type { Pool } from 'pg';
import request from 'supertest';
import { App } from 'supertest/types';

import { AppModule } from '../src/app.module';
import { env } from '../src/core/config/env';
import { PG_POOL } from '../src/core/database/database.constants';

// Test-only route with no @AllowAnonymous(): stands for any future app endpoint.
@Controller('test-private')
class PrivateController {
  @Get()
  whoAmI(@Session() session: UserSession) {
    return { userId: session.user.id };
  }
}

describe('Authorization (e2e)', () => {
  let app: INestApplication<App>;
  const email = `authz-${randomUUID()}@example.com`;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [PrivateController],
    }).compile();
    app = moduleFixture.createNestApplication({ bodyParser: false });
    await app.init();
  });

  afterAll(async () => {
    await app
      .get<Pool>(PG_POOL)
      .query('DELETE FROM "user" WHERE email = $1', [email]);
    await app.close();
  });

  it('rejects a request without a session', () => {
    return request(app.getHttpServer()).get('/test-private').expect(401);
  });

  it('rejects a forged session cookie', () => {
    return request(app.getHttpServer())
      .get('/test-private')
      .set('Cookie', 'better-auth.session_token=forged.value')
      .expect(401);
  });

  it('serves the session owner, and refuses once signed out', async () => {
    const signUp = await request(app.getHttpServer())
      .post('/api/auth/sign-up/email')
      .set('Origin', env.BETTER_AUTH_TRUSTED_ORIGINS[0])
      .send({ name: 'Authz', email, password: 'authz-password' })
      .expect(200);
    const cookie = signUp.headers['set-cookie'] as unknown as string[];

    const res = await request(app.getHttpServer())
      .get('/test-private')
      .set('Cookie', cookie)
      .expect(200);
    expect(res.body).toEqual({ userId: signUp.body.user.id });

    await request(app.getHttpServer())
      .post('/api/auth/sign-out')
      .set('Origin', env.BETTER_AUTH_TRUSTED_ORIGINS[0])
      .set('Cookie', cookie)
      .expect(200);
    await request(app.getHttpServer())
      .get('/test-private')
      .set('Cookie', cookie)
      .expect(401);
  });
});
