import { randomUUID } from 'node:crypto';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Pool } from 'pg';
import request from 'supertest';
import { App } from 'supertest/types';

import { scannerSchema } from '@roll-bound/contracts';

import { AppModule } from '#/app.module';
import { env } from '#/core/config/env';
import { PG_POOL } from '#/core/database/database.constants';

const origin = env.BETTER_AUTH_TRUSTED_ORIGINS[0]!;

describe('/api/scanners (e2e)', () => {
  let app: INestApplication<App>;
  let pool: Pool;
  let owner: string[];
  let stranger: string[];
  let administrator: string[];
  const publicScannerIds: string[] = [];
  const emails = [randomUUID(), randomUUID(), randomUUID()].map(
    (id) => `scanners-${id}@example.com`
  );

  const scanner = (values: Record<string, unknown> = {}) => ({
    id: randomUUID(),
    name: 'Valencia Film Scanner',
    ...values,
  });
  const http = () => request(app.getHttpServer());
  const write = (
    method: 'post' | 'put',
    path: string,
    cookie: string[],
    body: object
  ) =>
    http()[method](path).set('Origin', origin).set('Cookie', cookie).send(body);
  const signUp = async (email: string) => {
    const response = await http()
      .post('/api/auth/sign-up/email')
      .set('Origin', origin)
      .send({ name: 'Scanners', email, password: 'scanners-password' })
      .expect(200);
    return response.headers['set-cookie'] as unknown as string[];
  };
  const ids = (body: { id: string }[]) => body.map((item) => item.id);

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication({ bodyParser: false });
    await app.init();
    pool = app.get<Pool>(PG_POOL);
    owner = await signUp(emails[0]!);
    stranger = await signUp(emails[1]!);
    administrator = await signUp(emails[2]!);
    await pool.query('UPDATE "user" SET role = $1 WHERE email = $2', [
      'admin',
      emails[2],
    ]);
  });

  afterAll(async () => {
    await pool.query('DELETE FROM scanners WHERE id = ANY($1)', [
      publicScannerIds,
    ]);
    await pool.query('DELETE FROM "user" WHERE email = ANY($1)', [emails]);
    await app.close();
  });

  it('requires a session and a trusted origin for writes', async () => {
    await http().get('/api/scanners').expect(401);
    const response = await http()
      .post('/api/scanners')
      .set('Origin', 'https://evil.example')
      .set('Cookie', owner)
      .send(scanner())
      .expect(403);
    expect(response.body.code).toBe('ORIGIN_DENIED');
  });

  it('creates a personal scanner with defaults and refuses a repeated ID', async () => {
    const body = scanner();
    const response = await write('post', '/api/scanners', owner, body)
      .expect(201)
      .expect('Cache-Control', 'no-store');
    expect(scannerSchema.parse(response.body)).toMatchObject({
      ...body,
      scope: 'personal',
      status: 'active',
      version: 1,
    });
    const repeated = await write(
      'post',
      '/api/scanners',
      stranger,
      body
    ).expect(409);
    expect(repeated.body.code).toBe('ID_IN_USE');
  });

  it('lists active public scanners and only the caller’s personal scanners (SC5)', async () => {
    const personal = (
      await write('post', '/api/scanners', owner, scanner()).expect(201)
    ).body;
    const publicId = randomUUID();
    const archivedPublicId = randomUUID();
    publicScannerIds.push(publicId, archivedPublicId);
    await pool.query(
      `INSERT INTO scanners (id, scope, owner_id, name, status)
       VALUES ($1, 'public', null, 'Public active', 'active'),
              ($2, 'public', null, 'Public archived', 'archived')`,
      [publicId, archivedPublicId]
    );

    const list = await http()
      .get('/api/scanners')
      .set('Cookie', owner)
      .expect(200);
    expect(ids(list.body)).toEqual(
      expect.arrayContaining([personal.id, publicId])
    );
    expect(ids(list.body)).not.toContain(archivedPublicId);
    const strangerList = await http()
      .get('/api/scanners')
      .set('Cookie', stranger)
      .expect(200);
    expect(ids(strangerList.body)).not.toContain(personal.id);

    await http()
      .get(`/api/scanners/${archivedPublicId}`)
      .set('Cookie', stranger)
      .expect(200);
    const hidden = await http()
      .get(`/api/scanners/${personal.id}`)
      .set('Cookie', stranger)
      .expect(404);
    expect(hidden.body.code).toBe('NOT_FOUND');
  });

  it('updates, archives and restores with a version, and refuses stale writes', async () => {
    const created = (
      await write('post', '/api/scanners', owner, scanner()).expect(201)
    ).body;
    const { id, scope: _scope, version: _version, ...fields } = created;
    const update = (body: object) =>
      write('put', `/api/scanners/${id}`, owner, body);

    const archived = await update({
      ...fields,
      status: 'archived',
      expectedVersion: 1,
    }).expect(200);
    expect(archived.body).toMatchObject({
      status: 'archived',
      version: 2,
    });
    const list = await http()
      .get('/api/scanners')
      .set('Cookie', owner)
      .expect(200);
    expect(ids(list.body)).toContain(id);

    const stale = await update({
      ...fields,
      status: 'active',
      expectedVersion: 1,
    }).expect(409);
    expect(stale.body.code).toBe('STALE_VERSION');
    const restored = await update({
      ...fields,
      status: 'active',
      expectedVersion: 2,
    }).expect(200);
    expect(restored.body).toMatchObject({ status: 'active', version: 3 });
  });

  it('answers 404 on personal updates of public and other accounts’ scanners', async () => {
    const personal = (
      await write('post', '/api/scanners', owner, scanner()).expect(201)
    ).body;
    const publicId = randomUUID();
    publicScannerIds.push(publicId);
    await pool.query(
      `INSERT INTO scanners (id, scope, owner_id, name) VALUES ($1, 'public', null, 'Public')`,
      [publicId]
    );
    const body = { name: 'Taken over', status: 'active', expectedVersion: 1 };

    for (const [cookie, id] of [
      [stranger, personal.id],
      [owner, publicId],
      [administrator, publicId],
    ] as const) {
      const refused = await write(
        'put',
        `/api/scanners/${id}`,
        cookie,
        body
      ).expect(404);
      expect(refused.body.code).toBe('NOT_FOUND');
    }
    const { rows } = await pool.query(
      'SELECT name, version FROM scanners WHERE id = ANY($1)',
      [[personal.id, publicId]]
    );
    expect(rows.map((row) => row.version)).toEqual([1, 1]);
    expect(rows.map((row) => row.name)).not.toContain('Taken over');
  });

  it('rejects client-supplied scope and ownership on creates', async () => {
    const refused = await write(
      'post',
      '/api/scanners',
      owner,
      scanner({ scope: 'public' })
    ).expect(400);
    expect(refused.body.code).toBe('INVALID_INPUT');
  });
  it('refuses every admin scanner route to a user and changes nothing (SC2)', async () => {
    const publicId = randomUUID();
    publicScannerIds.push(publicId);
    await pool.query(
      `INSERT INTO scanners (id, scope, owner_id, name) VALUES ($1, 'public', null, 'Catalog')`,
      [publicId]
    );
    const attempt = randomUUID();
    const responses = [
      await http().get('/api/admin/scanners').set('Cookie', owner),
      await write(
        'post',
        '/api/admin/scanners',
        owner,
        scanner({ id: attempt })
      ),
      await write('put', `/api/admin/scanners/${publicId}`, owner, {
        name: 'Changed',
        status: 'archived',
        expectedVersion: 1,
      }),
    ];
    for (const response of responses) {
      expect(response.status).toBe(403);
      expect(response.body.code).toBe('FORBIDDEN');
    }
    await http().get('/api/admin/scanners').expect(401);
    const { rows } = await pool.query(
      'SELECT id, name, status, version FROM scanners WHERE id = ANY($1)',
      [[publicId, attempt]]
    );
    expect(rows).toEqual([
      { id: publicId, name: 'Catalog', status: 'active', version: 1 },
    ]);
  });

  it('creates and updates public scanners visible to every account, and never personal ones', async () => {
    const body = scanner({ name: 'Catalog scanner' });
    publicScannerIds.push(body.id);
    const created = await write(
      'post',
      '/api/admin/scanners',
      administrator,
      body
    ).expect(201);
    expect(created.body).toMatchObject({
      ...body,
      scope: 'public',
      version: 1,
    });
    expect(created.body).not.toHaveProperty('ownerId');
    const ownerList = await http()
      .get('/api/scanners')
      .set('Cookie', owner)
      .expect(200);
    expect(ids(ownerList.body)).toContain(body.id);
    expect(
      ownerList.body.find((item: { id: string }) => item.id === body.id)
    ).not.toHaveProperty('labCount');
    expect(
      ownerList.body.find((item: { id: string }) => item.id === body.id)
    ).not.toHaveProperty('scanCount');

    const {
      id: _id,
      scope: _scope,
      version: _version,
      ...fields
    } = created.body;
    const archived = await write(
      'put',
      `/api/admin/scanners/${body.id}`,
      administrator,
      { ...fields, status: 'archived', expectedVersion: 1 }
    ).expect(200);
    expect(archived.body).toMatchObject({ status: 'archived', version: 2 });
    const adminList = await http()
      .get('/api/admin/scanners')
      .set('Cookie', administrator)
      .expect(200);
    expect(ids(adminList.body)).toContain(body.id);
    expect(
      adminList.body.find((item: { id: string }) => item.id === body.id)
    ).toMatchObject({ labCount: 0, scanCount: 0 });

    const personal = (
      await write('post', '/api/scanners', administrator, scanner()).expect(201)
    ).body;
    const afterPersonal = await http()
      .get('/api/admin/scanners')
      .set('Cookie', administrator)
      .expect(200);
    expect(ids(afterPersonal.body)).not.toContain(personal.id);
    await write('put', `/api/admin/scanners/${personal.id}`, administrator, {
      name: 'Taken over',
      status: 'active',
      expectedVersion: 1,
    }).expect(404);
  });
  it('counts live references across accounts and excludes deleted records', async () => {
    const body = scanner();
    publicScannerIds.push(body.id);
    await write('post', '/api/admin/scanners', administrator, body).expect(201);
    const users = await pool.query<{ id: string }>(
      'SELECT id FROM "user" WHERE email = ANY($1) ORDER BY email',
      [emails.slice(0, 2)]
    );
    const stockId = randomUUID();
    const labIds = Array.from({ length: 4 }, () => randomUUID());
    const rollIds = Array.from({ length: 4 }, () => randomUUID());
    try {
      await pool.query(
        "INSERT INTO film_stocks (id, scope, brand, name) VALUES ($1, 'public', 'Test', 'Test')",
        [stockId]
      );
      for (let index = 0; index < 4; index++) {
        const ownerId = users.rows[index % 2]!.id;
        await pool.query(
          "INSERT INTO labs (id, scope, owner_id, name, deleted_at) VALUES ($1, 'personal', $2, 'Test', $3)",
          [labIds[index], ownerId, index === 2 ? new Date() : null]
        );
        await pool.query(
          'INSERT INTO lab_scanners (lab_id, scanner_id, deleted_at) VALUES ($1, $2, $3)',
          [labIds[index], body.id, index === 3 ? new Date() : null]
        );
        await pool.query(
          "INSERT INTO film_rolls (owner_id, id, short_id, film_stock_id, format, deleted_at) VALUES ($1, $2, $3, $4, '135', $5)",
          [
            ownerId,
            rollIds[index],
            randomUUID(),
            stockId,
            index === 2 ? new Date() : null,
          ]
        );
        await pool.query(
          "INSERT INTO film_roll_scans (owner_id, id, roll_id, method, scanner_id, deleted_at) VALUES ($1, $2, $3, 'scanner', $4, $5)",
          [
            ownerId,
            randomUUID(),
            rollIds[index],
            body.id,
            index === 3 ? new Date() : null,
          ]
        );
      }
      const response = await http()
        .get('/api/admin/scanners')
        .set('Cookie', administrator)
        .expect(200);
      expect(
        response.body.find((item: { id: string }) => item.id === body.id)
      ).toMatchObject({ labCount: 2, scanCount: 2 });
    } finally {
      await pool.query('DELETE FROM film_roll_scans WHERE roll_id = ANY($1)', [
        rollIds,
      ]);
      await pool.query('DELETE FROM film_rolls WHERE id = ANY($1)', [rollIds]);
      await pool.query('DELETE FROM lab_scanners WHERE lab_id = ANY($1)', [
        labIds,
      ]);
      await pool.query('DELETE FROM labs WHERE id = ANY($1)', [labIds]);
      await pool.query('DELETE FROM film_stocks WHERE id = $1', [stockId]);
    }
  });
});
