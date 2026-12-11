import { Skeleton } from '@roll-bound/ui/components/skeleton';

/** Shown while a workspace loads, so a first switch, which loads new code, never looks stuck. */
export function WorkspacePlaceholder() {
  return (
    <div className="flex flex-col gap-4 p-6" aria-busy="true">
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}
