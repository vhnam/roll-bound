'use client';

import { IconAperture, IconCamera, IconHome } from '@tabler/icons-react';
import type { PropsWithChildren, ReactNode } from 'react';

import {
  AppShell,
  type Crumb,
  type NavGroup,
} from '#/shared/components/layout/app-shell';

const navGroups: NavGroup[] = [
  { items: [{ title: 'Home', href: '/', icon: IconHome }] },
  {
    label: 'Gear',
    items: [
      {
        title: 'Cameras',
        href: '/gear/cameras',
        icon: IconCamera,
        focusHeading: true,
      },
      {
        title: 'Lenses',
        href: '/gear/lenses',
        icon: IconAperture,
        focusHeading: true,
      },
    ],
  },
];

// The trail for each screen; the last crumb is the screen itself. Crumbs with an href lead back.
const breadcrumbs: Record<string, Crumb[]> = {
  '/account': [{ title: 'Account' }],
  '/gear/cameras': [{ title: 'Gear' }, { title: 'Cameras' }],
  '/gear/cameras/new': [
    { title: 'Gear' },
    { title: 'Cameras', href: '/gear/cameras' },
    { title: 'Add camera' },
  ],
  '/gear/lenses': [{ title: 'Gear' }, { title: 'Lenses' }],
  '/gear/lenses/new': [
    { title: 'Gear' },
    { title: 'Lenses', href: '/gear/lenses' },
    { title: 'Add lens' },
  ],
};

// One item: the shell can't know its name, so the trail says "Camera" or "Lens".
const ITEM_PATH = /^\/gear\/(cameras|lenses)\/([^/]+)(\/edit)?$/;
const SECTIONS = {
  cameras: { list: 'Cameras', item: 'Camera' },
  lenses: { list: 'Lenses', item: 'Lens' },
} as const;

function crumbsFor(pathname: string): Crumb[] | undefined {
  if (breadcrumbs[pathname]) return breadcrumbs[pathname];
  const match = ITEM_PATH.exec(pathname);
  if (!match) return undefined;
  const [itemPath, section, , edit] = match;
  const { list, item } = SECTIONS[section as keyof typeof SECTIONS];
  const trail: Crumb[] = [
    { title: 'Gear' },
    { title: list, href: `/gear/${section}` },
  ];
  return edit
    ? [
        ...trail,
        { title: item, href: itemPath.slice(0, -edit.length) },
        { title: 'Edit' },
      ]
    : [...trail, { title: item }];
}

type UserShellProps = PropsWithChildren<{
  defaultOpen: boolean;
  header: ReactNode;
  account: ReactNode;
}>;

/** The navigation and breadcrumbs of the User Workspace. New personal features add their links here. */
export function UserShell(props: UserShellProps) {
  return <AppShell navGroups={navGroups} crumbsFor={crumbsFor} {...props} />;
}
