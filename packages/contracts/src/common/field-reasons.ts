// The api's refusal of a field, in English. The web app finds its translation by
// this text, so the schemas and the web import these instead of retyping them.
export const FIELD_REASONS = {
  mountRemoved: 'This mount was removed. Choose another.',
  purchaseDateFuture: "The purchase date can't be in the future.",
  amountFormat: 'Enter an amount such as 120 or 120.50.',
  focalOrder: 'The long end must not be shorter than the short end.',
  apertureNeedsZoom: 'An aperture range needs a focal range.',
  markingsOrder: 'List each marking once, from the smallest f-number up.',
  speedFormat: 'Enter a fraction of a second, such as 1/125 or 2/1.',
  speedReduce: 'Reduce the fraction, such as 1/2 for 2/4.',
} as const;

export const apertureTooWideReason = (value: number) =>
  `f/${value} is wider than the lens's maximum aperture.`;
