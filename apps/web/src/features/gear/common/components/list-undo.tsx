import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Button } from '@roll-bound/ui/components/button';

type Offer<Snapshot> = {
  message: string;
  /** What Undo puts back. */
  saved: Snapshot;
  /** The section as the action left it: any other change takes Undo away. */
  stamp: string;
};

/**
 * Undo after Reset, Clear or a rebuild of a list edited by hand (spec: Undoing
 * changes to a list). `read` gives the section's values and what is saved of them.
 */
export function useListUndo<Snapshot>(read: () => unknown) {
  const [offer, setOffer] = useState<Offer<Snapshot> | null>(null);
  const stamp = () => JSON.stringify(read());
  // A later change or a successful save: gone for good, not only hidden.
  if (offer && offer.stamp !== stamp()) setOffer(null);

  return {
    offer,
    show: (message: string, saved: Snapshot) =>
      setOffer({ message, saved, stamp: stamp() }),
    close: () => setOffer(null),
  };
}

export function ListUndo({
  message,
  onUndo,
}: {
  message: string | undefined;
  onUndo: () => void;
}) {
  const translate = useTranslations('common');
  return (
    <div role="status" className="flex items-center gap-2 text-xs">
      {message && (
        <>
          <span>{message}</span>
          <Button type="button" variant="link" size="sm" onClick={onUndo}>
            {translate('undo')}
          </Button>
        </>
      )}
    </div>
  );
}
