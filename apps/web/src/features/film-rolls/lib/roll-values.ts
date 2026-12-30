import {
  type CreateFilmRollsBody,
  type FilmProcess,
  type FilmRoll,
} from '@roll-bound/contracts';
import { todayIsoDate } from '@roll-bound/ui/lib/date';

import type { ScanDraft } from '#/features/film-rolls/schema/roll-form.schema';

export const scanFields = (scan: ScanDraft) => ({
  id: scan.id,
  method: scan.method as FilmRoll['scans'][number]['method'],
  labId: scan.provider === 'lab' ? scan.labId || null : null,
  selfScanned: scan.provider === 'self',
  scannerId: scan.method === 'scanner' ? scan.scannerId || null : null,
  scanDate: scan.scanDate || null,
  cost:
    scan.amount || scan.currency
      ? { amount: scan.amount, currency: scan.currency }
      : null,
  notes: scan.notes || null,
});
export const blank = {
  filmStockId: '',
  format: '',
  quantity: '1',
  exposureCapacity: '',
  notes: '',
  receivedDate: '',
  source: '',
  amount: '',
  currency: '',
  expiryYear: '',
  expiryMonth: '',
  shootingIso: '',
  process: '',
  loadedDate: '',
  unloadedDate: '',
  exposedFrames: '',
  shootingNotes: '',
  status: 'inStock',
  cameraId: '',
  lensIds: [] as string[],
  /** Who develops: 'unknown', 'lab' or 'self'. */
  provider: 'unknown',
  developmentLabId: '',
  submissionDate: '',
  pushPull: '0',
  negativeCode: '',
  processingNotes: '',
  developedDate: '',
  costAmount: '',
  costCurrency: '',
  scans: [] as ScanDraft[],
};
export type RollFormValues = typeof blank;
type Values = RollFormValues;
const num = (value: string) => (value ? Number(value) : null);

/** The sections Add rolls shows for a status. Edit roll shows them all. */
export function sectionsFor(status: string) {
  const developed = status === 'developed' || status === 'discarded';
  return {
    shooting: status !== 'inStock',
    processing: developed || status === 'sentToLab',
    scan: developed,
  };
}
export function rollFields(values: Values) {
  return {
    filmStockId: values.filmStockId,
    format: values.format as CreateFilmRollsBody['format'],
    exposureCapacity: num(values.exposureCapacity),
    notes: values.notes || null,
    receivedDate: values.receivedDate || null,
    source: values.source || null,
    purchasePrice:
      values.amount && values.currency
        ? { amount: values.amount, currency: values.currency }
        : null,
    expiryYear: num(values.expiryYear),
    expiryMonth: num(values.expiryMonth),
    shootingIso: num(values.shootingIso),
    process: (values.process || null) as FilmProcess | null,
    status: values.status as FilmRoll['status'],
    developmentLabId:
      values.provider === 'lab' ? values.developmentLabId || null : null,
    selfDeveloped: values.provider === 'self',
    submissionDate: values.submissionDate || null,
    pushPull: Number(values.pushPull),
    negativeCode: values.negativeCode || null,
    processingNotes: values.processingNotes || null,
    developedDate: values.developedDate || null,
    processingCost:
      values.costAmount || values.costCurrency
        ? { amount: values.costAmount, currency: values.costCurrency }
        : null,
  };
}

export function loadingFields(values: Values, wasOpen: boolean) {
  const isOpen = values.status === 'loaded';
  return {
    cameraId: values.cameraId,
    loadedDate: values.loadedDate || null,
    // The photographer's own day closes the record; the server does not know it.
    unloadedDate: isOpen
      ? null
      : values.unloadedDate || (wasOpen ? todayIsoDate() : null),
    exposedFrames: num(values.exposedFrames),
    shootingNotes: values.shootingNotes || null,
  };
}

export const fieldNames = new Set<keyof Values>(
  Object.keys(blank) as (keyof Values)[]
);
