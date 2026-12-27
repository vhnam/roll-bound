'use client';

import {
  IconAperture,
  IconBuildingStore,
  IconCamera,
  IconHome,
  IconMovie,
  IconPackages,
  IconReceipt,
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
  { items: [{ title: translate('nav.home'), href: '/', icon: IconHome }] },
  {
    label: translate('nav.gear'),
    items: [
      {
        title: translate('nav.cameras'),
        href: '/gear/cameras',
        icon: IconCamera,
        focusHeading: true,
      },
      {
        title: translate('nav.lenses'),
        href: '/gear/lenses',
        icon: IconAperture,
        focusHeading: true,
      },
    ],
  },
  {
    label: translate('nav.film'),
    items: [
      {
        title: translate('nav.rolls'),
        href: '/film/rolls',
        icon: IconMovie,
        focusHeading: true,
      },
      {
        title: translate('nav.stocks'),
        href: '/film/stocks',
        icon: IconPackages,
        focusHeading: true,
      },
      {
        title: translate('nav.labs'),
        href: '/film/labs',
        icon: IconBuildingStore,
        focusHeading: true,
      },
      {
        title: translate('nav.scanners'),
        href: '/film/scanners',
        icon: IconScan,
        focusHeading: true,
      },
      {
        title: translate('nav.receipts'),
        href: '/film/receipts',
        icon: IconReceipt,
        focusHeading: true,
      },
    ],
  },
];

// The trail for each screen; the last crumb is the screen itself. Crumbs with an href lead back.
const breadcrumbs = (translate: Translate): Record<string, Crumb[]> => ({
  '/account': [{ title: translate('account') }],
  '/gear/cameras': [
    { title: translate('nav.gear') },
    { title: translate('nav.cameras') },
  ],
  '/gear/cameras/new': [
    { title: translate('nav.gear') },
    { title: translate('nav.cameras'), href: '/gear/cameras' },
    { title: translate('crumbs.addCamera') },
  ],
  '/gear/lenses': [
    { title: translate('nav.gear') },
    { title: translate('nav.lenses') },
  ],
  '/gear/lenses/new': [
    { title: translate('nav.gear') },
    { title: translate('nav.lenses'), href: '/gear/lenses' },
    { title: translate('crumbs.addLens') },
  ],
  '/film/stocks': [
    { title: translate('nav.film') },
    { title: translate('nav.stocks') },
  ],
  '/film/stocks/new': [
    { title: translate('nav.film') },
    { title: translate('nav.stocks'), href: '/film/stocks' },
    { title: translate('crumbs.addFilmStock') },
  ],
  '/film/scanners': [
    { title: translate('nav.film') },
    { title: translate('nav.scanners') },
  ],
  '/film/scanners/new': [
    { title: translate('nav.film') },
    { title: translate('nav.scanners'), href: '/film/scanners' },
    { title: translate('crumbs.addScanner') },
  ],
  '/film/receipts': [
    { title: translate('nav.film') },
    { title: translate('nav.receipts') },
  ],
  '/film/receipts/new': [
    { title: translate('nav.film') },
    { title: translate('nav.receipts'), href: '/film/receipts' },
    { title: translate('crumbs.addReceipt') },
  ],
  '/film/labs': [
    { title: translate('nav.film') },
    { title: translate('nav.labs') },
  ],
  '/film/labs/new': [
    { title: translate('nav.film') },
    { title: translate('nav.labs'), href: '/film/labs' },
    { title: translate('crumbs.addLab') },
  ],
  '/film/rolls': [
    { title: translate('nav.film') },
    { title: translate('nav.rolls') },
  ],
  '/film/rolls/new': [
    { title: translate('nav.film') },
    { title: translate('nav.rolls'), href: '/film/rolls' },
    { title: translate('crumbs.addRolls') },
  ],
});

// One item: the shell can't know its name, so the trail says "Camera" or "Lens".
const ITEM_PATH = /^\/gear\/(cameras|lenses)\/([^/]+)(\/edit)?$/;
const FILM_ROLL_PATH = /^\/film\/rolls\/([^/]+)(\/edit)?$/;
const FILM_ITEM_PATH = /^\/film\/(stocks|labs)\/([^/]+)(\/edit)?$/;
const FILM_SECTIONS = {
  stocks: { list: 'nav.stocks', item: 'crumbs.filmStock' },
  labs: { list: 'nav.labs', item: 'crumbs.lab' },
} as const;
const SECTIONS = {
  cameras: { list: 'nav.cameras', item: 'crumbs.camera' },
  lenses: { list: 'nav.lenses', item: 'crumbs.lens' },
} as const;

function crumbsFor(
  translate: Translate,
  pathname: string
): Crumb[] | undefined {
  const known = breadcrumbs(translate)[pathname];
  if (known) return known;
  const match = ITEM_PATH.exec(pathname);
  if (match) {
    const [itemPath, section, , edit] = match;
    const { list, item } = SECTIONS[section as keyof typeof SECTIONS];
    const trail: Crumb[] = [
      { title: translate('nav.gear') },
      { title: translate(list), href: `/gear/${section}` },
    ];
    return edit
      ? [
          ...trail,
          { title: translate(item), href: itemPath.slice(0, -edit.length) },
          { title: translate('crumbs.edit') },
        ]
      : [...trail, { title: translate(item) }];
  }
  if (/^\/film\/scanners\/[^/]+\/edit$/.test(pathname))
    return [
      { title: translate('nav.film') },
      { title: translate('nav.scanners'), href: '/film/scanners' },
      { title: translate('crumbs.editScanner') },
    ];
  if (/^\/film\/receipts\/[^/]+\/edit$/.test(pathname))
    return [
      { title: translate('nav.film') },
      { title: translate('nav.receipts'), href: '/film/receipts' },
      { title: translate('crumbs.editReceipt') },
    ];
  const filmRollMatch = FILM_ROLL_PATH.exec(pathname);
  if (filmRollMatch) {
    const [rollPath, , edit] = filmRollMatch;
    const trail: Crumb[] = [
      { title: translate('nav.film') },
      { title: translate('nav.rolls'), href: '/film/rolls' },
    ];
    return edit
      ? [
          ...trail,
          {
            title: translate('crumbs.filmRoll'),
            href: rollPath.slice(0, -edit.length),
          },
          { title: translate('crumbs.edit') },
        ]
      : [...trail, { title: translate('crumbs.filmRoll') }];
  }
  const filmItemMatch = FILM_ITEM_PATH.exec(pathname);
  if (!filmItemMatch) return undefined;
  const [itemPath, section, , edit] = filmItemMatch;
  const { list, item } = FILM_SECTIONS[section as keyof typeof FILM_SECTIONS];
  const trail: Crumb[] = [
    { title: translate('nav.film') },
    { title: translate(list), href: `/film/${section}` },
  ];
  return edit
    ? [
        ...trail,
        { title: translate(item), href: itemPath.slice(0, -edit.length) },
        { title: translate('crumbs.edit') },
      ]
    : [...trail, { title: translate(item) }];
}

type UserShellProps = PropsWithChildren<{
  defaultOpen: boolean;
  header: ReactNode;
  account: ReactNode;
}>;

/** The navigation and breadcrumbs of the User Workspace. New personal features add their links here. */
export function UserShell(props: UserShellProps) {
  const translate = useTranslations('shell');
  return (
    <AppShell
      navGroups={navGroups(translate)}
      crumbsFor={(pathname) => crumbsFor(translate, pathname)}
      {...props}
    />
  );
}
