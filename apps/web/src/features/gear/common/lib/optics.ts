// Display of a standalone lens's optics, or of a camera's built-in lens.
export type Optics = {
  focalMinMm: number;
  focalMaxMm: number;
  maxApertureWide: number;
  // Null: one stated maximum aperture. Set: the long end of a variable-aperture zoom.
  maxApertureTele: number | null;
};

/** "50 mm", or "35–70 mm" for a zoom. */
export const formatFocalLength = ({
  focalMinMm,
  focalMaxMm,
}: Pick<Optics, 'focalMinMm' | 'focalMaxMm'>) =>
  focalMinMm === focalMaxMm
    ? `${focalMinMm} mm`
    : `${focalMinMm}–${focalMaxMm} mm`;

/** "f/1.8", or "f/3.5–4.5" for a variable aperture. */
export const formatMaxAperture = ({
  maxApertureWide,
  maxApertureTele,
}: Pick<Optics, 'maxApertureWide' | 'maxApertureTele'>) =>
  maxApertureTele === null
    ? `f/${maxApertureWide}`
    : `f/${maxApertureWide}–${maxApertureTele}`;

// One number, or two joined by a hyphen or an en dash: "50", "35-70", "3.5–4.5".
const RANGE = /^(\d+(?:\.\d+)?)(?:\s*[-–]\s*(\d+(?:\.\d+)?))?$/;

function parseRange(text: string) {
  const match = RANGE.exec(text.trim());
  if (!match) return null;
  const low = Number(match[1]);
  const high = match[2] === undefined ? low : Number(match[2]);
  return low > 0 && high > 0 ? { low, high } : null;
}

/** "50", "50mm" or "35-70 mm"; null when the text isn't a focal length. */
export function parseFocalLength(text: string) {
  const range = parseRange(text.replace(/\s*mm\s*$/i, ''));
  return range && { focalMinMm: range.low, focalMaxMm: range.high };
}

/** "2", "f/2.8" or "3.5-4.5"; null when the text isn't an aperture. */
export function parseMaxAperture(text: string) {
  const range = parseRange(text.trim().replace(/^f\s*\/?\s*/i, ''));
  return (
    range && {
      maxApertureWide: range.low,
      maxApertureTele: range.high === range.low ? null : range.high,
    }
  );
}
