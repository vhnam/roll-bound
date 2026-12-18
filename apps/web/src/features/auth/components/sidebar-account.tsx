'use client';

import { IconLogout, IconSelector, IconUser } from '@tabler/icons-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import type { SessionUser } from '@roll-bound/contracts';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@roll-bound/ui/components/dropdown-menu';
import { FieldError } from '@roll-bound/ui/components/field';
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@roll-bound/ui/components/sidebar';

import { useRestoredNotice } from '#/features/auth/hooks/use-restored-notice';
import { useSessionSync } from '#/features/auth/hooks/use-session-sync';

import { UserAvatar } from '#/shared/components/user-avatar';
import { useSignOut } from '#/shared/hooks/use-sign-out';

function UserSummary({ user }: { user: SessionUser }) {
  return (
    <>
      <UserAvatar user={user} />
      <span className="grid flex-1 text-left text-xs">
        <span className="truncate font-medium text-foreground">
          {user.name}
        </span>
        <span className="truncate text-muted-foreground">{user.email}</span>
      </span>
    </>
  );
}

export function SidebarAccount({ user }: { user: SessionUser }) {
  const translate = useTranslations();
  useSessionSync(user.id);
  useRestoredNotice();
  const { pending, error, signOut } = useSignOut();
  // Each workspace has its own address, so opening Account keeps the workspace.
  const accountPath = usePathname().startsWith('/admin')
    ? '/admin/account'
    : '/account';

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                className="data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground"
              />
            }
          >
            <UserSummary user={user} />
            <IconSelector className="ml-auto" />
          </DropdownMenuTrigger>
          {/* Beside the sidebar, bottom edges aligned: same place folded or not, nav stays visible.
              min-w-56: as wide as the folded sidebar's avatar trigger otherwise. */}
          <DropdownMenuContent side="right" align="end" className="min-w-56">
            {/* Base UI requires a label inside a group. */}
            <DropdownMenuGroup>
              <DropdownMenuLabel className="flex items-center gap-2">
                <UserSummary user={user} />
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<Link href={accountPath} />}>
              <IconUser />
              {translate('shell.account')}
            </DropdownMenuItem>
            {/* Stays open so "Signing out…" and a failure stay visible. */}
            <DropdownMenuItem
              closeOnClick={false}
              disabled={pending}
              onClick={signOut}
            >
              <IconLogout />
              {pending
                ? translate('common.signingOut')
                : translate('common.signOut')}
            </DropdownMenuItem>
            <FieldError
              className="px-2 pb-2"
              errors={error ? [{ message: error }] : []}
            />
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
