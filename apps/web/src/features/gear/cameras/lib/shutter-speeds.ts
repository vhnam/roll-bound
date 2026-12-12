// Shutter speeds: the dial presets, reading typed speeds, and the recorded list.
// A speed is the contract's wire value: a reduced fraction of seconds, "1/125" or "2/1".

export const SPEED_STEPS = ['full', 'half', 'third', 'oldDial'] as const;
export type SpeedSteps = (typeof SPEED_STEPS)[number];
/** A saved list that matches no preset; not a choice in the steps select. */
export type SpeedStepsValue = SpeedSteps | 'custom';

export const SPEED_STEPS_LABELS: Record<SpeedStepsValue, string> = {
  full: 'Full stops',
  half: 'Half stops',
  third: 'Third stops',
  oldDial: 'Old dial',
  custom: 'Custom',
};

// The nominal dial values, slowest first. Without "s", a fraction of a second.
const PRESET_TEXT: Record<SpeedSteps, string> = {
  full: '30s 15s 8s 4s 2s 1s 1/2 1/4 1/8 1/15 1/30 1/60 1/125 1/250 1/500 1/1000 1/2000 1/4000 1/8000',
  half: '30s 20s 15s 10s 8s 6s 4s 3s 2s 1.5s 1s 0.7s 1/2 0.3s 1/4 1/6 1/8 1/10 1/15 1/20 1/30 1/45 1/60 1/90 1/125 1/180 1/250 1/350 1/500 1/750 1/1000 1/1500 1/2000 1/3000 1/4000 1/6000 1/8000',
  third:
    '30s 25s 20s 15s 13s 10s 8s 6s 5s 4s 3.2s 2.5s 2s 1.6s 1.3s 1s 0.8s 0.6s 1/2 0.4s 0.3s 1/4 1/5 1/6 1/8 1/10 1/13 1/15 1/20 1/25 1/30 1/40 1/50 1/60 1/80 1/100 1/125 1/160 1/200 1/250 1/320 1/400 1/500 1/640 1/800 1/1000 1/1250 1/1600 1/2000 1/2500 1/3200 1/4000 1/5000 1/6400 1/8000',
  oldDial: '1s 1/2 1/5 1/10 1/25 1/50 1/100 1/250 1/500 1/1000',
};

const greatestCommonDivisor = (first: number, second: number): number =>
  second === 0 ? first : greatestCommonDivisor(second, first % second);

function fraction(numerator: number, denominator: number) {
  const divisor = greatestCommonDivisor(numerator, denominator);
  return `${numerator / divisor}/${denominator / divisor}`;
}

/** Seconds as a decimal ("0.7", "2") to a reduced fraction. */
function fromDecimal(seconds: string) {
  const decimals = seconds.split('.')[1]?.length ?? 0;
  const denominator = 10 ** decimals;
  return fraction(Math.round(Number(seconds) * denominator), denominator);
}

const durationOf = (speed: string) => {
  const [numerator, denominator] = speed.split('/').map(Number);
  return numerator! / denominator!;
};

/** Longest first, each speed once: the order the contract requires. */
export const sortSpeeds = (speeds: readonly string[]) =>
  [...new Set(speeds)].sort(
    (left, right) => durationOf(right) - durationOf(left)
  );

const PRESETS = Object.fromEntries(
  SPEED_STEPS.map((steps) => [
    steps,
    PRESET_TEXT[steps]
      .split(' ')
      .map((text) =>
        text.endsWith('s')
          ? fromDecimal(text.slice(0, -1))
          : fraction(1, Number(text.slice(2)))
      ),
  ])
) as Record<SpeedSteps, string[]>;

/** Every value of a preset, slowest first. */
export const presetSpeeds = (steps: SpeedSteps) => PRESETS[steps];

/** "1/125", "1s", "0.7s". */
export function formatSpeed(speed: string) {
  const [numerator, denominator] = speed.split('/').map(Number);
  if (numerator === 1 && denominator! > 1) return speed;
  return `${Number((numerator! / denominator!).toFixed(3))}s`;
}

/** "1/125 second", "2 seconds": how typed text was read, before it is added. */
export function describeSpeed(speed: string) {
  const duration = durationOf(speed);
  if (duration < 1) return `${formatSpeed(speed)} second`;
  return `${Number(duration.toFixed(3))} ${duration === 1 ? 'second' : 'seconds'}`;
}

export type ParsedSpeed = { speed: string } | { error: string };

/**
 * Typed text: "1/300" and "300" are 1/300 second; "2s" and "0.7s" are seconds.
 * A decimal needs "s", because "2" means 1/2 second.
 */
