import type { useTranslations } from 'next-intl';

import type { FilmStockFormValues } from '#/features/film-stocks/schema/film-stock-form.schema';

import type { Labels } from '#/shared/hooks/use-labels';

const titleOf = (stock?: { brand: string; name: string }) =>
  stock && `${stock.brand} ${stock.name}`;

/** A form value as the save conflict notes show it: names, not codes or ids. */
export function describeFilmStockValue({
  field,
  value,
  labels,
  translate,
  originals,
}: {
  field: string;
  value: unknown;
  labels: Labels;
  translate: ReturnType<typeof useTranslations<'filmStocks'>>;
  /** The stocks that `originalStockId` can name. */
  originals: readonly { id: string; brand: string; name: string }[];
}): string {
  const form = { [field]: value } as Partial<FilmStockFormValues>;
  const text =
    form.filmType !== undefined
      ? form.filmType && labels.filmType(form.filmType)
      : form.formatFamily !== undefined
        ? translate(
            form.formatFamily === 'still' ? 'familyStill' : 'familyMotion'
          )
        : form.formats !== undefined
          ? form.formats.map(labels.stillFormat).join(', ')
          : form.motionPictureFormats !== undefined
            ? form.motionPictureFormats.map(labels.motionFormat).join(', ')
            : form.processRecommendations !== undefined
              ? form.processRecommendations
                  .flatMap(({ process, recommendedShootingIso }) =>
                    process
                      ? [
                          recommendedShootingIso
                            ? `${labels.process(process)} · ISO ${recommendedShootingIso}`
                            : labels.process(process),
                        ]
                      : []
                  )
                  .join(', ')
              : form.colorBalance !== undefined
                ? labels.colorBalance(form.colorBalance)
                : form.productionStatus !== undefined
                  ? labels.productionStatus(form.productionStatus)
                  : form.originalStockId
                    ? titleOf(
                        originals.find(
                          (stock) => stock.id === form.originalStockId
                        )
                      )
                    : typeof value === 'string'
                      ? value
                      : '';
  return text || translate('notSet');
}
