import { randomUUID } from 'node:crypto';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Pool } from 'pg';
import request from 'supertest';
import { App } from 'supertest/types';

import { AppModule } from '#/app.module';
import { env } from '#/core/config/env';
import { PG_POOL } from '#/core/database/database.constants';
import { MountsRepository } from '#/modules/gear/mounts/mounts.repository';

const origin = env.BETTER_AUTH_TRUSTED_ORIGINS[0]!;

// Needs `pnpm db:migrate`. One administrator and one photographer; their rows go with them.
describe('/api/admin/mounts (e2e)', () => {
  let app: INestApplication<App>;
  let pool: Pool;
  let admin: string[];
  let user: string[];
  const emails = [randomUUID(), randomUUID()].map(
    (id) => `admin-mounts-${id}@example.com`
  );
  const names: string[] = [];
  // Unique per test run, so parallel suites never see each other's mounts.
  const uniqueName = (label: string) => {
    const name = `${label} ${randomUUID()}`;
    names.push(name);
    return name;
  };

  const http = () => request(app.getHttpServer());
  const as = (cookie: string[]) => ({
    get: (path: string) => http().get(path).set('Cookie', cookie),
    post: (path: string) =>
      http().post(path).set('Origin', origin).set('Cookie', cookie),
    put: (path: string) =>
      http().put(path).set('Origin', origin).set('Cookie', cookie),
    delete: (path: string) =>
      http().delete(path).set('Origin', origin).set('Cookie', cookie),
  });
  const signUp = async (email: string) => {
    const res = await http()
      .post('/api/auth/sign-up/email')
      .set('Origin', origin)
      .send({ name: 'Mounts', email, password: 'mounts-password' })
      .expect(200);
    return res.headers['set-cookie'] as unknown as string[];
  };
  const addMount = (
    name = uniqueName('Mount'),
    description: string | null = null
  ) => {
    const body = { id: randomUUID(), name, description };
    return as(admin).post('/api/admin/mounts').send(body);
  };

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication({ bodyParser: false });
    await app.init();
    pool = app.get<Pool>(PG_POOL);

    admin = await signUp(emails[0]!);
    user = await signUp(emails[1]!);
    await pool.query(`UPDATE "user" SET role = 'admin' WHERE email = $1`, [
      emails[0],
    ]);
  });

  afterAll(async () => {
    await pool.query(
      'DELETE FROM lenses WHERE owner_id IN (SELECT id FROM "user" WHERE email = ANY($1))',
      [emails]
    );
    await pool.query('DELETE FROM mounts WHERE name = ANY($1)', [names]);
    await pool.query('DELETE FROM "user" WHERE email = ANY($1)', [emails]);
    await app.close();
  });

  it('MT2: refuses a signed-out request and a photographer on every route', async () => {
    const id = randomUUID();
    const routes = [
      ['get', '/api/admin/mounts'],
      ['get', `/api/admin/mounts/${id}`],
      ['post', '/api/admin/mounts'],
      ['put', `/api/admin/mounts/${id}`],
      ['delete', `/api/admin/mounts/${id}?expectedVersion=1`],
    ] as const;
    for (const [method, path] of routes) {
      await http()[method](path).set('Origin', origin).expect(401);
      const res = await as(user)[method](path).expect(403);
      expect(res.body.code).toBe('FORBIDDEN');
    }
  });

  it('MT1: adds a mount that every account then lists', async () => {
    const name = uniqueName('Added');
    const created = await addMount(name, 'A description').expect(201);
    expect(created.body).toEqual({
      id: expect.any(String),
      name,
      description: 'A description',
      version: 1,
      gearCount: 0,
    });

    const list = await as(user).get('/api/mounts').expect(200);
    expect(list.body).toContainEqual({
      id: created.body.id,
      name,
      description: 'A description',
    });
  });

  it('gives gearCount to an administrator only', async () => {
    const created = await addMount().expect(201);
    const mine = await as(user).get('/api/mounts').expect(200);
    for (const mount of mine.body) {
      expect(mount).not.toHaveProperty('gearCount');
    }
    const list = await as(admin).get('/api/admin/mounts').expect(200);
    expect(
      list.body.find((mount: { id: string }) => mount.id === created.body.id)
    ).toMatchObject({ gearCount: 0, version: 1 });
  });

  it('MT3: refuses a name that is missing or in use, ignoring case and spacing', async () => {
    const name = uniqueName('Taken');
    await addMount(name).expect(201);

    const blank = await addMount('  ').expect(400);
    expect(blank.body.fields).toEqual({ name: expect.any(String) });

    const repeated = await addMount(
      name.toUpperCase().replace(' ', '   ')
    ).expect(409);
    expect(repeated.body).toMatchObject({
      code: 'MOUNT_NAME_IN_USE',
      fields: { name: expect.any(String) },
    });
    names.push(name.toUpperCase().replace(' ', '   '));
  });

  it('updates a mount, and refuses a stale version', async () => {
    const created = await addMount().expect(201);
    const renamed = uniqueName('Renamed');
    const update = (expectedVersion: number) =>
      as(admin)
        .put(`/api/admin/mounts/${created.body.id}`)
        .send({ name: renamed, description: null, expectedVersion });

    const res = await update(1).expect(200);
    expect(res.body).toMatchObject({ name: renamed, version: 2 });

    const stale = await update(1).expect(409);
    expect(stale.body.code).toBe('STALE_VERSION');
  });

  it('MT4: gear shows the new name after a rename', async () => {
    const created = await addMount().expect(201);
    const lens = {
      id: randomUUID(),
      brand: 'Test',
      model: 'Test 50mm',
      nickname: null,
      mountId: created.body.id,
      focalMinMm: 50,
      focalMaxMm: 50,
      maxApertureWide: 1.8,
      maxApertureTele: null,
    };
    await as(user).post('/api/gear/lenses').send(lens).expect(201);

    const renamed = uniqueName('Gear renamed');
    await as(admin)
      .put(`/api/admin/mounts/${created.body.id}`)
      .send({ name: renamed, description: null, expectedVersion: 1 })
      .expect(200);

    const res = await as(user).get(`/api/gear/lenses/${lens.id}`).expect(200);
    expect(res.body.mountName).toBe(renamed);
  });

  it('MT5, MT6: deletes an unused mount, and refuses one that gear uses', async () => {
    const unused = await addMount().expect(201);
    await as(admin)
      .delete(`/api/admin/mounts/${unused.body.id}?expectedVersion=1`)
      .expect(200)
      .expect({ id: unused.body.id });
    await as(admin).get(`/api/admin/mounts/${unused.body.id}`).expect(404);
    const list = await as(user).get('/api/mounts').expect(200);
    expect(
      list.body.some((mount: { id: string }) => mount.id === unused.body.id)
    ).toBe(false);

    const used = await addMount().expect(201);
    await as(user)
      .post('/api/gear/lenses')
      .send({
        id: randomUUID(),
        brand: 'Test',
        model: 'Test 50mm',
        nickname: null,
        mountId: used.body.id,
        focalMinMm: 50,
        focalMaxMm: 50,
        maxApertureWide: 1.8,
        maxApertureTele: null,
      })
      .expect(201);
    const refused = await as(admin)
      .delete(`/api/admin/mounts/${used.body.id}?expectedVersion=1`)
      .expect(409);
    expect(refused.body.code).toBe('MOUNT_IN_USE');
    expect(refused.body.message).toContain('Used by 1');
    await as(admin).get(`/api/admin/mounts/${used.body.id}`).expect(200);
  });

  it('lets a deleted mount name be used again', async () => {
    const name = uniqueName('Reused');
    const first = await addMount(name).expect(201);
    await as(admin)
      .delete(`/api/admin/mounts/${first.body.id}?expectedVersion=1`)
      .expect(200);
    await addMount(name).expect(201);
  });

  it('MT12: a gear write with a deleted mount is refused on mountId', async () => {
    const created = await addMount().expect(201);
    await as(admin)
      .delete(`/api/admin/mounts/${created.body.id}?expectedVersion=1`)
      .expect(200);
    const res = await as(user)
      .post('/api/gear/lenses')
      .send({
        id: randomUUID(),
        brand: 'Test',
        model: 'Test 50mm',
        nickname: null,
        mountId: created.body.id,
        focalMinMm: 50,
        focalMaxMm: 50,
        maxApertureWide: 1.8,
        maxApertureTele: null,
      })
      .expect(400);
    expect(res.body.fields).toEqual({ mountId: expect.any(String) });
  });

  it('writes and counts never touch a deleted mount', async () => {
    const repository = app.get(MountsRepository);
    const db = repository['db'];
    const created = await addMount().expect(201);
    await as(admin)
      .delete(`/api/admin/mounts/${created.body.id}?expectedVersion=1`)
      .expect(200);
    const values = { name: uniqueName('Revived'), description: null };
    await repository.update(db, created.body.id, values);
    const { rows } = await pool.query(
      'select name, version, deleted_at from mounts where id = $1',
      [created.body.id]
    );
    expect(rows[0].name).toBe(created.body.name);
    expect(rows[0].version).toBe(1);
    expect(await repository.countGear(db, created.body.id)).toBe(0);
  });
});
