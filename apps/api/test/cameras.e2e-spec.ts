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

// Needs `pnpm db:migrate`. The lens suite covers the write protocol both share
// (ID_IN_USE, ITEM_DELETED, STALE_VERSION, owner scoping); this one covers what
// only cameras have.
describe('/api/gear/cameras (e2e)', () => {
  let app: INestApplication<App>;
  let pool: Pool;
  let owner: string[];
  let stranger: string[];
  const mountIds: Record<string, string> = {};
  const emails = [randomUUID(), randomUUID()].map(
    (id) => `cameras-${id}@example.com`
  );

  const builtInLens = {
    name: 'Canon Lens 40mm f/1.7',
    focalMinMm: 40,
    focalMaxMm: 40,
    maxApertureWide: 1.7,
    maxApertureTele: null,
  };
  const fixedCamera = (values: Record<string, unknown> = {}) => ({
    id: randomUUID(),
    brand: 'Canon',
    model: 'Canonet QL17',
    nickname: null,
    format: '35mm',
    lensType: 'fixed',
    mountId: null,
    builtInLens,
    ...values,
  });
  const interchangeableCamera = (values: Record<string, unknown> = {}) => ({
    id: randomUUID(),
    brand: 'Nikon',
    model: 'S2',
    nickname: null,
    format: '35mm',
    lensType: 'interchangeable',
    mountId: mountIds['nikon s'],
    builtInLens: null,
    ...values,
  });
  const http = () => request(app.getHttpServer());
  const create = (body: object, cookie = owner) =>
    http()
      .post('/api/gear/cameras')
      .set('Origin', origin)
      .set('Cookie', cookie)
      .send(body);
  // A complete update from a saved camera's response, with some values changed.
  const update = (
    saved: Record<string, unknown>,
    values: Record<string, unknown>
  ) => {
    const {
      id,
      version,
      mountName: _,
      canDelete: __,
      builtInLens: lens,
      ...fields
    } = saved;
    return http()
      .put(`/api/gear/cameras/${id as string}`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        ...fields,
        builtInLens: lens,
        ...values,
        expectedVersion: version,
      });
  };
  const signUp = async (email: string) => {
    const res = await http()
      .post('/api/auth/sign-up/email')
      .set('Origin', origin)
      .send({ name: 'Cameras', email, password: 'cameras-password' })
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
    const { rows } = await pool.query<{
      normalized_name: string;
      mount_id: string;
    }>(
      `SELECT normalized_name, mount_id FROM mount_names
       WHERE normalized_name IN ('nikon s', 'hasselblad v', 'leica m')`
    );
    for (const row of rows) {
      mountIds[row.normalized_name] = row.mount_id;
    }
  });

  afterAll(async () => {
    await pool.query('DELETE FROM "user" WHERE email = ANY($1)', [emails]);
    await app.close();
  });

  it('creates a fixed-lens camera with its built-in lens', async () => {
    const body = fixedCamera();
    const res = await create(body).expect(201);

    expect(res.body).toEqual({
      ...body,
      mountName: null,
      builtInLens: { ...builtInLens, apertures: [], serialNumber: null },
      serialNumber: null,
      ownership: 'owned',
      favourite: false,
      purchaseDate: null,
      purchasePrice: null,
      condition: null,
      notes: null,
      shutterSpeeds: [],
      hasBulb: false,
      hasTime: false,
      version: 1,
      canDelete: true,
    });
  });

  it('creates an interchangeable camera with a mount, and with Other', async () => {
    const res = await create(interchangeableCamera()).expect(201);
    expect(res.body).toMatchObject({ mountName: 'S', builtInLens: null });

    const other = await create(interchangeableCamera({ mountId: null })).expect(
      201
    );
    expect(other.body).toMatchObject({ mountId: null, mountName: null });
  });

  it('saves and returns the shutter speeds with B and T', async () => {
    const shutterSpeeds = ['1/1', '1/2', '1/4', '1/8', '1/15', '1/30', '1/60'];
    const res = await create(
      fixedCamera({ shutterSpeeds, hasBulb: true, hasTime: false })
    ).expect(201);

    expect(res.body).toMatchObject({ shutterSpeeds, hasBulb: true });
  });

  it('refuses a mount that is not used with the format', async () => {
    const res = await create(
      interchangeableCamera({ mountId: mountIds['hasselblad v'] })
    ).expect(400);
    expect(res.body).toMatchObject({
      code: 'INVALID_INPUT',
      fields: { mountId: expect.stringContaining('35mm') },
    });

    await create(
      interchangeableCamera({
        format: '120',
        mountId: mountIds['hasselblad v'],
      })
    ).expect(201);
    await create(
      interchangeableCamera({
        format: 'perBack',
        mountId: mountIds['hasselblad v'],
      })
    ).expect(201);
  });

  it('checks the format on an edit only when the format or mount changes', async () => {
    const created = await create(
      interchangeableCamera({ mountId: mountIds['leica m'] })
    ).expect(201);
    await pool.query(`UPDATE mounts SET formats = '{120}' WHERE id = $1`, [
      mountIds['leica m'],
    ]);
    try {
      const renamed = await update(created.body, { model: 'M3' }).expect(200);
      const changed = await update(renamed.body, { format: '127' }).expect(400);
      expect(changed.body.fields).toEqual({ mountId: expect.any(String) });
    } finally {
      await pool.query(`UPDATE mounts SET formats = '{35mm}' WHERE id = $1`, [
        mountIds['leica m'],
      ]);
    }
  });

  it('clears the other lens type on save', async () => {
    const created = await create(
      fixedCamera({ builtInLens: { ...builtInLens, serialNumber: '987654' } })
    ).expect(201);

    const switched = await update(created.body, {
      lensType: 'interchangeable',
      mountId: mountIds['nikon s'],
      builtInLens: null,
    }).expect(200);
    expect(switched.body).toMatchObject({
      lensType: 'interchangeable',
      mountName: 'S',
      builtInLens: null,
      version: 2,
    });

    const back = await update(switched.body, {
      lensType: 'fixed',
      mountId: null,
      builtInLens: {
        ...builtInLens,
        apertures: [1.7, 2, 2.8],
        serialNumber: null,
      },
    }).expect(200);
    expect(back.body).toMatchObject({
      mountId: null,
      builtInLens: { apertures: [1.7, 2, 2.8], serialNumber: null },
    });
  });

  it('refuses a contradictory lens type', async () => {
    const res = await create(
      fixedCamera({ mountId: mountIds['nikon s'] })
    ).expect(400);
    expect(res.body.fields).toEqual({ mountId: expect.any(String) });
  });

  it("hides one photographer's camera from another", async () => {
    const body = fixedCamera();
    await create(body).expect(201);

    await http()
      .get(`/api/gear/cameras/${body.id}`)
      .set('Cookie', stranger)
      .expect(404);
    const list = await http().get('/api/gear/cameras').set('Cookie', stranger);
    expect(list.body).toEqual([]);
  });

  it('deletes an unused camera and refuses one used on a roll', async () => {
    const unused = fixedCamera();
    await create(unused).expect(201);
    await http()
      .delete(`/api/gear/cameras/${unused.id}?expectedVersion=1`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .expect(200);

    const used = fixedCamera();
    await create(used).expect(201);
    await pool.query(
      'UPDATE cameras SET ever_used_on_roll = true WHERE id = $1',
      [used.id]
    );
    const res = await http()
      .delete(`/api/gear/cameras/${used.id}?expectedVersion=1`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .expect(409);
    expect(res.body.code).toBe('GEAR_HAS_HISTORY');
  });
});
