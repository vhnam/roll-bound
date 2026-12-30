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
const total = { amount: '20', currency: 'EUR' };
const fields = {
  total,
  date: null,
  labId: null,
  orderCode: null,
  rollIds: [] as string[],
  lines: [] as object[],
};

describe('/api/lab-receipts', () => {
  let app: INestApplication<App>;
  let pool: Pool;
  let owner: string[];
  let stranger: string[];
  let administrator: string[];
  let stockId: string;
  const emails = [0, 1, 2].map(
    () => `lab-receipts-${randomUUID()}@example.com`
  );

  const get = (path: string, cookie = owner) =>
    request(app.getHttpServer()).get(path).set('Cookie', cookie);
  const write = (
    method: 'post' | 'put' | 'delete',
    path: string,
    body?: object,
    cookie = owner
  ) =>
    request(app.getHttpServer())
      [method](path)
      .set('Origin', origin)
      .set('Cookie', cookie)
      .send(body);

  async function signUp(email: string) {
    const response = await request(app.getHttpServer())
      .post('/api/auth/sign-up/email')
      .set('Origin', origin)
      .send({ name: 'Receipts', email, password: 'lab-receipts-password' })
      .expect(200);
    return response.headers['set-cookie'] as unknown as string[];
  }
  async function addRoll(cookie = owner) {
    let stock = stockId;
    if (cookie !== owner) stock = await addStock(cookie);
    const response = await write(
      'post',
      '/api/film-rolls',
      { ids: [randomUUID()], filmStockId: stock, format: '135' },
      cookie
    ).expect(201);
    return response.body[0] as { id: string; version: number };
  }
  async function addStock(cookie: string[]) {
    const response = await write(
      'post',
      '/api/film-stocks',
      { id: randomUUID(), brand: 'Ilford', name: 'HP5', formats: ['135'] },
      cookie
    ).expect(201);
    return response.body.id as string;
  }
  async function addLab(cookie = owner) {
    const response = await write(
      'post',
      '/api/labs',
      { id: randomUUID(), name: 'Lab' },
      cookie
    ).expect(201);
    return response.body as { id: string; version: number };
  }
  const archive = (lab: { id: string; version: number }) =>
    write('put', `/api/labs/${lab.id}`, {
      name: 'Lab',
      status: 'archived',
      expectedVersion: lab.version,
    }).expect(200);
  const addReceipt = async (input: object = {}) => {
    const response = await write('post', '/api/lab-receipts', {
      id: randomUUID(),
      total,
      ...input,
    }).expect(201);
    return response.body as { id: string; version: number };
  };
  const count = async () =>
    (await get('/api/lab-receipts').expect(200)).body.length as number;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication({ bodyParser: false });
    await app.init();
    pool = app.get<Pool>(PG_POOL);
    owner = await signUp(emails[0]!);
    stranger = await signUp(emails[1]!);
    administrator = await signUp(emails[2]!);
    await pool.query('UPDATE "user" SET role = $1 WHERE email = $2', [
      'admin',
      emails[2],
    ]);
    stockId = await addStock(owner);
  });

  afterAll(async () => {
    await pool.query('DELETE FROM "user" WHERE email = ANY($1)', [emails]);
    await app.close();
  });

  it('saves a receipt with only a total and lists it (LR1)', async () => {
    const id = randomUUID();
    const created = await write('post', '/api/lab-receipts', {
      id,
      total,
    }).expect(201);
    expect(created.body).toMatchObject({
      ...fields,
      id,
      labName: null,
      labStatus: null,
      version: 1,
    });
    expect(created.headers['cache-control']).toBe('no-store');
    const listed = await get('/api/lab-receipts').expect(200);
    expect(listed.body).toContainEqual(created.body);
  });

  it('lists the newest date first and undated receipts last', async () => {
    const older = await addReceipt({ date: '2025-01-01' });
    const undated = await addReceipt();
    const newer = await addReceipt({ date: '2025-06-01' });
    const latestUndated = await addReceipt();
    const added = [newer, older, latestUndated, undated].map(({ id }) => id);
    const listed = await get('/api/lab-receipts').expect(200);
    expect(
      listed.body
        .map((receipt: { id: string }) => receipt.id)
        .filter((id: string) => added.includes(id))
    ).toEqual(added);
  });

  it('keeps the total and every line as entered and leaves the rolls alone (LR3)', async () => {
    const first = await addRoll();
    const second = await addRoll();
    const input = {
      date: '2025-03-04',
      orderCode: 'A-17',
      rollIds: [first.id, second.id],
      lines: [
        { type: 'development', amount: '30', rollIds: [] },
        { type: 'discount', amount: '2.5', rollIds: [second.id] },
      ],
    };
    const receipt = await addReceipt(input);
    const saved = await get(`/api/lab-receipts/${receipt.id}`).expect(200);
    expect(saved.body).toMatchObject({ total, ...input });
    const roll = await get(`/api/film-rolls/${first.id}`).expect(200);
    expect(roll.body).toMatchObject({
      version: first.version,
      processingCost: null,
    });
  });

  it('saves a line title and description, and reads older lines as null (LR15)', async () => {
    const line = {
      type: 'developmentScanning',
      title: 'Roll 1',
      description: '**Pushed**',
      amount: '12',
    };
    const receipt = await addReceipt({ lines: [line] });
    const path = `/api/lab-receipts/${receipt.id}`;
    expect((await get(path).expect(200)).body.lines).toEqual([
      { ...line, rollIds: [] },
    ]);
    // As saved before lines had a title and a description.
    await pool.query('UPDATE lab_receipts SET lines = $1 WHERE id = $2', [
      JSON.stringify([{ type: 'scanning', amount: '5', rollIds: [] }]),
      receipt.id,
    ]);
    expect((await get(path).expect(200)).body.lines).toEqual([
      {
        type: 'scanning',
        title: null,
        description: null,
        amount: '5',
        rollIds: [],
      },
    ]);
    const { body } = await get(path).expect(200);
    await write('put', path, {
      ...fields,
      lines: body.lines,
      expectedVersion: 1,
    }).expect(200);
  });

  it('removes an unlinked roll from the lines too (LR4)', async () => {
    const kept = await addRoll();
    const removed = await addRoll();
    const receipt = await addReceipt({
      rollIds: [kept.id, removed.id],
      lines: [{ type: 'scanning', amount: '5', rollIds: [removed.id] }],
    });
    const update = {
      ...fields,
      rollIds: [kept.id],
      lines: [
        {
          type: 'scanning',
          title: null,
          description: null,
          amount: '5',
          rollIds: [],
        },
      ],
      expectedVersion: 1,
    };
    const updated = await write(
      'put',
      `/api/lab-receipts/${receipt.id}`,
      update
    ).expect(200);
    expect(updated.body).toMatchObject({
      rollIds: [kept.id],
      lines: update.lines,
      version: 2,
    });
  });

  it('refuses an update that leaves a field out', async () => {
    const receipt = await addReceipt({ orderCode: 'keep' });
    const { orderCode: _orderCode, ...partial } = fields;
    const response = await write('put', `/api/lab-receipts/${receipt.id}`, {
      ...partial,
      expectedVersion: 1,
    }).expect(400);
    expect(response.body.fields).toHaveProperty('orderCode');
  });

  it('refuses a line roll that is not on the receipt and saves nothing (LR5)', async () => {
    const roll = await addRoll();
    const before = await count();
    const response = await write('post', '/api/lab-receipts', {
      id: randomUUID(),
      total,
      lines: [{ type: 'scanning', amount: '5', rollIds: [roll.id] }],
    }).expect(400);
    expect(response.body.fields).toHaveProperty(['lines.0.rollIds']);
    expect(await count()).toBe(before);
  });

  it("refuses another account's, a deleted and a missing roll (LR6)", async () => {
    const theirs = await addRoll(stranger);
    const deleted = await addRoll();
    await write(
      'delete',
      `/api/film-rolls/${deleted.id}?expectedVersion=1`
    ).expect(200);
    const receipt = await addReceipt();
    const before = await count();
    for (const rollId of [theirs.id, deleted.id, randomUUID()]) {
      const created = await write('post', '/api/lab-receipts', {
        id: randomUUID(),
        total,
        rollIds: [rollId],
      }).expect(400);
      expect(created.body.fields).toHaveProperty('rollIds');
      await write('put', `/api/lab-receipts/${receipt.id}`, {
        ...fields,
        rollIds: [rollId],
        expectedVersion: 1,
      }).expect(400);
    }
    expect(await count()).toBe(before);
    const saved = await get(`/api/lab-receipts/${receipt.id}`).expect(200);
    expect(saved.body).toMatchObject({ rollIds: [], version: 1 });
  });

  it("refuses another account's or an archived lab, and keeps one already named (LR7)", async () => {
    const lab = await addLab();
    const receipt = await addReceipt({ labId: lab.id });
    await archive(lab);
    for (const labId of [(await addLab(stranger)).id, lab.id]) {
      const response = await write('post', '/api/lab-receipts', {
        id: randomUUID(),
        total,
        labId,
      }).expect(400);
      expect(response.body.fields).toHaveProperty('labId');
    }
    const updated = await write('put', `/api/lab-receipts/${receipt.id}`, {
      ...fields,
      labId: lab.id,
      expectedVersion: 1,
    }).expect(200);
    expect(updated.body).toMatchObject({
      labId: lab.id,
      labName: 'Lab',
      labStatus: 'archived',
    });
  });

  it('drops a deleted roll from the receipt and its lines, keeping the rest (LR8)', async () => {
    const kept = await addRoll();
    const deleted = await addRoll();
    const receipt = await addReceipt({
      rollIds: [kept.id, deleted.id],
      lines: [
        { type: 'development', amount: '8', rollIds: [deleted.id, kept.id] },
      ],
    });
    await write(
      'delete',
      `/api/film-rolls/${deleted.id}?expectedVersion=1`
    ).expect(200);
    const expected = {
      total,
      version: 1,
      rollIds: [kept.id],
      lines: [{ type: 'development', amount: '8', rollIds: [kept.id] }],
    };
    const saved = await get(`/api/lab-receipts/${receipt.id}`).expect(200);
    expect(saved.body).toMatchObject(expected);
    const listed = await get('/api/lab-receipts').expect(200);
    expect(listed.body).toContainEqual(saved.body);
  });

  it('deletes a receipt without changing its rolls (LR9)', async () => {
    const roll = await addRoll();
    const receipt = await addReceipt({ rollIds: [roll.id] });
    const response = await write(
      'delete',
      `/api/lab-receipts/${receipt.id}?expectedVersion=1`
    ).expect(200);
    expect(response.body).toEqual({ id: receipt.id });
    await get(`/api/lab-receipts/${receipt.id}`).expect(404);
    const listed = await get('/api/lab-receipts').expect(200);
    expect(listed.body).not.toContainEqual(
      expect.objectContaining({ id: receipt.id })
    );
    const after = await get(`/api/film-rolls/${roll.id}`).expect(200);
    expect(after.body.version).toBe(roll.version);
  });

  it('refuses a stale update and delete and changes nothing (LR10)', async () => {
    const receipt = await addReceipt();
    const path = `/api/lab-receipts/${receipt.id}`;
    await write('put', path, {
      ...fields,
      orderCode: 'current',
      expectedVersion: 1,
    }).expect(200);
    for (const response of [
      await write('put', path, { ...fields, expectedVersion: 1 }),
      await write('delete', `${path}?expectedVersion=1`),
    ]) {
      expect(response.status).toBe(409);
      expect(response.body.code).toBe('STALE_VERSION');
    }
    const saved = await get(path).expect(200);
    expect(saved.body).toMatchObject({ orderCode: 'current', version: 2 });
  });

  it('answers 404 to another account, an administrator included (LR11)', async () => {
    const receipt = await addReceipt();
    const path = `/api/lab-receipts/${receipt.id}`;
    for (const cookie of [stranger, administrator]) {
      await get(path, cookie).expect(404);
      await write(
        'put',
        path,
        { ...fields, expectedVersion: 1 },
        cookie
      ).expect(404);
      await write(
        'delete',
        `${path}?expectedVersion=1`,
        undefined,
        cookie
      ).expect(404);
      const listed = await get('/api/lab-receipts', cookie).expect(200);
      expect(listed.body).toEqual([]);
    }
    const saved = await get(path).expect(200);
    expect(saved.body.version).toBe(1);
    await get(path, []).expect(401);
  });

  it('saves one receipt when a create is retried, a deleted one included (LR14)', async () => {
    const before = await count();
    const body = { id: randomUUID(), total };
    await write('post', '/api/lab-receipts', body).expect(201);
    const retried = await write('post', '/api/lab-receipts', body).expect(409);
    expect(retried.body.code).toBe('ID_IN_USE');
    expect(await count()).toBe(before + 1);
    await write(
      'delete',
      `/api/lab-receipts/${body.id}?expectedVersion=1`
    ).expect(200);
    await write('post', '/api/lab-receipts', body).expect(409);
  });

  it('accepts the largest receipt: every roll on the receipt and on every line', async () => {
    const ids = Array.from({ length: 100 }, () => randomUUID());
    await write('post', '/api/film-rolls', {
      ids,
      filmStockId: stockId,
      format: '135',
    }).expect(201);
    const lines = Array.from({ length: 50 }, () => ({
      type: 'scanning',
      // Three bytes a character: the widest text a line can hold.
      title: 'ề'.repeat(200),
      description: 'ề'.repeat(2000),
      amount: '1',
      rollIds: ids,
    }));
    const receipt = await addReceipt({ rollIds: ids, lines });
    await write('put', `/api/lab-receipts/${receipt.id}`, {
      ...fields,
      rollIds: ids,
      lines,
      expectedVersion: 1,
    }).expect(200);
  });

  it('answers ID_IN_USE to a retried create whose lab was since archived (LR14)', async () => {
    const lab = await addLab();
    const body = { id: randomUUID(), total, labId: lab.id };
    await write('post', '/api/lab-receipts', body).expect(201);
    await archive(lab);
    const retried = await write('post', '/api/lab-receipts', body).expect(409);
    expect(retried.body.code).toBe('ID_IN_USE');
  });
});
