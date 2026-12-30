import { z } from 'zod';

import {
  FILM_PROCESSES,
  FILM_TYPES,
  MOTION_PICTURE_FILM_FORMATS,
  STILL_FILM_FORMATS,
} from '#/common/film-stocks.constants';
import {
  purchaseDateSchema,
  purchasePriceSchema,
} from '#/common/purchase.schema';
import { optionalText } from '#/common/write.schema';

export const FILM_ROLL_STATUSES = [
  'inStock',
  'loaded',
  'exposed',
  'sentToLab',
  'developed',
  'discarded',
] as const;
export const FILM_ROLL_ACTIONS_BY_STATUS = {
  inStock: ['load', 'discard'],
  loaded: ['unload', 'changeLenses', 'discard'],
  exposed: ['sendToLab', 'markDeveloped', 'discard'],
  sentToLab: ['markDeveloped', 'addScan', 'discard'],
  developed: ['addScan', 'discard'],
  discarded: ['returnToStock'],
} as const;

export const FILM_ROLL_FORMATS = [
  ...STILL_FILM_FORMATS,
  ...MOTION_PICTURE_FILM_FORMATS,
] as const;

// Standalone lenses, for an interchangeable camera only.
const lensIds = z
  .array(z.uuid())
  .max(20)
  .refine((ids) => new Set(ids).size === ids.length);

const fields = {
  filmStockId: z.uuid(),
  format: z.enum(FILM_ROLL_FORMATS),
  exposureCapacity: z.int().min(1).max(999).nullable().default(null),
  notes: optionalText(2000).default(null),
  receivedDate: purchaseDateSchema.nullable().default(null),
  source: optionalText().default(null),
  purchasePrice: purchasePriceSchema.nullable().default(null),
  expiryYear: z.int().min(1).max(9999).nullable().default(null),
  expiryMonth: z.int().min(1).max(12).nullable().default(null),
  shootingIso: z.int().min(1).max(25600).nullable().default(null),
  process: z.enum(FILM_PROCESSES).nullable().default(null),
};

export const SCAN_METHODS = ['scanner', 'camera', 'other', 'unknown'] as const;

export const filmRollScanWriteSchema = z
  .strictObject({
    id: z.uuid(),
    method: z.enum(SCAN_METHODS),
    labId: z.uuid().nullable(),
    selfScanned: z.boolean(),
    scannerId: z.uuid().nullable(),
    scanDate: purchaseDateSchema.nullable(),
    cost: purchasePriceSchema.nullable(),
    notes: optionalText(1000),
  })
  .superRefine((scan, context) => {
    if (scan.scannerId && scan.method !== 'scanner')
      context.addIssue({
        code: 'custom',
        path: ['scannerId'],
        message: 'Choose a scanner only for the Scanner method.',
      });
    if (scan.labId && scan.selfScanned)
      context.addIssue({
        code: 'custom',
        path: ['labId'],
        message: 'Choose a lab or Self.',
      });
  });

export const filmRollScanSchema = z.strictObject({
  ...filmRollScanWriteSchema.shape,
  labName: z.string().nullable(),
  labStatus: z.enum(['active', 'archived']).nullable(),
  scannerName: z.string().nullable(),
  scannerStatus: z.enum(['active', 'archived']).nullable(),
});
export type FilmRollScan = z.output<typeof filmRollScanSchema>;
export type FilmRollScanWrite = z.output<typeof filmRollScanWriteSchema>;

const loadingSchema = z.strictObject({
  cameraId: z.uuid(),
  loadedDate: purchaseDateSchema.nullable(),
  unloadedDate: purchaseDateSchema.nullable(),
  exposedFrames: z.int().min(0).max(999).nullable(),
  shootingNotes: optionalText(1000),
});

/** The rules between roll fields that both writes share. */
function refineRoll(
  value: {
    expiryMonth: number | null;
    expiryYear: number | null;
    selfDeveloped: boolean;
    developmentLabId: string | null;
    submissionDate: string | null;
    developedDate: string | null;
  },
  context: z.RefinementCtx
) {
  const issue = (field: string, message: string) =>
    context.addIssue({ code: 'custom', path: [field], message });
  if (value.expiryMonth !== null && value.expiryYear === null)
    issue('expiryYear', 'Enter an expiry year.');
  refineDevelopment(value, context);
}

