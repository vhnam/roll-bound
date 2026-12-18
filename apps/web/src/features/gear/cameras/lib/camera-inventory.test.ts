import { describe, expect, it } from 'vitest';

import type { Camera } from '#/features/gear/cameras/queries';

import { FILM_FORMAT_LABELS } from '#/shared/constants/film-format-labels';

import {
  cameraInventoryFields,
  compareLens,
  formatChoices,
  lensOf,
} from './camera-inventory';

const base = {
  version: 1,
  canDelete: true,
  brand: 'Nikon',
  model: 'S2',
  nickname: null,
  serialNumber: null,
  ownership: 'owned',
  favorite: false,
  purchaseDate: null,
  purchasePrice: null,
  condition: null,
  notes: null,
  format: '35mm',
  shutterSpeeds: [],
  hasBulb: false,
  hasTime: false,
} as const;

const interchangeable = (fields: Partial<Camera> = {}): Camera =>
  ({
    ...base,
    id: 'a',
    lensType: 'interchangeable',
    mountId: 'mount-s',
    mountName: 'S',
    builtInLens: null,
    ...fields,
  }) as Camera;

const fixed = (fields: Partial<Camera> = {}): Camera =>
  ({
    ...base,
    id: 'b',
    brand: 'Canon',
    model: 'Canonet QL17',
    lensType: 'fixed',
    mountId: null,
    mountName: null,
    builtInLens: {
      name: 'Canon Lens 40mm f/1.7',
      focalMinMm: 40,
      focalMaxMm: 40,
      maxApertureWide: 1.7,
      maxApertureTele: null,
      apertures: [],
      serialNumber: '987654',
    },
    ...fields,
  }) as Camera;

describe('camera list rules', () => {
  it('names the mount, Unknown mount and a built-in lens', () => {
    expect(lensOf(interchangeable())).toEqual({ kind: 'mount', name: 'S' });
    expect(lensOf(interchangeable({ mountId: null, mountName: null }))).toEqual(
      { kind: 'unknownMount' }
    );
    expect(lensOf(fixed())).toEqual({
      kind: 'builtIn',
      focal: '40 mm',
      aperture: 'f/1.7',
    });
  });

  it('orders mounts, then Unknown mount, then built-in lenses', () => {
    const other = interchangeable({ id: 'c', mountId: null, mountName: null });
    const sMount = interchangeable();
    const builtIn = fixed();
    expect([builtIn, other, sMount].sort(compareLens)).toEqual([
      sMount,
      other,
      builtIn,
    ]);
  });

  it('searches both serial numbers of a fixed-lens camera', () => {
    expect(
      cameraInventoryFields(fixed({ serialNumber: '123456' })).serialNumber
    ).toBe('123456 987654');
  });

  it('lists only formats in use, in the format list order', () => {
    expect(
      formatChoices(
        [
          interchangeable({ format: '120' }),
          fixed(),
          interchangeable({ format: '120' }),
        ],
        FILM_FORMAT_LABELS
      )
    ).toEqual([
      { value: '35mm', label: '135 (35 mm)' },
      { value: '120', label: '120' },
    ]);
  });
});
