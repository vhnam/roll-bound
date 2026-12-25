'use client';

import { useTranslations } from 'next-intl';

import { FilmRollForm } from '#/features/film-rolls/components/film-roll-form';
import { useAddRollForm } from '#/features/film-rolls/hooks/use-add-roll-form';
import type { RollFormSlots } from '#/features/film-rolls/hooks/use-roll-fields';

export function AddFilmRollForm({
  filmStockId,
  ...slots
}: { filmStockId?: string } & RollFormSlots) {
  const translate = useTranslations('filmRolls.form');
  const controller = useAddRollForm(filmStockId);
  return (
    <FilmRollForm
      heading={translate('addTitle')}
      submitLabel={
        controller.unconfirmed ? translate('checkSave') : translate('addTitle')
      }
      controller={controller}
      cancelHref="/film/rolls"
      {...slots}
    />
  );
}
