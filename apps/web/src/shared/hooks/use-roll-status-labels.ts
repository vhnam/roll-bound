import { useTranslations } from 'next-intl';

import { FILM_ROLL_STATUSES, type FilmRoll } from '@roll-bound/contracts';

/** The names of a roll's statuses, in the person's language. */
export function useRollStatusLabels() {
  const translate = useTranslations('labels.rollStatus');
  return Object.fromEntries(
    FILM_ROLL_STATUSES.map((status) => [status, translate(status)])
  ) as Record<FilmRoll['status'], string>;
}
