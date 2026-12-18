import { useTranslations } from 'next-intl';

import { FILM_FORMATS, type FilmFormat } from '@roll-bound/contracts';

/** The names of the film formats, in the person's language. */
export function useFilmFormatLabels() {
  const translate = useTranslations('common.filmFormat');
  return Object.fromEntries(
    FILM_FORMATS.map((format) => [format, translate(format)])
  ) as Record<FilmFormat, string>;
}
