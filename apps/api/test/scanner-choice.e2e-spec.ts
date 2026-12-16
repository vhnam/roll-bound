import { randomUUID } from 'node:crypto';

import { INestApplication } from '@nestjs/common';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Test } from '@nestjs/testing';
import type { Pool } from 'pg';

import { type ApiErrorBody, ERROR_CODES } from '@roll-bound/contracts';

import { AppModule } from '#/app.module';
import { type Database, PG_POOL } from '#/core/database/database.constants';
import { ApiError } from '#/core/http/api-error';
import { assertScannerChoice } from '#/modules/scanners/scanner-choice';

// The check reused for lab scanner lists and scan records.
describe('assertScannerChoice (e2e)', () => {
  let app: INestApplication;
  let pool: Pool;
  let db: Database;
  const owner = randomUUID();
  const stranger = randomUUID();
  const scannerIds: string[] = [];

  const addUser = (id: string) =>
    pool.query(
      `INSERT INTO "user" (id, name, email, "emailVerified", "createdAt", "updatedAt", role)
       VALUES ($1, 'Scanner choice', $2, false, now(), now(), 'user')`,
      [id, `scanner-choice-${id}@example.com`]
    );
  const addScanner = async (
    ownerId: string | null,
    status: 'active' | 'archived' = 'active'
  ) => {
    const id = randomUUID();
    scannerIds.push(id);
    await pool.query(
      'INSERT INTO scanners (id, scope, owner_id, name, status) VALUES ($1, $2, $3, $4, $5)',
      [id, ownerId ? 'personal' : 'public', ownerId, 'Choice scanner', status]
    );
    return id;
  };
  const check = (scannerId: string, currentScannerId?: string | null) =>
    db.transaction((transaction) =>
      assertScannerChoice(
        transaction,
        owner,
        'scannerIds',
        scannerId,
        currentScannerId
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
    fields: { scannerIds: 'Choose an available scanner.' },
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
    await pool.query('DELETE FROM scanners WHERE id = ANY($1)', [scannerIds]);
    await pool.query('DELETE FROM "user" WHERE id = ANY($1)', [
      [owner, stranger],
    ]);
    await app.close();
  });

  it('accepts an active public scanner and the caller’s own active scanner', async () => {
    await expect(check(await addScanner(null))).resolves.toBeUndefined();
    await expect(check(await addScanner(owner))).resolves.toBeUndefined();
  });

  it('refuses a missing scanner and another account’s personal scanner', async () => {
    expect(await refusal(check(randomUUID()))).toEqual(refused);
    expect(await refusal(check(await addScanner(stranger)))).toEqual(refused);
  });

  it('restricts public labs to public scanners', async () => {
    const personal = await addScanner(owner);
    const error = await refusal(
      db.transaction((transaction) =>
        assertScannerChoice(transaction, null, 'scannerIds', personal)
      )
    );
    expect(error).toEqual(refused);
    const publicScanner = await addScanner(null);
    await expect(
      db.transaction((transaction) =>
        assertScannerChoice(transaction, null, 'scannerIds', publicScanner)
      )
    ).resolves.toBeUndefined();
  });

  it('refuses a deleted scanner', async () => {
    const id = await addScanner(null);
    await pool.query('UPDATE scanners SET deleted_at = now() WHERE id = $1', [
      id,
    ]);
    expect(await refusal(check(id))).toEqual(refused);
  });

  it('keeps an archived scanner only when the record already has it', async () => {
    const publicScanner = await addScanner(null, 'archived');
    const ownScanner = await addScanner(owner, 'archived');

    expect(await refusal(check(publicScanner))).toEqual(refused);
    expect(await refusal(check(ownScanner, await addScanner(null)))).toEqual(
      refused
    );
    await expect(check(publicScanner, publicScanner)).resolves.toBeUndefined();
    await expect(check(ownScanner, ownScanner)).resolves.toBeUndefined();
  });

  it('names the field it was given, such as a scan’s scannerId', async () => {
    const error = await refusal(
      db.transaction((transaction) =>
        assertScannerChoice(
          transaction,
          owner,
          'scans.0.scannerId',
          randomUUID()
        )
      )
    );
    expect(error.fields).toEqual({
      'scans.0.scannerId': 'Choose an available scanner.',
    });
  });
});
