import { z } from 'zod';

// Zod numbers are finite: JSON can't carry NaN, and Infinity is refused.
const positiveNumber = z.number().positive();

// Millimeters and f-numbers. The form turns "35-70" and "f/3.5-4.5" into these.
export const opticsFields = {
  focalMinMm: positiveNumber,
  focalMaxMm: positiveNumber,
  maxApertureWide: positiveNumber,
  // Null: one stated maximum aperture. Set: the long end of a variable-aperture zoom.
  maxApertureTele: positiveNumber.nullable(),
};

export const apertures = z.array(positiveNumber);

type Optics = {
  focalMinMm: number;
  focalMaxMm: number;
  maxApertureWide: number;
  maxApertureTele: number | null;
  apertures: number[];
};

// The rules across fields, for a standalone lens and a built-in lens alike.
export function checkOptics(optics: Optics, context: z.RefinementCtx) {
  if (optics.focalMaxMm < optics.focalMinMm) {
    context.addIssue({
      code: 'custom',
      path: ['focalMaxMm'],
      message: 'The long end must not be shorter than the short end.',
    });
  }
  if (
    optics.maxApertureTele !== null &&
    optics.focalMaxMm === optics.focalMinMm
  ) {
    context.addIssue({
      code: 'custom',
      path: ['maxApertureTele'],
      message: 'An aperture range needs a focal range.',
    });
  }

  const widest = Math.min(
    optics.maxApertureWide,
    optics.maxApertureTele ?? optics.maxApertureWide
  );
  optics.apertures.forEach((value, index) => {
    if (value < widest) {
      context.addIssue({
        code: 'custom',
        path: ['apertures', index],
        message: `f/${value} is wider than the lens's maximum aperture.`,
      });
    }
    // Strictly ascending also refuses a repeated marking.
    if (index > 0 && value <= optics.apertures[index - 1]!) {
      context.addIssue({
        code: 'custom',
        path: ['apertures', index],
        message: 'List each marking once, from the smallest f-number up.',
      });
    }
  });
}
