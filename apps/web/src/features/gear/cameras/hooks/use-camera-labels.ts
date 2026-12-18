import { useTranslations } from 'next-intl';

import { LENS_TYPES } from '@roll-bound/contracts';

import { lensOf } from '#/features/gear/cameras/lib/camera-inventory';
import {
  SPEED_STEPS,
  type SpeedStepsValue,
} from '#/features/gear/cameras/lib/shutter-speeds';
import type { Camera } from '#/features/gear/cameras/queries';

const record = <Key extends string>(
  keys: readonly Key[],
  label: (key: Key) => string
) =>
  Object.fromEntries(keys.map((key) => [key, label(key)])) as Record<
    Key,
    string
  >;

/** The translated names of a camera's lens types, dial steps, and lens line. */
export function useCameraLabels() {
  const translate = useTranslations('cameras');
  return {
    lensType: record(LENS_TYPES, (key) => translate(`lensType.${key}`)),
    speedSteps: record(
      [...SPEED_STEPS, 'custom'] as readonly SpeedStepsValue[],
      (key) => translate(`speedSteps.${key}`)
    ),
    /** "S mount", "Unknown mount" or "Built-in 40 mm f/1.7". */
    lens: (camera: Camera) => {
      const lens = lensOf(camera);
      return lens.kind === 'builtIn'
        ? translate('lens.builtIn', {
            focal: lens.focal,
            aperture: lens.aperture,
          })
        : lens.kind === 'unknownMount'
          ? translate('lens.unknownMount')
          : translate('lens.mount', {
              name: lens.name ?? translate('lens.unknown'),
            });
    },
  };
}
