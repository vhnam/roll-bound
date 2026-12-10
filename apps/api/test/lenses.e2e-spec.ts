import { randomUUID } from 'node:crypto';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Pool } from 'pg';
import request from 'supertest';
import { App } from 'supertest/types';

import { AppModule } from '@/app.module';
import { env } from '@/core/config/env';
import { PG_POOL } from '@/core/database/database.constants';

const origin = env.BETTER_AUTH_TRUSTED_ORIGINS[0]!;

// Needs `pnpm db:migrate`. Two signed-up photographers; their rows go with them.
describe('/api/gear/lenses (e2e)', () => {
  let app: INestApplication<App>;
  let pool: Pool;
  let owner: string[];
  let stranger: string[];
  let nikonF: string;
  const emails = [randomUUID(), randomUUID()].map(
    (id) => `lenses-${id}@example.com`
  );

  const lens = (values: Record<string, unknown> = {}) => ({
    id: randomUUID(),
    brand: 'Nikon',
    model: 'Nikkor 50mm f/1.8',
    nickname: null,
    mountId: nikonF,
    focalMinMm: 50,
    focalMaxMm: 50,
    maxApertureWide: 1.8,
    maxApertureTele: null,
    ...values,
  });
  const http = () => request(app.getHttpServer());
  const create = (cookie: string[], body: object) =>
    http()
      .post('/api/gear/lenses')
      .set('Origin', origin)
      .set('Cookie', cookie)
      .send(body);
  const signUp = async (email: string) => {
    const res = await http()
      .post('/api/auth/sign-up/email')
      .set('Origin', origin)
      .send({ name: 'Lenses', email, password: 'lenses-password' })
      .expect(200);
    return res.headers['set-cookie'] as unknown as string[];
  };

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication({ bodyParser: false });
    await app.init();
    pool = app.get<Pool>(PG_POOL);

    owner = await signUp(emails[0]!);
    stranger = await signUp(emails[1]!);
    const { rows } = await pool.query<{ mount_id: string }>(
      `SELECT mount_id FROM mount_names WHERE normalized_name = 'nikon f'`
    );
    nikonF = rows[0]!.mount_id;
  });

  afterAll(async () => {
    await pool.query('DELETE FROM "user" WHERE email = ANY($1)', [emails]);
    await app.close();
  });

  it('needs a session, in the API error body', async () => {
    const res = await http().get('/api/gear/lenses').expect(401);
    expect(res.body).toEqual({
      code: 'UNAUTHENTICATED',
      message: expect.any(String),
    });
  });

  it('refuses a write from an untrusted origin', async () => {
    const res = await http()
      .post('/api/gear/lenses')
      .set('Origin', 'https://evil.example')
      .set('Cookie', owner)
      .send(lens())
      .expect(403);
    expect(res.body.code).toBe('ORIGIN_DENIED');
  });

  it('creates a lens with the default inventory fields', async () => {
    const body = lens();
    const res = await create(owner, body)
      .expect(201)
      .expect('Cache-Control', 'no-store');

    expect(res.body).toEqual({
      ...body,
      mountName: 'Nikon F',
      apertures: [],
      serialNumber: null,
      ownership: 'owned',
      favourite: false,
      purchaseDate: null,
      purchasePrice: null,
      condition: null,
      notes: null,
      version: 1,
      canDelete: true,
    });
  });

  it('answers a repeated create with ID_IN_USE and writes nothing', async () => {
    const body = lens();
    await create(owner, body).expect(201);

    const res = await create(owner, { ...body, model: 'Changed' }).expect(409);
    expect(res.body.code).toBe('ID_IN_USE');
    const saved = await http()
      .get(`/api/gear/lenses/${body.id}`)
      .set('Cookie', owner)
      .expect(200);
    expect(saved.body.model).toBe('Nikkor 50mm f/1.8');
  });

  it('reports each invalid field', async () => {
    const res = await create(
      owner,
      lens({ brand: ' ', focalMinMm: 70, focalMaxMm: 35 })
    ).expect(400);
    expect(res.body).toMatchObject({
      code: 'INVALID_INPUT',
      fields: { brand: expect.any(String) },
    });
  });

  it('refuses an unknown or retired mount, and keeps a retired one on edit', async () => {
    const unknown = await create(owner, lens({ mountId: randomUUID() })).expect(
      400
    );
    expect(unknown.body.fields).toEqual({ mountId: expect.any(String) });

    const body = lens({ mountId: nikonF });
    await create(owner, body).expect(201);
    await pool.query(`UPDATE mounts SET status = 'retired' WHERE id = $1`, [
      nikonF,
    ]);
    try {
      await create(owner, lens()).expect(400);
      const { id: _, ...fields } = body;
      await http()
        .put(`/api/gear/lenses/${body.id}`)
        .set('Origin', origin)
        .set('Cookie', owner)
        .send({
          ...fields,
          model: 'Renamed',
          serialNumber: null,
          ownership: 'owned',
          favourite: false,
          purchaseDate: null,
          purchasePrice: null,
          condition: null,
          notes: null,
          apertures: [],
          expectedVersion: 1,
        })
        .expect(200);
    } finally {
      await pool.query(`UPDATE mounts SET status = 'active' WHERE id = $1`, [
        nikonF,
      ]);
    }
  });

  it("hides one photographer's lens from another", async () => {
    const body = lens();
    await create(owner, body).expect(201);

    await http()
      .get(`/api/gear/lenses/${body.id}`)
      .set('Cookie', stranger)
      .expect(404);
    const list = await http().get('/api/gear/lenses').set('Cookie', stranger);
    expect(list.body).toEqual([]);
    await http()
      .delete(`/api/gear/lenses/${body.id}?expectedVersion=1`)
      .set('Origin', origin)
      .set('Cookie', stranger)
      .expect(404);
  });

  it('updates with the expected version and refuses a stale one', async () => {
    const created = await create(owner, lens()).expect(201);
    const {
      id,
      mountName: _,
      canDelete: __,
      version: ___,
      ...fields
    } = created.body;
    const put = (expectedVersion: number, values: object) =>
      http()
        .put(`/api/gear/lenses/${id}`)
        .set('Origin', origin)
        .set('Cookie', owner)
        .send({ ...fields, ...values, expectedVersion });

    const updated = await put(1, {
      favourite: true,
      purchasePrice: { amount: '120.50', currency: 'EUR' },
    }).expect(200);
    expect(updated.body).toMatchObject({
      version: 2,
      favourite: true,
      purchasePrice: { amount: '120.50', currency: 'EUR' },
    });

    const stale = await put(1, { model: 'Other' }).expect(409);
    expect(stale.body.code).toBe('STALE_VERSION');

    // Timestamps stay out of the response, and only updated_at moves on an update.
    expect(updated.body).not.toHaveProperty('updatedAt');
    const { rows } = await pool.query<{ created_at: Date; updated_at: Date }>(
      'SELECT created_at, updated_at FROM lenses WHERE id = $1',
      [id]
    );
    expect(rows[0]!.updated_at.getTime()).toBeGreaterThan(
      rows[0]!.created_at.getTime()
    );
  });

  it('deletes with the expected version, then refuses to add it again', async () => {
    const body = lens();
    await create(owner, body).expect(201);
    const remove = (version: number) =>
      http()
        .delete(`/api/gear/lenses/${body.id}?expectedVersion=${version}`)
        .set('Origin', origin)
        .set('Cookie', owner);

    expect((await remove(2).expect(409)).body.code).toBe('STALE_VERSION');
    expect((await remove(1).expect(200)).body).toEqual({ id: body.id });
    await http()
      .get(`/api/gear/lenses/${body.id}`)
      .set('Cookie', owner)
      .expect(404);

    const retry = await create(owner, body).expect(409);
    expect(retry.body.code).toBe('ITEM_DELETED');

    // Soft delete: the row stays, hidden from the API.
    const { rows } = await pool.query<{ deleted_at: Date | null }>(
      'SELECT deleted_at FROM lenses WHERE id = $1',
      [body.id]
    );
    expect(rows[0]!.deleted_at).toBeInstanceOf(Date);
    const list = await http().get('/api/gear/lenses').set('Cookie', owner);
    expect(list.body.map((item: { id: string }) => item.id)).not.toContain(
      body.id
    );
  });

  it('refuses a deleted mount', async () => {
    // Inserted already deleted, so parallel suites never see it in the mount list.
    const { rows } = await pool.query<{ id: string }>(
      `INSERT INTO mounts (formats, position, deleted_at)
       VALUES ('{35mm}', 99, now()) RETURNING id`
    );
    try {
      const res = await create(owner, lens({ mountId: rows[0]!.id })).expect(
        400
      );
      expect(res.body.fields).toEqual({ mountId: expect.any(String) });
    } finally {
      await pool.query('DELETE FROM mounts WHERE id = $1', [rows[0]!.id]);
    }
  });

  it('refuses to delete a lens used on a roll, even with a stale version', async () => {
    const body = lens();
    await create(owner, body).expect(201);
    await pool.query(
      'UPDATE lenses SET ever_used_on_roll = true WHERE id = $1',
      [body.id]
    );

    const res = await http()
      .delete(`/api/gear/lenses/${body.id}?expectedVersion=9`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .expect(409);
    expect(res.body.code).toBe('GEAR_HAS_HISTORY');
    const saved = await http()
      .get(`/api/gear/lenses/${body.id}`)
      .set('Cookie', owner);
    expect(saved.body.canDelete).toBe(false);
  });

  it('lists lenses by brand, model and ID', async () => {
    await create(owner, lens({ brand: 'Canon', model: 'FD 50mm' })).expect(201);

    const res = await http().get('/api/gear/lenses').set('Cookie', owner);
    const titles = res.body.map(
      (item: { brand: string; model: string }) => `${item.brand} ${item.model}`
    );
    expect(titles[0]).toBe('Canon FD 50mm');
  });
});
