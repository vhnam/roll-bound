import { describe, expect, it } from 'vitest';

import {
  buildSpeeds,
  formatSpeed,
  parseSpeed,
  presetSpeeds,
  rebuildSpeeds,
  speedDuration,
  speedSettingsOf,
  speedRange,
  suggestSpeeds,
} from './shutter-speeds';

describe('presets', () => {
  it('stores seconds as reduced fractions', () => {
    expect(presetSpeeds('half')).toContain('7/10');
    expect(presetSpeeds('half')).toContain('3/2');
    expect(presetSpeeds('third')).toContain('16/5');
    expect(presetSpeeds('full').slice(0, 2)).toEqual(['30/1', '15/1']);
  });

  it('builds full stops from 1 s to 1/1000 as 11 speeds', () => {
    const speeds = buildSpeeds('full', '1/1', '1/1000')!;
    expect(speeds.map(formatSpeed)).toEqual([
      '1s',
      '1/2',
      '1/4',
      '1/8',
      '1/15',
      '1/30',
      '1/60',
      '1/125',
      '1/250',
      '1/500',
      '1/1000',
    ]);
  });

  it('keeps endpoints outside the preset, and refuses a reversed range', () => {
    expect(buildSpeeds('oldDial', '1/1', '1/30')).toEqual([
      '1/1',
      '1/2',
      '1/5',
      '1/10',
      '1/25',
      '1/30',
    ]);
    expect(buildSpeeds('full', '1/125', '1/125')).toEqual(['1/125']);
    expect(buildSpeeds('full', '1/1000', '1/1')).toBeNull();
  });
});

describe('parseSpeed', () => {
  it('reads fractions, bare numbers and seconds', () => {
    expect(parseSpeed('1/300')).toEqual({ speed: '1/300' });
    expect(parseSpeed('300')).toEqual({ speed: '1/300' });
    expect(parseSpeed('2')).toEqual({ speed: '1/2' });
    expect(parseSpeed('2s')).toEqual({ speed: '2/1' });
    expect(parseSpeed('0.7 s')).toEqual({ speed: '7/10' });
    expect(parseSpeed('2/4')).toEqual({ speed: '1/2' });
  });

  it('asks for "s" after a decimal, and refuses other text', () => {
    expect(parseSpeed('0.7')).toEqual({
      error: 'needsSeconds',
      example: '0.7s',
    });
    expect('error' in parseSpeed('fast')).toBe(true);
    expect('error' in parseSpeed('0')).toBe(true);
  });
});

describe('rebuildSpeeds', () => {
  it('restores removed preset speeds and keeps added ones', () => {
    const full = buildSpeeds('full', '1/1', '1/1000')!;
    const edited = [...full.filter((speed) => speed !== '1/2'), '1/300'];
    const half = buildSpeeds('half', '1/1', '1/1000')!;
    const rebuilt = rebuildSpeeds(edited, full, half);
    expect(rebuilt).toContain('1/2');
    expect(rebuilt).toContain('1/300');
    expect(rebuilt).toContain('1/350');
  });
});

describe('speedSettingsOf', () => {
  it('finds the preset of a saved list, or calls it custom', () => {
    expect(speedSettingsOf(buildSpeeds('oldDial', '1/1', '1/1000')!)).toEqual({
      slowestSpeed: '1/1',
      fastestSpeed: '1/1000',
      speedSteps: 'oldDial',
    });
    expect(speedSettingsOf(['1/1', '1/300']).speedSteps).toBe('custom');
    expect(speedSettingsOf([]).slowestSpeed).toBe('');
  });
});

describe('speedRange', () => {
  it('gives the first and last speed and the count', () => {
    const speeds = buildSpeeds('full', '1/1', '1/1000')!;
    expect(speedRange(speeds)).toEqual({
      first: '1s',
      last: '1/1000',
      count: 11,
    });
    expect(speedRange([])).toBeNull();
  });
});

describe('speedDuration', () => {
  it('reads a fraction of a second, and whole seconds', () => {
    expect(speedDuration('1/125')).toEqual({ value: '1/125', count: 1 });
    expect(speedDuration('2/1')).toEqual({ value: '2', count: 2 });
    expect(speedDuration('1/1')).toEqual({ value: '1', count: 1 });
  });
});

describe('suggestSpeeds', () => {
  const shown = (...args: Parameters<typeof suggestSpeeds>) =>
    suggestSpeeds(...args).map(formatSpeed);

  it('offers the missing speeds of the range before typing', () => {
    expect(shown('', ['1/60'], '1/60', '1/125')).toEqual([
      '1/75',
      '1/80',
      '1/90',
      '1/100',
      '1/125',
    ]);
  });

  it('matches the start of the speed or of the number after "1/"', () => {
    const matches = shown('3', [], '1/60', '1/125');
    expect(matches).toContain('3s');
    expect(matches).toContain('1/30');
    expect(matches).toContain('1/350');
    // What the text means comes first.
    expect(shown('30', [], '', '')[0]).toBe('1/30');
  });
});
