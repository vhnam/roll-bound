import { IconScan, IconTrash } from '@tabler/icons-react';
import { useRef } from 'react';

import type { Lab } from '@roll-bound/contracts';
import { Badge } from '@roll-bound/ui/components/badge';
import { Button } from '@roll-bound/ui/components/button';

type ScannerRow = { id: string; scanner?: Lab['scanners'][number] };

/** The scanner models chosen for a lab, each with its own Remove. */
export function LabScannerList({
  rows,
  defaultScannerId,
  onRemove,
}: {
  rows: ScannerRow[];
  defaultScannerId: string;
  onRemove: (id: string) => void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  return (
    <div className="flex flex-col gap-2">
      <h3 ref={headingRef} tabIndex={-1} className="text-xs font-medium">
        Scanner models at this lab ({rows.length})
      </h3>
      {rows.length === 0 ? (
        <p className="border border-dashed px-3 py-4 text-center text-xs text-muted-foreground">
          No scanner models yet. Search above to add one.
        </p>
      ) : (
        <ul className="divide-y border">
          {rows.map(({ id, scanner }) => {
            const name = scanner?.name ?? id;
            return (
              <li
                key={id}
                className="flex items-center gap-3 px-3 py-2 even:bg-muted/50"
              >
                <IconScan
                  aria-hidden
                  className="size-4 shrink-0 text-muted-foreground"
                />
                <span className="min-w-0 flex-1 text-xs font-medium">
                  {name}
                </span>
                {id === defaultScannerId && (
                  <Badge variant="secondary">Default</Badge>
                )}
                {scanner?.status === 'archived' && (
                  <Badge variant="outline">Archived</Badge>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label={`Remove ${name}`}
                  onClick={() => {
                    // The row goes, so focus would otherwise be lost.
                    headingRef.current?.focus();
                    onRemove(id);
                  }}
                >
                  <IconTrash data-icon="inline-start" />
                  Remove
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
