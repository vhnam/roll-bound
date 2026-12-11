'use client';

import { IconLogout, IconSelector } from '@tabler/icons-react';

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@roll-bound/ui/components/avatar';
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

import { useSessionSync } from '#/features/auth/hooks/use-session-sync';
import { useSignOut } from '#/features/auth/hooks/use-sign-out';
import type { SessionUser } from '#/shared/lib/auth-client';

/** Up to two initials: "Ada Lovelace" → "AL", "ada" → "A". */
function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join('');
}

function UserSummary({ user }: { user: SessionUser }) {
  return (
    <>
      <Avatar>
        {/* Google's image host answers 429 instead of the picture when a Referer is sent. */}
        {user.image && (
          <AvatarImage src={user.image} alt="" referrerPolicy="no-referrer" />
        )}
        <AvatarFallback>{initials(user.name)}</AvatarFallback>
      </Avatar>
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
  useSessionSync(user.id);
  const { pending, error, signOut } = useSignOut();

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
            {/* Stays open so "Signing out…" and a failure stay visible. */}
            <DropdownMenuItem
              closeOnClick={false}
              disabled={pending}
              onClick={signOut}
            >
              <IconLogout />
              {pending ? 'Signing out…' : 'Sign out'}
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
