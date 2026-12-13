import { z } from 'zod';

import {
  purchaseDateSchema,
  purchasePriceSchema,
} from '../common/purchase.schema';
import {
  NOTES_MAX_LENGTH,
  omittableOnCreate,
  optionalText,
  requiredText,
  type WriteMode,
} from '../common/write.schema';
import { CONDITIONS, OWNERSHIPS } from './gear.constants';

// The fields a camera and a standalone lens share.
export function ownedGearFields(mode: WriteMode) {
  return {
    brand: requiredText,
    model: requiredText,
    nickname: optionalText(),
    serialNumber: omittableOnCreate(mode, optionalText(), null),
    ownership: omittableOnCreate(mode, z.enum(OWNERSHIPS), 'owned'),
    favorite: omittableOnCreate(mode, z.boolean(), false),
    purchaseDate: omittableOnCreate(mode, purchaseDateSchema.nullable(), null),
    purchasePrice: omittableOnCreate(
      mode,
      purchasePriceSchema.nullable(),
      null
    ),
    condition: omittableOnCreate(mode, z.enum(CONDITIONS).nullable(), null),
    // The Markdown text that the notes editor writes. Stored as text, never parsed.
    notes: omittableOnCreate(mode, optionalText(NOTES_MAX_LENGTH), null),
  };
}
