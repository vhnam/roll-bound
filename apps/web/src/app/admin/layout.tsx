import { cookies } from 'next/headers';
import { type PropsWithChildren, Suspense } from 'react';

import { SidebarAccount } from '#/features/auth';
import { AdminAccessGuard, AdminShell } from '#/features/workspaces/admin';

import { requireAdmin } from '#/server/auth/session';

import { WorkspaceHeader } from '#/shared/components/layout/workspace-header';
import { WorkspaceShellPlaceholder } from '#/shared/components/layout/workspace-placeholder';
import { AccountProvider } from '#/shared/providers/account-provider';
import { QueryProvider } from '#/shared/providers/query-provider';

async function Frame({ children }: PropsWithChildren) {
  const user = await requireAdmin();
  // The sidebar's own cookie: render it open or closed as it was left, without a flash.
  const sidebarOpen = (await cookies()).get('sidebar_state')?.value !== 'false';

  return (
    <QueryProvider>
      <AdminShell
        defaultOpen={sidebarOpen}
        header={<WorkspaceHeader role={user.role} workspace="admin" />}
        account={<SidebarAccount user={user} />}
      >
        <AdminAccessGuard />
        <AccountProvider accountId={user.id}>{children}</AccountProvider>
      </AdminShell>
    </QueryProvider>
  );
}

/**
 * Shell of the Admin Workspace: "not found" unless the account is an administrator.
 * The session check sits under Suspense, so the shell placeholder shows at once
 * when the workspace loads, instead of the old screen waiting for the check.
 */
export default function AdminLayout({ children }: PropsWithChildren) {
  return (
    <Suspense fallback={<WorkspaceShellPlaceholder />}>
      <Frame>{children}</Frame>
    </Suspense>
  );
}
