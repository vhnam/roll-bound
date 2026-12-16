'use client';
import { EditFilmRollForm } from '#/features/film-rolls';

import { EditScanFields } from './scan-fields';
export function EditRollWithScans(props: {
  id: string;
  filmStockId?: string;
  resumeRoll?: boolean;
}) {
  return <EditFilmRollForm {...props} Scans={EditScanFields} />;
}
