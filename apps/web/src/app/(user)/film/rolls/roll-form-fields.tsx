'use client';

import { useTranslations } from 'next-intl';
import { useWatch } from 'react-hook-form';

import type { FilmProcess } from '@roll-bound/contracts';

import { AddFilmRollForm, type RollFormSlots } from '#/features/film-rolls';
import { LabChoiceField, LabServicesNote } from '#/features/labs';

import { EditScanFields } from './[id]/edit/scan-fields';

const DevelopmentLabField: RollFormSlots['LabField'] = ({
  form,
  roll,
  saveDraft,
}) => {
  const translate = useTranslations('filmRolls.form');
  const labId = useWatch({ control: form.control, name: 'developmentLabId' });
  const process = useWatch({ control: form.control, name: 'process' });
  return (
    <>
      <LabChoiceField
        control={form.control}
        name="developmentLabId"
        label={translate('lab')}
        currentLabId={roll?.developmentLabId}
        onAddLab={saveDraft}
      />
      <LabServicesNote
        labId={labId}
        process={(process || null) as FilmProcess | null}
      />
    </>
  );
};

export const rollFormSlots: RollFormSlots = {
  Scans: EditScanFields,
  LabField: DevelopmentLabField,
};

export function AddRollForm(props: {
  filmStockId?: string;
  resumeRoll?: boolean;
}) {
  return <AddFilmRollForm {...props} {...rollFormSlots} />;
}
