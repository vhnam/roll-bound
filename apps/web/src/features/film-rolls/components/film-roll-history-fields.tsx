'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { useWatch, type UseFormReturn } from 'react-hook-form';

import type { FilmRoll } from '@roll-bound/contracts';
import { Button } from '@roll-bound/ui/components/button';
import { Card, CardContent } from '@roll-bound/ui/components/card';
import { FieldGroup } from '@roll-bound/ui/components/field';
import { todayIsoDate } from '@roll-bound/ui/lib/date';

import { HistoryLenses } from '#/features/film-rolls/components/film-roll-history-lenses';
import { NewCameraNotice } from '#/features/film-rolls/components/new-camera-notice';
import type { useNewCamera } from '#/features/film-rolls/hooks/use-new-camera';
import type { RollFormSlots } from '#/features/film-rolls/hooks/use-roll-fields';
import { addCameraOption } from '#/features/film-rolls/lib/add-camera-option';
import type { RollFormValues } from '#/features/film-rolls/lib/roll-values';

import { CurrencyField } from '#/shared/components/form/currency-field';
import { DatePickerField } from '#/shared/components/form/date-picker-field';
import { InputField } from '#/shared/components/form/input-field';
import { RichTextField } from '#/shared/components/form/rich-text-field';
import { SelectField } from '#/shared/components/form/select-field';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="pt-0">
      <h2 className="border-b border-l-2 border-l-primary bg-primary/10 px-4 py-3 font-heading text-sm font-medium">
        {title}
      </h2>
      <CardContent>
        <FieldGroup>{children}</FieldGroup>
      </CardContent>
    </Card>
  );
}

export function ShootingFields({
  form,
  roll,
  cameraOptions,
  newCamera,
  onAddCamera,
}: {
  form: UseFormReturn<RollFormValues>;
  roll?: FilmRoll;
  cameraOptions: { value: string; label: string; disabled: boolean }[];
  newCamera: ReturnType<typeof useNewCamera>;
  onAddCamera: () => void;
}) {
  const translate = useTranslations('filmRolls.form');
  const loadingText = useTranslations('filmRolls.loading');
  const status = useWatch({ control: form.control, name: 'status' });
  const cameraId = useWatch({ control: form.control, name: 'cameraId' });
  const open = status === 'loaded';
  const saved = roll?.loading;
  return (
    <Section title={translate('shooting')}>
      {saved ? (
        <p>{translate('cameraSaved', { title: saved.cameraTitle })}</p>
      ) : (
        <div className="flex items-end gap-2">
          <SelectField
            control={form.control}
            name="cameraId"
            label={translate('camera')}
            placeholder={translate('notRecorded')}
            required={open}
            options={[
              ...cameraOptions,
              addCameraOption(loadingText('addCamera'), onAddCamera),
            ]}
            onValueChange={() => {
              newCamera.forgetNewCamera();
              // Never keep a lens that was chosen for another camera.
              form.setValue('lensIds', []);
            }}
          />
          {roll && !open && cameraId && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                for (const name of [
                  'cameraId',
                  'loadedDate',
                  'unloadedDate',
                  'exposedFrames',
                  'shootingNotes',
                ] as const)
                  form.setValue(name, '', { shouldDirty: true });
                form.setValue('lensIds', [], { shouldDirty: true });
              }}
            >
              {translate('removeLoading')}
            </Button>
          )}
        </div>
      )}
      {!saved && (
        <NewCameraNotice
          unavailableCamera={newCamera.unavailableCamera}
          retryCamera={newCamera.retryCamera}
        />
      )}
      {roll && <HistoryLenses form={form} roll={roll} />}
      <DatePickerField
        control={form.control}
        name="loadedDate"
        label={translate('loadedDate')}
        maxDate={todayIsoDate()}
      />
      {!open && (
        <>
          <DatePickerField
            control={form.control}
            name="unloadedDate"
            label={translate('unloadedDate')}
            maxDate={todayIsoDate()}
          />
          <InputField
            control={form.control}
            name="exposedFrames"
            label={translate('exposedFrames')}
            placeholder={translate('framesPlaceholder')}
            type="number"
          />
          <RichTextField
            control={form.control}
            name="shootingNotes"
            label={translate('shootingNotes')}
            placeholder={translate('shootingNotesPlaceholder')}
            description={translate('notesHelp')}
            maxLength={1000}
            variant="notes"
          />
        </>
      )}
    </Section>
  );
}

export function ProcessingFields({
  form,
  roll,
  saveDraft,
  LabField,
}: {
  form: UseFormReturn<RollFormValues>;
  roll?: FilmRoll;
  saveDraft: () => boolean;
  LabField: RollFormSlots['LabField'];
}) {
  const translate = useTranslations('filmRolls.form');
  const provider = useWatch({ control: form.control, name: 'provider' });
  const submissionDate = useWatch({
    control: form.control,
    name: 'submissionDate',
  });
  const negativeCode = useWatch({
    control: form.control,
    name: 'negativeCode',
  });
  const currency = useWatch({ control: form.control, name: 'costCurrency' });
  return (
    <Section title={translate('processing')}>
      <SelectField
        control={form.control}
        name="provider"
        label={translate('developmentBy')}
        options={[
          { value: 'unknown', label: translate('notRecorded') },
          { value: 'lab', label: translate('providerLab') },
          { value: 'self', label: translate('providerSelf') },
        ]}
      />
      {provider === 'lab' && (
        <LabField form={form} roll={roll} saveDraft={saveDraft} />
      )}
      {(provider !== 'self' || !!submissionDate) && (
        <DatePickerField
          control={form.control}
          name="submissionDate"
          label={translate('submissionDate')}
          maxDate={todayIsoDate()}
        />
      )}
      <InputField
        control={form.control}
        name="pushPull"
        label={translate('pushPull')}
        type="number"
        min="-3"
        max="3"
      />
      {(provider !== 'self' || !!negativeCode) && (
        <InputField
          control={form.control}
          name="negativeCode"
          label={translate('negativeCode')}
        />
      )}
      <RichTextField
        control={form.control}
        name="processingNotes"
        label={translate('processingNotes')}
        description={translate('notesHelp')}
        maxLength={1000}
        variant="notes"
      />
      <DatePickerField
        control={form.control}
        name="developedDate"
        label={translate('developedDate')}
        maxDate={todayIsoDate()}
      />
      <div className="grid grid-cols-2 items-start gap-4">
        <InputField
          control={form.control}
          name="costAmount"
          label={translate('processingCost')}
        />
        <CurrencyField
          control={form.control}
          name="costCurrency"
          placeholder={translate('currencyPlaceholder')}
          value={currency}
        />
      </div>
    </Section>
  );
}
