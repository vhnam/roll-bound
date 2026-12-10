import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { createCameraSchema, updateCameraSchema } from './cameras.schema';

const builtInLens = (values: Record<string, unknown> = {}) => ({
  name: 'Canon Lens 40mm f/1.7',
  focalMinMm: 40,
  focalMaxMm: 40,
  maxApertureWide: 1.7,
  maxApertureTele: null,
  ...values,
});
const fixedCamera = (values: Record<string, unknown> = {}) => ({
  id: randomUUID(),
  brand: 'Canon',
  model: 'Canonet QL17',
  nickname: null,
  format: '35mm',
  lensType: 'fixed',
  mountId: null,
  builtInLens: builtInLens(),
  ...values,
});
const interchangeableCamera = (values: Record<string, unknown> = {}) => ({
  id: randomUUID(),
  brand: 'Nikon',
  model: 'S2',
  nickname: null,
  format: '35mm',
  lensType: 'interchangeable',
  mountId: randomUUID(),
  builtInLens: null,
  ...values,
});

const issuePaths = (input: unknown) =>
  createCameraSchema
    .safeParse(input)
    .error?.issues.map((issue) => issue.path.join('.'));

describe('createCameraSchema', () => {
  it('fills the omitted settings of both camera types', () => {
    expect(createCameraSchema.parse(fixedCamera())).toMatchObject({
      shutterSpeeds: [],
      hasBulb: false,
      hasTime: false,
      builtInLens: { apertures: [], serialNumber: null },
    });
    expect(
      createCameraSchema.parse(interchangeableCamera({ mountId: null }))
    ).toMatchObject({ mountId: null, shutterSpeeds: [] });
  });

  it('refuses a fixed-lens camera with a mount or without its lens', () => {
    expect(issuePaths(fixedCamera({ mountId: randomUUID() }))).toEqual([
      'mountId',
    ]);
    expect(issuePaths(fixedCamera({ builtInLens: null }))).toEqual([
      'builtInLens',
    ]);
  });

  it('refuses an interchangeable camera with a built-in lens or no mount key', () => {
    expect(
      issuePaths(interchangeableCamera({ builtInLens: builtInLens() }))
    ).toEqual(['builtInLens']);
    const { mountId: _, ...withoutMount } = interchangeableCamera();
    expect(issuePaths(withoutMount)).toEqual(['mountId']);
  });

  it('refuses an unknown format and lens type', () => {
    expect(issuePaths(fixedCamera({ format: 'digital' }))).toEqual(['format']);
    expect(issuePaths(fixedCamera({ lensType: 'builtIn' }))).toEqual([
      'lensType',
    ]);
  });

  it('checks the built-in lens optics and markings', () => {
    expect(
      issuePaths(
        fixedCamera({ builtInLens: builtInLens({ maxApertureTele: 2 }) })
      )
    ).toEqual(['builtInLens.maxApertureTele']);
    expect(
      issuePaths(
        fixedCamera({
          builtInLens: builtInLens({
            apertures: [1.7, 2, 2.8, 4, 5.6, 8, 11, 16],
          }),
        })
      )
    ).toBeUndefined();
  });

  it('accepts shutter speeds from longest to shortest, with B and T', () => {
    const speeds = ['1/1', '1/2', '1/4', '1/8', '1/15', '1/30', '1/60'];
    expect(
      createCameraSchema.parse(
        fixedCamera({
          shutterSpeeds: [
            '2/1',
            ...speeds.slice(0, 1),
            '7/10',
            ...speeds.slice(1),
            '1/300',
          ],
          hasBulb: true,
          hasTime: true,
        })
      )
    ).toMatchObject({ hasBulb: true, hasTime: true });
  });

  it('refuses unreduced, malformed, repeated and unordered speeds', () => {
    expect(issuePaths(fixedCamera({ shutterSpeeds: ['2/4'] }))).toEqual([
      'shutterSpeeds.0',
    ]);
    expect(
      issuePaths(fixedCamera({ shutterSpeeds: ['1/0', '0/1', '2', '1/2s'] }))
    ).toEqual([
      'shutterSpeeds.0',
      'shutterSpeeds.1',
      'shutterSpeeds.2',
      'shutterSpeeds.3',
    ]);
    expect(
      issuePaths(fixedCamera({ shutterSpeeds: ['1/125', '1/125', '1/60'] }))
    ).toEqual(['shutterSpeeds.1', 'shutterSpeeds.2']);
  });
});

describe('updateCameraSchema', () => {
  it('needs the expected version and every setting', () => {
    const { id: _, ...withoutId } = interchangeableCamera();
    const paths = updateCameraSchema
      .safeParse({ ...withoutId, expectedVersion: 0 })
      .error?.issues.map((issue) => issue.path.join('.'));

    expect(paths).toEqual(
      expect.arrayContaining([
        'expectedVersion',
        'shutterSpeeds',
        'hasBulb',
        'hasTime',
      ])
    );
    expect(paths).not.toContain('id');
  });
});
