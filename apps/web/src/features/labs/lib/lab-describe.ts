import type { useTranslations } from 'next-intl';

import type {
  CountryCode,
  FilmProcess,
  Lab,
  StillFilmFormat,
} from '@roll-bound/contracts';

import { countryName } from '#/features/labs/constants/labs.constants';

import type { Labels } from '#/shared/hooks/use-labels';

type Translate = ReturnType<typeof useTranslations<'labs'>>;

/** The names of the push/pull and scanning answers. */
export const labAnswerLabels = (translate: Translate) => ({
  yes: translate('answerYes'),
  no: translate('answerNo'),
  unknown: translate('answerUnknown'),
});

/** A form value as the save conflict notes show it: names, not codes or ids. */
export function describeLabValue({
  field,
  value,
  locale,
  labels,
  translate,
  scanners,
}: {
  field: string;
  value: unknown;
  locale: string;
  labels: Labels;
  translate: Translate;
  /** The scanners that `scannerIds` and `defaultScannerId` can name. */
  scanners: readonly { id: string; name: string }[];
}): string {
  const scannerName = (id: string) =>
    scanners.find((scanner) => scanner.id === id)?.name ?? id;
  if (Array.isArray(value)) {
    const label = (item: string) => {
      if (field === 'scannerIds') return scannerName(item);
      if (field === 'filmFormats')
        return labels.stillFormat(item as StillFilmFormat);
      return labels.process(item as FilmProcess);
    };
    return value.map(label).join(', ') || translate('notRecorded');
  }
  const text = String(value);
  if (!text) return translate('notRecorded');
  switch (field) {
    case 'defaultScannerId':
      return scannerName(text);
    case 'country':
      return countryName(text as CountryCode, locale);
    case 'operatingStatus':
      return translate(`operating.${text as Lab['operatingStatus']}`);
    case 'pushPull':
    case 'scanning':
      return labAnswerLabels(translate)[text as Lab['scanning']];
    default:
      return text;
  }
}
