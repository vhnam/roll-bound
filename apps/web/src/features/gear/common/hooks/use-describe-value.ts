import { useTranslations } from 'next-intl';

import { useGearLabels } from '#/features/gear/common/hooks/use-gear-labels';
import { describeValue } from '#/features/gear/common/lib/describe-value';

import { useFormatDate } from '#/shared/components/details-card';

/** `describeValue` in the person's language. */
export function useDescribeValue() {
  const translate = useTranslations('gear.describe');
  const text = {
    ...useGearLabels(),
    date: useFormatDate(),
    notSet: translate('notSet'),
    on: translate('on'),
    off: translate('off'),
    unknownMount: translate('unknownMount'),
  };
  return (
    field: string,
    value: unknown,
    mounts?: readonly { id: string; name: string }[]
  ) => describeValue(text, field, value, mounts);
}
