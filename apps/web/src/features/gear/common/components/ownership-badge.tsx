import { useTranslations } from 'next-intl';

import { Badge } from '@roll-bound/ui/components/badge';
import { Spinner } from '@roll-bound/ui/components/spinner';

import type { Ownership } from '#/features/gear/common/constants/gear.constants';
import { useGearLabels } from '#/features/gear/common/hooks/use-gear-labels';

/** A row's ownership: owned stands out, previously owned recedes. */
export function OwnershipBadge({
  ownership,
  isMoving = false,
}: {
  ownership: Ownership;
  /** True while a change of ownership is being saved. */
  isMoving?: boolean;
}) {
  const translate = useTranslations('gear');
  const labels = useGearLabels();
  if (isMoving) {
    return (
      <Badge variant="outline">
        <Spinner aria-hidden data-icon="inline-start" />
        {translate('moving')}
      </Badge>
    );
  }
  return ownership === 'owned' ? (
    <Badge variant="outline" className="border-primary/50 bg-primary/10">
      {labels.ownership[ownership]}
    </Badge>
  ) : (
    <Badge variant="secondary" className="border-border">
      {labels.ownership[ownership]}
    </Badge>
  );
}