export function parseSpeed(text: string): ParsedSpeed {
  const value = text.trim().toLowerCase().replaceAll(' ', '');
  const ratio = /^(\d+)\/(\d+)$/.exec(value);
  if (ratio) {
    const numerator = Number(ratio[1]);
    const denominator = Number(ratio[2]);
    if (numerator > 0 && denominator > 0) {
      return { speed: fraction(numerator, denominator) };
    }
  } else if (/^\d+(\.\d+)?s$/.test(value)) {
    const seconds = value.slice(0, -1);
    if (Number(seconds) > 0) return { speed: fromDecimal(seconds) };
  } else if (/^\d+$/.test(value)) {
    if (Number(value) > 0) return { speed: fraction(1, Number(value)) };
  } else if (/^\d*\.\d+$/.test(value)) {
    return { error: `Add "s" for seconds, such as ${value}s.` };
  }
  return { error: 'Enter a speed such as 1/160, 160 or 0.7s.' };
}

/** Whether `fastest` is not longer than `slowest`. */
export const isRangeInOrder = (slowest: string, fastest: string) =>
  durationOf(fastest) <= durationOf(slowest);

/** The exact endpoints and the preset values between them; null for a reversed range. */
export function buildSpeeds(
  steps: SpeedSteps,
  slowest: string,
  fastest: string
) {
  if (!isRangeInOrder(slowest, fastest)) return null;
  const longest = durationOf(slowest);
  const shortest = durationOf(fastest);
  return sortSpeeds([
    slowest,
    ...PRESETS[steps].filter((speed) => {
      const duration = durationOf(speed);
      return duration < longest && duration > shortest;
    }),
    fastest,
  ]);
}

/**
 * A new preset list, keeping every speed the photographer added (any speed not in
 * the previous preset list). Preset speeds they removed come back.
 */
export const rebuildSpeeds = (
  current: readonly string[],
  oldPreset: readonly string[],
  newPreset: readonly string[]
) =>
  sortSpeeds([
    ...newPreset,
    ...current.filter((speed) => !oldPreset.includes(speed)),
  ]);

const SUGGESTIONS = sortSpeeds([
  ...SPEED_STEPS.flatMap((steps) => PRESETS[steps]),
  '1/75',
  '1/300',
]);

/**
 * The missing speeds to offer in Add speed: before typing, those in the range (all
 * without one); while typing, every one whose text, or number after "1/", starts
 * that way, with what the text means first.
 */
export function suggestSpeeds(
  text: string,
  speeds: readonly string[],
  slowest: string,
  fastest: string
) {
  const missing = SUGGESTIONS.filter((speed) => !speeds.includes(speed));
  const typed = text.trim().toLowerCase().replaceAll(' ', '');
  if (!typed) {
    if (!slowest || !fastest) return missing;
    return missing.filter(
      (speed) =>
        isRangeInOrder(slowest, speed) && isRangeInOrder(speed, fastest)
    );
  }
  const matches = missing.filter((speed) => {
    const shown = formatSpeed(speed);
    return (
      shown.startsWith(typed) ||
      (shown.startsWith('1/') && shown.slice(2).startsWith(typed))
    );
  });
  const parsed = parseSpeed(typed);
  const meant = 'speed' in parsed ? parsed.speed : null;
  return meant && matches.includes(meant)
    ? [meant, ...matches.filter((speed) => speed !== meant)]
    : matches;
}

/** The range and steps a saved list came from; "custom" when no preset gives it. */
export function speedSettingsOf(speeds: readonly string[]): {
  slowestSpeed: string;
  fastestSpeed: string;
  speedSteps: SpeedStepsValue;
} {
  const slowest = speeds[0];
  const fastest = speeds.at(-1);
  if (slowest === undefined || fastest === undefined) {
    return { slowestSpeed: '', fastestSpeed: '', speedSteps: 'full' };
  }
  const steps = SPEED_STEPS.find((choice) => {
    const preset = buildSpeeds(choice, slowest, fastest);
    return (
      preset?.length === speeds.length &&
      preset.every((speed, index) => speed === speeds[index])
    );
  });
  return {
    slowestSpeed: slowest,
    fastestSpeed: fastest,
    speedSteps: steps ?? 'custom',
  };
}

/** "1s to 1/1000, 11 speeds, B, T", "B", or null for nothing set. */
export function summarizeSpeeds(
  speeds: readonly string[],
  hasBulb: boolean,
  hasTime: boolean
) {
  const parts = [];
  if (speeds.length > 0) {
    const count = `${speeds.length} ${speeds.length === 1 ? 'speed' : 'speeds'}`;
    parts.push(
      speeds.length === 1
        ? `${formatSpeed(speeds[0]!)}, ${count}`
        : `${formatSpeed(speeds[0]!)} to ${formatSpeed(speeds.at(-1)!)}, ${count}`
    );
  }
  if (hasBulb) parts.push('B');
  if (hasTime) parts.push('T');
  return parts.length > 0 ? parts.join(', ') : null;
}
