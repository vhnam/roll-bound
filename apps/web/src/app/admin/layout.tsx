import { cookies } from 'next/headers';
import type { PropsWithChildren } from 'react';

import { SidebarAccount } from '#/features/auth';
import { requireAdmin } from '#/server/auth/session';
import { WorkspaceHeader } from '#/shared/components/workspace-header';
import { QueryProvider } from '#/shared/providers/query-provider';

import { AdminShell } from './admin-shell';

/** Shell of the Admin Workspace: "not found" unless the account is an administrator. */
export default async function AdminLayout({ children }: PropsWithChildren) {
  const user = await requireAdmin();
  const sidebarOpen = (await cookies()).get('sidebar_state')?.value !== 'false';

  return (
    <QueryProvider>
      <AdminShell
        defaultOpen={sidebarOpen}
        header={<WorkspaceHeader role={user.role} workspace="admin" />}
        account={<SidebarAccount user={user} />}
      >
        {children}
      </AdminShell>
    </QueryProvider>
  );
}
