import { describe, expect, it } from 'vitest';

import {
  formatFocalLength,
  formatMaxAperture,
  parseFocalLength,
  parseMaxAperture,
  readOpticsFromName,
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

describe('readOpticsFromName', () => {
  it('reads a prime and a zoom from the name', () => {
    expect(readOpticsFromName('Canon Lens 40mm f/1.7')).toEqual({
      focalLength: '40',
      maxAperture: '1.7',
    });
    expect(readOpticsFromName('Zoom-Nikkor 35–70 mm F3.5-4.5')).toEqual({
      focalLength: '35-70',
      maxAperture: '3.5-4.5',
    });
  });

  it('reads nothing from a bare number, a repeat or a reversed range', () => {
    expect(readOpticsFromName('Summicron 50')).toEqual({
      focalLength: null,
      maxAperture: null,
    });
    expect(readOpticsFromName('Leaf 35mm 50mm f2').focalLength).toBeNull();
    expect(readOpticsFromName('70-35mm').focalLength).toBeNull();
    expect(readOpticsFromName('Leaf 2').maxAperture).toBeNull();
  });
});
