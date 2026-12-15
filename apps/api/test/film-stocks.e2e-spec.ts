import { randomUUID } from 'node:crypto';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Pool } from 'pg';
import request from 'supertest';
import { App } from 'supertest/types';

import { filmStockSchema, type FilmStock } from '@roll-bound/contracts';

import { AppModule } from '#/app.module';
import { env } from '#/core/config/env';
import { PG_POOL } from '#/core/database/database.constants';

const origin = env.BETTER_AUTH_TRUSTED_ORIGINS[0]!;

describe('/api/film-stocks (e2e)', () => {
  let app: INestApplication<App>;
  let pool: Pool;
  let owner: string[];
  let stranger: string[];
  let administrator: string[];
  const publicStockIds: string[] = [];
  const emails = [randomUUID(), randomUUID(), randomUUID()].map(
    (id) => `film-stocks-${id}@example.com`
  );

  const stock = (values: Record<string, unknown> = {}) => ({
    id: randomUUID(),
    brand: 'Kodak',
    name: 'Gold 200',
    ...values,
  });
  const http = () => request(app.getHttpServer());
  const post = (cookie: string[], body: object) =>
    http()
      .post('/api/film-stocks')
      .set('Origin', origin)
      .set('Cookie', cookie)
      .send(body);
  const signUp = async (email: string) => {
    const response = await http()
      .post('/api/auth/sign-up/email')
      .set('Origin', origin)
      .send({ name: 'Film stocks', email, password: 'film-stocks-password' })
      .expect(200);
    return response.headers['set-cookie'] as unknown as string[];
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
    administrator = await signUp(emails[2]!);
    await pool.query('UPDATE "user" SET role = $1 WHERE email = $2', [
      'admin',
      emails[2],
    ]);
  });

  afterAll(async () => {
    await pool.query(
      `UPDATE film_stocks SET original_stock_id = null
       WHERE id = ANY($1) OR owner_id IN (SELECT id FROM "user" WHERE email = ANY($2))`,
      [publicStockIds, emails]
    );
    await pool.query('DELETE FROM film_stocks WHERE id = ANY($1)', [
      publicStockIds,
    ]);
    await pool.query('DELETE FROM "user" WHERE email = ANY($1)', [emails]);
    await app.close();
  });

  it('requires a session and a trusted origin for writes', async () => {
    await http().get('/api/film-stocks').expect(401);
    const response = await http()
      .post('/api/film-stocks')
      .set('Origin', 'https://evil.example')
      .set('Cookie', owner)
      .send(stock())
      .expect(403);
    expect(response.body.code).toBe('ORIGIN_DENIED');
  });

  it('creates a minimal personal stock with defaults', async () => {
    const body = stock();
    const response = await post(owner, body)
      .expect(201)
      .expect('Cache-Control', 'no-store');
    expect(response.body).toMatchObject({
      ...body,
      scope: 'personal',
      status: 'active',
      version: 1,
      manufacturer: null,
      boxIso: null,
      formats: [],
      colorBalance: 'unspecified',
      productionStatus: 'unknown',
    });
  });

  it('returns active catalog stocks and only the caller’s personal stocks', async () => {
    const personal = await post(owner, stock({ name: 'Mine only' })).expect(
      201
    );
    const publicId = randomUUID();
    const archivedPublicId = randomUUID();
    publicStockIds.push(publicId, archivedPublicId);
    await pool.query(
      `INSERT INTO film_stocks (id, scope, owner_id, brand, name, status)
       VALUES ($1, 'public', null, 'Sample', 'Public active', 'active'),
              ($2, 'public', null, 'Sample', 'Public archived', 'archived')`,
      [publicId, archivedPublicId]
    );

    const list = await http()
      .get('/api/film-stocks')
      .set('Cookie', owner)
      .expect(200);
    expect(list.body.map((item: { id: string }) => item.id)).toEqual(
      expect.arrayContaining([personal.body.id, publicId])
    );
    expect(list.body.map((item: { id: string }) => item.id)).not.toContain(
      archivedPublicId
    );
    const strangerList = await http()
      .get('/api/film-stocks')
      .set('Cookie', stranger)
      .expect(200);
    expect(
      strangerList.body.map((item: { id: string }) => item.id)
    ).not.toContain(personal.body.id);
  });

  it('allows duplicate names, but refuses a repeated ID', async () => {
    const body = stock();
    await post(owner, body).expect(201);
    await post(owner, { ...body, id: randomUUID() }).expect(201);
    const repeated = await post(owner, { ...body, name: 'Other' }).expect(409);
    expect(repeated.body.code).toBe('ID_IN_USE');
  });

  it('updates with a version and keeps archived stocks in Mine', async () => {
    const created = await post(
      owner,
      stock({ boxIso: { min: 100, max: 400 } })
    ).expect(201);
    const body = {
      brand: created.body.brand,
      name: created.body.name,
      manufacturer: created.body.manufacturer,
      originalStockId: created.body.originalStockId,
      filmType: created.body.filmType,
      formatFamily: created.body.formatFamily,
      boxIso: created.body.boxIso,
      formats: created.body.formats,
      motionPictureFormats: created.body.motionPictureFormats,
      processRecommendations: created.body.processRecommendations,
      colorBalance: created.body.colorBalance,
      productionStatus: created.body.productionStatus,
      description: created.body.description,
      productWebsite: created.body.productWebsite,
    };
    const updated = await http()
      .put(`/api/film-stocks/${created.body.id}`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({ ...body, status: 'archived', expectedVersion: 1 })
      .expect(200);
    expect(updated.body).toMatchObject({ status: 'archived', version: 2 });
    expect(updated.body.boxIso).toEqual({
      min: 100,
      max: 400,
      label: '100-400',
    });
    const mine = await http()
      .get('/api/film-stocks')
      .set('Cookie', owner)
      .expect(200);
    expect(mine.body.map((item: { id: string }) => item.id)).toContain(
      created.body.id
    );
    const stale = await http()
      .put(`/api/film-stocks/${created.body.id}`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({ ...body, status: 'active', expectedVersion: 1 })
      .expect(409);
    expect(stale.body.code).toBe('STALE_VERSION');
  });

  it('hides another photographer’s stock from details and updates', async () => {
    const created = await post(owner, stock()).expect(201);
    await http()
      .get(`/api/film-stocks/${created.body.id}`)
      .set('Cookie', stranger)
      .expect(404);
    const strangerUpdate = await http()
      .put(`/api/film-stocks/${created.body.id}`)
      .set('Origin', origin)
      .set('Cookie', stranger)
      .send({
        brand: created.body.brand,
        name: created.body.name,
        manufacturer: null,
        originalStockId: null,
        filmType: null,
        boxIso: null,
        formats: [],
        processRecommendations: [],
        colorBalance: 'unspecified',
        productionStatus: 'unknown',
        description: null,
        productWebsite: null,
        status: 'active',
        expectedVersion: 1,
      })
      .expect(404);
    expect(strangerUpdate.body.code).toBe('NOT_FOUND');
  });

  it('keeps an administrator’s personal stock private', async () => {
    const created = await post(
      administrator,
      stock({ name: 'Admin personal' })
    ).expect(201);
    await http()
      .get(`/api/film-stocks/${created.body.id}`)
      .set('Cookie', stranger)
      .expect(404);
    const list = await http()
      .get('/api/film-stocks')
      .set('Cookie', stranger)
      .expect(200);
    expect(list.body.map((item: { id: string }) => item.id)).not.toContain(
      created.body.id
    );
  });

  const postCatalog = (body: object, cookie = administrator) =>
    http()
      .post('/api/admin/film-stocks')
      .set('Origin', origin)
      .set('Cookie', cookie)
      .send(body);

  it('requires an admin session on catalog list and create', async () => {
    await http().get('/api/admin/film-stocks').expect(401);
    await http()
      .post('/api/admin/film-stocks')
      .set('Origin', origin)
      .send(stock())
      .expect(401);
    const list = await http()
      .get('/api/admin/film-stocks')
      .set('Cookie', owner)
      .expect(403);
    expect(list.body.code).toBe('FORBIDDEN');
    const body = stock();
    const create = await postCatalog(body, owner).expect(403);
    expect(create.body.code).toBe('FORBIDDEN');
    const persisted = await pool.query(
      'SELECT id FROM film_stocks WHERE id = $1',
      [body.id]
    );
    expect(persisted.rowCount).toBe(0);
    await http()
      .post('/api/admin/film-stocks')
      .set('Origin', 'https://evil.example')
      .set('Cookie', administrator)
      .send(stock())
      .expect(403);
  });

  it('creates public stocks visible to both accounts without exposing ownership', async () => {
    const body = stock({ name: 'Shared catalog' });
    publicStockIds.push(body.id);
    const created = await postCatalog(body)
      .expect(201)
      .expect('Cache-Control', 'no-store');
    expect(created.body).toMatchObject({
      ...body,
      scope: 'public',
      status: 'active',
      version: 1,
    });
    const persisted = await pool.query(
      'SELECT owner_id FROM film_stocks WHERE id = $1',
      [body.id]
    );
    expect(persisted.rows[0].owner_id).toBeNull();
    for (const cookie of [owner, stranger]) {
      const list = await http()
        .get('/api/film-stocks')
        .set('Cookie', cookie)
        .expect(200);
      expect(list.body).toContainEqual(created.body);
      const detail = await http()
        .get(`/api/film-stocks/${body.id}`)
        .set('Cookie', cookie)
        .expect(200);
      expect(detail.body).toEqual(created.body);
      expect(detail.body).not.toHaveProperty('ownerId');
      expect(detail.body).not.toHaveProperty('rollCount');
    }
    const duplicate = await postCatalog(body).expect(409);
    expect(duplicate.body.code).toBe('ID_IN_USE');
  });

  it('lists every public status while excluding every personal stock from admin reads', async () => {
    const body = stock({ name: 'Archived catalog' });
    publicStockIds.push(body.id);
    await postCatalog(body).expect(201);
    await pool.query(
      "UPDATE film_stocks SET status = 'archived' WHERE id = $1",
      [body.id]
    );
    const personal = await post(
      administrator,
      stock({ name: 'Admin private' })
    ).expect(201);
    const list = await http()
      .get('/api/admin/film-stocks')
      .set('Cookie', administrator)
      .expect(200)
      .expect('Cache-Control', 'no-store');
    expect(list.body).toContainEqual(
      expect.objectContaining({ id: body.id, status: 'archived' })
    );
    expect(
      list.body.every((item: { scope: string }) => item.scope === 'public')
    ).toBe(true);
    expect(list.body.map((item: { id: string }) => item.id)).not.toContain(
      personal.body.id
    );
    const userList = await http()
      .get('/api/film-stocks')
      .set('Cookie', owner)
      .expect(200);
    expect(userList.body.map((item: { id: string }) => item.id)).not.toContain(
      body.id
    );
  });

  it('counts live rolls of every account on admin catalog stocks only', async () => {
    const body = stock({ name: 'Counted catalog' });
    publicStockIds.push(body.id);
    await postCatalog(body).expect(201);
    const userIds = (
      await pool.query<{ id: string }>(
        'SELECT id FROM "user" WHERE email = ANY($1) ORDER BY email',
        [[emails[0], emails[1]]]
      )
    ).rows.map((row) => row.id);
    const addRoll = (ownerId: string, deleted: boolean) =>
      pool.query(
        `INSERT INTO film_rolls (owner_id, id, short_id, film_stock_id, format, deleted_at)
         VALUES ($1, $2, $3, $4, '135', ${deleted ? 'now()' : 'null'})`,
        [ownerId, randomUUID(), randomUUID().slice(0, 8), body.id]
      );
    const rollCount = async (id: string) =>
      (
        await http()
          .get('/api/admin/film-stocks')
          .set('Cookie', administrator)
          .expect(200)
      ).body.find((item: { id: string }) => item.id === id).rollCount;

    expect(await rollCount(body.id)).toBe(0);
    await addRoll(userIds[0]!, false);
    await addRoll(userIds[0]!, false);
    await addRoll(userIds[1]!, false);
    await addRoll(userIds[1]!, true);
    expect(await rollCount(body.id)).toBe(3);

    const detail = await http()
      .get(`/api/admin/film-stocks/${body.id}`)
      .set('Cookie', administrator)
      .expect(200);
    expect(detail.body).not.toHaveProperty('rollCount');
    for (const cookie of [owner, stranger]) {
      const list = await http()
        .get('/api/film-stocks')
        .set('Cookie', cookie)
        .expect(200);
      expect(JSON.stringify(list.body)).not.toMatch(/rollCount|ownerId/);
      await http()
        .get('/api/admin/film-stocks')
        .set('Cookie', cookie)
        .expect(403);
    }
    await pool.query('DELETE FROM film_rolls WHERE film_stock_id = $1', [
      body.id,
    ]);
  });

  it('allows only public originals on public stocks, including archived originals', async () => {
    const personal = await post(administrator, stock()).expect(201);
    const otherPersonal = await post(owner, stock()).expect(201);
    for (const originalStockId of [
      personal.body.id,
      otherPersonal.body.id,
      randomUUID(),
    ]) {
      const body = stock({ originalStockId });
      const refused = await postCatalog(body).expect(404);
      expect(refused.body.code).toBe('NOT_FOUND');
      const persisted = await pool.query(
        'SELECT id FROM film_stocks WHERE id = $1',
        [body.id]
      );
      expect(persisted.rowCount).toBe(0);
    }
    const original = stock({ name: 'Public original' });
    publicStockIds.push(original.id);
    await postCatalog(original).expect(201);
    await pool.query(
      "UPDATE film_stocks SET status = 'archived' WHERE id = $1",
      [original.id]
    );
    const derived = stock({ originalStockId: original.id });
    publicStockIds.push(derived.id);
    const created = await postCatalog(derived).expect(201);
    expect(created.body.originalStock).toEqual({
      id: original.id,
      brand: original.brand,
      name: original.name,
    });
    const list = await http()
      .get('/api/admin/film-stocks')
      .set('Cookie', administrator)
      .expect(200);
    expect(list.body).toContainEqual({ ...created.body, rollCount: 0 });
    await post(owner, stock({ originalStockId: original.id })).expect(201);
  });

  it('rejects client-supplied public scope and ownership on photographer creates', async () => {
    await post(owner, stock({ scope: 'public', ownerId: null })).expect(400);
    await postCatalog(stock({ scope: 'personal', ownerId: 'forged' })).expect(
      400
    );
  });

  function updateBody(stock: FilmStock) {
    const {
      id: _id,
      scope: _scope,
      version,
      originalStock: _original,
      ...fields
    } = stock;
    return { ...fields, expectedVersion: version };
  }

  const putCatalog = (id: string, body: object, cookie = administrator) =>
    http()
      .put(`/api/admin/film-stocks/${id}`)
      .set('Cookie', cookie)
      .set('Origin', origin)
      .send(body);

  it('guards admin detail and update routes and keeps writes in their scope', async () => {
    const input = stock({ name: 'Scope boundaries' });
    publicStockIds.push(input.id);
    const created = filmStockSchema.parse(
      (await postCatalog(input).expect(201)).body
    );
    const body = updateBody(created);
    await http().get(`/api/admin/film-stocks/${input.id}`).expect(401);
    await http()
      .put(`/api/admin/film-stocks/${input.id}`)
      .set('Origin', origin)
      .send(body)
      .expect(401);
    const refusedRead = await http()
      .get(`/api/admin/film-stocks/${input.id}`)
      .set('Cookie', owner)
      .expect(403);
    expect(refusedRead.body.code).toBe('FORBIDDEN');
    const refusedWrite = await putCatalog(input.id, body, owner).expect(403);
    expect(refusedWrite.body.code).toBe('FORBIDDEN');
    await http()
      .put(`/api/film-stocks/${input.id}`)
      .set('Cookie', administrator)
      .set('Origin', origin)
      .send({ ...body, originalStockId: input.id })
      .expect(404);
    const personal = filmStockSchema.parse(
      (await post(administrator, stock()).expect(201)).body
    );
    await http()
      .get(`/api/admin/film-stocks/${personal.id}`)
      .set('Cookie', administrator)
      .expect(404);
    await putCatalog(personal.id, {
      ...updateBody(personal),
      originalStockId: personal.id,
    }).expect(404);
    await putCatalog(input.id, {
      ...body,
      originalStockId: personal.id,
    }).expect(404);
    const unchanged = await http()
      .get(`/api/admin/film-stocks/${input.id}`)
      .set('Cookie', administrator)
      .expect(200)
      .expect('Cache-Control', 'no-store');
    expect(unchanged.body).toEqual(created);
    await http()
      .put(`/api/film-stocks/${input.id}`)
      .set('Cookie', owner)
      .set('Origin', origin)
      .send(body)
      .expect(404);
  });

  it('serializes competing public edits and rejects stale writes', async () => {
    const input = stock({ name: 'Concurrent catalog' });
    publicStockIds.push(input.id);
    const created = filmStockSchema.parse(
      (await postCatalog(input).expect(201)).body
    );
    const responses = await Promise.all([
      putCatalog(input.id, { ...updateBody(created), name: 'First edit' }),
      putCatalog(input.id, { ...updateBody(created), name: 'Second edit' }),
    ]);
    expect(
      responses
        .map((response) => response.status)
        .sort((left, right) => left - right)
    ).toEqual([200, 409]);
    expect(
      responses.find((response) => response.status === 409)!.body.code
    ).toBe('STALE_VERSION');
    const saved = responses.find((response) => response.status === 200)!.body;
    expect(saved.version).toBe(2);
    const latest = await http()
      .get(`/api/admin/film-stocks/${input.id}`)
      .set('Cookie', administrator)
      .expect(200);
    expect(latest.body).toEqual(saved);
  });

  it('archives and restores public stocks without losing details or deleting them', async () => {
    const input = stock({
      name: 'Archive catalog',
      productionStatus: 'discontinued',
    });
    publicStockIds.push(input.id);
    const created = filmStockSchema.parse(
      (await postCatalog(input).expect(201)).body
    );
    for (const cookie of [owner, stranger]) {
      const list = await http()
        .get('/api/film-stocks')
        .set('Cookie', cookie)
        .expect(200);
      expect(list.body).toContainEqual(created);
    }
    const archived = filmStockSchema.parse(
      (
        await putCatalog(input.id, {
          ...updateBody(created),
          status: 'archived',
        }).expect(200)
      ).body
    );
    expect(archived).toMatchObject({
      status: 'archived',
      version: 2,
      productionStatus: 'discontinued',
    });
    for (const cookie of [owner, stranger]) {
      const list = await http()
        .get('/api/film-stocks')
        .set('Cookie', cookie)
        .expect(200);
      expect(list.body.map((item: { id: string }) => item.id)).not.toContain(
        input.id
      );
      const detail = await http()
        .get(`/api/film-stocks/${input.id}`)
        .set('Cookie', cookie)
        .expect(200);
      expect(detail.body).toEqual(archived);
    }
    const restored = filmStockSchema.parse(
      (
        await putCatalog(input.id, {
          ...updateBody(archived),
          status: 'active',
        }).expect(200)
      ).body
    );
    expect(restored.version).toBe(3);
    const list = await http()
      .get('/api/film-stocks')
      .set('Cookie', stranger)
      .expect(200);
    expect(list.body).toContainEqual(restored);
    const rows = await pool.query(
      'SELECT deleted_at FROM film_stocks WHERE id = $1',
      [input.id]
    );
    expect(rows.rows).toEqual([{ deleted_at: null }]);
  });

  it('rejects cycles formed by concurrent public original-stock edits', async () => {
    const first = stock({ name: 'Original A' });
    const second = stock({ name: 'Original B' });
    publicStockIds.push(first.id, second.id);
    const firstStock = filmStockSchema.parse(
      (await postCatalog(first).expect(201)).body
    );
    const secondStock = filmStockSchema.parse(
      (await postCatalog(second).expect(201)).body
    );
    const responses = await Promise.all([
      putCatalog(first.id, {
        ...updateBody(firstStock),
        originalStockId: second.id,
      }),
      putCatalog(second.id, {
        ...updateBody(secondStock),
        originalStockId: first.id,
      }),
    ]);
    expect(
      responses
        .map((response) => response.status)
        .sort((left, right) => left - right)
    ).toEqual([200, 400]);
    expect(
      responses.find((response) => response.status === 400)!.body.code
    ).toBe('INVALID_INPUT');
  });
});
