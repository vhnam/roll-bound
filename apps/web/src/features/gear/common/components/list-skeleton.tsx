import { Skeleton } from '@roll-bound/ui/components/skeleton';

const PLACEHOLDER_ROWS = 5;

/** Placeholder rows of a list. They wait before showing, so a quick load does not flash. */
export function ListSkeleton({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className="flex animate-in flex-col gap-2 delay-200 fade-in-0 fill-mode-both"
    >
      {Array.from({ length: PLACEHOLDER_ROWS }, (_, index) => (
        <Skeleton key={index} className="h-11 w-full" />
      ))}
    </div>
  );
}
