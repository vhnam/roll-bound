import { randomUUID } from 'node:crypto';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Pool } from 'pg';
import request from 'supertest';
import { App } from 'supertest/types';

import {
  adminLabSchema,
  labDetailSchema,
  labListItemSchema,
  labPreferenceSchema,
  labSchema,
} from '@roll-bound/contracts';

import { AppModule } from '#/app.module';
import { env } from '#/core/config/env';
import { PG_POOL } from '#/core/database/database.constants';

const origin = env.BETTER_AUTH_TRUSTED_ORIGINS[0]!;

describe('/api/labs (e2e)', () => {
  let app: INestApplication<App>;
  let pool: Pool;
  let owner: string[];
  let stranger: string[];
  let administrator: string[];
  const publicLabIds: string[] = [];
  const emails = [randomUUID(), randomUUID(), randomUUID()].map(
    (id) => `labs-${id}@example.com`
  );

  const lab = (values: Record<string, unknown> = {}) => ({
    id: randomUUID(),
    name: 'Valencia Film Lab',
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
      .send({ name: 'Labs', email, password: 'labs-password' })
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
    await pool.query('DELETE FROM labs WHERE id = ANY($1)', [publicLabIds]);
    await pool.query('DELETE FROM "user" WHERE email = ANY($1)', [emails]);
    await app.close();
  });

  it('counts the rolls of every account that name a public lab, once each', async () => {
    const labId = randomUUID();
    publicLabIds.push(labId);
    await write('post', '/api/admin/labs', administrator, {
      id: labId,
      name: 'Counted lab',
    }).expect(201);
    const stockId = randomUUID();
    const rollIds = Array.from({ length: 5 }, () => randomUUID());
    const users = await pool.query(
      'SELECT id FROM "user" WHERE email = ANY($1)',
      [emails.slice(0, 2)]
    );
    await pool.query(
      "INSERT INTO film_stocks (id, scope, brand, name) VALUES ($1, 'public', 'Test', 'Counted')",
      [stockId]
    );
    // Developed here, scanned here, both, deleted roll, deleted scan.
    const cases = [
      { developed: true },
      { scanned: true },
      { developed: true, scanned: true },
      { developed: true, deleted: true },
      { scanned: true, scanDeleted: true },
    ];
    try {
      for (const [index, item] of cases.entries()) {
        const ownerId = users.rows[index % 2]!.id;
        await pool.query(
          "INSERT INTO film_rolls (owner_id, id, short_id, film_stock_id, format, development_lab_id, deleted_at) VALUES ($1, $2, $3, $4, '135', $5, $6)",
          [
            ownerId,
            rollIds[index],
            randomUUID(),
            stockId,
            item.developed ? labId : null,
            item.deleted ? new Date() : null,
          ]
        );
        if (item.scanned)
          await pool.query(
            "INSERT INTO film_roll_scans (owner_id, id, roll_id, method, lab_id, deleted_at) VALUES ($1, $2, $3, 'unknown', $4, $5)",
            [
              ownerId,
              randomUUID(),
              rollIds[index],
              labId,
              item.scanDeleted ? new Date() : null,
            ]
          );
      }
      const list = await http()
        .get('/api/admin/labs')
        .set('Cookie', administrator)
        .expect(200);
      const counted = list.body.find(
        (item: { id: string }) => item.id === labId
      );
      expect(adminLabSchema.parse(counted).rollCount).toBe(3);
      const mine = await http()
        .get(`/api/labs/${labId}`)
        .set('Cookie', owner)
        .expect(200);
      expect(mine.body).not.toHaveProperty('rollCount');
    } finally {
      await pool.query('DELETE FROM film_roll_scans WHERE roll_id = ANY($1)', [
        rollIds,
      ]);
      await pool.query('DELETE FROM film_rolls WHERE id = ANY($1)', [rollIds]);
      await pool.query('DELETE FROM film_stocks WHERE id = $1', [stockId]);
    }
  });

  it('enforces scanner scope and preserves archived selections', async () => {
    const scannerId = randomUUID();
    const otherId = randomUUID();
    await write('post', '/api/scanners', owner, {
      id: scannerId,
      name: 'Scanner',
    }).expect(201);
    await write('post', '/api/scanners', stranger, {
      id: otherId,
      name: 'Other',
    }).expect(201);
    const denied = await write(
      'post',
      '/api/labs',
      owner,
      lab({ scannerIds: [otherId] })
    ).expect(400);
    expect(denied.body.code).toBe('INVALID_INPUT');
    const created = (
      await write(
        'post',
        '/api/labs',
        owner,
        lab({ scannerIds: [scannerId], defaultScannerId: scannerId })
      ).expect(201)
    ).body;
    expect(created.scannerIds).toEqual([scannerId]);
    expect(created.defaultScannerId).toBe(scannerId);
    await write('put', `/api/scanners/${scannerId}`, owner, {
      name: 'Scanner',
      status: 'archived',
      expectedVersion: 1,
    }).expect(200);
    const saved = (
      await write('put', `/api/labs/${created.id}`, owner, {
        name: 'Valencia Film Lab',
        scannerIds: [scannerId],
        defaultScannerId: scannerId,
        status: 'active',
        expectedVersion: 1,
      }).expect(200)
    ).body;
    expect(saved.scanners).toEqual([
      { id: scannerId, name: 'Scanner', status: 'archived' },
    ]);
    const refusal = await write(
      'post',
      '/api/labs',
      owner,
      lab({ scannerIds: [scannerId] })
    ).expect(400);
    expect(refusal.body.code).toBe('INVALID_INPUT');
  });

  it('requires a session and a trusted origin for writes', async () => {
    await http().get('/api/labs').expect(401);
    const response = await http()
      .post('/api/labs')
      .set('Origin', 'https://evil.example')
      .set('Cookie', owner)
      .send(lab())
      .expect(403);
    expect(response.body.code).toBe('ORIGIN_DENIED');
  });

  it('creates a personal lab with defaults and refuses a repeated ID', async () => {
    const body = lab();
    const response = await write('post', '/api/labs', owner, body)
      .expect(201)
      .expect('Cache-Control', 'no-store');
    expect(labSchema.parse(response.body)).toMatchObject({
      ...body,
      scope: 'personal',
      status: 'active',
      version: 1,
      filmFormats: null,
      developmentProcesses: null,
      pushPull: 'unknown',
      scanning: 'unknown',
      operatingStatus: 'unknown',
      socialLinks: [],
    });
    const repeated = await write('post', '/api/labs', stranger, body).expect(
      409
    );
    expect(repeated.body.code).toBe('ID_IN_USE');
  });

  it('lists active public labs and only the caller’s personal labs (LB5)', async () => {
    const personal = (
      await write('post', '/api/labs', owner, lab()).expect(201)
    ).body;
    const publicId = randomUUID();
    const archivedPublicId = randomUUID();
    publicLabIds.push(publicId, archivedPublicId);
    await pool.query(
      `INSERT INTO labs (id, scope, owner_id, name, status)
       VALUES ($1, 'public', null, 'Public active', 'active'),
              ($2, 'public', null, 'Public archived', 'archived')`,
      [publicId, archivedPublicId]
    );

    const list = await http().get('/api/labs').set('Cookie', owner).expect(200);
    expect(ids(list.body)).toEqual(
      expect.arrayContaining([personal.id, publicId])
    );
    expect(ids(list.body)).not.toContain(archivedPublicId);
    const strangerList = await http()
      .get('/api/labs')
      .set('Cookie', stranger)
      .expect(200);
    expect(ids(strangerList.body)).not.toContain(personal.id);

    await http()
      .get(`/api/labs/${archivedPublicId}`)
      .set('Cookie', stranger)
      .expect(200);
    const hidden = await http()
      .get(`/api/labs/${personal.id}`)
      .set('Cookie', stranger)
      .expect(404);
    expect(hidden.body.code).toBe('NOT_FOUND');
  });

  it('updates, archives and restores with a version, and refuses stale writes', async () => {
    const created = (await write('post', '/api/labs', owner, lab()).expect(201))
      .body;
    const {
      id,
      scope: _scope,
      version: _version,
      scanners: _scanners,
      ...fields
    } = created;
    const update = (body: object) =>
      write('put', `/api/labs/${id}`, owner, body);

    const archived = await update({
      ...fields,
      city: 'Valencia',
      status: 'archived',
      expectedVersion: 1,
    }).expect(200);
    expect(archived.body).toMatchObject({
      city: 'Valencia',
      status: 'archived',
      version: 2,
    });
    const list = await http().get('/api/labs').set('Cookie', owner).expect(200);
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

  it('answers 404 on personal updates of public and other accounts’ labs', async () => {
    const personal = (
      await write('post', '/api/labs', owner, lab()).expect(201)
    ).body;
    const publicId = randomUUID();
    publicLabIds.push(publicId);
    await pool.query(
      `INSERT INTO labs (id, scope, owner_id, name) VALUES ($1, 'public', null, 'Public')`,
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
        `/api/labs/${id}`,
        cookie,
        body
      ).expect(404);
      expect(refused.body.code).toBe('NOT_FOUND');
    }
    const { rows } = await pool.query(
      'SELECT name, version FROM labs WHERE id = ANY($1)',
      [[personal.id, publicId]]
    );
    expect(rows.map((row) => row.version)).toEqual([1, 1]);
    expect(rows.map((row) => row.name)).not.toContain('Taken over');
  });

  it('rejects client-supplied scope and ownership on creates', async () => {
    const refused = await write(
      'post',
      '/api/labs',
      owner,
      lab({ scope: 'public' })
    ).expect(400);
    expect(refused.body.code).toBe('INVALID_INPUT');
  });
  it('refuses every admin lab route to a user and changes nothing (LB2)', async () => {
    const publicId = randomUUID();
    publicLabIds.push(publicId);
    await pool.query(
      `INSERT INTO labs (id, scope, owner_id, name) VALUES ($1, 'public', null, 'Catalog')`,
      [publicId]
    );
    const attempt = randomUUID();
    const responses = [
      await http().get('/api/admin/labs').set('Cookie', owner),
      await http().get(`/api/admin/labs/${publicId}`).set('Cookie', owner),
      await write('post', '/api/admin/labs', owner, lab({ id: attempt })),
      await write('put', `/api/admin/labs/${publicId}`, owner, {
        name: 'Changed',
        status: 'archived',
        expectedVersion: 1,
      }),
    ];
    for (const response of responses) {
      expect(response.status).toBe(403);
      expect(response.body.code).toBe('FORBIDDEN');
    }
    await http().get('/api/admin/labs').expect(401);
    const { rows } = await pool.query(
      'SELECT id, name, status, version FROM labs WHERE id = ANY($1)',
      [[publicId, attempt]]
    );
    expect(rows).toEqual([
      { id: publicId, name: 'Catalog', status: 'active', version: 1 },
    ]);
  });

  it('creates and updates public labs visible to every account, and never personal ones', async () => {
    const body = lab({ name: 'Catalog lab', city: 'Valencia' });
    publicLabIds.push(body.id);
    const created = await write(
      'post',
      '/api/admin/labs',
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
      .get('/api/labs')
      .set('Cookie', owner)
      .expect(200);
    expect(ids(ownerList.body)).toContain(body.id);

    const {
      id: _id,
      scope: _scope,
      version: _version,
      scanners: _scanners,
      ...fields
    } = created.body;
    const archived = await write(
      'put',
      `/api/admin/labs/${body.id}`,
      administrator,
      { ...fields, status: 'archived', expectedVersion: 1 }
    ).expect(200);
    expect(archived.body).toMatchObject({ status: 'archived', version: 2 });
    const adminList = await http()
      .get('/api/admin/labs')
      .set('Cookie', administrator)
      .expect(200);
    expect(ids(adminList.body)).toContain(body.id);

    const personal = (
      await write('post', '/api/labs', administrator, lab()).expect(201)
    ).body;
    const afterPersonal = await http()
      .get('/api/admin/labs')
      .set('Cookie', administrator)
      .expect(200);
    expect(ids(afterPersonal.body)).not.toContain(personal.id);
    await http()
      .get(`/api/admin/labs/${personal.id}`)
      .set('Cookie', administrator)
      .expect(404);
    await write('put', `/api/admin/labs/${personal.id}`, administrator, {
      name: 'Taken over',
      status: 'active',
      expectedVersion: 1,
    }).expect(404);
  });

  describe('favorites and private notes', () => {
    const insertPublic = async (name = 'Starred') => {
      const id = randomUUID();
      publicLabIds.push(id);
      await pool.query(
        `INSERT INTO labs (id, scope, owner_id, name) VALUES ($1, 'public', null, $2)`,
        [id, name]
      );
      return id;
    };
    const savePreference = (id: string, cookie: string[], body: object) =>
      write('put', `/api/labs/${id}/preference`, cookie, body);

    it('keeps the star and notes to the photographer, and never changes the lab (LB6)', async () => {
      const id = await insertPublic();
      const starred = await savePreference(id, owner, {
        favorite: true,
      }).expect(200);
      expect(labPreferenceSchema.parse(starred.body)).toEqual({
        favorite: true,
        notes: null,
        version: 1,
      });
      const noted = await savePreference(id, owner, {
        notes: 'Ask for **Marta**.',
        expectedVersion: 1,
      }).expect(200);
      expect(noted.body).toEqual({
        favorite: true,
        notes: 'Ask for **Marta**.',
        version: 2,
      });

      const detail = await http()
        .get(`/api/labs/${id}`)
        .set('Cookie', owner)
        .expect(200);
      expect(labDetailSchema.parse(detail.body)).toMatchObject({
        favorite: true,
        notes: 'Ask for **Marta**.',
        preferenceVersion: 2,
        version: 1,
        name: 'Starred',
      });
      const list = await http()
        .get('/api/labs')
        .set('Cookie', owner)
        .expect(200);
      const listed = list.body.find((item: { id: string }) => item.id === id);
      expect(labListItemSchema.parse(listed)).toMatchObject({
        favorite: true,
        preferenceVersion: 2,
      });
      expect(listed).not.toHaveProperty('notes');

      for (const cookie of [stranger, administrator]) {
        const other = await http()
          .get(`/api/labs/${id}`)
          .set('Cookie', cookie)
          .expect(200);
        expect(other.body).toMatchObject({
          favorite: false,
          notes: null,
          preferenceVersion: null,
        });
        const otherList = await http()
          .get('/api/labs')
          .set('Cookie', cookie)
          .expect(200);
        expect(
          otherList.body.find((item: { id: string }) => item.id === id)
        ).toMatchObject({ favorite: false, preferenceVersion: null });
      }
      const admin = await http()
        .get(`/api/admin/labs/${id}`)
        .set('Cookie', administrator)
        .expect(200);
      const adminList = await http()
        .get('/api/admin/labs')
        .set('Cookie', administrator)
        .expect(200);
      for (const item of [
        admin.body,
        adminList.body.find((entry: { id: string }) => entry.id === id),
      ]) {
        expect(item).toMatchObject({ id, name: 'Starred' });
        for (const key of ['favorite', 'notes', 'preferenceVersion']) {
          expect(item).not.toHaveProperty(key);
        }
      }
    });

    it('checks the version and saves a first record only once', async () => {
      const id = await insertPublic();
      await savePreference(id, owner, { favorite: true }).expect(200);
      for (const body of [
        { favorite: false },
        { favorite: false, expectedVersion: 2 },
      ]) {
        const stale = await savePreference(id, owner, body).expect(409);
        expect(stale.body.code).toBe('STALE_VERSION');
      }
      const unsaved = await insertPublic();
      const invented = await savePreference(unsaved, owner, {
        favorite: true,
        expectedVersion: 1,
      }).expect(409);
      expect(invented.body.code).toBe('STALE_VERSION');
      const refused = await savePreference(id, owner, {
        notes: 'x'.repeat(2001),
        expectedVersion: 1,
      }).expect(400);
      expect(refused.body.code).toBe('INVALID_INPUT');
    });

    it('answers 404 for a lab the caller cannot see, and keeps notes through archive', async () => {
      const personal = (
        await write('post', '/api/labs', owner, lab()).expect(201)
      ).body;
      const hidden = await savePreference(personal.id, stranger, {
        favorite: true,
      }).expect(404);
      expect(hidden.body.code).toBe('NOT_FOUND');
      await savePreference(randomUUID(), owner, { favorite: true }).expect(404);

      await savePreference(personal.id, owner, {
        favorite: true,
        notes: 'Kept',
      }).expect(200);
      const {
        id,
        scope: _scope,
        version: _version,
        scanners: _scanners,
        ...fields
      } = personal;
      await write('put', `/api/labs/${id}`, owner, {
        ...fields,
        status: 'archived',
        expectedVersion: 1,
      }).expect(200);
      const archived = await http()
        .get(`/api/labs/${id}`)
        .set('Cookie', owner)
        .expect(200);
      expect(archived.body).toMatchObject({ favorite: true, notes: 'Kept' });
      await write('put', `/api/labs/${id}`, owner, {
        ...fields,
        status: 'active',
        expectedVersion: 2,
      }).expect(200);
      const restored = await http()
        .get(`/api/labs/${id}`)
        .set('Cookie', owner)
        .expect(200);
      expect(restored.body).toMatchObject({
        status: 'active',
        favorite: true,
        notes: 'Kept',
      });
    });
  });
});
