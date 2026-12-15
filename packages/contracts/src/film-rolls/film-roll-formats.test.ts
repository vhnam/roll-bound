import { describe, expect, it } from 'vitest';

import {
  MOTION_PICTURE_FILM_FORMATS,
  STILL_FILM_FORMATS,
} from '#/common/film-stocks.constants';

import { cameraAccepts, formatsOfStock } from './film-roll-formats';

describe('cameraAccepts', () => {
  it('lets per-back and other cameras take any roll', () => {
    expect(cameraAccepts('perBack', '120')).toBe(true);
    expect(cameraAccepts('other', '4x5')).toBe(true);
  });

  it('takes a roll of the same format', () => {
    expect(cameraAccepts('120', '120')).toBe(true);
    expect(cameraAccepts('120', '135')).toBe(false);
  });

  it('lets a 35mm camera take 135 and nothing else', () => {
    expect(cameraAccepts('35mm', '135')).toBe(true);
    expect(cameraAccepts('35mm', '120')).toBe(false);
  });
});

describe('formatsOfStock', () => {
  const stock = {
    formatFamily: 'still' as const,
    formats: [],
    motionPictureFormats: [],
  };

  it('offers the formats a stock lists', () => {
    expect(formatsOfStock({ ...stock, formats: ['135'] })).toEqual(['135']);
    expect(
      formatsOfStock({
        ...stock,
        formatFamily: 'motionPicture',
        motionPictureFormats: [MOTION_PICTURE_FILM_FORMATS[0]],
      })
    ).toEqual([MOTION_PICTURE_FILM_FORMATS[0]]);
  });

  it("offers all of the family's formats when the stock lists none", () => {
    expect(formatsOfStock(stock)).toEqual(STILL_FILM_FORMATS);
    expect(formatsOfStock({ ...stock, formatFamily: 'motionPicture' })).toEqual(
      MOTION_PICTURE_FILM_FORMATS
    );
  });
});
