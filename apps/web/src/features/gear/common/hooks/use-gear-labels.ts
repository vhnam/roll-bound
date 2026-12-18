import { useTranslations } from 'next-intl';

import {
  CONDITIONS,
  OWNERSHIPS,
} from '#/features/gear/common/constants/gear.constants';
import {
  STOP_SPACINGS,
  type StopSpacingValue,
} from '#/features/gear/common/lib/aperture-markings';

const record = <Key extends string>(
  keys: readonly Key[],
  label: (key: Key) => string
) =>
  Object.fromEntries(keys.map((key) => [key, label(key)])) as Record<
    Key,
    string
  >;

/** The translated names of the values a camera and a lens share. */
export function useGearLabels() {
  const translate = useTranslations('gear');
  return {
    ownership: record(OWNERSHIPS, (key) => translate(`ownership.${key}`)),
    condition: record(CONDITIONS, (key) => translate(`condition.${key}`)),
    stopSpacing: record(
      [...STOP_SPACINGS, 'custom'] as readonly StopSpacingValue[],
      (key) => translate(`stopSpacing.${key}`)
    ),
  };
}
