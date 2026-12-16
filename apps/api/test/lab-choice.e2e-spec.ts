import { randomUUID } from 'node:crypto';

import { INestApplication } from '@nestjs/common';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Test } from '@nestjs/testing';
import type { Pool } from 'pg';

import { type ApiErrorBody, ERROR_CODES } from '@roll-bound/contracts';

import { AppModule } from '#/app.module';
import { type Database, PG_POOL } from '#/core/database/database.constants';
import { ApiError } from '#/core/http/api-error';
import { assertLabChoice } from '#/modules/labs/lab-choice';

// The check that roll writes reuse for developmentLabId and a scan's labId.
describe('assertLabChoice (e2e)', () => {
  let app: INestApplication;
  let pool: Pool;
  let db: Database;
  const owner = randomUUID();
  const stranger = randomUUID();
  const labIds: string[] = [];

  const addUser = (id: string) =>
    pool.query(
      `INSERT INTO "user" (id, name, email, "emailVerified", "createdAt", "updatedAt", role)
       VALUES ($1, 'Lab choice', $2, false, now(), now(), 'user')`,
      [id, `lab-choice-${id}@example.com`]
    );
  const addLab = async (
    ownerId: string | null,
    status: 'active' | 'archived' = 'active'
  ) => {
    const id = randomUUID();
    labIds.push(id);
    await pool.query(
      'INSERT INTO labs (id, scope, owner_id, name, status) VALUES ($1, $2, $3, $4, $5)',
      [id, ownerId ? 'personal' : 'public', ownerId, 'Choice lab', status]
    );
    return id;
  };
  const check = (labId: string, currentLabId?: string | null) =>
    db.transaction((transaction) =>
      assertLabChoice(
        transaction,
        owner,
        'developmentLabId',
        labId,
        currentLabId
      )
    );
  const refusal = async (promise: Promise<unknown>) => {
    const error = await promise.then(
      () => undefined,
      (reason: unknown) => reason
    );
    expect(error).toBeInstanceOf(ApiError);
    const { code, fields } = (error as ApiError).getResponse() as ApiErrorBody;
    return { status: (error as ApiError).getStatus(), code, fields };
  };
  const refused = {
    status: 400,
    code: ERROR_CODES.INVALID_INPUT,
    fields: { developmentLabId: 'Choose an available lab.' },
  };

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
    pool = app.get<Pool>(PG_POOL);
    db = app.get<Database>(getDrizzleToken());
    await addUser(owner);
    await addUser(stranger);
  });

  afterAll(async () => {
    await pool.query('DELETE FROM labs WHERE id = ANY($1)', [labIds]);
    await pool.query('DELETE FROM "user" WHERE id = ANY($1)', [
      [owner, stranger],
    ]);
    await app.close();
  });

  it('accepts an active public lab and the caller’s own active lab', async () => {
    await expect(check(await addLab(null))).resolves.toBeUndefined();
    await expect(check(await addLab(owner))).resolves.toBeUndefined();
  });

  it('refuses a missing lab and another account’s personal lab', async () => {
    expect(await refusal(check(randomUUID()))).toEqual(refused);
    expect(await refusal(check(await addLab(stranger)))).toEqual(refused);
  });

  it('refuses a deleted lab', async () => {
    const id = await addLab(null);
    await pool.query('UPDATE labs SET deleted_at = now() WHERE id = $1', [id]);
    expect(await refusal(check(id))).toEqual(refused);
  });

  it('keeps an archived lab only when the record already has it', async () => {
    const publicLab = await addLab(null, 'archived');
    const ownLab = await addLab(owner, 'archived');

    expect(await refusal(check(publicLab))).toEqual(refused);
    expect(await refusal(check(ownLab, await addLab(null)))).toEqual(refused);
    await expect(check(publicLab, publicLab)).resolves.toBeUndefined();
    await expect(check(ownLab, ownLab)).resolves.toBeUndefined();
  });

  it('accepts a permanently closed lab, for past records', async () => {
    const id = await addLab(null);
    await pool.query(
      "UPDATE labs SET operating_status = 'permanentlyClosed' WHERE id = $1",
      [id]
    );
    await expect(check(id)).resolves.toBeUndefined();
  });

  it('names the field it was given, such as a scan’s labId', async () => {
    const error = await refusal(
      db.transaction((transaction) =>
        assertLabChoice(transaction, owner, 'scans.0.labId', randomUUID())
      )
    );
    expect(error.fields).toEqual({
      'scans.0.labId': 'Choose an available lab.',
    });
  });
});
