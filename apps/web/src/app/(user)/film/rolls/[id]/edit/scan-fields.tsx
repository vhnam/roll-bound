'use client';

import { useTranslations } from 'next-intl';
import { useFieldArray, useWatch, type UseFormReturn } from 'react-hook-form';

import { type FilmRoll, SCAN_METHODS } from '@roll-bound/contracts';
import { Button } from '@roll-bound/ui/components/button';
import { Card, CardContent } from '@roll-bound/ui/components/card';
import { todayIsoDate } from '@roll-bound/ui/lib/date';

import type { RollFormValues } from '#/features/film-rolls';
import { LabChoiceField, useLabChoice } from '#/features/labs';
import { ScannerChoiceField } from '#/features/scanners';

import { DatePickerField } from '#/shared/components/form/date-picker-field';
import { InputField } from '#/shared/components/form/input-field';
import { SelectField } from '#/shared/components/form/select-field';
import { useLabels } from '#/shared/hooks/use-labels';

type Props = {
  form: UseFormReturn<RollFormValues>;
  roll?: FilmRoll;
  saveDraft: (index: number) => boolean;
};

function ScanFields({
  form,
  roll,
  saveDraft,
  index,
  remove,
}: Props & { index: number; remove: () => void }) {
  const translate = useTranslations('filmRolls.scans');
  const labels = useLabels();
  const scan = useWatch({ control: form.control, name: `scans.${index}` });
  const { lab } = useLabChoice(
    scan.labId,
    roll?.scans.find((item) => item.id === scan.id)?.labId
  );
  const current = roll?.scans.find((item) => item.id === scan.id);
  return (
    <div className="space-y-3 rounded-md border p-4">
      <SelectField
        control={form.control}
        name={`scans.${index}.method`}
        label={translate('method')}
        options={SCAN_METHODS.map((value) => ({
          value,
          label: labels.scanMethod(value),
        }))}
      />
      <SelectField
        control={form.control}
        name={`scans.${index}.provider`}
        label={translate('scannedBy')}
        options={[
          { value: 'unknown', label: translate('providerUnknown') },
          { value: 'lab', label: translate('providerLab') },
          { value: 'self', label: translate('providerSelf') },
        ]}
      />
      {scan.provider === 'lab' && (
        <LabChoiceField
          control={form.control}
          name={`scans.${index}.labId`}
          label={translate('lab')}
          currentLabId={current?.labId}
          onAddLab={() => saveDraft(index)}
        />
      )}
      {scan.method === 'scanner' ? (
        <ScannerChoiceField
          control={form.control}
          name={`scans.${index}.scannerId`}
          label={translate('scannerModel')}
          currentScannerId={current?.scannerId}
          atLabIds={scan.provider === 'lab' ? lab?.scannerIds : undefined}
          defaultScannerId={lab?.defaultScannerId}
          onAddScanner={() => saveDraft(index)}
        />
      ) : (
        !!scan.scannerId && <p>{translate('scannerKept')}</p>
      )}
      <DatePickerField
        control={form.control}
        name={`scans.${index}.scanDate`}
        label={translate('scanDate')}
        maxDate={todayIsoDate()}
      />
      <InputField
        control={form.control}
        name={`scans.${index}.amount`}
        label={translate('cost')}
      />
      <InputField
        control={form.control}
        name={`scans.${index}.currency`}
        label={translate('currency')}
      />
      <InputField
        control={form.control}
        name={`scans.${index}.notes`}
        label={translate('notes')}
      />
      <Button
        type="button"
        variant="outline"
        onClick={() => {
          if (window.confirm(translate('removeConfirm'))) remove();
        }}
      >
        {translate('remove')}
      </Button>
    </div>
  );
}

export function EditScanFields(props: Props) {
  const translate = useTranslations('filmRolls.scans');
  const { fields, append, remove } = useFieldArray({
    control: props.form.control,
    name: 'scans',
  });
  return (
    <Card className="pt-0">
      <h2 className="border-b border-l-2 border-l-primary bg-primary/10 px-4 py-3 font-heading text-sm font-medium">
        {translate('title')}
      </h2>
      <CardContent className="space-y-4">
        <p>{translate('note')}</p>
        {fields.length === 0 && <p>{translate('none')}</p>}
        {fields.map((field, index) => (
          <ScanFields
            key={field.key}
            {...props}
            index={index}
            remove={() => remove(index)}
          />
        ))}
        {/* Add rolls records at most one scan. */}
        {(props.roll || fields.length === 0) && (
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              append({
                id: crypto.randomUUID(),
                method: 'unknown',
                provider: 'unknown',
                labId: '',
                scannerId: '',
                scanDate: '',
                amount: '',
                currency: '',
                notes: '',
              })
            }
          >
            {translate('add')}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
