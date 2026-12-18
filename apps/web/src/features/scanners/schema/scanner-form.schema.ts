import { z } from 'zod';

import { scannerFieldsSchema, type Scanner } from '@roll-bound/contracts';

export const scannerFormSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1, 'scanners.nameRequired')
    .max(200, 'scanners.max200'),
  description: z.string().max(2000, 'scanners.max2000'),
});
export type ScannerFormValues = z.input<typeof scannerFormSchema>;
export const EMPTY_SCANNER_FORM: ScannerFormValues = {
  name: '',
  description: '',
};
export const toScannerFormValues = (scanner: Scanner): ScannerFormValues => ({
  name: scanner.name,
  description: scanner.description ?? '',
});
export const toScannerFields = (values: ScannerFormValues) =>
  scannerFieldsSchema.parse(values);
export function scannerFieldErrors(fields: Record<string, string> | undefined) {
  return Object.keys(fields ?? {}).flatMap((field) =>
    field in EMPTY_SCANNER_FORM
      ? [
          {
            field: field as keyof ScannerFormValues,
            // The api's reason is English: the field shows this translated message instead.
            reason: 'saveMessages.fieldRefused',
          },
        ]
      : []
  );
}
