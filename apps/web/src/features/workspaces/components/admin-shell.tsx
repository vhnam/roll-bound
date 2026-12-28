'use client';

import {
  IconBuildingStore,
  IconHome,
  IconPackages,
  IconPlugConnected,
  IconScan,
} from '@tabler/icons-react';
import { useTranslations } from 'next-intl';
import type { PropsWithChildren, ReactNode } from 'react';

import {
  AppShell,
  type Crumb,
  type NavGroup,
} from '#/shared/components/layout/app-shell';

type Translate = ReturnType<typeof useTranslations<'shell'>>;

const navGroups = (translate: Translate): NavGroup[] => [
  {
    items: [
      {
        title: translate('nav.adminHome'),
        href: '/admin',
        icon: IconHome,
        exact: true,
      },
    ],
  },
  {
    label: translate('nav.gear'),
    items: [
      {
        title: translate('nav.mounts'),
        href: '/admin/mounts',
        icon: IconPlugConnected,
      },
    ],
  },
  {
    label: translate('nav.film'),
    items: [
      {
        title: translate('nav.filmStocks'),
        href: '/admin/film-stocks',
        icon: IconPackages,
      },
      {
        title: translate('nav.labs'),
        href: '/admin/labs',
        icon: IconBuildingStore,
      },
      {
        title: translate('nav.scanners'),
        href: '/admin/scanners',
        icon: IconScan,
      },
    ],
  },
];

const CATALOG_EDIT_PATH = /^\/admin\/film-stocks\/[^/]+\/edit$/;
const LAB_EDIT_PATH = /^\/admin\/labs\/[^/]+\/edit$/;
const EDIT_PATH = /^\/admin\/mounts\/[^/]+\/edit$/;

// Every trail starts at Admin, so an administrator can tell which workspace this is.
function crumbsFor(
  translate: Translate,
  pathname: string
): Crumb[] | undefined {
  const admin: Crumb = { title: translate('workspace.admin'), href: '/admin' };
  const filmStocks: Crumb = {
    title: translate('nav.filmStocks'),
    href: '/admin/film-stocks',
  };
  const labs: Crumb = { title: translate('nav.labs'), href: '/admin/labs' };
  const mounts: Crumb = {
    title: translate('nav.mounts'),
    href: '/admin/mounts',
  };
  const page = (crumb: Crumb): Crumb => ({ title: crumb.title });

  const trails: Record<string, Crumb[]> = {
    '/admin': [{ title: translate('workspace.admin') }],
    '/admin/account': [admin, { title: translate('account') }],
    '/admin/film-stocks': [admin, page(filmStocks)],
    '/admin/film-stocks/new': [
      admin,
      filmStocks,
      { title: translate('crumbs.addCatalogStock') },
    ],
    '/admin/scanners': [admin, { title: translate('nav.scanners') }],
    '/admin/labs': [admin, page(labs)],
    '/admin/labs/new': [
      admin,
      labs,
      { title: translate('crumbs.addCatalogLab') },
    ],
    '/admin/mounts': [admin, page(mounts)],
    '/admin/mounts/new': [
      admin,
      mounts,
      { title: translate('crumbs.addMount') },
    ],
  };
  if (trails[pathname]) return trails[pathname];
  if (CATALOG_EDIT_PATH.test(pathname))
    return [admin, filmStocks, { title: translate('crumbs.editCatalogStock') }];
  if (LAB_EDIT_PATH.test(pathname))
    return [admin, labs, { title: translate('crumbs.editCatalogLab') }];
  if (EDIT_PATH.test(pathname))
    return [admin, mounts, { title: translate('crumbs.edit') }];
  return undefined;
}

type AdminShellProps = PropsWithChildren<{
  defaultOpen: boolean;
  header: ReactNode;
  account: ReactNode;
}>;

/** The navigation and breadcrumbs of the Admin Workspace. New admin features add their links here. */
export function AdminShell(props: AdminShellProps) {
  const translate = useTranslations('shell');
  return (
    <AppShell
      navGroups={navGroups(translate)}
      crumbsFor={(pathname) => crumbsFor(translate, pathname)}
      headerClassName="border-l-2 border-l-primary bg-primary/10 group-data-[collapsible=icon]:px-0.5"
      {...props}
    />
  );
}
