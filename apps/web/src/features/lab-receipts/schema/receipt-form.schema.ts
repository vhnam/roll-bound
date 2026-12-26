import { z } from 'zod';

import {
  LAB_RECEIPT_ROLLS_MAX,
  type LabReceipt,
  type LabReceiptLine,
  purchaseDateSchema,
  purchasePriceSchema,
} from '@roll-bound/contracts';

// The messages are full message keys: a field shows them translated (useFieldMessage).
export const receiptFormSchema = z
  .object({
    amount: z.string().trim(),
    currency: z.string(),
    date: z.string(),
    labId: z.string(),
    orderCode: z.string().trim().max(200, 'validation.textMax'),
    rollIds: z
      .array(z.string())
      .max(LAB_RECEIPT_ROLLS_MAX, 'labReceipts.validation.rollsMax'),
    // Not edited on this screen yet: carried so that a save never erases them.
    lines: z.custom<LabReceiptLine[]>(),
    rollChoice: z.string(),
  })
  .superRefine((values, context) => {
    const issue = (field: string, message: string) =>
      context.addIssue({ code: 'custom', path: [field], message });
    if (!values.amount) issue('amount', 'labReceipts.validation.totalRequired');
    else if (!purchasePriceSchema.shape.amount.safeParse(values.amount).success)
      issue('amount', 'gear.validation.amountFormat');
    if (!values.currency)
      issue('currency', 'filmRolls.validation.currencyRequired');
    if (values.date && !purchaseDateSchema.safeParse(values.date).success)
      issue('date', 'filmRolls.validation.dateFuture');
  });

export type ReceiptFormValues = z.input<typeof receiptFormSchema>;

export const EMPTY_RECEIPT_FORM: ReceiptFormValues = {
  amount: '',
  currency: '',
  date: '',
  labId: '',
  orderCode: '',
  rollIds: [],
  lines: [],
  rollChoice: '',
};

// Keys in a fixed order: the database returns JSON keys in its own, and saves are compared.
const toLine = ({ type, amount, rollIds }: LabReceiptLine) => ({
  type,
  amount,
  rollIds,
});

export const toReceiptFormValues = (
  receipt: LabReceipt
): ReceiptFormValues => ({
  amount: receipt.total.amount,
  currency: receipt.total.currency,
  date: receipt.date ?? '',
  labId: receipt.labId ?? '',
  orderCode: receipt.orderCode ?? '',
  rollIds: receipt.rollIds,
  lines: receipt.lines.map(toLine),
  rollChoice: '',
});

/** `knownRollIds` is the photographer's roll list; undefined while it is not loaded. */
export function toReceiptFields(
  values: ReceiptFormValues,
  knownRollIds: ReadonlySet<string> | undefined
) {
  const rollIds = values.rollIds.filter((id) => knownRollIds?.has(id) ?? true);
  return {
    total: { amount: values.amount.trim(), currency: values.currency },
    date: values.date || null,
    labId: values.labId || null,
    orderCode: values.orderCode.trim() || null,
    rollIds,
    lines: values.lines.map((line) => ({
      ...toLine(line),
      rollIds: line.rollIds.filter((id) => rollIds.includes(id)),
    })),
  };
}

const API_FIELDS = {
  'total.amount': 'amount',
  'total.currency': 'currency',
  total: 'amount',
  date: 'date',
  labId: 'labId',
  orderCode: 'orderCode',
  rollIds: 'rollIds',
} as const;

/** The api's field errors, on the form fields that show them. */
export function receiptFieldErrors(fields: Record<string, string> | undefined) {
  return Object.keys(fields ?? {}).flatMap((path) => {
    const field =
      API_FIELDS[path as keyof typeof API_FIELDS] ??
      (path.startsWith('rollIds.') ? 'rollIds' : undefined);
    // The api's reason is English: the field shows this translated message instead.
    return field ? [{ field, reason: 'form.save.fieldRefused' }] : [];
  });
}
