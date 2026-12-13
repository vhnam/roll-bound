import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { promisify } from 'node:util';

import { Controller, Get, INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Roles } from '@thallesp/nestjs-better-auth';
import type { Pool } from 'pg';
import request from 'supertest';
import { App } from 'supertest/types';

import { ERROR_CODES } from '@roll-bound/contracts';

import { AppModule } from '#/app.module';
import { env } from '#/core/config/env';
import { PG_POOL } from '#/core/database/database.constants';
import { PrivateApi } from '#/core/http/private-api.decorator';

const run = promisify(execFile);

// Test-only route: stands for any admin route under /api/admin/.
@Controller('api/admin/test')
@PrivateApi('ADMIN_UNAVAILABLE')
@Roles(['admin'])
class AdminController {
  @Get()
  read() {
    return { ok: true };
  }
}

describe('Workspaces and roles (e2e)', () => {
  let app: INestApplication<App>;
  let pool: Pool;
  const email = `roles-${randomUUID()}@example.com`;
  const ownerEmail = `roles-owner-${randomUUID()}@example.com`;
  let cookie: string[];

  const setRole = (role: string, address = email) =>
    run('node', ['src/modules/auth/set-role.cli.ts', address, role]);
  const getAdmin = () =>
    request(app.getHttpServer()).get('/api/admin/test').set('Cookie', cookie);

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [AdminController],
    }).compile();
    app = moduleFixture.createNestApplication({ bodyParser: false });
    await app.init();
    pool = app.get<Pool>(PG_POOL);
  });

  afterAll(async () => {
    await pool.query('DELETE FROM "user" WHERE email = ANY($1)', [
      [email, ownerEmail],
    ]);
    await app.close();
  });

  it('WS2: starts as a user, and ignores a role sent at sign-up', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/sign-up/email')
      .set('Origin', env.BETTER_AUTH_TRUSTED_ORIGINS[0])
      .send({ name: 'Roles', email, password: 'roles-password', role: 'admin' })
      .expect(200);
    cookie = res.headers['set-cookie'] as unknown as string[];

    const session = await request(app.getHttpServer())
      .get('/api/auth/get-session')
      .set('Cookie', cookie)
      .expect(200);
    expect(session.body.user.role).toBe('user');
  });

  it('WS6: refuses an admin route without a session', () =>
    request(app.getHttpServer()).get('/api/admin/test').expect(401));

  it('WS5: refuses a user on an admin route with FORBIDDEN', async () => {
    const res = await getAdmin().expect(403);
    expect(res.body.code).toBe(ERROR_CODES.FORBIDDEN);
  });

  it('WS3, WS8: a role change applies to the next request of the same session', async () => {
    await setRole('admin');
    await getAdmin().expect(200);

    await setRole('user');
    await getAdmin().expect(403);
  }, 15_000);

  it('WS7: gives an administrator "not found" for another account\'s camera', async () => {
    const signUp = await request(app.getHttpServer())
      .post('/api/auth/sign-up/email')
      .set('Origin', env.BETTER_AUTH_TRUSTED_ORIGINS[0])
      .send({ name: 'Owner', email: ownerEmail, password: 'roles-password' })
      .expect(200);
    const camera = {
      id: randomUUID(),
      brand: 'Canon',
      model: 'Canonet QL17',
      nickname: null,
      format: '35mm',
      lensType: 'fixed',
      mountId: null,
      builtInLens: {
        name: 'Canon Lens 40mm f/1.7',
        focalMinMm: 40,
        focalMaxMm: 40,
        maxApertureWide: 1.7,
        maxApertureTele: null,
      },
    };
    await request(app.getHttpServer())
      .post('/api/gear/cameras')
      .set('Origin', env.BETTER_AUTH_TRUSTED_ORIGINS[0])
      .set('Cookie', signUp.headers['set-cookie'] as unknown as string[])
      .send(camera)
      .expect(201);

    await setRole('admin');
    await request(app.getHttpServer())
      .get(`/api/gear/cameras/${camera.id}`)
      .set('Cookie', cookie)
      .expect(404);
    await setRole('user');
  }, 15_000);

  it('refuses an unknown role or email and changes nothing', async () => {
    await expect(setRole('owner')).rejects.toThrow();
    await expect(setRole('admin', 'nobody@example.com')).rejects.toThrow();
    await getAdmin().expect(403);
  });
});
