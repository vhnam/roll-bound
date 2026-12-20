import { cookies } from 'next/headers';
import { type PropsWithChildren, Suspense } from 'react';

import { SidebarAccount } from '#/features/auth';
import { UserShell } from '#/features/workspaces/user';

import { requireSessionUser } from '#/server/auth/session';

import { WorkspaceHeader } from '#/shared/components/layout/workspace-header';
import { WorkspaceShellPlaceholder } from '#/shared/components/layout/workspace-placeholder';
import { AccountProvider } from '#/shared/providers/account-provider';
import { QueryProvider } from '#/shared/providers/query-provider';

async function Frame({ children }: PropsWithChildren) {
  const user = await requireSessionUser();
  // The sidebar's own cookie: render it open or closed as it was left, without a flash.
  const sidebarOpen = (await cookies()).get('sidebar_state')?.value !== 'false';

  return (
    <QueryProvider>
      <UserShell
        defaultOpen={sidebarOpen}
        header={<WorkspaceHeader role={user.role} workspace="user" />}
        account={<SidebarAccount user={user} />}
      >
        <AccountProvider accountId={user.id}>{children}</AccountProvider>
      </UserShell>
    </QueryProvider>
  );
}

/**
 * Shell of the User Workspace. A page that loads user data still checks the session itself.
 * The session check sits under Suspense, so the shell placeholder shows at once
 * when the workspace loads, instead of the old screen waiting for the check.
 */
export default function UserLayout({ children }: PropsWithChildren) {
  return (
    <Suspense fallback={<WorkspaceShellPlaceholder />}>
      <Frame>{children}</Frame>
    </Suspense>
  );
}
