'use client';

import {
  IconCheck,
  IconFolders,
  IconLoader,
  IconSelector,
  IconShield,
} from '@tabler/icons-react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type MouseEvent, useTransition } from 'react';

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

import { APP_NAME } from '#/shared/constants/app.constants';

type Workspace = 'user' | 'admin';

const WORKSPACES = [
  { id: 'user', href: '/', icon: IconFolders },
  { id: 'admin', href: '/admin', icon: IconShield },
] as const;

const BUTTON_CLASS =
  'group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:justify-center';

type BrandProps = { subtitle: string; pending?: boolean };

function Brand({ subtitle, pending = false }: BrandProps) {
  const translate = useTranslations('shell.workspace');
  return (
    <>
      <span className="relative shrink-0">
        <Image
          src="/logo.png"
          alt={translate('logoAlt', { name: APP_NAME })}
          width={32}
          height={32}
          className="rounded-md shadow-sm"
        />
        {/* Folded, the chevron is hidden, so the logo shows that a switch is under way. */}
        {pending && (
          <span
            aria-hidden
            className="absolute inset-0 hidden items-center justify-center rounded-md bg-background/70 group-data-[collapsible=icon]:flex"
          >
            <IconLoader className="size-4 animate-spin" />
          </span>
        )}
      </span>
      <span className="grid flex-1 text-left group-data-[collapsible=icon]:hidden">
        <span className="truncate font-heading text-sm font-bold tracking-wider uppercase">
          {APP_NAME}
        </span>
        {/* foreground/70: the muted token is too faint on the Admin header's tint. */}
        <span className="truncate text-xs font-semibold text-foreground/70">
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
  const translate = useTranslations('shell.workspace');
  if (role !== 'admin') {
    return (
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            size="lg"
            className={`${BUTTON_CLASS} hover:bg-transparent`}
            render={<Link href="/" />}
          >
            <Brand subtitle={translate('tagline')} />
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    );
  }
  return <WorkspaceSwitcher workspace={workspace} />;
}

function WorkspaceSwitcher({ workspace }: { workspace: Workspace }) {
  const translate = useTranslations('shell.workspace');
  const names = { user: translate('mine'), admin: translate('admin') };
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const current = WORKSPACES.find(({ id }) => id === workspace)!;

  // Plain navigation, with no prefetch of the other workspace. A modified click
  // (new tab, new window) keeps the link's own behavior.
  const open = (event: MouseEvent, href: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button)
      return;
    event.preventDefault();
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
                tooltip={names[current.id]}
                aria-busy={pending}
                className={`${BUTTON_CLASS} data-popup-open:bg-sidebar-accent`}
              />
            }
          >
            <Brand subtitle={names[current.id]} pending={pending} />
            {pending ? (
              <IconLoader
                aria-hidden
                className="ml-auto animate-spin group-data-[collapsible=icon]:hidden"
              />
            ) : (
              <IconSelector className="ml-auto group-data-[collapsible=icon]:hidden" />
            )}
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="start" className="min-w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel>{translate('list')}</DropdownMenuLabel>
            </DropdownMenuGroup>
            {WORKSPACES.map(({ id, href, icon: Icon }) => (
              <DropdownMenuItem
                key={id}
                disabled={pending}
                render={
                  <Link
                    href={href}
                    prefetch={false}
                    onClick={(event) => open(event, href)}
                  />
                }
              >
                <Icon />
                {names[id]}
                {id === workspace && <IconCheck className="ml-auto" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
