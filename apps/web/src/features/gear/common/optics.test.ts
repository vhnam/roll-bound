import { describe, expect, it } from 'vitest';

import {
  formatFocalLength,
  formatMaxAperture,
  parseFocalLength,
  parseMaxAperture,
} from './optics';

describe('optics display', () => {
  it('shows a prime as one value and a zoom as a range', () => {
    const prime = {
      focalMinMm: 50,
      focalMaxMm: 50,
      maxApertureWide: 1.8,
      maxApertureTele: null,
    };
    const zoom = {
      focalMinMm: 35,
      focalMaxMm: 70,
      maxApertureWide: 3.5,
      maxApertureTele: 4.5,
    };
    expect([formatFocalLength(prime), formatMaxAperture(prime)]).toEqual([
      '50 mm',
      'f/1.8',
    ]);
    expect([formatFocalLength(zoom), formatMaxAperture(zoom)]).toEqual([
      '35–70 mm',
      'f/3.5–4.5',
    ]);
  });
});

describe('optics entry', () => {
  it('reads a prime and a zoom focal length', () => {
    expect(parseFocalLength('50')).toEqual({ focalMinMm: 50, focalMaxMm: 50 });
    expect(parseFocalLength(' 35-70 mm ')).toEqual({
      focalMinMm: 35,
      focalMaxMm: 70,
    });
    expect(parseFocalLength('28–85mm')).toEqual({
      focalMinMm: 28,
      focalMaxMm: 85,
    });
  });

  it('reads a fixed and a variable maximum aperture', () => {
    expect(parseMaxAperture('2.8')).toEqual({
      maxApertureWide: 2.8,
      maxApertureTele: null,
    });
    expect(parseMaxAperture('f/3.5-4.5')).toEqual({
      maxApertureWide: 3.5,
      maxApertureTele: 4.5,
    });
    expect(parseMaxAperture('F2-2')).toEqual({
      maxApertureWide: 2,
      maxApertureTele: null,
    });
  });

  it('refuses text that is not a value', () => {
    for (const text of ['', 'fifty', '0', '35-', '-70', '1/2', '50mm f/2']) {
      expect(parseFocalLength(text)).toBeNull();
    }
    expect(parseMaxAperture('f/')).toBeNull();
  });
});
