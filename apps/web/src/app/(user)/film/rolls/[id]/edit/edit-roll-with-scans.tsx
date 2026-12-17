'use client';
import { EditFilmRollForm } from '#/features/film-rolls';

import { rollFormSlots } from '#/app/(user)/film/rolls/roll-form-fields';
export function EditRollWithScans(props: {
  id: string;
  filmStockId?: string;
  resumeRoll?: boolean;
}) {
  return <EditFilmRollForm {...props} {...rollFormSlots} />;
}
