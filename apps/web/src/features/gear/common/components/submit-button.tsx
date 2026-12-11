import { cn } from 'cn';

import { Button } from '@roll-bound/ui/components/button';
import { Spinner } from '@roll-bound/ui/components/spinner';

/** The save button of an Add or Edit screen. Both states share one cell, so its width holds. */
export function SubmitButton({
  label,
  isSaving,
}: {
  label: string;
  isSaving: boolean;
}) {
  return (
    <Button type="submit" disabled={isSaving}>
      <span className="grid justify-items-center">
        <span
          className={cn('col-start-1 row-start-1', isSaving && 'invisible')}
        >
          {label}
        </span>
        <span
          className={cn(
            'col-start-1 row-start-1 flex items-center gap-1.5',
            !isSaving && 'invisible'
          )}
        >
          <Spinner aria-hidden />
          Saving…
        </span>
      </span>
    </Button>
  );
}
