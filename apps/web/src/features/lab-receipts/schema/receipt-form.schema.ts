import { z } from 'zod';

import {
  LAB_RECEIPT_LINE_TYPES,
  LAB_RECEIPT_ROLLS_MAX,
  type LabReceipt,
  type LabReceiptLine,
  NOTES_MAX_LENGTH,
  purchaseDateSchema,
  purchasePriceSchema,
  TEXT_MAX_LENGTH,
} from '@roll-bound/contracts';

import { TOO_LONG } from '#/shared/schema/text-form.schema';

// The messages are full message keys: a field shows them translated (useFieldMessage).
export const receiptFormSchema = z
  .object({
    amount: z.string().trim(),
    currency: z.string(),
    date: z.string(),
    labId: z.string(),
    orderCode: z.string().trim().max(TEXT_MAX_LENGTH, TOO_LONG),
    rollIds: z
      .array(z.string())
      .max(LAB_RECEIPT_ROLLS_MAX, 'labReceipts.validation.rollsMax'),
    lines: z.array(
      z.object({
        // Empty until chosen.
        type: z.string(),
        title: z.string().trim().max(TEXT_MAX_LENGTH, TOO_LONG),
        description: z
          .string()
          .trim()
          .max(NOTES_MAX_LENGTH, 'validation.notesMax'),
        amount: z.string().trim(),
        rollIds: z.array(z.string()),
      })
    ),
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
    values.lines.forEach((line, index) => {
      const lineIssue = (field: string, message: string) =>
        context.addIssue({
          code: 'custom',
          path: ['lines', index, field],
          message,
        });
      if (!LAB_RECEIPT_LINE_TYPES.some((type) => type === line.type))
        lineIssue('type', 'labReceipts.validation.lineTypeRequired');
      if (!line.amount)
        lineIssue('amount', 'labReceipts.validation.lineAmountRequired');
      else if (!purchasePriceSchema.shape.amount.safeParse(line.amount).success)
        lineIssue('amount', 'gear.validation.amountFormat');
    });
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
};

// Keys in a fixed order: the database returns JSON keys in its own, and saves are compared.
const toLine = <
  Line extends {
    type: string;
    title: string | null;
    description: string | null;
    amount: string;
    rollIds: string[];
  },
>({
  type,
  title,
  description,
  amount,
  rollIds,
}: Line) => ({
  type: type as Line['type'],
  title,
  description,
  amount,
  rollIds,
});

/** A roll taken off the receipt is taken off every line too. */
export const withoutRoll = (lines: ReceiptFormValues['lines'], id: string) =>
  lines.map((line) => ({
    ...line,
    rollIds: line.rollIds.filter((rollId) => rollId !== id),
  }));

export const toReceiptFormValues = (
  receipt: LabReceipt
): ReceiptFormValues => ({
  amount: receipt.total.amount,
  currency: receipt.total.currency,
  date: receipt.date ?? '',
  labId: receipt.labId ?? '',
  orderCode: receipt.orderCode ?? '',
  rollIds: receipt.rollIds,
  lines: receipt.lines.map((line) => ({
    ...toLine(line),
    title: line.title ?? '',
    description: line.description ?? '',
  })),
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
      // Validated by the schema above.
      type: line.type as LabReceiptLine['type'],
      title: line.title.trim() || null,
      description: line.description.trim() || null,
      amount: line.amount.trim(),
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

type LineField = keyof ReceiptFormValues['lines'][number];

// A record, so that the compiler asks for a new line field here.
const LINE_FIELDS: Record<LineField, true> = {
  type: true,
  title: true,
  description: true,
  amount: true,
  rollIds: true,
};
const LINE_ERROR_PATH = new RegExp(
  `^lines\\.\\d+\\.(${Object.keys(LINE_FIELDS).join('|')})`
);

/** The api's field errors, on the form fields that show them. */
export function receiptFieldErrors(fields: Record<string, string> | undefined) {
  return Object.keys(fields ?? {}).flatMap((path) => {
    const line = LINE_ERROR_PATH.exec(path)?.[0];
    const field =
      (line as `lines.${number}.${LineField}` | undefined) ??
      API_FIELDS[path as keyof typeof API_FIELDS] ??
      (path.startsWith('rollIds.') ? 'rollIds' : undefined);
    // The api's reason is English: the field shows this translated message instead.
    return field ? [{ field, reason: 'form.save.fieldRefused' }] : [];
  });
}
