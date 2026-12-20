import { execSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import pg from 'pg';
import request from 'supertest';
import type { App } from 'supertest/types';

import type { AdminFilmStock, FilmStock } from '@roll-bound/contracts';

// Deploys into a database of its own, so the shared e2e catalog is never touched.
const sharedUrl = process.env.DATABASE_URL!;
const databaseName = `seed_e2e_${randomUUID().replaceAll('-', '')}`;
const databaseUrl = new URL(sharedUrl);
databaseUrl.pathname = `/${databaseName}`;

const root = join(import.meta.dirname, '..');
const deploy = () =>
  execSync('pnpm auth:migrate && pnpm db:migrate', {
    cwd: root,
    env: { ...process.env, DATABASE_URL: databaseUrl.toString() },
    stdio: 'pipe',
  });

const onShared = async (statement: string) => {
  const client = new pg.Client({ connectionString: sharedUrl });
  await client.connect();
  try {
    await client.query(statement);
  } finally {
    await client.end();
  }
};

const PORTRA_400 = '6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a02';
const GOLD_200 = '6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a05';
const HP5_PLUS = '6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a14';
const KENTMERE_400 = '6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a24';
const FOMAPAN_100 = '6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a25';

describe('starter film catalog (e2e)', () => {
  let app: INestApplication<App>;
  let pool: pg.Pool;
  let origin: string;
  let photographer: string[];
  let administrator: string[];

  const http = () => request(app.getHttpServer());
  const signUp = async (email: string) => {
    const response = await http()
      .post('/api/auth/sign-up/email')
      .set('Origin', origin)
      .send({ name: 'Seed', email, password: 'film-stocks-password' })
      .expect(200);
    return response.headers['set-cookie'] as unknown as string[];
  };
  const list = async (): Promise<FilmStock[]> =>
    (await http().get('/api/film-stocks').set('Cookie', photographer)).body;
  const adminList = async (): Promise<AdminFilmStock[]> =>
    (await http().get('/api/admin/film-stocks').set('Cookie', administrator))
      .body;
  const adminUpdate = (
    stock: AdminFilmStock,
    changes: Record<string, unknown>
  ) => {
    const {
      id,
      scope: _scope,
      version,
      originalStock: _original,
      rollCount: _rollCount,
      ...fields
    } = stock;
    return http()
      .put(`/api/admin/film-stocks/${id}`)
      .set('Origin', origin)
      .set('Cookie', administrator)
      .send({ ...fields, ...changes, expectedVersion: version })
      .expect(200);
  };
  const reseed = async () => {
    const migration = readdirSync(join(root, 'migrations')).find((name) =>
      name.endsWith('_seed-film-stocks')
    )!;
    await pool.query(
      readFileSync(join(root, 'migrations', migration, 'migration.sql'), 'utf8')
    );
  };

  beforeAll(async () => {
    await onShared(`CREATE DATABASE "${databaseName}"`);
    deploy();
    // The env module reads DATABASE_URL when first imported.
    process.env.DATABASE_URL = databaseUrl.toString();
    const { AppModule } = await import('#/app.module');
    const { env } = await import('#/core/config/env');
    const { PG_POOL } = await import('#/core/database/database.constants');
    origin = env.BETTER_AUTH_TRUSTED_ORIGINS[0]!;
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication({ bodyParser: false });
    await app.init();
    pool = app.get<pg.Pool>(PG_POOL);
    photographer = await signUp('photographer@example.com');
    administrator = await signUp('administrator@example.com');
    await pool.query(`UPDATE "user" SET role = 'admin' WHERE email = $1`, [
      'administrator@example.com',
    ]);
  }, 120_000);

  afterAll(async () => {
    await app?.close();
    await onShared(`DROP DATABASE IF EXISTS "${databaseName}" WITH (FORCE)`);
  });

  it('offers common stocks with formats and process ISO after a fresh deployment', async () => {
    const stocks = await list();
    expect(stocks.length).toBeGreaterThanOrEqual(30);
    expect(stocks.length).toBeLessThanOrEqual(50);
    expect(new Set(stocks.map((stock) => stock.brand))).toEqual(
      new Set(['CineStill', 'Foma', 'Fujifilm', 'Ilford', 'Kentmere', 'Kodak'])
    );
    const byId = new Map(stocks.map((stock) => [stock.id, stock]));
    expect(byId.get(PORTRA_400)).toMatchObject({
      brand: 'Kodak',
      name: 'Portra 400 (Ektacolor Pro 400)',
      scope: 'public',
      status: 'active',
      formats: ['135', '120', 'sheet'],
      boxIso: { min: 400, max: 400, label: '400' },
      processRecommendations: [
        { process: 'C-41', recommendedShootingIso: 400 },
      ],
    });
    expect(byId.get(GOLD_200)).toMatchObject({
      name: 'Gold 200',
      formats: ['135', '120'],
      processRecommendations: [
        { process: 'C-41', recommendedShootingIso: 200 },
      ],
    });
    expect(byId.get(HP5_PLUS)).toMatchObject({
      brand: 'Ilford',
      name: 'HP5 Plus',
      formats: ['135', '120', 'sheet'],
      processRecommendations: [
        { process: 'blackAndWhite', recommendedShootingIso: 400 },
      ],
    });
  });

  it('keeps edits, archives and personal stocks on a repeat deployment', async () => {
    const seeded = await adminList();
    const find = (id: string) => seeded.find((stock) => stock.id === id)!;
    await adminUpdate(find(PORTRA_400), { name: 'Portra 400 corrected' });
    await adminUpdate(find(GOLD_200), { status: 'archived' });
    await http()
      .post('/api/film-stocks')
      .set('Origin', origin)
      .set('Cookie', photographer)
      .send({ id: randomUUID(), brand: 'Ilford', name: 'HP5 Plus' })
      .expect(201);
    const before = { admin: await adminList(), own: await list() };

    deploy();
    await reseed();

    expect(await adminList()).toEqual(before.admin);
    expect(await list()).toEqual(before.own);
  }, 60_000);

  it('does not duplicate a stock an administrator already added', async () => {
    const id = randomUUID();
    await pool.query('DELETE FROM film_stocks WHERE id = $1', [HP5_PLUS]);
    await pool.query(
      `INSERT INTO film_stocks (id, scope, brand, name, status)
       VALUES ($1, 'public', 'ILFORD', ' hp5  plus ', 'archived')`,
      [id]
    );

    await reseed();

    const matches = (await adminList()).filter((stock) =>
      /hp5/i.test(stock.name)
    );
    expect(matches.map((stock) => stock.id)).toEqual([id]);
  });

  it('recognizes the other ways a stock is commonly written', async () => {
    // HP5 Plus, Kentmere Pan 400 and Fomapan 100.
    const seeded = [HP5_PLUS, KENTMERE_400, FOMAPAN_100];
    await pool.query(
      `DELETE FROM film_stocks WHERE scope = 'public'
       AND (id = ANY($1) OR lower(name) LIKE '%hp5%')`,
      [seeded]
    );
    for (const [brand, name] of [
      ['Ilford', 'HP5+'],
      ['Harman', 'Kentmere 400'],
      ['Foma', '100'],
    ])
      await pool.query(
        `INSERT INTO film_stocks (id, scope, brand, name, status)
         VALUES ($1, 'public', $2, $3, 'active')`,
        [randomUUID(), brand, name]
      );

    await reseed();

    const ids = (await adminList()).map((stock) => stock.id);
    expect(ids.filter((id) => seeded.includes(id))).toEqual([]);
  });
});
