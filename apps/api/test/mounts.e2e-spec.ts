import { randomUUID } from 'node:crypto';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Pool } from 'pg';
import request from 'supertest';
import { App } from 'supertest/types';

import { AppModule } from '#/app.module';
import { env } from '#/core/config/env';
import { PG_POOL } from '#/core/database/database.constants';

// Needs `pnpm db:e2e:setup`: reads the mounts it loads.
describe('GET /api/mounts (e2e)', () => {
  let app: INestApplication<App>;
  let cookie: string[];
  const email = `mounts-${randomUUID()}@example.com`;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication({ bodyParser: false });
    await app.init();

    const signUp = await request(app.getHttpServer())
      .post('/api/auth/sign-up/email')
      .set('Origin', env.BETTER_AUTH_TRUSTED_ORIGINS[0])
      .send({ name: 'Mounts', email, password: 'mounts-password' })
      .expect(200);
    cookie = signUp.headers['set-cookie'] as unknown as string[];
  });

  afterAll(async () => {
    await app
      .get<Pool>(PG_POOL)
      .query('DELETE FROM "user" WHERE email = $1', [email]);
    await app.close();
  });

  it('needs a session', () => {
    return request(app.getHttpServer()).get('/api/mounts').expect(401);
  });

  it('lists the mounts by name, uncached, with only an ID, a name and a description', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/mounts')
      .set('Cookie', cookie)
      .expect(200)
      .expect('Cache-Control', 'no-store');

    // The 22 loaded mounts, and any that an admin test holds for a moment.
    expect(res.body.length).toBeGreaterThanOrEqual(22);
    expect(res.body[0]).toEqual({
      id: expect.any(String),
      name: 'Bronica ETR',
      description: null,
    });
    const names: string[] = res.body.map(
      (mount: { name: string }) => mount.name
    );
    expect(names).toEqual(
      [...names].sort((left, right) =>
        left.toLowerCase().localeCompare(right.toLowerCase())
      )
    );
    expect(res.body).toContainEqual({
      id: expect.any(String),
      name: 'LTM',
      description: 'Leica screw mount',
    });
  });

  it('has no write route for a photographer', async () => {
    await request(app.getHttpServer())
      .post('/api/mounts')
      .set('Origin', env.BETTER_AUTH_TRUSTED_ORIGINS[0]!)
      .set('Cookie', cookie)
      .send({ id: randomUUID(), name: 'Mine', description: null })
      .expect(404);
  });
});
