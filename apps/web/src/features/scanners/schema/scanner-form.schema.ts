import { z } from 'zod';

import { scannerFieldsSchema, type Scanner } from '@roll-bound/contracts';

export const scannerFormSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1, 'Enter the name.')
    .max(200, 'Use 200 characters or fewer.'),
  description: z.string().max(2000, 'Use 2,000 characters or fewer.'),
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
  return Object.entries(fields ?? {}).flatMap(([field, reason]) =>
    field in EMPTY_SCANNER_FORM
      ? [{ field: field as keyof ScannerFormValues, reason }]
      : []
  );
}
