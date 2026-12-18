import { describe, expect, it } from 'vitest';

import {
  presetSettingsOf,
  isOpticsComplete,
  parseFStop,
  presetMarkings,
  rebuildMarkings,
  smallestApertureChoices,
  markingRange,
} from './aperture-markings';

describe('presetMarkings', () => {
  it('starts at the widest aperture, then follows the scale', () => {
    expect(presetMarkings(1.8, 16, 'full')).toEqual([
      1.8, 2, 2.8, 4, 5.6, 8, 11, 16,
    ]);
  });

  it('uses the half-stop scale', () => {
    expect(presetMarkings(2.8, 8, 'half')).toEqual([
      2.8, 3.3, 4, 4.8, 5.6, 6.7, 8,
    ]);
  });

  it('gives only the widest when the smallest is not narrower', () => {
    expect(presetMarkings(8, 8, 'full')).toEqual([8]);
  });
});

describe('rebuildMarkings', () => {
  const oldPreset = presetMarkings(1.8, 16, 'full');

  it('keeps an added value that still fits', () => {
    const current = [...oldPreset, 2.4];
    const newPreset = presetMarkings(1.8, 22, 'full');
    expect(rebuildMarkings(current, oldPreset, newPreset)).toEqual([
      1.8, 2, 2.4, 2.8, 4, 5.6, 8, 11, 16, 22,
    ]);
  });

  it('drops an added value outside the new range', () => {
    const current = [...oldPreset, 13];
    const newPreset = presetMarkings(1.8, 11, 'full');
    expect(rebuildMarkings(current, oldPreset, newPreset)).toEqual([
      1.8, 2, 2.8, 4, 5.6, 8, 11,
    ]);
  });

  it('brings a removed preset value back', () => {
    const current = oldPreset.filter((value) => value !== 4);
    const newPreset = presetMarkings(1.8, 22, 'full');
    expect(rebuildMarkings(current, oldPreset, newPreset)).toEqual(newPreset);
  });
});

describe('parseFStop', () => {
  it('reads "f/2.4", "F2.4" and "2.4"', () => {
    expect(parseFStop('f/2.4')).toBe(2.4);
    expect(parseFStop(' F2.4 ')).toBe(2.4);
    expect(parseFStop('2.4')).toBe(2.4);
  });

  it('refuses zero and text', () => {
    expect(parseFStop('0')).toBeNull();
    expect(parseFStop('f/')).toBeNull();
    expect(parseFStop('wide')).toBeNull();
  });
});

describe('smallestApertureChoices', () => {
  it('lists every marking narrower than the widest', () => {
    expect(smallestApertureChoices(11)).toEqual([16, 22, 32, 45, 64]);
    expect(smallestApertureChoices(8, 'half')[0]).toBe(9.5);
  });
});

describe('markingRange', () => {
  it('gives the first and last marking and the count', () => {
    expect(markingRange([1.8, 2, 16])).toEqual({
      first: 'f/1.8',
      last: 'f/16',
      count: 3,
    });
    expect(markingRange([8])).toEqual({ first: 'f/8', last: 'f/8', count: 1 });
    expect(markingRange([])).toBeNull();
  });
});

describe('isOpticsComplete', () => {
  it('needs a valid focal length and maximum aperture', () => {
    expect(isOpticsComplete('50', '1.8')).toBe(true);
    expect(isOpticsComplete('35-70', '3.5-4.5')).toBe(true);
    expect(isOpticsComplete('', '1.8')).toBe(false);
    expect(isOpticsComplete('50', '')).toBe(false);
    expect(isOpticsComplete('fifty', '1.8')).toBe(false);
  });

  it('refuses the pairs the form refuses', () => {
    expect(isOpticsComplete('70-35', '2.8')).toBe(false);
    expect(isOpticsComplete('50', '3.5-4.5')).toBe(false);
  });
});

describe('presetSettingsOf', () => {
  it('finds the range and spacing a preset came from', () => {
    expect(presetSettingsOf(presetMarkings(1.8, 16, 'half'), 1.8)).toEqual({
      smallestAperture: '16',
      stopSpacing: 'half',
    });
    expect(presetSettingsOf(presetMarkings(2, 22, 'full'), 2)).toEqual({
      smallestAperture: '22',
      stopSpacing: 'full',
    });
  });

  it('calls edited markings custom, and none unset', () => {
    const edited = presetMarkings(1.8, 16, 'full').filter(
      (value) => value !== 4
    );
    expect(presetSettingsOf(edited, 1.8)).toEqual({
      smallestAperture: '16',
      stopSpacing: 'custom',
    });
    expect(presetSettingsOf([], 1.8)).toEqual({
      smallestAperture: '',
      stopSpacing: 'full',
    });
  });
});
