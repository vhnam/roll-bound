import { z } from 'zod';

import {
  NOTES_MAX_LENGTH,
  optionalText,
  requiredText,
} from '#/common/write.schema';

export const SCANNER_STATUSES = ['active', 'archived'] as const;

const writableFields = {
  name: requiredText,
  description: optionalText(NOTES_MAX_LENGTH).default(null),
};

export const scannerFieldsSchema = z.strictObject(writableFields);
export const createScannerSchema = z.strictObject({
  id: z.uuid(),
  ...writableFields,
});
export const updateScannerSchema = z.strictObject({
  ...writableFields,
  status: z.enum(SCANNER_STATUSES),
  expectedVersion: z.int().positive(),
});
export const scannerSchema = z.strictObject({
  ...writableFields,
  id: z.uuid(),
  scope: z.enum(['public', 'personal']),
  status: z.enum(SCANNER_STATUSES),
  version: z.int().positive(),
});

export const adminScannerSchema = scannerSchema.extend({
  labCount: z.int().nonnegative(),
  scanCount: z.int().nonnegative(),
});

export type AdminScanner = z.output<typeof adminScannerSchema>;
export type ScannerFields = z.output<typeof scannerFieldsSchema>;
export type CreateScanner = z.output<typeof createScannerSchema>;
export type CreateScannerBody = z.input<typeof createScannerSchema>;
export type UpdateScanner = z.output<typeof updateScannerSchema>;
export type UpdateScannerBody = z.input<typeof updateScannerSchema>;
export type Scanner = z.output<typeof scannerSchema>;
