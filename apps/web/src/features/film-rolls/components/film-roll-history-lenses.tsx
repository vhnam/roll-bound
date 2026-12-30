'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useWatch, type UseFormReturn } from 'react-hook-form';

import type { FilmRoll } from '@roll-bound/contracts';
import { Button } from '@roll-bound/ui/components/button';
import { Checkbox } from '@roll-bound/ui/components/checkbox';

import { useOptionText } from '#/features/film-rolls/hooks/use-option-text';
import { lensOptions } from '#/features/film-rolls/lib/lens-options';
import type { RollFormValues } from '#/features/film-rolls/lib/roll-values';
import { camerasQuery } from '#/features/gear/cameras/queries';
import { lensesQuery } from '#/features/gear/lenses/queries';

import { CheckboxGroupField } from '#/shared/components/form/checkbox-group-field';

/** The lenses of a loading record, to correct at any status. */
export function HistoryLenses({
  form,
  roll,
}: {
  form: UseFormReturn<RollFormValues>;
  roll: FilmRoll;
}) {
  const translate = useTranslations('filmRolls.loading');
  const optionText = useOptionText();
  const cameras = useQuery(camerasQuery);
  const lenses = useQuery(lensesQuery);
  // A view filter, not part of the roll: it must not mark the form as changed.
  const [otherMounts, setOtherMounts] = useState(false);
  const status = useWatch({ control: form.control, name: 'status' });
  const cameraId = useWatch({ control: form.control, name: 'cameraId' });
  const lensIds = useWatch({ control: form.control, name: 'lensIds' });
  const camera = cameras.data?.find((item) => item.id === cameraId);
  // A fixed camera uses its built-in lens.
  if (camera?.lensType !== 'interchangeable') return null;
  if (lenses.isError && !lenses.data)
    return (
      <div role="alert" className="flex items-center gap-2 text-xs">
        {translate('lensesFailed')}
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={lenses.isFetching}
          onClick={() => void lenses.refetch()}
        >
          {translate('retry')}
        </Button>
      </div>
    );
  if (!lenses.data)
    return (
      <p className="text-xs text-muted-foreground">
        {translate('loadingLenses')}
      </p>
    );
  const { options, matches, others } = lensOptions(
    lenses.data,
    camera,
    otherMounts,
    optionText.lens,
    lensIds,
    status !== 'loaded'
  );
  // A recorded lens stays listed, so that it can always be taken off.
  const missing = (roll.loading?.lenses ?? [])
    .filter((lens) => !options.some((option) => option.value === lens.id))
    .map((lens) => ({ value: lens.id, label: lens.title }));
  return (
    <>
      {options.length + missing.length > 0 && (
        <CheckboxGroupField
          control={form.control}
          name="lensIds"
          search={{
            label: translate('searchLenses'),
            selected: (count) => translate('lensesSelected', { count }),
            empty: translate('noLensFound'),
          }}
          label={translate('lens')}
          options={[...options, ...missing]}
          description={matches > 0 ? translate('mountHelp') : undefined}
        />
      )}
      {camera.mountId && matches === 0 && (
        <p className="text-xs text-muted-foreground">
          {translate('noLensForMount')}
        </p>
      )}
      {camera.mountId && others > 0 && (
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={otherMounts}
            onCheckedChange={(checked) => setOtherMounts(checked === true)}
          />
          {translate('showOtherMounts')}
        </label>
      )}
    </>
  );
}
