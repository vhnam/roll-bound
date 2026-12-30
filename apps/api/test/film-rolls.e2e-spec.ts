import { randomUUID } from 'node:crypto';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Pool } from 'pg';
import request from 'supertest';
import { App } from 'supertest/types';

import { AppModule } from '#/app.module';
import { env } from '#/core/config/env';
import { PG_POOL } from '#/core/database/database.constants';

const origin = env.BETTER_AUTH_TRUSTED_ORIGINS[0]!;
const updateFields = (filmStockId: string) => ({
  filmStockId,
  format: '135',
  exposureCapacity: null,
  notes: null,
  receivedDate: null,
  source: null,
  purchasePrice: null,
  expiryYear: null,
  expiryMonth: null,
  shootingIso: null,
  process: null,
  status: 'inStock',
  developmentLabId: null,
  selfDeveloped: false,
  submissionDate: null,
  pushPull: 0,
  negativeCode: null,
  processingNotes: null,
  developedDate: null,
  processingCost: null,
});

describe('/api/film-rolls', () => {
  let app: INestApplication<App>;
  let pool: Pool;
  let owner: string[];
  let stranger: string[];
  const email = `film-rolls-${randomUUID()}@example.com`;
  const strangerEmail = `film-rolls-${randomUUID()}@example.com`;
  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication({ bodyParser: false });
    await app.init();
    pool = app.get<Pool>(PG_POOL);
    const response = await request(app.getHttpServer())
      .post('/api/auth/sign-up/email')
      .set('Origin', origin)
      .send({ name: 'Film rolls', email, password: 'film-rolls-password' })
      .expect(200);
    owner = response.headers['set-cookie'] as unknown as string[];
    const another = await request(app.getHttpServer())
      .post('/api/auth/sign-up/email')
      .set('Origin', origin)
      .send({
        name: 'Stranger',
        email: strangerEmail,
        password: 'film-rolls-password',
      })
      .expect(200);
    stranger = another.headers['set-cookie'] as unknown as string[];
  });
  afterAll(async () => {
    await pool.query('DELETE FROM "user" WHERE email = ANY($1)', [
      [email, strangerEmail],
    ]);
    await app.close();
  });
  it('rejects a batch containing an already used ID without saving any other roll', async () => {
    const http = request(app.getHttpServer());
    const stock = await http
      .post('/api/film-stocks')
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        id: randomUUID(),
        brand: 'Ilford',
        name: 'HP5',
        filmType: 'blackAndWhiteNegative',
        formats: ['135'],
      })
      .expect(201);
    const first = randomUUID();
    const second = randomUUID();
    await http
      .post('/api/film-rolls')
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({ ids: [first], filmStockId: stock.body.id, format: '135' })
      .expect(201);
    await http
      .get(`/api/film-rolls/${first}`)
      .set('Cookie', owner)
      .expect(200)
      .expect((response) => {
        expect(response.body.stock.filmType).toBe('blackAndWhiteNegative');
        expect(Date.parse(response.body.createdAt)).not.toBeNaN();
      });
    await http
      .post('/api/film-rolls')
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({ ids: [second, first], filmStockId: stock.body.id, format: '135' })
      .expect(409);
    await http
      .get(`/api/film-rolls/${second}`)
      .set('Cookie', owner)
      .expect(404);
  });
  it('refuses inaccessible stock, unsupported format and stale updates', async () => {
    const http = request(app.getHttpServer());
    const stock = await http
      .post('/api/film-stocks')
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        id: randomUUID(),
        brand: 'Kodak',
        name: 'Gold',
        formats: ['135'],
      })
      .expect(201);
    await http
      .post('/api/film-rolls')
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({ ids: [randomUUID()], filmStockId: randomUUID(), format: '135' })
      .expect(400);
    await http
      .post('/api/film-rolls')
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({ ids: [randomUUID()], filmStockId: stock.body.id, format: '120' })
      .expect(400);
    const created = await http
      .post('/api/film-rolls')
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({ ids: [randomUUID()], filmStockId: stock.body.id, format: '135' })
      .expect(201);
    const roll = created.body[0];
    await http
      .put(`/api/film-rolls/${roll.id}`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({ ...updateFields(stock.body.id), expectedVersion: 2 })
      .expect(409);
    await http
      .get(`/api/film-rolls/${roll.id}`)
      .set('Cookie', owner)
      .expect(200)
      .expect((response) => expect(response.body.version).toBe(1));
  });
  describe('stock eligibility', () => {
    const http = () => request(app.getHttpServer());
    const createStock = async (
      cookie: string[],
      name: string,
      values: Record<string, unknown> = {}
    ) =>
      (
        await http()
          .post('/api/film-stocks')
          .set('Origin', origin)
          .set('Cookie', cookie)
          .send({
            id: randomUUID(),
            brand: 'Kodak',
            name,
            formats: ['135'],
            ...values,
          })
          .expect(201)
      ).body;
    const archive = (stock: { id: string }) =>
      pool.query("UPDATE film_stocks SET status = 'archived' WHERE id = $1", [
        stock.id,
      ]);
    const create = (filmStockId: string, values: object = {}) =>
      http()
        .post('/api/film-rolls')
        .set('Origin', origin)
        .set('Cookie', owner)
        .send({ ids: [randomUUID()], filmStockId, format: '135', ...values });
    const update = (
      roll: { id: string; version: number },
      filmStockId: string,
      values: object = {}
    ) =>
      http()
        .put(`/api/film-rolls/${roll.id}`)
        .set('Origin', origin)
        .set('Cookie', owner)
        .send({
          ...updateFields(filmStockId),
          expectedVersion: roll.version,
          ...values,
        });

    it('refuses a missing stock and another account’s stock on filmStockId', async () => {
      const foreign = await createStock(stranger, 'Foreign');
      for (const filmStockId of [randomUUID(), foreign.id]) {
        await create(filmStockId)
          .expect(400)
          .expect((response) => {
            expect(response.body.code).toBe('INVALID_INPUT');
            expect(response.body.fields).toHaveProperty('filmStockId');
          });
      }
    });

    it('lets a discontinued stock be selected', async () => {
      const stock = await createStock(owner, 'Gone', {
        productionStatus: 'discontinued',
      });
      await create(stock.id).expect(201);
    });

    it('refuses an archived stock except as the roll’s current stock', async () => {
      const current = await createStock(owner, 'Current');
      const other = await createStock(owner, 'Other');
      const roll = (await create(current.id).expect(201)).body[0];
      await archive(current);
      await archive(other);
      await create(current.id).expect(400);
      await create(other.id).expect(400);
      await update(roll, other.id)
        .expect(400)
        .expect((response) =>
          expect(response.body.fields).toHaveProperty('filmStockId')
        );
      const kept = await update(roll, current.id).expect(200);
      expect(kept.body.stock).toMatchObject({
        id: current.id,
        status: 'archived',
      });
      const active = await createStock(owner, 'Active');
      const moved = await update(kept.body, active.id).expect(200);
      expect(moved.body.stock.id).toBe(active.id);
      await update(moved.body, current.id).expect(400);
    });

    it('lets a roll on an archived stock change only its format', async () => {
      const stock = await createStock(owner, 'Both', {
        formats: ['135', '120'],
      });
      const roll = (await create(stock.id).expect(201)).body[0];
      await archive(stock);
      const changed = await update(roll, stock.id, { format: '120' }).expect(
        200
      );
      expect(changed.body.format).toBe('120');
      await update(changed.body, stock.id, { format: '4x5' })
        .expect(400)
        .expect((response) =>
          expect(response.body.fields).toHaveProperty('format')
        );
    });

    it('shows a stock’s new name without changing the roll’s own fields', async () => {
      const stock = await createStock(owner, 'Before', {
        boxIso: { min: 200, max: 200 },
        formats: ['135', '120'],
      });
      const roll = (
        await create(stock.id, { shootingIso: 800, process: 'E-6' }).expect(201)
      ).body[0];
      await http()
        .put(`/api/film-stocks/${stock.id}`)
        .set('Origin', origin)
        .set('Cookie', owner)
        .send({
          brand: stock.brand,
          name: 'After',
          manufacturer: stock.manufacturer,
          originalStockId: stock.originalStockId,
          filmType: stock.filmType,
          formatFamily: stock.formatFamily,
          boxIso: { min: 400, max: 400 },
          formats: ['135'],
          motionPictureFormats: stock.motionPictureFormats,
          processRecommendations: stock.processRecommendations,
          colorBalance: stock.colorBalance,
          productionStatus: stock.productionStatus,
          description: stock.description,
          productWebsite: stock.productWebsite,
          status: 'active',
          expectedVersion: stock.version,
        })
        .expect(200);
      await http()
        .get(`/api/film-rolls/${roll.id}`)
        .set('Cookie', owner)
        .expect(200)
        .expect(({ body }) => {
          expect(body.stock.name).toBe('After');
          expect(body).toMatchObject({
            format: '135',
            shootingIso: 800,
            process: 'E-6',
            version: roll.version,
          });
        });
    });
  });
  it('hides another account’s rolls and rejects changes', async () => {
    const http = request(app.getHttpServer());
    const stock = await http
      .post('/api/film-stocks')
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        id: randomUUID(),
        brand: 'Kodak',
        name: 'Gold',
        formats: ['135'],
      })
      .expect(201);
    const id = randomUUID();
    await http
      .post('/api/film-rolls')
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({ ids: [id], filmStockId: stock.body.id, format: '135' })
      .expect(201);
    await http.get(`/api/film-rolls/${id}`).set('Cookie', stranger).expect(404);
    await http
      .put(`/api/film-rolls/${id}`)
      .set('Origin', origin)
      .set('Cookie', stranger)
      .send({ ...updateFields(stock.body.id), expectedVersion: 1 })
      .expect(404);
    await http
      .delete(`/api/film-rolls/${id}?expectedVersion=1`)
      .set('Origin', origin)
      .set('Cookie', stranger)
      .expect(404);
    await http
      .post('/api/film-rolls')
      .set('Origin', origin)
      .set('Cookie', stranger)
      .send({ ids: [randomUUID()], filmStockId: stock.body.id, format: '135' })
      .expect(400);
  });
  it('adds rolls and returns each through the owner list', async () => {
    const http = request(app.getHttpServer());
    const stock = await http
      .post('/api/film-stocks')
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        id: randomUUID(),
        brand: 'Kodak',
        name: 'Gold',
        formats: ['135'],
      })
      .expect(201);
    const ids = [randomUUID(), randomUUID()];
    const created = await http
      .post('/api/film-rolls')
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({ ids, filmStockId: stock.body.id, format: '135' })
      .expect(201);
    expect(created.body.map((roll: { id: string }) => roll.id)).toEqual(ids);
    const listed = await http
      .get('/api/film-rolls')
      .set('Cookie', owner)
      .expect(200);
    expect(listed.body.map((roll: { id: string }) => roll.id)).toEqual(
      expect.arrayContaining(ids)
    );
  });
  it('loads an in-stock roll into an owned compatible camera', async () => {
    const http = request(app.getHttpServer());
    const stock = await http
      .post('/api/film-stocks')
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        id: randomUUID(),
        brand: 'Ilford',
        name: 'HP5',
        formats: ['135', '120'],
      })
      .expect(201);
    const rollId = randomUUID();
    await http
      .post('/api/film-rolls')
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({ ids: [rollId], filmStockId: stock.body.id, format: '135' })
      .expect(201);
    const cameraId = randomUUID();
    await http
      .post('/api/gear/cameras')
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        id: cameraId,
        brand: 'Nikon',
        model: 'S2',
        nickname: null,
        format: '35mm',
        lensType: 'interchangeable',
        mountId: null,
        builtInLens: null,
      })
      .expect(201);
    await http
      .post(`/api/film-rolls/${rollId}/actions`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        action: 'load',
        sessionId: randomUUID(),
        expectedVersion: 1,
        cameraId,
        loadedDate: null,
        shootingIso: null,
      })
      .expect(200)
      .expect(({ body }) => {
        expect(body.status).toBe('loaded');
        expect(body.loading.cameraId).toBe(cameraId);
      });
    await http
      .put(`/api/film-rolls/${rollId}`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        ...updateFields(stock.body.id),
        status: 'loaded',
        format: '120',
        expectedVersion: 2,
      })
      .expect(400);
    await http
      .put(`/api/film-rolls/${rollId}`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        ...updateFields(stock.body.id),
        status: 'loaded',
        expectedVersion: 2,
        loading: {
          cameraId,
          loadedDate: null,
          unloadedDate: '2020-01-01',
          exposedFrames: null,
          shootingNotes: null,
        },
      })
      .expect(400);
    const otherRollId = randomUUID();
    await http
      .post('/api/film-rolls')
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({ ids: [otherRollId], filmStockId: stock.body.id, format: '135' })
      .expect(201);
    await http
      .post(`/api/film-rolls/${otherRollId}/actions`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        action: 'load',
        sessionId: randomUUID(),
        expectedVersion: 1,
        cameraId,
        loadedDate: null,
        shootingIso: null,
      })
      .expect(409)
      .expect(({ body }) => expect(body.code).toBe('CAMERA_IN_USE'));
    const camera = (
      await http
        .get(`/api/gear/cameras/${cameraId}`)
        .set('Cookie', owner)
        .expect(200)
    ).body;
    expect(camera.deleteBlockedBy).toBe('filmLoaded');
    expect(camera.loaded).toBe(true);
    const {
      deleteBlockedBy: _deleteBlockedBy,
      loaded: _loaded,
      id: _id,
      version,
      mountName: _mountName,
      canDelete: _canDelete,
      ...cameraFields
    } = camera;
    await http
      .put(`/api/gear/cameras/${cameraId}`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        ...cameraFields,
        ownership: 'previouslyOwned',
        expectedVersion: version,
      })
      .expect(409)
      .expect(({ body }) => expect(body.code).toBe('CAMERA_LOADED'));
    await http
      .put(`/api/gear/cameras/${cameraId}`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({ ...cameraFields, nickname: 'Renamed', expectedVersion: version })
      .expect(200);
    await http
      .get(`/api/film-rolls/${rollId}`)
      .set('Cookie', owner)
      .expect(200)
      .expect(({ body }) => expect(body.loading.cameraTitle).toBe('Nikon S2'));
    await http
      .delete(`/api/gear/cameras/${cameraId}?expectedVersion=1`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .expect(409)
      .expect(({ body }) => expect(body.code).toBe('CAMERA_LOADED'));
    await http
      .post(`/api/film-rolls/${rollId}/actions`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        action: 'unload',
        expectedVersion: 2,
        unloadedDate: null,
        exposedFrames: 10,
        shootingNotes: null,
      })
      .expect(200)
      .expect(({ body }) => {
        expect(body.status).toBe('exposed');
        expect(body.loading.exposedFrames).toBe(10);
      });
    await http
      .put(`/api/film-rolls/${rollId}`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        ...updateFields(stock.body.id),
        expectedVersion: 3,
        loading: null,
      })
      .expect(400);
    await http
      .put(`/api/film-rolls/${rollId}`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        ...updateFields(stock.body.id),
        expectedVersion: 3,
        loading: {
          cameraId: randomUUID(),
          loadedDate: null,
          unloadedDate: null,
          exposedFrames: 10,
          shootingNotes: null,
        },
      })
      .expect(400)
      .expect(({ body }) => expect(body.fields.cameraId).toBeDefined());
    const unloadedCamera = await http
      .get(`/api/gear/cameras/${cameraId}`)
      .set('Cookie', owner)
      .expect(200);
    expect(unloadedCamera.body.deleteBlockedBy).toBe('rollHistory');
    expect(unloadedCamera.body.loaded).toBe(false);
    await http
      .get(`/api/gear/cameras/${cameraId}/sessions`)
      .set('Cookie', owner)
      .expect(200)
      .expect(({ body }) => {
        expect(body).toHaveLength(1);
        expect(body[0].rollId).toBe(rollId);
      });
    await http
      .post(`/api/film-rolls/${rollId}/actions`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        action: 'load',
        sessionId: randomUUID(),
        expectedVersion: 3,
        cameraId,
        loadedDate: null,
        shootingIso: null,
      })
      .expect(409)
      .expect(({ body }) => expect(body.code).toBe('INVALID_STATUS'));
    const labId = randomUUID();
    const lab = (
      await http
        .post('/api/labs')
        .set('Origin', origin)
        .set('Cookie', owner)
        .send({ id: labId, name: 'Original lab' })
        .expect(201)
    ).body;
    const foreignLabId = randomUUID();
    await http
      .post('/api/labs')
      .set('Origin', origin)
      .set('Cookie', stranger)
      .send({ id: foreignLabId, name: 'Private lab' })
      .expect(201);
    const development = {
      developmentLabId: labId,
      selfDeveloped: false,
      submissionDate: '2020-01-01',
      process: 'C-41',
      pushPull: 1,
      negativeCode: 'N-123',
      processingNotes: 'Careful',
      developedDate: null,
      processingCost: null,
    };
    await http
      .post(`/api/film-rolls/${rollId}/actions`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        action: 'sendToLab',
        expectedVersion: 3,
        ...development,
        developmentLabId: foreignLabId,
      })
      .expect(400);
    await http
      .post(`/api/film-rolls/${rollId}/actions`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({ action: 'sendToLab', expectedVersion: 3, ...development })
      .expect(200)
      .expect(({ body }) => {
        expect(body.status).toBe('sentToLab');
        expect(body.pushPull).toBe(1);
      });
    await http
      .post(`/api/film-rolls/${rollId}/actions`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({ action: 'markDeveloped', expectedVersion: 3, ...development })
      .expect(409);
    const {
      id: _labId,
      scope: _scope,
      version: _labVersion,
      scanners: _scanners,
      ...labFields
    } = lab;
    await http
      .put(`/api/labs/${labId}`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({ ...labFields, name: 'Renamed lab', expectedVersion: 1 })
      .expect(200);
    await http
      .get(`/api/film-rolls/${rollId}`)
      .set('Cookie', owner)
      .expect(200)
      .expect(({ body }) => {
        expect(body.developmentLabName).toBe('Renamed lab');
        expect(body.process).toBe('C-41');
      });
    await http
      .post(`/api/film-rolls/${rollId}/actions`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        action: 'addScan',
        expectedVersion: 4,
        scan: {
          id: randomUUID(),
          method: 'unknown',
          labId: null,
          selfScanned: false,
          scannerId: null,
          scanDate: '2020-01-02',
          cost: null,
          notes: null,
        },
      })
      .expect(200);
    await http
      .post(`/api/film-rolls/${rollId}/actions`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        action: 'markDeveloped',
        expectedVersion: 5,
        ...development,
        developedDate: '2020-01-03',
      })
      .expect(400);
    await http
      .post(`/api/film-rolls/${rollId}/actions`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        action: 'markDeveloped',
        expectedVersion: 5,
        ...development,
        developmentLabId: null,
        selfDeveloped: true,
        developedDate: '2020-01-02',
      })
      .expect(200)
      .expect(({ body }) => {
        expect(body.status).toBe('developed');
        expect(body.negativeCode).toBe('N-123');
        expect(body.submissionDate).toBe('2020-01-01');
      });
    const scannerId = randomUUID();
    await http
      .post('/api/scanners')
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({ id: scannerId, name: 'Home scanner' })
      .expect(201);
    const scan = {
      id: randomUUID(),
      method: 'scanner',
      labId,
      selfScanned: false,
      scannerId,
      scanDate: '2020-01-03',
      cost: null,
      notes: null,
    };
    await http
      .post(`/api/film-rolls/${rollId}/actions`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        action: 'addScan',
        expectedVersion: 6,
        scan: { ...scan, method: 'camera' },
      })
      .expect(400);
    await http
      .post(`/api/film-rolls/${rollId}/actions`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        action: 'addScan',
        expectedVersion: 6,
        scan: { ...scan, labId: foreignLabId },
      })
      .expect(400);
    await http
      .post(`/api/film-rolls/${rollId}/actions`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({ action: 'addScan', expectedVersion: 6, scan })
      .expect(200)
      .expect(({ body }) => {
        expect(body.status).toBe('developed');
        expect(body.scans).toHaveLength(2);
      });
    await http
      .post(`/api/film-rolls/${rollId}/actions`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        action: 'addScan',
        expectedVersion: 7,
        scan: {
          ...scan,
          id: randomUUID(),
          method: 'camera',
          scannerId: null,
          labId: null,
          selfScanned: true,
        },
      })
      .expect(200)
      .expect(({ body }) => {
        expect(body.scans).toHaveLength(3);
        expect(
          body.scans.find((item: { id: string }) => item.id === scan.id)
            .scannerId
        ).toBe(scannerId);
      });
    await http
      .delete(`/api/film-rolls/${rollId}?expectedVersion=8`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .expect(200);
    await http
      .get(`/api/gear/cameras/${cameraId}/sessions`)
      .set('Cookie', owner)
      .expect(200)
      .expect(({ body }) => expect(body).toHaveLength(0));
    await http
      .delete(`/api/gear/cameras/${cameraId}?expectedVersion=2`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .expect(409)
      .expect(({ body }) => expect(body.code).toBe('GEAR_HAS_HISTORY'));
  });

  it('discards a loaded roll and returns it to stock without losing history', async () => {
    const http = request(app.getHttpServer());
    const stock = await http
      .post('/api/film-stocks')
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        id: randomUUID(),
        brand: 'Kodak',
        name: 'Gold',
        formats: ['135'],
      })
      .expect(201);
    const rollId = randomUUID();
    await http
      .post('/api/film-rolls')
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        ids: [rollId],
        filmStockId: stock.body.id,
        format: '135',
        notes: 'Existing',
      })
      .expect(201);
    const cameraId = randomUUID();
    await http
      .post('/api/gear/cameras')
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        id: cameraId,
        brand: 'Nikon',
        model: 'S2',
        nickname: null,
        format: '35mm',
        lensType: 'interchangeable',
        mountId: null,
        builtInLens: null,
      })
      .expect(201);
    await http
      .post(`/api/film-rolls/${rollId}/actions`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        action: 'load',
        sessionId: randomUUID(),
        expectedVersion: 1,
        cameraId,
        loadedDate: null,
        shootingIso: null,
      })
      .expect(200);
    await http
      .post(`/api/film-rolls/${rollId}/actions`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({ action: 'discard', expectedVersion: 2, reason: 'Fogged' })
      .expect(200)
      .expect(({ body }) => {
        expect(body.status).toBe('discarded');
        expect(body.notes).toContain('Existing');
        expect(body.notes).toContain('Fogged');
        expect(body.loading.open).toBe(false);
        expect(body.loading.unloadedDate).toBe(
          new Date().toISOString().slice(0, 10)
        );
      });
    const nextRollId = randomUUID();
    await http
      .post('/api/film-rolls')
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({ ids: [nextRollId], filmStockId: stock.body.id, format: '135' })
      .expect(201);
    await http
      .post(`/api/film-rolls/${nextRollId}/actions`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        action: 'load',
        sessionId: randomUUID(),
        expectedVersion: 1,
        cameraId,
        loadedDate: null,
        shootingIso: null,
      })
      .expect(200);
    await http
      .post(`/api/film-rolls/${rollId}/actions`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({ action: 'discard', expectedVersion: 3, reason: 'Again' })
      .expect(409);
    await http
      .post(`/api/film-rolls/${rollId}/actions`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({ action: 'returnToStock', expectedVersion: 3 })
      .expect(200)
      .expect(({ body }) => {
        expect(body.status).toBe('inStock');
        expect(body.loading.cameraId).toBe(cameraId);
      });
    await http
      .post(`/api/film-rolls/${rollId}/actions`)
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({ action: 'returnToStock', expectedVersion: 4 })
      .expect(409);
  });

  it('allows only one concurrent load into a camera', async () => {
    const http = request(app.getHttpServer());
    const stock = await http
      .post('/api/film-stocks')
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        id: randomUUID(),
        brand: 'Kodak',
        name: 'Gold',
        formats: ['135'],
      })
      .expect(201);
    const ids = [randomUUID(), randomUUID()];
    await http
      .post('/api/film-rolls')
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({ ids, filmStockId: stock.body.id, format: '135' })
      .expect(201);
    const cameraId = randomUUID();
    await http
      .post('/api/gear/cameras')
      .set('Origin', origin)
      .set('Cookie', owner)
      .send({
        id: cameraId,
        brand: 'Nikon',
        model: 'S2',
        nickname: null,
        format: '35mm',
        lensType: 'interchangeable',
        mountId: null,
        builtInLens: null,
      })
      .expect(201);
    const results = await Promise.all(
      ids.map((id) =>
        http
          .post(`/api/film-rolls/${id}/actions`)
          .set('Origin', origin)
          .set('Cookie', owner)
          .send({
            action: 'load',
            sessionId: randomUUID(),
            expectedVersion: 1,
            cameraId,
            loadedDate: null,
            shootingIso: null,
          })
      )
    );
    expect(
      results
        .map((result) => result.status)
        .sort((first, second) => first - second)
    ).toEqual([200, 409]);
    expect(results.find((result) => result.status === 409)?.body.code).toBe(
      'CAMERA_IN_USE'
    );
  });

  it('loads lenses with a roll and keeps the mount names as recorded', async () => {
    const http = request(app.getHttpServer());
    const post = (path: string, body: object) =>
      http.post(path).set('Origin', origin).set('Cookie', owner).send(body);
    const mountId = randomUUID();
    const mountName = `Roll mount ${mountId}`;
    await pool.query('INSERT INTO mounts (id, name) VALUES ($1, $2)', [
      mountId,
      mountName,
    ]);
    const stock = await post('/api/film-stocks', {
      id: randomUUID(),
      brand: 'Kodak',
      name: 'Lens choice',
      formats: ['135'],
    }).expect(201);
    const rollId = randomUUID();
    await post('/api/film-rolls', {
      ids: [rollId],
      filmStockId: stock.body.id,
      format: '135',
    }).expect(201);
    const cameraId = randomUUID();
    await post('/api/gear/cameras', {
      id: cameraId,
      brand: 'Leica',
      model: 'M6',
      nickname: null,
      format: '35mm',
      lensType: 'interchangeable',
      mountId,
      builtInLens: null,
    }).expect(201);
    const lensId = randomUUID();
    await post('/api/gear/lenses', {
      id: lensId,
      brand: 'Voigtlander',
      model: 'Nokton',
      nickname: null,
      mountId,
      focalMinMm: 35,
      focalMaxMm: 35,
      maxApertureWide: 1.4,
      maxApertureTele: null,
    }).expect(201);
    const load = (chosen: string) =>
      post(`/api/film-rolls/${rollId}/actions`, {
        action: 'load',
        sessionId: randomUUID(),
        expectedVersion: 1,
        cameraId,
        lensIds: [chosen],
        loadedDate: null,
        shootingIso: null,
      });
    await load(randomUUID()).expect(400);
    await load(lensId).expect(200);
    await pool.query('UPDATE mounts SET name = $2 WHERE id = $1', [
      mountId,
      `${mountName} renamed`,
    ]);
    const roll = await http
      .get(`/api/film-rolls/${rollId}`)
      .set('Cookie', owner)
      .expect(200);
    expect(roll.body.loading).toMatchObject({
      cameraMountName: mountName,
      lenses: [{ id: lensId, title: 'Voigtlander Nokton', mountName }],
    });
    const lens = await http
      .get(`/api/gear/lenses/${lensId}`)
      .set('Cookie', owner)
      .expect(200);
    expect(lens.body.canDelete).toBe(false);
    const secondId = randomUUID();
    await post('/api/gear/lenses', {
      id: secondId,
      brand: 'Zeiss',
      model: 'Planar',
      nickname: null,
      mountId,
      focalMinMm: 28,
      focalMaxMm: 28,
      maxApertureWide: 2.8,
      maxApertureTele: null,
    }).expect(201);
    const change = (chosen: string[], expectedVersion: number) =>
      post(`/api/film-rolls/${rollId}/actions`, {
        action: 'changeLenses',
        expectedVersion,
        lensIds: chosen,
      });
    await change([randomUUID()], 2).expect(400);
    await change([lensId, lensId], 2).expect(400);
    const without = await change([], 2).expect(200);
    expect(without.body.loading.lenses).toEqual([]);
    await change([lensId], 2).expect(409);
    const both = await change([lensId, secondId], 3).expect(200);
    expect(both.body.status).toBe('loaded');
    expect(
      both.body.loading.lenses.map((item: { id: string }) => item.id)
    ).toEqual([lensId, secondId]);

    // A correction changes the lenses of a closed record.
    const unloaded = await post(`/api/film-rolls/${rollId}/actions`, {
      action: 'unload',
      expectedVersion: 4,
      unloadedDate: null,
      exposedFrames: null,
      shootingNotes: null,
    }).expect(200);
    const current = await http
      .get(`/api/gear/lenses/${secondId}`)
      .set('Cookie', owner)
      .expect(200);
    await pool.query(
      `UPDATE lenses SET ownership = 'previouslyOwned', nickname = 'Sold' WHERE id = $1`,
      [current.body.id]
    );
    const correct = (chosen: string[] | undefined, expectedVersion: number) =>
      http
        .put(`/api/film-rolls/${rollId}`)
        .set('Origin', origin)
        .set('Cookie', owner)
        .send({
          ...updateFields(stock.body.id),
          status: 'exposed',
          expectedVersion,
          loading: {
            cameraId,
            loadedDate: unloaded.body.loading.loadedDate,
            unloadedDate: unloaded.body.loading.unloadedDate,
            exposedFrames: null,
            shootingNotes: null,
            ...(chosen && { lensIds: chosen }),
          },
        });
    const titles = (body: { loading: { lenses: { title: string }[] } }) =>
      body.loading.lenses.map((item) => item.title);
    await correct([randomUUID()], 5).expect(400);
    // Omitted keeps them, and a kept lens keeps its recorded name.
    const same = await correct(undefined, 5).expect(200);
    expect(titles(same.body)).toEqual(['Voigtlander Nokton', 'Zeiss Planar']);
    const fewer = await correct([secondId], 6).expect(200);
    expect(titles(fewer.body)).toEqual(['Zeiss Planar']);
    const none = await correct([], 7).expect(200);
    expect(none.body.loading.lenses).toEqual([]);
    // A lens sold since can still be added to a closed record.
    const sold = await correct([secondId], 8).expect(200);
    expect(titles(sold.body)).toEqual(['Sold']);
  });
  it('records a past roll and corrects it without losing its loading record', async () => {
    const http = request(app.getHttpServer());
    const post = (path: string, body: object) =>
      http.post(path).set('Origin', origin).set('Cookie', owner).send(body);
    const stock = await post('/api/film-stocks', {
      id: randomUUID(),
      brand: 'Fuji',
      name: 'C200',
      formats: ['135'],
    }).expect(201);
    const cameraId = randomUUID();
    await post('/api/gear/cameras', {
      id: cameraId,
      brand: 'Canon',
      model: 'AE-1',
      nickname: null,
      format: '35mm',
      lensType: 'interchangeable',
      mountId: null,
      builtInLens: null,
      ownership: 'previouslyOwned',
    }).expect(201);
    const loading = {
      cameraId,
      loadedDate: '2026-01-02',
      unloadedDate: '2026-01-20',
      exposedFrames: 36,
      shootingNotes: null,
    };
    const base = { filmStockId: stock.body.id, format: '135' };
    // A previously owned camera cannot hold a roll now.
    await post('/api/film-rolls', {
      ...base,
      ids: [randomUUID()],
      status: 'loaded',
      loading: { ...loading, unloadedDate: null },
    }).expect(400);
    const ids = [randomUUID(), randomUUID()];
    const created = await post('/api/film-rolls', {
      ...base,
      ids,
      status: 'developed',
      selfDeveloped: true,
      developedDate: '2026-02-01',
      loading,
      scans: [
        {
          id: randomUUID(),
          method: 'camera',
          labId: null,
          selfScanned: true,
          scannerId: null,
          scanDate: '2026-02-02',
          cost: null,
          notes: null,
        },
      ],
    }).expect(201);
    for (const roll of created.body) {
      expect(roll.status).toBe('developed');
      expect(roll.loading).toMatchObject({ cameraId, open: false });
      expect(roll.scans).toHaveLength(1);
    }
    // An older loading recorded later still lists after the newer one.
    await post('/api/film-rolls', {
      ...base,
      ids: [randomUUID()],
      status: 'exposed',
      loading: {
        ...loading,
        loadedDate: '2025-05-01',
        unloadedDate: '2025-05-09',
      },
    }).expect(201);
    const history = await http
      .get(`/api/gear/cameras/${cameraId}/sessions`)
      .set('Cookie', owner)
      .expect(200);
    expect(
      history.body.map((item: { loadedDate: string }) => item.loadedDate)
    ).toEqual(['2026-01-02', '2026-01-02', '2025-05-01']);
    const put = (body: object) =>
      http
        .put(`/api/film-rolls/${ids[0]}`)
        .set('Origin', origin)
        .set('Cookie', owner)
        .send({
          ...updateFields(stock.body.id),
          status: 'exposed',
          expectedVersion: 1,
          ...body,
        });
    await put({ loading: null }).expect(400);
    // The saved scan predates this developed date.
    await put({ developedDate: '2026-03-01' }).expect(400);
    const corrected = await put({}).expect(200);
    expect(corrected.body.status).toBe('exposed');
    expect(corrected.body.loading).toMatchObject({
      unloadedDate: '2026-01-20',
      open: false,
    });
  });
});
