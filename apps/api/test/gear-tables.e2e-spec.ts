import { randomUUID } from 'node:crypto';

import { asc, eq, inArray } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import type { Pool, PoolClient } from 'pg';

import { createPool } from '@/core/database/pool.factory';
import { cameras } from '@/modules/gear/cameras/cameras.table';
import { gearIdReservations } from '@/modules/gear/common/gear-id-reservations.table';
import { lenses } from '@/modules/gear/lenses/lenses.table';
import { mountNames, mounts } from '@/modules/gear/mounts/mounts.table';

// Needs `pnpm db:migrate`. Each test runs in a transaction that is rolled back.
describe('Gear tables (e2e)', () => {
  let pool: Pool;
  let client: PoolClient;
  let db: ReturnType<typeof drizzle<Record<string, never>, PoolClient>>;
  const ownerId = `gear-${randomUUID()}`;

  const lens = (values: Partial<typeof lenses.$inferInsert> = {}) => ({
    ownerId,
    id: randomUUID(),
    brand: 'Nikon',
    model: 'Nikkor 50mm f/1.8',
    focalMinMm: 50,
    focalMaxMm: 50,
    maxApertureWide: 1.8,
    ...values,
  });
  const fixedCamera = (values: Partial<typeof cameras.$inferInsert> = {}) => ({
    ownerId,
    id: randomUUID(),
    brand: 'Canon',
    model: 'Canonet QL17',
    format: '35mm' as const,
    lensType: 'fixed' as const,
    builtInLensName: 'Canon Lens 40mm f/1.7',
    builtInFocalMinMm: 40,
    builtInFocalMaxMm: 40,
    builtInMaxApertureWide: 1.7,
    builtInApertures: [1.7, 2, 2.8],
    ...values,
  });
  // Drizzle wraps the pg error; its cause names the constraint.
  const violates = (constraint: string) => ({ cause: { constraint } });

  beforeAll(() => {
    pool = createPool();
  });
  afterAll(async () => {
    await pool.end();
  });

  beforeEach(async () => {
    client = await pool.connect();
    await client.query('BEGIN');
    await client.query(
      `INSERT INTO "user" (id, name, email, "emailVerified", "createdAt", "updatedAt")
       VALUES ($1, 'Gear test', $2, false, now(), now())`,
      [ownerId, `${ownerId}@example.com`]
    );
    db = drizzle({ client });
  });
  afterEach(async () => {
    await client.query('ROLLBACK');
    client.release();
  });

  it('seeds the 22 approved mounts in order', async () => {
    const rows = await db
      .select({ name: mountNames.displayName, formats: mounts.formats })
      .from(mounts)
      .innerJoin(mountNames, eq(mountNames.mountId, mounts.id))
      .where(eq(mountNames.isPrimary, true))
      .orderBy(asc(mounts.position));

    expect(rows).toHaveLength(22);
    expect(rows[0]).toEqual({ name: 'M', formats: ['35mm'] });
    expect(rows.at(-1)).toEqual({ name: 'Bronica SQ', formats: ['120'] });
    expect(rows.filter((row) => row.formats.includes('120'))).toHaveLength(7);
  });

  it('finds LTM by its aliases', async () => {
    const rows = await db
      .select({ name: mountNames.displayName, mountId: mountNames.mountId })
      .from(mountNames)
      .where(inArray(mountNames.normalizedName, ['ltm', 'm39', 'l39']));

    expect(rows).toHaveLength(3);
    expect(new Set(rows.map((row) => row.mountId)).size).toBe(1);
    expect(new Set(rows.map((row) => row.name))).toEqual(
      new Set(['LTM', 'M39', 'L39'])
    );
  });

  it('refuses a name that another mount already has', async () => {
    const [ltm] = await db
      .select({ mountId: mountNames.mountId })
      .from(mountNames)
      .where(eq(mountNames.normalizedName, 'ltm'));

    await expect(
      db.insert(mountNames).values({
        normalizedName: 'm42',
        displayName: 'M42',
        mountId: ltm!.mountId,
      })
    ).rejects.toMatchObject(violates('mount_names_normalized_name_index'));
  });

  it('lets a deleted name be used again', async () => {
    const [m42] = await db
      .update(mountNames)
      .set({ deletedAt: new Date() })
      .where(eq(mountNames.normalizedName, 'm42'))
      .returning({ mountId: mountNames.mountId });

    await db.insert(mountNames).values({
      normalizedName: 'm42',
      displayName: 'M42',
      mountId: m42!.mountId,
      isPrimary: true,
    });
  });

  it('saves a fixed-lens camera, an interchangeable camera and a zoom', async () => {
    const [nikonS] = await db
      .select({ mountId: mountNames.mountId })
      .from(mountNames)
      .where(eq(mountNames.normalizedName, 'nikon s'));

    await db.insert(cameras).values(fixedCamera());
    await db.insert(cameras).values({
      ownerId,
      id: randomUUID(),
      brand: 'Nikon',
      model: 'S2',
      format: '35mm',
      lensType: 'interchangeable',
      mountId: nikonS!.mountId,
    });
    await db.insert(lenses).values(
      lens({
        focalMinMm: 35,
        focalMaxMm: 70,
        maxApertureWide: 3.5,
        maxApertureTele: 4.5,
        purchasePriceAmount: '120.50',
        purchasePriceCurrency: 'EUR',
      })
    );
  });

  it('refuses a fixed-lens camera with a mount', async () => {
    const [mount] = await db.select({ id: mounts.id }).from(mounts).limit(1);

    await expect(
      db.insert(cameras).values(fixedCamera({ mountId: mount!.id }))
    ).rejects.toMatchObject(violates('cameras_lens_type_check'));
  });

  it('refuses an interchangeable camera with built-in lens details', async () => {
    await expect(
      db.insert(cameras).values({
        ownerId,
        id: randomUUID(),
        brand: 'Nikon',
        model: 'S2',
        format: '35mm',
        lensType: 'interchangeable',
        builtInSerialNumber: '987654',
      })
    ).rejects.toMatchObject(violates('cameras_lens_type_check'));
  });

  it('refuses an aperture range on a prime', async () => {
    await expect(
      db.insert(lenses).values(lens({ maxApertureTele: 4 }))
    ).rejects.toMatchObject(violates('lenses_optics_check'));
  });

  it('refuses a reversed focal range', async () => {
    await expect(
      db.insert(lenses).values(lens({ focalMinMm: 70, focalMaxMm: 35 }))
    ).rejects.toMatchObject(violates('lenses_optics_check'));
  });

  it('refuses an amount without a currency', async () => {
    await expect(
      db.insert(lenses).values(lens({ purchasePriceAmount: '100' }))
    ).rejects.toMatchObject(violates('lenses_purchase_price_check'));
  });

  it('refuses a lowercase currency', async () => {
    await expect(
      db
        .insert(lenses)
        .values(
          lens({ purchasePriceAmount: '100', purchasePriceCurrency: 'eur' })
        )
    ).rejects.toMatchObject(violates('lenses_purchase_price_check'));
  });

  it('refuses gear of an unknown owner', async () => {
    await expect(
      db.insert(lenses).values(lens({ ownerId: 'nobody' }))
    ).rejects.toMatchObject(violates('lenses_owner_id_user_id_fkey'));
  });

  it('refuses a second reservation of one ID', async () => {
    const reservation = {
      ownerId,
      collection: 'lenses' as const,
      itemId: randomUUID(),
    };
    await db.insert(gearIdReservations).values(reservation);

    await expect(
      db.insert(gearIdReservations).values(reservation)
    ).rejects.toMatchObject(violates('gear_id_reservations_pkey'));
  });

  it('deletes gear and reservations with the account', async () => {
    const item = lens();
    await db.insert(lenses).values(item);
    await db
      .insert(gearIdReservations)
      .values({ ownerId, collection: 'lenses', itemId: item.id });

    await client.query('DELETE FROM "user" WHERE id = $1', [ownerId]);

    expect(
      await db.select().from(lenses).where(eq(lenses.ownerId, ownerId))
    ).toEqual([]);
    expect(
      await db
        .select()
        .from(gearIdReservations)
        .where(eq(gearIdReservations.ownerId, ownerId))
    ).toEqual([]);
  });
});
