import { cookies } from 'next/headers';
import type { PropsWithChildren } from 'react';

import { SidebarAccount } from '#/features/auth';
import { requireSessionUser } from '#/server/auth/session';
import { WorkspaceHeader } from '#/shared/components/workspace-header';
import { QueryProvider } from '#/shared/providers/query-provider';

import { UserShell } from './user-shell';

/** Shell of the User Workspace. A page that loads user data still checks the session itself. */
export default async function UserLayout({ children }: PropsWithChildren) {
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
        {children}
      </UserShell>
    </QueryProvider>
  );
}
