import { z } from 'zod';

import {
  purchaseDateSchema,
  purchasePriceSchema,
} from '#/common/purchase.schema';
import {
  createKey,
  NOTES_MAX_LENGTH,
  omittableOnCreate,
  optionalText,
  updateKey,
  type WriteMode,
} from '#/common/write.schema';
import { LAB_STATUSES } from '#/labs/labs.constants';

export const LAB_RECEIPT_LINE_TYPES = [
  'development',
  'scanning',
  'developmentScanning',
  'surcharge',
  'discount',
] as const;
export const LAB_RECEIPT_ROLLS_MAX = 100;
export const LAB_RECEIPT_LINES_MAX = 50;

// Lower case, as the database returns them, so that IDs compare as strings.
const rollIds = z
  .array(z.uuid().toLowerCase())
  .max(LAB_RECEIPT_ROLLS_MAX)
  .refine((ids) => new Set(ids).size === ids.length, 'List each roll once.');

const lineSchema = (mode: WriteMode) =>
  z.strictObject({
    type: z.enum(LAB_RECEIPT_LINE_TYPES),
    title: omittableOnCreate(mode, optionalText(), null),
    description: omittableOnCreate(mode, optionalText(NOTES_MAX_LENGTH), null),
    // In the receipt's currency. A discount is positive too.
    amount: purchasePriceSchema.shape.amount,
    rollIds: omittableOnCreate(mode, rollIds, []),
  });

const writableFields = (mode: WriteMode) => ({
  total: purchasePriceSchema,
  date: omittableOnCreate(mode, purchaseDateSchema.nullable(), null),
  labId: omittableOnCreate(mode, z.uuid().nullable(), null),
  orderCode: omittableOnCreate(mode, optionalText(), null),
  rollIds: omittableOnCreate(mode, rollIds, []),
  lines: omittableOnCreate(
    mode,
    z.array(lineSchema(mode)).max(LAB_RECEIPT_LINES_MAX),
    []
  ),
});

function refineLineRolls(
  receipt: { rollIds: string[]; lines: { rollIds: string[] }[] },
  context: z.RefinementCtx
) {
  const onReceipt = new Set(receipt.rollIds);
  receipt.lines.forEach((line, index) => {
    if (line.rollIds.some((id) => !onReceipt.has(id)))
      context.addIssue({
        code: 'custom',
        path: ['lines', index, 'rollIds'],
        message: 'Choose rolls of this receipt.',
      });
  });
}

export const createLabReceiptSchema = z
  .strictObject({ ...createKey, ...writableFields('create') })
  .superRefine(refineLineRolls);
export const updateLabReceiptSchema = z
  .strictObject({ ...writableFields('update'), ...updateKey })
  .superRefine(refineLineRolls);

export const labReceiptSchema = z.strictObject({
  ...writableFields('update'),
  id: z.uuid(),
  labName: z.string().nullable(),
  labStatus: z.enum(LAB_STATUSES).nullable(),
  version: z.int().positive(),
  createdAt: z.iso.datetime(),
});

export type LabReceipt = z.output<typeof labReceiptSchema>;
export type LabReceiptLine = LabReceipt['lines'][number];
export type CreateLabReceipt = z.output<typeof createLabReceiptSchema>;
export type CreateLabReceiptBody = z.input<typeof createLabReceiptSchema>;
export type UpdateLabReceipt = z.output<typeof updateLabReceiptSchema>;
export type UpdateLabReceiptBody = z.input<typeof updateLabReceiptSchema>;
