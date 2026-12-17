'use client';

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
import { SCAN_METHOD_LABELS } from '#/shared/constants/scan-method-labels';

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
        label="Method"
        options={SCAN_METHODS.map((value) => ({
          value,
          label: SCAN_METHOD_LABELS[value],
        }))}
      />
      <SelectField
        control={form.control}
        name={`scans.${index}.provider`}
        label="Scanned by"
        options={[
          { value: 'unknown', label: 'Unknown' },
          { value: 'lab', label: 'Lab' },
          { value: 'self', label: 'Self' },
        ]}
      />
      {scan.provider === 'lab' && (
        <LabChoiceField
          control={form.control}
          name={`scans.${index}.labId`}
          label="Lab"
          currentLabId={current?.labId}
          onAddLab={() => saveDraft(index)}
        />
      )}
      {scan.method === 'scanner' ? (
        <ScannerChoiceField
          control={form.control}
          name={`scans.${index}.scannerId`}
          label="Scanner model"
          currentScannerId={current?.scannerId}
          atLabIds={scan.provider === 'lab' ? lab?.scannerIds : undefined}
          defaultScannerId={lab?.defaultScannerId}
          onAddScanner={() => saveDraft(index)}
        />
      ) : (
        !!scan.scannerId && (
          <p>
            The selected scanner model stays in this draft but will not be saved
            with this method.
          </p>
        )
      )}
      <DatePickerField
        control={form.control}
        name={`scans.${index}.scanDate`}
        label="Scan date"
        maxDate={todayIsoDate()}
      />
      <InputField
        control={form.control}
        name={`scans.${index}.amount`}
        label="Cost"
      />
      <InputField
        control={form.control}
        name={`scans.${index}.currency`}
        label="Currency"
      />
      <InputField
        control={form.control}
        name={`scans.${index}.notes`}
        label="Notes"
      />
      <Button
        type="button"
        variant="outline"
        onClick={() => {
          if (window.confirm('Remove this scan from the roll?')) remove();
        }}
      >
        Remove scan
      </Button>
    </div>
  );
}

export function EditScanFields(props: Props) {
  const { fields, append, remove } = useFieldArray({
    control: props.form.control,
    name: 'scans',
  });
  return (
    <Card className="pt-0">
      <h2 className="border-b border-l-2 border-l-primary bg-primary/10 px-4 py-3 font-heading text-sm font-medium">
        Scans
      </h2>
      <CardContent className="space-y-4">
        <p>Record scan history here. Image files are not stored.</p>
        {fields.length === 0 && <p>No scans have been recorded.</p>}
        {fields.map((field, index) => (
          <ScanFields
            key={field.id}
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
            Add scan
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
