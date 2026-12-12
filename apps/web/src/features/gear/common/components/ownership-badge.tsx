import { Badge } from '@roll-bound/ui/components/badge';
import { Spinner } from '@roll-bound/ui/components/spinner';

import {
  type Ownership,
  OWNERSHIP_LABELS,
} from '#/features/gear/common/constants/gear.constants';

/** A row's ownership: owned stands out, previously owned recedes. */
export function OwnershipBadge({
  ownership,
  isMoving = false,
}: {
  ownership: Ownership;
  /** True while a change of ownership is being saved. */
  isMoving?: boolean;
}) {
  if (isMoving) {
    return (
      <Badge variant="outline">
        <Spinner aria-hidden data-icon="inline-start" />
        Moving…
      </Badge>
    );
  }
  return ownership === 'owned' ? (
    <Badge variant="outline" className="border-primary/50 bg-primary/10">
      {OWNERSHIP_LABELS[ownership]}
    </Badge>
  ) : (
    <Badge variant="secondary" className="border-border">
      {OWNERSHIP_LABELS[ownership]}
    </Badge>
  );
}
