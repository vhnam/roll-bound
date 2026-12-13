import { describe, expect, it } from 'vitest';

import {
  COLOR_BALANCES,
  FILM_PROCESSES,
  FILM_PRODUCTION_STATUSES,
  FILM_STOCK_STATUSES,
  FILM_TYPES,
  MOTION_PICTURE_FILM_FORMATS,
  STILL_FILM_FORMATS,
} from '#/common/film-stocks.constants';

import {
  createFilmStockSchema,
  filmStockFieldsSchema,
  filmStockSchema,
  getDefaultShootingIso,
  updateFilmStockSchema,
} from './film-stocks.schema';

const minimalStock = { brand: ' Kodak ', name: ' Portra 400 ' };

const savedStock = (overrides: Record<string, unknown> = {}) => ({
  ...filmStockFieldsSchema.parse(minimalStock),
  id: 'bb99be5c-e4f3-48bb-81a2-491e4501c530',
  scope: 'public',
  status: 'active',
  version: 1,
  ...overrides,
});

const issuePaths = (input: unknown) =>
  filmStockFieldsSchema
    .safeParse(input)
    .error?.issues.map((issue) => issue.path.join('.'));

describe('filmStockFieldsSchema', () => {
  it('trims required text and defaults optional fields', () => {
    expect(filmStockFieldsSchema.parse(minimalStock)).toEqual({
      brand: 'Kodak',
      name: 'Portra 400',
      manufacturer: null,
      originalStockId: null,
      filmType: null,
      formatFamily: 'still',
      boxIso: null,
      formats: [],
      motionPictureFormats: [],
      processRecommendations: [],
      colorBalance: 'unspecified',
      productionStatus: 'unknown',
      description: null,
      productWebsite: null,
    });
  });

  it('requires brand and name and enforces their text limits', () => {
    expect(issuePaths({ ...minimalStock, brand: '  ' })).toContain('brand');
    expect(issuePaths({ ...minimalStock, name: '' })).toContain('name');
    expect(issuePaths({ ...minimalStock, brand: 'x'.repeat(201) })).toContain(
      'brand'
    );
    expect(issuePaths({ ...minimalStock, name: 'x'.repeat(201) })).toContain(
      'name'
    );
    expect(
      filmStockFieldsSchema.safeParse({
        ...minimalStock,
        manufacturer: 'x'.repeat(200),
      }).success
    ).toBe(true);
    expect(
      issuePaths({ ...minimalStock, manufacturer: 'x'.repeat(201) })
    ).toContain('manufacturer');
  });

  it('accepts every catalog value and rejects unknown values', () => {
    for (const filmType of FILM_TYPES) {
      expect(
        filmStockFieldsSchema.safeParse({ ...minimalStock, filmType }).success
      ).toBe(true);
    }
    for (const size of STILL_FILM_FORMATS) {
      expect(
        filmStockFieldsSchema.safeParse({ ...minimalStock, formats: [size] })
          .success
      ).toBe(true);
    }
    for (const format of MOTION_PICTURE_FILM_FORMATS) {
      expect(
        filmStockFieldsSchema.safeParse({
          ...minimalStock,
          formatFamily: 'motionPicture',
          motionPictureFormats: [format],
        }).success
      ).toBe(true);
    }
    for (const process of FILM_PROCESSES) {
      expect(
        filmStockFieldsSchema.safeParse({
          ...minimalStock,
          processRecommendations: [{ process }],
        }).success
      ).toBe(true);
    }
    for (const colorBalance of COLOR_BALANCES) {
      expect(
        filmStockFieldsSchema.safeParse({ ...minimalStock, colorBalance })
          .success
      ).toBe(true);
    }
    for (const productionStatus of FILM_PRODUCTION_STATUSES) {
      expect(
        filmStockFieldsSchema.safeParse({ ...minimalStock, productionStatus })
          .success
      ).toBe(true);
    }

    expect(issuePaths({ ...minimalStock, filmType: 'infrared' })).toContain(
      'filmType'
    );
    expect(issuePaths({ ...minimalStock, formats: ['large'] })).toContain(
      'formats.0'
    );
    expect(
      issuePaths({ ...minimalStock, motionPictureFormats: ['large'] })
    ).toContain('motionPictureFormats.0');
    expect(
      issuePaths({
        ...minimalStock,
        processRecommendations: [{ process: 'D-76' }],
      })
    ).toContain('processRecommendations.0.process');
    expect(issuePaths({ ...minimalStock, colorBalance: 'auto' })).toContain(
      'colorBalance'
    );
    expect(
      issuePaths({ ...minimalStock, productionStatus: 'planned' })
    ).toContain('productionStatus');
  });

  it('accepts single Box ISO and range endpoints', () => {
    expect(
      filmStockFieldsSchema.safeParse({
        ...minimalStock,
        boxIso: { min: 1, max: 25600 },
      }).success
    ).toBe(true);
    expect(
      filmStockFieldsSchema.safeParse({
        ...minimalStock,
        boxIso: { min: 320, max: 320, label: '320D' },
      }).data?.boxIso
    ).toEqual({ min: 320, max: 320, label: '320D' });
  });

  it('validates Box ISO bounds and order', () => {
    expect(
      issuePaths({ ...minimalStock, boxIso: { min: 800, max: 400 } })
    ).toContain('boxIso.max');
    expect(
      issuePaths({ ...minimalStock, boxIso: { min: 0, max: 200 } })
    ).toContain('boxIso.min');
    expect(
      issuePaths({ ...minimalStock, boxIso: { min: 100, max: 25601 } })
    ).toContain('boxIso.max');
  });

  it('prefills shooting ISO from Box ISO using the geometric midpoint', () => {
    expect(getDefaultShootingIso({ min: 200, max: 200 })).toBe(200);
    expect(getDefaultShootingIso({ min: 100, max: 400 })).toBe(200);
    expect(getDefaultShootingIso({ min: 50, max: 200 })).toBe(100);
    expect(getDefaultShootingIso(null)).toBeNull();
  });

  it('accepts minimal personal stock creation and versioned updates', () => {
    const id = 'bb99be5c-e4f3-48bb-81a2-491e4501c530';
    expect(createFilmStockSchema.parse({ ...minimalStock, id })).toMatchObject({
      id,
      brand: 'Kodak',
      name: 'Portra 400',
      boxIso: null,
    });
    expect(
      updateFilmStockSchema.parse({
        ...filmStockFieldsSchema.parse(minimalStock),
        status: 'archived',
        expectedVersion: 1,
      })
    ).toMatchObject({ status: 'archived', expectedVersion: 1 });
    expect(
      updateFilmStockSchema.safeParse({
        ...filmStockFieldsSchema.parse(minimalStock),
        status: 'active',
        expectedVersion: 0,
      }).success
    ).toBe(false);
  });

  it('limits descriptions and accepts HTTPS product websites only', () => {
    expect(
      filmStockFieldsSchema.safeParse({
        ...minimalStock,
        description: 'x'.repeat(2000),
        productWebsite: 'https://example.com/product',
      }).success
    ).toBe(true);
    expect(
      issuePaths({ ...minimalStock, description: 'x'.repeat(2001) })
    ).toContain('description');
    expect(
      issuePaths({ ...minimalStock, productWebsite: 'http://example.com' })
    ).toContain('productWebsite');
    expect(
      issuePaths({ ...minimalStock, productWebsite: 'https://not a url' })
    ).toContain('productWebsite');
    expect(
      issuePaths({
        ...minimalStock,
        productWebsite: `https://example.com/${'x'.repeat(500)}`,
      })
    ).toContain('productWebsite');
  });

  it('keeps scope, status, and owner fields outside writable fields', () => {
    expect(
      issuePaths({
        ...minimalStock,
        scope: 'personal',
        status: 'archived',
        ownerId: 'user-id',
      })
    ).toEqual(['']);

    for (const scope of ['public', 'personal'] as const) {
      for (const status of FILM_STOCK_STATUSES) {
        expect(
          filmStockSchema.safeParse(savedStock({ scope, status })).success
        ).toBe(true);
      }
    }

    expect(
      filmStockSchema.safeParse(savedStock({ scope: 'shared' })).success
    ).toBe(false);
    expect(
      filmStockSchema.safeParse(savedStock({ status: 'deleted' })).success
    ).toBe(false);
    expect(
      filmStockSchema.safeParse(savedStock({ ownerId: 'user-id' })).success
    ).toBe(false);
  });
});
