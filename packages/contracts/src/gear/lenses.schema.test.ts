import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { createLensSchema, updateLensSchema } from './lenses.schema';

const lens = (values: Record<string, unknown> = {}) => ({
  id: randomUUID(),
  brand: ' Nikon ',
  model: 'Nikkor 50mm f/1.8',
  nickname: null,
  mountId: randomUUID(),
  focalMinMm: 50,
  focalMaxMm: 50,
  maxApertureWide: 1.8,
  maxApertureTele: null,
  ...values,
});

const issuePaths = (input: unknown) =>
  createLensSchema
    .safeParse(input)
    .error?.issues.map((issue) => issue.path.join('.'));

describe('createLensSchema', () => {
  it('fills the omitted inventory fields and trims text', () => {
    expect(createLensSchema.parse(lens())).toMatchObject({
      brand: 'Nikon',
      serialNumber: null,
      ownership: 'owned',
      favorite: false,
      purchaseDate: null,
      purchasePrice: null,
      condition: null,
      notes: null,
      apertures: [],
    });
  });

  it('saves blank optional text and whitespace-only notes as null', () => {
    expect(
      createLensSchema.parse(lens({ nickname: '  ', notes: ' \n\n ' }))
    ).toMatchObject({ nickname: null, notes: null });
  });

  it('accepts Other as a null mount, and a variable-aperture zoom', () => {
    expect(
      createLensSchema.safeParse(
        lens({
          mountId: null,
          focalMinMm: 35,
          focalMaxMm: 70,
          maxApertureWide: 3.5,
          maxApertureTele: 4.5,
        })
      ).success
    ).toBe(true);
  });

  it('refuses an omitted mount', () => {
    const { mountId: _, ...withoutMount } = lens();
    expect(issuePaths(withoutMount)).toEqual(['mountId']);
  });

  it('refuses a reversed focal range and an aperture range on a prime', () => {
    expect(issuePaths(lens({ focalMinMm: 70, focalMaxMm: 35 }))).toEqual([
      'focalMaxMm',
    ]);
    expect(issuePaths(lens({ maxApertureTele: 4 }))).toEqual([
      'maxApertureTele',
    ]);
  });

  it('refuses zero, negative and missing optics', () => {
    expect(issuePaths(lens({ focalMinMm: 0, maxApertureWide: -2 }))).toEqual([
      'focalMinMm',
      'maxApertureWide',
    ]);
  });

  it('refuses markings out of order, repeated or wider than the lens', () => {
    expect(issuePaths(lens({ apertures: [1.8, 2.8, 2.8, 2] }))).toEqual([
      'apertures.2',
      'apertures.3',
    ]);
    expect(issuePaths(lens({ apertures: [1.4, 2] }))).toEqual(['apertures.0']);
  });

  it('refuses an unpaired price and a lowercase currency', () => {
    expect(issuePaths(lens({ purchasePrice: { amount: '120' } }))).toEqual([
      'purchasePrice.currency',
    ]);
    expect(
      issuePaths(lens({ purchasePrice: { amount: '120.50', currency: 'eur' } }))
    ).toEqual(['purchasePrice.currency']);
  });

  it('refuses notes over 2,000 characters and server-controlled fields', () => {
    expect(issuePaths(lens({ notes: 'x'.repeat(2001) }))).toEqual(['notes']);
    expect(
      createLensSchema.safeParse(lens({ notes: 'x'.repeat(2000) })).success
    ).toBe(true);
    expect(issuePaths(lens({ version: 3, ownerId: 'someone' }))).toEqual(['']);
  });

  it('keeps text that looks like HTML as text', () => {
    const notes = '<b>x</b><script>alert(1)</script>';
    expect(createLensSchema.parse(lens({ notes })).notes).toBe(notes);
  });
});

describe('purchaseDate', () => {
  const daysFromNow = (days: number) =>
    new Date(Date.now() + days * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

  it('accepts today, and tomorrow in UTC for time zones ahead of it', () => {
    expect(issuePaths(lens({ purchaseDate: daysFromNow(0) }))).toBeUndefined();
    expect(issuePaths(lens({ purchaseDate: daysFromNow(1) }))).toBeUndefined();
  });

  it('refuses a later day', () => {
    expect(issuePaths(lens({ purchaseDate: daysFromNow(2) }))).toEqual([
      'purchaseDate',
    ]);
  });
});

describe('updateLensSchema', () => {
  it('needs every writable field and the expected version', () => {
    const { id: _, ...withoutId } = lens();
    const result = updateLensSchema.safeParse({
      ...withoutId,
      expectedVersion: 1,
    });

    expect(result.error?.issues.map((issue) => issue.path.join('.'))).toEqual([
      'serialNumber',
      'ownership',
      'favorite',
      'purchaseDate',
      'purchasePrice',
      'condition',
      'notes',
      'apertures',
    ]);
  });
});
