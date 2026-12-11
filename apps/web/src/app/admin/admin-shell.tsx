'use client';

import { IconHome } from '@tabler/icons-react';
import type { PropsWithChildren, ReactNode } from 'react';

import {
  AppShell,
  type Crumb,
  type NavGroup,
} from '#/shared/components/app-shell';

const navGroups: NavGroup[] = [
  { items: [{ title: 'Admin home', href: '/admin', icon: IconHome }] },
];

// Every trail starts at Admin, so an administrator can tell which workspace this is.
const breadcrumbs: Record<string, Crumb[]> = {
  '/admin': [{ title: 'Admin' }],
};

const crumbsFor = (pathname: string) => breadcrumbs[pathname];

type AdminShellProps = PropsWithChildren<{
  defaultOpen: boolean;
  header: ReactNode;
  account: ReactNode;
}>;

/** The navigation and breadcrumbs of the Admin Workspace. New admin features add their links here. */
export function AdminShell(props: AdminShellProps) {
  return <AppShell navGroups={navGroups} crumbsFor={crumbsFor} {...props} />;
}
