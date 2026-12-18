import { fromIsoDate } from '@roll-bound/ui/lib/date';

import type {
  Condition,
  Ownership,
} from '#/features/gear/common/constants/gear.constants';

import type { StopSpacingValue } from './aperture-markings';

/** The translated words `describeValue` needs. */
export type DescribeText = {
  notSet: string;
  ownership: Record<Ownership, string>;
  on: string;
  off: string;
  unknownMount: string;
  condition: Record<Condition, string>;
  stopSpacing: Record<StopSpacingValue, string>;
  date: (isoDate: string) => string;
};

/** How a field's saved value reads under the field, such as “Other device: 0012345”. */
export function describeValue(
  text: DescribeText,
  field: string,
  value: unknown,
  mounts: readonly { id: string; name: string }[] = []
) {
  if (value === '' || (Array.isArray(value) && value.length === 0)) {
    return text.notSet;
  }
  if (field === 'previouslyOwned') {
    return text.ownership[value ? 'previouslyOwned' : 'owned'];
  }
  if (typeof value === 'boolean') return value ? text.on : text.off;
  if (field === 'mountId') {
    return (
      mounts.find((mount) => mount.id === value)?.name ?? text.unknownMount
    );
  }
  if (field === 'condition') return text.condition[value as Condition];
  if (field === 'apertures') {
    return (value as number[]).map((stop) => `f/${stop}`).join(', ');
  }
  if (field === 'smallestAperture') return `f/${String(value)}`;
  if (field === 'stopSpacing') {
    return text.stopSpacing[value as StopSpacingValue];
  }
  if (field === 'purchaseDate') {
    return fromIsoDate(String(value)) ? text.date(String(value)) : '';
  }
  // Notes are Markdown: drop the marks of the formats it can hold.
  if (field === 'notes') {
    return String(value).replaceAll(/^\s*(?:[-*+]|\d+\.|#+|>)\s+|[*_~`]/gm, '');
  }
  return String(value);
}
