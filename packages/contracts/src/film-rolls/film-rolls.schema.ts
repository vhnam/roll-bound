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
  loaded: ['unload', 'discard'],
  exposed: ['sendToLab', 'markDeveloped', 'discard'],
  sentToLab: ['markDeveloped', 'addScan', 'discard'],
  developed: ['addScan', 'discard'],
  discarded: ['returnToStock'],
} as const;

export const FILM_ROLL_FORMATS = [
  ...STILL_FILM_FORMATS,
  ...MOTION_PICTURE_FILM_FORMATS,
] as const;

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

export const createFilmRollsSchema = z
  .strictObject({
    ids: z
      .array(z.uuid())
      .min(1)
      .max(100)
      .refine((ids) => new Set(ids).size === ids.length, 'IDs must be unique.'),
    ...fields,
  })
  .refine((value) => value.expiryMonth === null || value.expiryYear !== null, {
    path: ['expiryYear'],
    message: 'Enter an expiry year.',
  });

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
    process: fields.process.removeDefault(),
    expectedVersion: z.int().positive(),
    scans: z.array(filmRollScanWriteSchema).optional(),
    loading: z
      .strictObject({
        cameraId: z.uuid(),
        loadedDate: purchaseDateSchema.nullable(),
        unloadedDate: purchaseDateSchema.nullable(),
        exposedFrames: z.int().min(0).max(999).nullable(),
        shootingNotes: optionalText(1000),
      })
      .nullable()
      .optional(),
  })
  .refine((value) => value.expiryMonth === null || value.expiryYear !== null, {
    path: ['expiryYear'],
    message: 'Enter an expiry year.',
  });

export type CreateFilmRolls = z.output<typeof createFilmRollsSchema>;
export type UpdateFilmRoll = z.output<typeof updateFilmRollSchema>;

export const filmRollLoadingSchema = z.strictObject({
  id: z.uuid(),
  cameraId: z.uuid(),
  cameraTitle: z.string(),
  cameraFormat: z.string(),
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
      loadedDate: purchaseDateSchema.nullable(),
      shootingIso: z.int().min(1).max(25600).nullable(),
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
    if (value.action !== 'sendToLab' && value.action !== 'markDeveloped')
      return;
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
