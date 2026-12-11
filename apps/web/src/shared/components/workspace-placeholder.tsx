import { Skeleton } from '@roll-bound/ui/components/skeleton';

/** The page area while a workspace's page loads. */
export function WorkspacePlaceholder() {
  return (
    <div className="flex flex-col gap-4 p-6" aria-busy="true">
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}

/** The whole shell while a workspace's layout checks the session, so a first switch never looks stuck. */
export function WorkspaceShellPlaceholder() {
  return (
    <div className="flex min-h-svh" aria-busy="true">
      <div className="hidden w-64 shrink-0 flex-col gap-3 border-r p-3 md:flex">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-6 w-40" />
      </div>
      <div className="flex-1">
        <div className="h-12 border-b" />
        <WorkspacePlaceholder />
      </div>
    </div>
  );
}
