import {
  MOTION_PICTURE_FILM_FORMATS,
  STILL_FILM_FORMATS,
} from '#/common/film-stocks.constants';

/** Whether a camera takes a roll of `rollFormat`: a per-back or other camera takes any. */
export function cameraAccepts(cameraFormat: string, rollFormat: string) {
  return (
    cameraFormat === 'perBack' ||
    cameraFormat === 'other' ||
    cameraFormat === rollFormat ||
    (cameraFormat === '35mm' && rollFormat === '135')
  );
}

/** The formats a roll of this stock can have: those the stock lists, or else all of its family's. */
export function formatsOfStock(stock: {
  formatFamily: string;
  formats: readonly string[];
  motionPictureFormats: readonly string[];
}): readonly string[] {
  if (stock.formatFamily === 'still')
    return stock.formats.length ? stock.formats : STILL_FILM_FORMATS;
  return stock.motionPictureFormats.length
    ? stock.motionPictureFormats
    : MOTION_PICTURE_FILM_FORMATS;
}