function refineDevelopment(
  value: {
    selfDeveloped: boolean;
    developmentLabId: string | null;
    submissionDate: string | null;
    developedDate: string | null;
  },
  context: z.RefinementCtx
) {
  if (value.selfDeveloped && value.developmentLabId)
    context.addIssue({
      code: 'custom',
      path: ['developmentLabId'],
      message: 'Choose a lab or self-development.',
    });
  if (
    value.submissionDate &&
    value.developedDate &&
    value.developedDate < value.submissionDate
  )
    context.addIssue({
      code: 'custom',
      path: ['developedDate'],
      message: 'Enter a date on or after the submission date.',
    });
}

const developmentFields = {
  developmentLabId: z.uuid().nullable(),
  selfDeveloped: z.boolean(),
  submissionDate: purchaseDateSchema.nullable(),
  process: z.enum(FILM_PROCESSES).nullable(),
  pushPull: z.int().min(-3).max(3),
  negativeCode: optionalText(200),
  processingNotes: optionalText(1000),
  developedDate: purchaseDateSchema.nullable(),
  processingCost: purchasePriceSchema.nullable(),
};

export const createFilmRollsSchema = z
  .strictObject({
    ids: z
      .array(z.uuid())
      .min(1)
      .max(100)
      .refine((ids) => new Set(ids).size === ids.length, 'IDs must be unique.'),
    ...fields,
    // A past roll is recorded at the stage it has already reached.
    status: z.enum(FILM_ROLL_STATUSES).default('inStock'),
    developmentLabId: developmentFields.developmentLabId.default(null),
    selfDeveloped: developmentFields.selfDeveloped.default(false),
    submissionDate: developmentFields.submissionDate.default(null),
    pushPull: developmentFields.pushPull.default(0),
    negativeCode: developmentFields.negativeCode.default(null),
    processingNotes: developmentFields.processingNotes.default(null),
    developedDate: developmentFields.developedDate.default(null),
    processingCost: developmentFields.processingCost.default(null),
    loading: loadingSchema.nullable().default(null),
    // Each created roll gets its own copy, so the server assigns the ids.
    scans: z.array(filmRollScanWriteSchema).max(1).default([]),
  })
  .superRefine((value, context) => {
    refineRoll(value, context);
    if (value.status === 'loaded' && value.ids.length > 1)
      context.addIssue({
        code: 'custom',
        path: ['ids'],
        message: 'A camera holds one roll, so add one loaded roll at a time.',
      });
    if (
      value.scans.length > 0 &&
      value.status !== 'developed' &&
      value.status !== 'discarded'
    )
      context.addIssue({
        code: 'custom',
        path: ['scans'],
        message: 'Record a scan once the roll is developed.',
      });
  });

export const updateFilmRollSchema = z
  .strictObject({
    filmStockId: fields.filmStockId,
    format: fields.format,
    exposureCapacity: fields.exposureCapacity.removeDefault(),
    notes: fields.notes.removeDefault(),
    receivedDate: fields.receivedDate.removeDefault(),
    source: fields.source.removeDefault(),
    purchasePrice: fields.purchasePrice.removeDefault(),
    expiryYear: fields.expiryYear.removeDefault(),
    expiryMonth: fields.expiryMonth.removeDefault(),
    shootingIso: fields.shootingIso.removeDefault(),
    ...developmentFields,
    status: z.enum(FILM_ROLL_STATUSES),
    expectedVersion: z.int().positive(),
    scans: z.array(filmRollScanWriteSchema).optional(),
    // Omitted lenses keep the recorded ones.
    loading: loadingSchema
      .extend({ lensIds: lensIds.optional() })
      .nullable()
      .optional(),
  })
  .superRefine(refineRoll);

export type CreateFilmRolls = z.output<typeof createFilmRollsSchema>;
export type UpdateFilmRoll = z.output<typeof updateFilmRollSchema>;

