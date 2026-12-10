import { randomUUID } from 'node:crypto';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Pool } from 'pg';
import request from 'supertest';
import { App } from 'supertest/types';

import { AppModule } from '@/app.module';
import { env } from '@/core/config/env';
import { PG_POOL } from '@/core/database/database.constants';

// Needs `pnpm db:migrate`: reads the seeded mounts.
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

  it('lists the mounts in their set order, uncached', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/mounts')
      .set('Cookie', cookie)
      .expect(200)
      .expect('Cache-Control', 'no-store');

    expect(res.body).toHaveLength(22);
    expect(
      res.body.map((mount: { name: string }) => mount.name).slice(0, 4)
    ).toEqual(['M', 'S', 'M42', 'LTM']);
    expect(res.body[3]).toEqual({
      id: expect.any(String),
      name: 'LTM',
      description: 'Leica screw mount',
      aliases: ['L39', 'M39'],
      formats: ['35mm'],
      position: 3,
      status: 'active',
      version: 1,
    });
    expect(res.body[6]).toMatchObject({ name: 'Canon EF', aliases: [] });
  });
});
