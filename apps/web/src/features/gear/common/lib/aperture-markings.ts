import { parseFocalLength, parseMaxAperture } from './optics';

// The f-numbers engraved on aperture rings, by click-stop spacing.
const SCALES = {
  full: [1, 1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22, 32, 45, 64],
  half: [
    1, 1.2, 1.4, 1.7, 2, 2.4, 2.8, 3.3, 4, 4.8, 5.6, 6.7, 8, 9.5, 11, 13, 16,
    19, 22, 27, 32, 38, 45, 54, 64,
  ],
  third: [
    1, 1.1, 1.2, 1.4, 1.6, 1.8, 2, 2.2, 2.5, 2.8, 3.2, 3.5, 4, 4.5, 5, 5.6, 6.3,
    7.1, 8, 9, 10, 11, 13, 14, 16, 18, 20, 22, 25, 29, 32, 36, 40, 45, 51, 57,
    64,
  ],
} as const;

export type StopSpacing = keyof typeof SCALES;

export const STOP_SPACINGS = ['full', 'half', 'third'] as const;
/** A saved list that matches no preset; not a choice in the spacing select. */
export type StopSpacingValue = StopSpacing | 'custom';

export const STOP_SPACING_LABELS: Record<StopSpacingValue, string> = {
  full: 'Full stops',
  half: 'Half stops',
  third: 'Third stops',
  custom: 'Custom',
};

/** The choices for the smallest aperture: every marking narrower than the widest. */
export const smallestApertureChoices = (
  widest: number,
  spacing: StopSpacingValue = 'full'
) =>
  SCALES[spacing === 'custom' ? 'full' : spacing].filter(
    (value) => value > widest
  );

/** The ring's markings: the widest aperture, then each scale value up to the smallest. */
export function presetMarkings(
  widest: number,
  smallest: number,
  spacing: StopSpacing
) {
  if (smallest <= widest) return [widest];
  return [
    widest,
    ...SCALES[spacing].filter((value) => value > widest && value <= smallest),
  ];
}

/**
 * A new preset list, keeping the values the photographer added (any value not in the
 * previous preset) that still fit. Preset values they removed come back.
 */
export function rebuildMarkings(
  current: readonly number[],
  oldPreset: readonly number[],
  newPreset: readonly number[]
) {
  const widest = newPreset[0]!;
  const smallest = newPreset.at(-1)!;
  return sortMarkings([
    ...newPreset,
    ...current.filter(
      (value) =>
        !oldPreset.includes(value) && value >= widest && value <= smallest
    ),
  ]);
}

/** The range and spacing a saved list came from; "custom" when no preset gives it. */
export function presetSettingsOf(
  markings: readonly number[],
  widest: number
): { smallestAperture: string; stopSpacing: StopSpacingValue } {
  const smallest = markings.at(-1);
  if (smallest === undefined) {
    return { smallestAperture: '', stopSpacing: 'full' };
  }
  const spacing = STOP_SPACINGS.find((choice) => {
    const preset = presetMarkings(widest, smallest, choice);
    return (
      preset.length === markings.length &&
      preset.every((value, index) => value === markings[index])
    );
  });
  return {
    smallestAperture: String(smallest),
    stopSpacing: spacing ?? 'custom',
  };
}

/** Ascending, each value once: the order the contract requires. */
export const sortMarkings = (values: readonly number[]) =>
  [...new Set(values)].sort((left, right) => left - right);

/** "f/2.4" or "2.4"; null when the text isn't an f-number. */
export function parseFStop(text: string) {
  const match = /^(?:f\s*\/?\s*)?(\d+(?:\.\d+)?)$/i.exec(text.trim());
  const value = match ? Number(match[1]) : Number.NaN;
  return value > 0 ? value : null;
}

/** "f/1.8 to f/16, 8 markings", or null for none. */
export function summarizeMarkings(values: readonly number[]) {
  if (values.length === 0) return null;
  const count = `${values.length} ${values.length === 1 ? 'marking' : 'markings'}`;
  return values.length === 1
    ? `f/${values[0]}, ${count}`
    : `f/${values[0]} to f/${values.at(-1)}, ${count}`;
}

/**
 * Whether the focal length and maximum aperture, as typed, are both valid together:
 * the markings start from them. The same rules as the form's own check.
 */
export function isOpticsComplete(focalLength: string, maxAperture: string) {
  const focal = parseFocalLength(focalLength);
  const aperture = parseMaxAperture(maxAperture);
  if (!focal || !aperture) return false;
  if (focal.focalMaxMm < focal.focalMinMm) return false;
  // An aperture range needs a focal range.
  return !(
    aperture.maxApertureTele !== null && focal.focalMinMm === focal.focalMaxMm
  );
}
