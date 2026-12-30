import { z } from 'zod';

import { todayIsoDate } from '@roll-bound/ui/lib/date';

import {
  fieldNames,
  type RollFormValues,
  sectionsFor,
} from '#/features/film-rolls/lib/roll-values';

const scanDraftSchema = z.object({
  id: z.string(),
  method: z.string(),
  provider: z.string(),
  labId: z.string(),
  scannerId: z.string(),
  scanDate: z.string(),
  amount: z.string(),
  currency: z.string(),
  notes: z.string(),
});
export type ScanDraft = z.infer<typeof scanDraftSchema>;
type RollIssue = (field: keyof RollFormValues, message: string) => void;
const validationMessages: Partial<Record<keyof RollFormValues, string>> = {
  filmStockId: 'filmRolls.validation.stockRequired',
  format: 'filmRolls.validation.formatInvalid',
  exposureCapacity: 'filmRolls.validation.capacityRange',
  expiryYear: 'filmRolls.validation.expiryYearRange',
  expiryMonth: 'filmRolls.validation.monthInvalid',
  shootingIso: 'filmRolls.validation.isoRange',
  exposedFrames: 'filmRolls.validation.framesRange',
};

/** The rules of the fields. Each screen adds what only it sends and checks. */
export function rollFormSchema({
  hasSavedLoading,
  checksProcessing,
  parseRequest,
  check,
}: {
  hasSavedLoading: boolean;
  checksProcessing: (values: RollFormValues) => boolean;
  /** The request the values would send, checked against the api's schema. */
  parseRequest: (
    values: RollFormValues
  ) => { success: true } | { success: false; error: z.ZodError };
  check?: (values: RollFormValues, issue: RollIssue) => void;
}) {
  return z
    .object({
      filmStockId: z.string(),
      format: z.string(),
      quantity: z.string(),
      exposureCapacity: z.string(),
      notes: z.string(),
      receivedDate: z.string(),
      source: z.string(),
      amount: z.string(),
      currency: z.string(),
      expiryYear: z.string(),
      expiryMonth: z.string(),
      shootingIso: z.string(),
      process: z.string(),
      loadedDate: z.string(),
      unloadedDate: z.string(),
      exposedFrames: z.string(),
      shootingNotes: z.string(),
      status: z.string(),
      cameraId: z.string(),
      lensIds: z.array(z.string()),
      provider: z.string(),
      developmentLabId: z.string(),
      submissionDate: z.string(),
      pushPull: z.string(),
      negativeCode: z.string(),
      processingNotes: z.string(),
      developedDate: z.string(),
      costAmount: z.string(),
      costCurrency: z.string(),
      scans: z.array(scanDraftSchema),
    })
    .superRefine((values, context) => {
      const issue: RollIssue = (field, message) =>
        context.addIssue({ code: 'custom', path: [field], message });
      check?.(values, issue);
      if (values.amount && !/^\d+(\.\d+)?$/.test(values.amount))
        issue('amount', 'gear.validation.amountFormat');
      if (values.amount && !values.currency)
        issue('currency', 'filmRolls.validation.currencyRequired');
      if (values.currency && !values.amount)
        issue('amount', 'filmRolls.validation.priceRequired');
      const shown = sectionsFor(values.status);
      if (checksProcessing(values)) {
        if (values.provider === 'lab' && !values.developmentLabId)
          issue('developmentLabId', 'filmRolls.validation.labRequired');
        if (!!values.costAmount !== !!values.costCurrency)
          issue(
            values.costAmount ? 'costCurrency' : 'costAmount',
            'filmRolls.validation.costBoth'
          );
      }
      const hasDetails =
        values.loadedDate ||
        values.unloadedDate ||
        values.exposedFrames ||
        values.shootingNotes;
      if (
        !hasSavedLoading &&
        !values.cameraId &&
        shown.shooting &&
        (values.status === 'loaded' || hasDetails)
      )
        issue('cameraId', 'filmRolls.validation.cameraRequired');
      const result = parseRequest(values);
      if (!result.success) {
        for (const problem of result.error.issues) {
          const path = problem.path.map(String);
          const name =
            path[0] === 'processingCost'
              ? path[1] === 'currency'
                ? 'costCurrency'
                : 'costAmount'
              : path[0] === 'purchasePrice'
                ? path[1]
                : path[0] === 'loading'
                  ? path[1]
                  : path[0];
          const field = name as keyof RollFormValues;
          if (fieldNames.has(field))
            issue(
              field,
              problem.message === 'Enter an expiry year.'
                ? 'filmRolls.validation.expiryYearRequired'
                : (validationMessages[field] ?? 'validation.invalidField')
            );
        }
      }
      const today = todayIsoDate();
      for (const field of [
        'receivedDate',
        'loadedDate',
        'unloadedDate',
        'submissionDate',
        'developedDate',
      ] as const) {
        if (values[field] && values[field] > today) {
          issue(field, 'filmRolls.validation.dateFuture');
        }
      }
      if (
        (hasSavedLoading || shown.shooting) &&
        values.status !== 'loaded' &&
        values.loadedDate &&
        values.unloadedDate &&
        values.unloadedDate < values.loadedDate
      ) {
        issue('unloadedDate', 'filmRolls.validation.unloadedBeforeLoaded');
      }
    });
}