export const filmRollLoadingSchema = z.strictObject({
  id: z.uuid(),
  cameraId: z.uuid(),
  cameraTitle: z.string(),
  cameraFormat: z.string(),
  // Gear as it was when the roll was loaded: a later rename does not change it.
  cameraMountName: z.string().nullable(),
  // The standalone lenses used with this loading, as recorded.
  lenses: z.array(
    z.object({
      id: z.uuid(),
      title: z.string(),
      mountName: z.string().nullable(),
    })
  ),
  loadedDate: z.string().nullable(),
  unloadedDate: z.string().nullable(),
  exposedFrames: z.number().nullable(),
  shootingNotes: z.string().nullable(),
  open: z.boolean(),
});

export const filmRollSchema = z.strictObject({
  scans: z.array(filmRollScanSchema),
  loading: filmRollLoadingSchema.nullable(),
  developmentLabId: z.uuid().nullable(),
  developmentLabName: z.string().nullable(),
  selfDeveloped: z.boolean(),
  submissionDate: z.string().nullable(),
  pushPull: z.int().min(-3).max(3),
  negativeCode: z.string().nullable(),
  processingNotes: z.string().nullable(),
  developedDate: z.string().nullable(),
  processingCost: purchasePriceSchema.nullable(),
  ...fields,
  id: z.uuid(),
  shortId: z.string().length(6),
  createdAt: z.iso.datetime(),
  status: z.enum(FILM_ROLL_STATUSES),
  version: z.int().positive(),
  stock: z.strictObject({
    id: z.uuid(),
    brand: z.string(),
    name: z.string(),
    manufacturer: z.string().nullable(),
    filmType: z.enum(FILM_TYPES).nullable(),
    status: z.enum(['active', 'archived']),
  }),
});
export type FilmRoll = z.output<typeof filmRollSchema>;
export type CreateFilmRollsBody = z.input<typeof createFilmRollsSchema>;
export type UpdateFilmRollBody = z.input<typeof updateFilmRollSchema>;

export const filmRollActionSchema = z
  .discriminatedUnion('action', [
    z.strictObject({
      action: z.literal('addScan'),
      expectedVersion: z.int().positive(),
      scan: filmRollScanWriteSchema,
    }),
    z.strictObject({
      action: z.literal('markDeveloped'),
      expectedVersion: z.int().positive(),
      ...developmentFields,
    }),
    z.strictObject({
      action: z.literal('sendToLab'),
      expectedVersion: z.int().positive(),
      ...developmentFields,
    }),
    z.strictObject({
      action: z.literal('discard'),
      expectedVersion: z.int().positive(),
      reason: z.string().trim().min(1).max(2000),
      // The photographer's own day; the server can't know their time zone.
      unloadedDate: purchaseDateSchema.optional(),
    }),
    z.strictObject({
      action: z.literal('returnToStock'),
      expectedVersion: z.int().positive(),
    }),
    z.strictObject({
      action: z.literal('load'),
      sessionId: z.uuid(),
      expectedVersion: z.int().positive(),
      cameraId: z.uuid(),
      lensIds: lensIds.optional(),
      loadedDate: purchaseDateSchema.nullable(),
      shootingIso: z.int().min(1).max(25600).nullable(),
    }),
    z.strictObject({
      action: z.literal('changeLenses'),
      expectedVersion: z.int().positive(),
      // An empty list takes every lens off.
      lensIds,
    }),
    z.strictObject({
      action: z.literal('unload'),
      expectedVersion: z.int().positive(),
      unloadedDate: purchaseDateSchema.nullable(),
      exposedFrames: z.int().min(0).max(999).nullable(),
      shootingNotes: optionalText(1000),
    }),
  ])
  .superRefine((value, context) => {
    if (value.action === 'sendToLab' || value.action === 'markDeveloped')
      refineDevelopment(value, context);
  });

export type FilmRollAction = z.output<typeof filmRollActionSchema>;

export const cameraFilmSessionSchema = z.strictObject({
  id: z.uuid(),
  rollId: z.uuid(),
  rollTitle: z.string(),
  loadedDate: z.string().nullable(),
  unloadedDate: z.string().nullable(),
  exposedFrames: z.number().nullable(),
  shootingNotes: z.string().nullable(),
  open: z.boolean(),
});
export type CameraFilmSession = z.output<typeof cameraFilmSessionSchema>;
