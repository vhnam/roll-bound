import { useTranslations } from 'next-intl';

import {
  type COLOR_BALANCES,
  type FILM_PRODUCTION_STATUSES,
  type FILM_PROCESSES,
  type FILM_TYPES,
  MOTION_PICTURE_FILM_FORMATS,
  type MotionPictureFilmFormat,
  type SCAN_METHODS,
  type StillFilmFormat,
} from '@roll-bound/contracts';

/** The people-facing names of the film and scan codes, in the person's language (the `labels` messages). */
export const useLabels = () => createLabels(useTranslations('labels'));

/** The same names from any translator of the `labels` messages, such as a test's. */
export function createLabels(
  translate: ReturnType<typeof useTranslations<'labels'>>
) {
  // A code with a space ("Super 8") has the space left out of its key.
  const label = (group: string, code: string) =>
    translate(`${group}.${code.replace(/\s/g, '')}` as never);
  return {
    notSet: translate('notSet'),
    stillFormat: (code: StillFilmFormat) => label('stillFormat', code),
    motionFormat: (code: MotionPictureFilmFormat) =>
      label('motionFormat', code),
    /** A roll's format as its title shows it: 135, 120, 110 and 127 are already names. */
    rollFormat: (code: string) => {
      if (code === 'sheet') return label('stillFormat', code);
      return (MOTION_PICTURE_FILM_FORMATS as readonly string[]).includes(code)
        ? label('motionFormat', code)
        : code;
    },
    /** "Still: 120" and "Cine: 16 mm", where a still and a motion-picture format share a list. */
    stillFormatTagged: (code: StillFilmFormat) =>
      translate('stillTagged', { format: label('stillFormat', code) }),
    motionFormatTagged: (code: MotionPictureFilmFormat) =>
      translate('cineTagged', { format: label('motionFormat', code) }),
    process: (code: (typeof FILM_PROCESSES)[number]) => label('process', code),
    scanMethod: (code: (typeof SCAN_METHODS)[number]) =>
      label('scanMethod', code),
    filmType: (code: (typeof FILM_TYPES)[number]) => label('filmType', code),
    colorBalance: (code: (typeof COLOR_BALANCES)[number]) =>
      label('colorBalance', code),
    productionStatus: (code: (typeof FILM_PRODUCTION_STATUSES)[number]) =>
      label('productionStatus', code),
  };
}

export type Labels = ReturnType<typeof createLabels>;
