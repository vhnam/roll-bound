import {
  CONDITION_LABELS,
  type Condition,
} from '#/features/gear/common/constants/gear.constants';

import {
  STOP_SPACING_LABELS,
  type StopSpacingValue,
} from './aperture-markings';

/** How a field's saved value reads under the field, such as “Other device: 0012345”. */
export function describeValue(
  field: string,
  value: unknown,
  mounts: readonly { id: string; name: string }[] = []
) {
  if (value === '' || (Array.isArray(value) && value.length === 0)) {
    return 'Not set';
  }
  if (field === 'previouslyOwned') return value ? 'Previously owned' : 'Owned';
  if (typeof value === 'boolean') return value ? 'On' : 'Off';
  if (field === 'mountId') {
    return mounts.find((mount) => mount.id === value)?.name ?? 'Unknown mount';
  }
  if (field === 'condition') return CONDITION_LABELS[value as Condition];
  if (field === 'apertures') {
    return (value as number[]).map((stop) => `f/${stop}`).join(', ');
  }
  if (field === 'smallestAperture') return `f/${String(value)}`;
  if (field === 'stopSpacing') {
    return STOP_SPACING_LABELS[value as StopSpacingValue];
  }
  if (field === 'purchaseDate') {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeZone: 'UTC',
    }).format(new Date(String(value)));
  }
  // Notes are Markdown: drop the marks of the formats it can hold.
  if (field === 'notes') {
    return String(value).replaceAll(/^\s*(?:[-*+]|\d+\.|#+|>)\s+|[*_~`]/gm, '');
  }
  return String(value);
}
