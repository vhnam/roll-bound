import { Skeleton } from '@roll-bound/ui/components/skeleton';

const PLACEHOLDER_ROWS = ['first', 'second', 'third', 'fourth', 'fifth'];

/** Placeholder rows of a list. They wait before showing, so a quick load does not flash. */
export function ListSkeleton({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className="flex animate-in flex-col gap-2 delay-200 fade-in-0 fill-mode-both"
    >
      {PLACEHOLDER_ROWS.map((row) => (
        <Skeleton key={row} className="h-11 w-full" />
      ))}
    </div>
  );
}
