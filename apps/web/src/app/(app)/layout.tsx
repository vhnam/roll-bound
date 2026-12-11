import { cookies } from 'next/headers';
import type { PropsWithChildren } from 'react';

import { SidebarAccount } from '#/features/auth';
import { requireSessionUser } from '#/server/auth/session';
import { AppShell } from '#/shared/components/app-shell';
import { QueryProvider } from '#/shared/providers/query-provider';

/** Shell of every signed-in route. A page that loads user data still checks the session itself. */
export default async function AppLayout({ children }: PropsWithChildren) {
  const user = await requireSessionUser();
  // The sidebar's own cookie: render it open or closed as it was left, without a flash.
  const sidebarOpen = (await cookies()).get('sidebar_state')?.value !== 'false';

  return (
    <QueryProvider>
      <AppShell
        defaultOpen={sidebarOpen}
        account={<SidebarAccount user={user} />}
      >
        {children}
      </AppShell>
    </QueryProvider>
  );
}
