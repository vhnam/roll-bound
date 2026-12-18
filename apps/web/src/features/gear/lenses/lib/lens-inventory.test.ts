import { describe, expect, it } from 'vitest';

import type { Lens } from '#/features/gear/lenses/queries';
import { type Mount } from '#/features/gear/mounts';

import {
  compareFocalLength,
  compareMount,
  mountChoices,
} from './lens-inventory';

const lens = (fields: Partial<Lens>): Lens => ({
  id: '00000000-0000-4000-8000-000000000000',
  version: 1,
  canDelete: true,
  brand: 'Nikon',
  model: 'Nikkor 50mm f/1.8',
  nickname: null,
  serialNumber: null,
  ownership: 'owned',
  favorite: false,
  purchaseDate: null,
  purchasePrice: null,
  condition: null,
  notes: null,
  mountId: 'mount-f',
  mountName: 'Nikon F',
  focalMinMm: 50,
  focalMaxMm: 50,
  maxApertureWide: 1.8,
  maxApertureTele: null,
  apertures: [],
  ...fields,
});

describe('order and labels', () => {
  it('orders focal length by the short end, then the long end', () => {
    const fifty = lens({ id: 'a' });
    const zoom = lens({ id: 'b', focalMinMm: 35, focalMaxMm: 70 });
    const wideZoom = lens({ id: 'c', focalMinMm: 35, focalMaxMm: 105 });
    expect([fifty, wideZoom, zoom].sort(compareFocalLength)).toEqual([
      zoom,
      wideZoom,
      fifty,
    ]);
  });

  it('puts Unknown mount last in mount order', () => {
    const other = lens({ id: 'a', mountId: null, mountName: null });
    const leica = lens({ id: 'b', mountId: 'mount-m', mountName: 'M' });
    expect([other, leica].sort(compareMount)).toEqual([leica, other]);
  });
});

describe('mountChoices', () => {
  it('lists only mounts in use, in mount list order, then Unknown mount', () => {
    const mounts: Mount[] = [
      {
        id: 'mount-m',
        name: 'M',
        description: null,
      },
      {
        id: 'mount-f',
        name: 'Nikon F',
        description: null,
      },
    ];
    const items = [
      lens({ id: 'a', mountId: null, mountName: null }),
      lens({ id: 'b' }),
      lens({ id: 'c', mountId: 'mount-m', mountName: 'M' }),
      lens({ id: 'd' }),
    ];
    expect(mountChoices(items, mounts, 'unknown', 'Unknown mount')).toEqual([
      { value: 'mount-m', label: 'M' },
      { value: 'mount-f', label: 'Nikon F' },
      { value: 'unknown', label: 'Unknown mount' },
    ]);
  });
});
