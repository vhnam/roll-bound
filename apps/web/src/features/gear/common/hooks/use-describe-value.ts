import { useTranslations } from 'next-intl';

import { useGearLabels } from '#/features/gear/common/hooks/use-gear-labels';
import {
  type DescribeText,
  describeValue,
} from '#/features/gear/common/lib/describe-value';

import { useFormatDate } from '#/shared/components/details-card';

/** `describeValue` in the person's language. */
export function useDescribeValue() {
  const translate = useTranslations('gear.describe');
  const labels = useGearLabels();
  const date = useFormatDate();
  const text: DescribeText = {
    notSet: translate('notSet'),
    owned: labels.ownership.owned,
    previouslyOwned: labels.ownership.previouslyOwned,
    on: translate('on'),
    off: translate('off'),
    unknownMount: translate('unknownMount'),
    condition: labels.condition,
    stopSpacing: labels.stopSpacing,
    date,
  };
  return (
    field: string,
    value: unknown,
    mounts?: readonly { id: string; name: string }[]
  ) => describeValue(text, field, value, mounts);
}
