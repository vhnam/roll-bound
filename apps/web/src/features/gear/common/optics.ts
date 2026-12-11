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

const NUMBER_RANGE = String.raw`(\d+(?:\.\d+)?)(?:\s*[-–]\s*(\d+(?:\.\d+)?))?`;
const FOCAL_IN_NAME = new RegExp(String.raw`${NUMBER_RANGE}\s*mm\b`, 'gi');
// A standalone f: not the end of a word such as "Leaf".
const APERTURE_IN_NAME = new RegExp(
  String.raw`(?<![a-z])f\s*\/?\s*${NUMBER_RANGE}`,
  'gi'
);

/** The one match of `pattern` in `name` as typed text ("35-70"), or null for none or several. */
function onlyRange(name: string, pattern: RegExp) {
  const matches = [...name.matchAll(pattern)];
  if (matches.length !== 1) return null;
  const [, low, high] = matches[0]!;
  return high === undefined ? low! : `${low}-${high}`;
}

/**
 * Focal length and maximum aperture written in a lens name, as the form's text
 * (spec AC8): "Canon Lens 40mm f/1.7" gives 40 and 1.7. A value missing, written
 * twice or invalid is null; a bare number ("Summicron 50") is never read.
 */
export function readOpticsFromName(name: string) {
  const focalLength = onlyRange(name, FOCAL_IN_NAME);
  const maxAperture = onlyRange(name, APERTURE_IN_NAME);
  const focal = focalLength === null ? null : parseFocalLength(focalLength);
  return {
    focalLength:
      focal && focal.focalMaxMm >= focal.focalMinMm ? focalLength : null,
    maxAperture:
      maxAperture !== null && parseMaxAperture(maxAperture)
        ? maxAperture
        : null,
  };
}
