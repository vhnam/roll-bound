'use client';

import { useWatch, type UseFormReturn } from 'react-hook-form';

import type { FilmRoll } from '@roll-bound/contracts';
import { Button } from '@roll-bound/ui/components/button';
import { Card, CardContent } from '@roll-bound/ui/components/card';
import { FieldGroup } from '@roll-bound/ui/components/field';
import { todayIsoDate } from '@roll-bound/ui/lib/date';

import type {
  RollFormSlots,
  RollFormValues,
} from '#/features/film-rolls/hooks/use-film-rolls';

import { CurrencyField } from '#/shared/components/form/currency-field';
import { DatePickerField } from '#/shared/components/form/date-picker-field';
import { InputField } from '#/shared/components/form/input-field';
import { SelectField } from '#/shared/components/form/select-field';

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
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
}: {
  form: UseFormReturn<RollFormValues>;
  roll?: FilmRoll;
  cameraOptions: { value: string; label: string; disabled: boolean }[];
}) {
  const status = useWatch({ control: form.control, name: 'status' });
  const cameraId = useWatch({ control: form.control, name: 'cameraId' });
  const open = status === 'loaded';
  const saved = roll?.loading;
  return (
    <Section title="Shooting">
      {saved ? (
        <p>Camera: {saved.cameraTitle}</p>
      ) : (
        <div className="flex items-end gap-2">
          <SelectField
            control={form.control}
            name="cameraId"
            label="Camera"
            placeholder="Not recorded"
            required={open}
            options={cameraOptions}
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
              }}
            >
              Remove loading record
            </Button>
          )}
        </div>
      )}
      <DatePickerField
        control={form.control}
        name="loadedDate"
        label="Loaded date"
        maxDate={todayIsoDate()}
      />
      {!open && (
        <>
          <DatePickerField
            control={form.control}
            name="unloadedDate"
            label="Unloaded date"
            maxDate={todayIsoDate()}
          />
          <InputField
            control={form.control}
            name="exposedFrames"
            label="Exposed frames"
            placeholder="e.g. 36"
            type="number"
          />
          <InputField
            control={form.control}
            name="shootingNotes"
            label="Shooting notes"
            placeholder="e.g. Shot in low light"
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
    <Section title="Processing">
      <SelectField
        control={form.control}
        name="provider"
        label="Development by"
        options={[
          { value: 'unknown', label: 'Not recorded' },
          { value: 'lab', label: 'Lab' },
          { value: 'self', label: 'Self-developed' },
        ]}
      />
      {provider === 'lab' && (
        <LabField form={form} roll={roll} saveDraft={saveDraft} />
      )}
      {(provider !== 'self' || !!submissionDate) && (
        <DatePickerField
          control={form.control}
          name="submissionDate"
          label="Submission date"
          maxDate={todayIsoDate()}
        />
      )}
      <InputField
        control={form.control}
        name="pushPull"
        label="Push/pull stops"
        type="number"
        min="-3"
        max="3"
      />
      {(provider !== 'self' || !!negativeCode) && (
        <InputField
          control={form.control}
          name="negativeCode"
          label="Lab negative code"
        />
      )}
      <InputField
        control={form.control}
        name="processingNotes"
        label="Processing notes"
      />
      <DatePickerField
        control={form.control}
        name="developedDate"
        label="Developed date"
        maxDate={todayIsoDate()}
      />
      <div className="grid grid-cols-2 items-start gap-4">
        <InputField
          control={form.control}
          name="costAmount"
          label="Processing cost"
        />
        <CurrencyField
          control={form.control}
          name="costCurrency"
          placeholder="e.g. USD or US Dollar"
          value={currency}
        />
      </div>
    </Section>
  );
}
