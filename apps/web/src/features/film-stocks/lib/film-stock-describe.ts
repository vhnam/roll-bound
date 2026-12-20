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
  const form = { [field]: value } as FilmStockFormValues;
  const text = (() => {
    switch (field) {
      case 'filmType':
        return form.filmType && labels.filmType(form.filmType);
      case 'formatFamily':
        return translate(
          form.formatFamily === 'still' ? 'familyStill' : 'familyMotion'
        );
      case 'formats':
        return form.formats.map(labels.stillFormat).join(', ');
      case 'motionPictureFormats':
        return form.motionPictureFormats.map(labels.motionFormat).join(', ');
      case 'processRecommendations':
        return form.processRecommendations
          .flatMap(({ process, recommendedShootingIso }) =>
            process
              ? [
                  recommendedShootingIso
                    ? `${labels.process(process)} · ISO ${recommendedShootingIso}`
                    : labels.process(process),
                ]
              : []
          )
          .join(', ');
      case 'colorBalance':
        return form.colorBalance && labels.colorBalance(form.colorBalance);
      case 'productionStatus':
        return labels.productionStatus(form.productionStatus);
      case 'originalStockId':
        return titleOf(
          originals.find((stock) => stock.id === form.originalStockId)
        );
      default:
        return typeof value === 'string' ? value : '';
    }
  })();
  return text || translate('notSet');
}
