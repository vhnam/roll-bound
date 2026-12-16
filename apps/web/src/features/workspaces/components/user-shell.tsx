'use client';

import {
  IconAperture,
  IconBuildingStore,
  IconCamera,
  IconHome,
} from '@tabler/icons-react';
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
  {
    label: 'Film',
    items: [
      {
        title: 'Rolls',
        href: '/film/rolls',
        icon: IconCamera,
        focusHeading: true,
      },
      {
        title: 'Stocks',
        href: '/film/stocks',
        icon: IconCamera,
        focusHeading: true,
      },
      {
        title: 'Labs',
        href: '/film/labs',
        icon: IconBuildingStore,
        focusHeading: true,
      },
      {
        title: 'Scanners',
        href: '/film/scanners',
        icon: IconCamera,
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
  '/film/stocks': [{ title: 'Film' }, { title: 'Stocks' }],
  '/film/stocks/new': [
    { title: 'Film' },
    { title: 'Stocks', href: '/film/stocks' },
    { title: 'Add film stock' },
  ],
  '/film/scanners': [{ title: 'Film' }, { title: 'Scanners' }],
  '/film/scanners/new': [
    { title: 'Film' },
    { title: 'Scanners', href: '/film/scanners' },
    { title: 'Add scanner' },
  ],
  '/film/labs': [{ title: 'Film' }, { title: 'Labs' }],
  '/film/labs/new': [
    { title: 'Film' },
    { title: 'Labs', href: '/film/labs' },
    { title: 'Add lab' },
  ],
  '/film/rolls': [{ title: 'Film' }, { title: 'Rolls' }],
  '/film/rolls/new': [
    { title: 'Film' },
    { title: 'Rolls', href: '/film/rolls' },
    { title: 'Add rolls' },
  ],
};

// One item: the shell can't know its name, so the trail says "Camera" or "Lens".
const ITEM_PATH = /^\/gear\/(cameras|lenses)\/([^/]+)(\/edit)?$/;
const FILM_ROLL_PATH = /^\/film\/rolls\/([^/]+)(\/edit)?$/;
const FILM_ITEM_PATH = /^\/film\/(stocks|labs)\/([^/]+)(\/edit)?$/;
const FILM_SECTIONS = {
  stocks: { list: 'Stocks', item: 'Film stock' },
  labs: { list: 'Labs', item: 'Lab' },
} as const;
const SECTIONS = {
  cameras: { list: 'Cameras', item: 'Camera' },
  lenses: { list: 'Lenses', item: 'Lens' },
} as const;

function crumbsFor(pathname: string): Crumb[] | undefined {
  if (breadcrumbs[pathname]) return breadcrumbs[pathname];
  const match = ITEM_PATH.exec(pathname);
  if (match) {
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
  if (/^\/film\/scanners\/[^/]+\/edit$/.test(pathname))
    return [
      { title: 'Film' },
      { title: 'Scanners', href: '/film/scanners' },
      { title: 'Edit scanner' },
    ];
  const filmRollMatch = FILM_ROLL_PATH.exec(pathname);
  if (filmRollMatch) {
    const [rollPath, , edit] = filmRollMatch;
    const trail: Crumb[] = [
      { title: 'Film' },
      { title: 'Rolls', href: '/film/rolls' },
    ];
    return edit
      ? [
          ...trail,
          { title: 'Film roll', href: rollPath.slice(0, -edit.length) },
          { title: 'Edit' },
        ]
      : [...trail, { title: 'Film roll' }];
  }
  const filmItemMatch = FILM_ITEM_PATH.exec(pathname);
  if (!filmItemMatch) return undefined;
  const [itemPath, section, , edit] = filmItemMatch;
  const { list, item } = FILM_SECTIONS[section as keyof typeof FILM_SECTIONS];
  const trail: Crumb[] = [
    { title: 'Film' },
    { title: list, href: `/film/${section}` },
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
