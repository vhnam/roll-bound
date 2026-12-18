import { apertureTooWideReason, FIELD_REASONS } from '@roll-bound/contracts';

// The api words a field's refusal in English, from the contracts (no error code
// exists per field). The screen shows its own translation, found by that text; a
// reason not listed here reads as a general message. Keys are for useFieldMessage.
const REASONS: Record<string, string> = {
  [FIELD_REASONS.mountRemoved]: 'lenses.validation.mountRemoved',
  [FIELD_REASONS.purchaseDateFuture]: 'gear.validation.purchaseDateFuture',
  [FIELD_REASONS.amountFormat]: 'gear.validation.amountFormat',
  [FIELD_REASONS.focalOrder]: 'gear.validation.focalOrder',
  [FIELD_REASONS.apertureNeedsZoom]: 'gear.validation.apertureNeedsZoom',
  [FIELD_REASONS.markingsOrder]: 'gear.validation.markingsOrder',
  [FIELD_REASONS.speedFormat]: 'cameras.validation.speedFormat',
  [FIELD_REASONS.speedReduce]: 'cameras.validation.speedReduce',
};

// The one reason that carries a value, as `apertureTooWideReason` words it.
const TOO_WIDE =
  /^f\/(\d+(?:\.\d+)?) is wider than the lens's maximum aperture\.$/;

/** The key of the translation for a reason the api gave. */
export function reasonKey(reason: string) {
  const tooWide = TOO_WIDE.exec(reason);
  if (tooWide) return `gear.validation.apertureTooWide:${tooWide[1]}`;
  return REASONS[reason] ?? 'validation.invalidField';
}
