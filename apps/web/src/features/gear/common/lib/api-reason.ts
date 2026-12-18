// The api words a field's refusal in English (the contracts' schema messages). The
// screen shows its own translation, found by the English text; a reason not listed
// here reads as a general message. Keys are for useFieldMessage.
const REASONS: Record<string, string> = {
  'This mount was removed. Choose another.': 'lenses.validation.mountRemoved',
  "The purchase date can't be in the future.":
    'gear.validation.purchaseDateFuture',
  'Enter an amount such as 120 or 120.50.': 'gear.validation.amountFormat',
  'The long end must not be shorter than the short end.':
    'gear.validation.focalOrder',
  'An aperture range needs a focal range.': 'gear.validation.apertureNeedsZoom',
  'List each marking once, from the smallest f-number up.':
    'gear.validation.markingsOrder',
  'Enter a fraction of a second, such as 1/125 or 2/1.':
    'cameras.validation.speedFormat',
  'Reduce the fraction, such as 1/2 for 2/4.': 'cameras.validation.speedReduce',
};

/** The key of the translation for a reason the api gave. */
export function reasonKey(reason: string) {
  const tooWide =
    /^f\/(\d+(?:\.\d+)?) is wider than the lens's maximum aperture\.$/.exec(
      reason
    );
  if (tooWide) return `gear.validation.apertureTooWide:${tooWide[1]}`;
  return REASONS[reason] ?? 'validation.invalidField';
}
