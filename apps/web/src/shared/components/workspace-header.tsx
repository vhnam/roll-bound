'use client';

import {
  IconCheck,
  IconFolders,
  IconSelector,
  IconShield,
} from '@tabler/icons-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

import type { Role } from '@roll-bound/contracts';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@roll-bound/ui/components/dropdown-menu';
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@roll-bound/ui/components/sidebar';
import { Spinner } from '@roll-bound/ui/components/spinner';

import { APP_NAME } from '#/shared/constants/app.constants';

type Workspace = 'user' | 'admin';

const WORKSPACES = [
  { id: 'user', name: 'My workspace', href: '/', icon: IconFolders },
  { id: 'admin', name: 'Admin', href: '/admin', icon: IconShield },
] as const;

const BUTTON_CLASS =
  'group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:justify-center';

function Brand({ subtitle }: { subtitle: string }) {
  return (
    <>
      <Image
        src="/logo.png"
        alt={`${APP_NAME} logo`}
        width={32}
        height={32}
        className="shrink-0 rounded-md shadow-sm"
      />
      <span className="grid flex-1 text-left group-data-[collapsible=icon]:hidden">
        <span className="truncate font-heading text-sm font-bold tracking-wider uppercase">
          {APP_NAME}
        </span>
        <span className="truncate text-xs font-semibold text-muted-foreground">
          {subtitle}
        </span>
      </span>
    </>
  );
}

type WorkspaceHeaderProps = { role: Role; workspace: Workspace };

/**
 * The sidebar header. A `user` gets the tagline as a link to Home, with no menu and
 * nothing about the Admin Workspace. An administrator gets the workspace switcher.
 */
export function WorkspaceHeader({ role, workspace }: WorkspaceHeaderProps) {
  if (role !== 'admin') {
    return (
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            size="lg"
            className={`${BUTTON_CLASS} hover:bg-transparent`}
            render={<Link href="/" />}
          >
            <Brand subtitle="Analog Film Tracker" />
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    );
  }
  return <WorkspaceSwitcher workspace={workspace} />;
}

function WorkspaceSwitcher({ workspace }: { workspace: Workspace }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const current = WORKSPACES.find(({ id }) => id === workspace)!;

  // Plain navigation, with no prefetch of the other workspace.
  const open = (href: string) => {
    if (href !== current.href) startTransition(() => router.push(href));
  };

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                tooltip={current.name}
                className={`${BUTTON_CLASS} data-popup-open:bg-sidebar-accent`}
              />
            }
          >
            <Brand subtitle={current.name} />
            {pending ? (
              <Spinner className="ml-auto group-data-[collapsible=icon]:hidden" />
            ) : (
              <IconSelector className="ml-auto group-data-[collapsible=icon]:hidden" />
            )}
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="start" className="min-w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
            </DropdownMenuGroup>
            {WORKSPACES.map(({ id, name, href, icon: Icon }) => (
              <DropdownMenuItem key={id} onClick={() => open(href)}>
                <Icon />
                {name}
                {id === workspace && <IconCheck className="ml-auto" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
