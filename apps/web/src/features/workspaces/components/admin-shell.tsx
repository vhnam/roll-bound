'use client';

import {
  IconBuildingStore,
  IconCamera,
  IconHome,
  IconPlugConnected,
} from '@tabler/icons-react';
import type { PropsWithChildren, ReactNode } from 'react';

import {
  AppShell,
  type Crumb,
  type NavGroup,
} from '#/shared/components/layout/app-shell';

const navGroups: NavGroup[] = [
  {
    items: [
      { title: 'Admin home', href: '/admin', icon: IconHome, exact: true },
      { title: 'Mounts', href: '/admin/mounts', icon: IconPlugConnected },
      { title: 'Film stocks', href: '/admin/film-stocks', icon: IconCamera },
      { title: 'Labs', href: '/admin/labs', icon: IconBuildingStore },
      { title: 'Scanners', href: '/admin/scanners', icon: IconCamera },
    ],
  },
];

// Every trail starts at Admin, so an administrator can tell which workspace this is.
const breadcrumbs: Record<string, Crumb[]> = {
  '/admin': [{ title: 'Admin' }],
  '/admin/account': [{ title: 'Admin', href: '/admin' }, { title: 'Account' }],
  '/admin/film-stocks': [
    { title: 'Admin', href: '/admin' },
    { title: 'Film stocks' },
  ],
  '/admin/film-stocks/new': [
    { title: 'Admin', href: '/admin' },
    { title: 'Film stocks', href: '/admin/film-stocks' },
    { title: 'Add catalog stock' },
  ],
  '/admin/scanners': [
    { title: 'Admin', href: '/admin' },
    { title: 'Scanners' },
  ],
  '/admin/labs': [{ title: 'Admin', href: '/admin' }, { title: 'Labs' }],
  '/admin/labs/new': [
    { title: 'Admin', href: '/admin' },
    { title: 'Labs', href: '/admin/labs' },
    { title: 'Add catalog lab' },
  ],
  '/admin/mounts': [{ title: 'Admin', href: '/admin' }, { title: 'Mounts' }],
  '/admin/mounts/new': [
    { title: 'Admin', href: '/admin' },
    { title: 'Mounts', href: '/admin/mounts' },
    { title: 'Add mount' },
  ],
};

const CATALOG_EDIT_PATH = /^\/admin\/film-stocks\/[^/]+\/edit$/;
const LAB_EDIT_PATH = /^\/admin\/labs\/[^/]+\/edit$/;
const EDIT_PATH = /^\/admin\/mounts\/[^/]+\/edit$/;

const crumbsFor = (pathname: string): Crumb[] | undefined =>
  breadcrumbs[pathname] ??
  (CATALOG_EDIT_PATH.test(pathname)
    ? [
        { title: 'Admin', href: '/admin' },
        { title: 'Film stocks', href: '/admin/film-stocks' },
        { title: 'Edit catalog stock' },
      ]
    : undefined) ??
  (LAB_EDIT_PATH.test(pathname)
    ? [
        { title: 'Admin', href: '/admin' },
        { title: 'Labs', href: '/admin/labs' },
        { title: 'Edit catalog lab' },
      ]
    : undefined) ??
  (EDIT_PATH.test(pathname)
    ? [
        { title: 'Admin', href: '/admin' },
        { title: 'Mounts', href: '/admin/mounts' },
        { title: 'Edit' },
      ]
    : undefined);

type AdminShellProps = PropsWithChildren<{
  defaultOpen: boolean;
  header: ReactNode;
  account: ReactNode;
}>;

/** The navigation and breadcrumbs of the Admin Workspace. New admin features add their links here. */
export function AdminShell(props: AdminShellProps) {
  return <AppShell navGroups={navGroups} crumbsFor={crumbsFor} {...props} />;
}
