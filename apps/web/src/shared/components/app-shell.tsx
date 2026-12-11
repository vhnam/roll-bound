'use client';

import { IconAperture, IconCamera, IconHome } from '@tabler/icons-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Fragment, type PropsWithChildren, type ReactNode } from 'react';

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@roll-bound/ui/components/breadcrumb';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from '@roll-bound/ui/components/sidebar';

import { APP_NAME } from '#/shared/constants/app.constants';
import { withListQuery } from '#/shared/lib/list-query';

const navGroups = [
  { items: [{ title: 'Home', href: '/', icon: IconHome }] },
  {
    label: 'Gear',
    items: [
      { title: 'Cameras', href: '/gear/cameras', icon: IconCamera },
      { title: 'Lenses', href: '/gear/lenses', icon: IconAperture },
    ],
  },
];

type Crumb = { title: string; href?: string };

// The trail for each screen; the last crumb is the screen itself. Crumbs with an href lead back.
const breadcrumbs: Record<string, Crumb[]> = {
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

// A section link stays active on its Add and Edit screens.
const isActiveLink = (pathname: string, href: string) =>
  href === '/'
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);

type AppShellProps = PropsWithChildren<{
  defaultOpen: boolean;
  /** Sidebar footer: who is signed in. */
  account: ReactNode;
}>;

export function AppShell({ defaultOpen, account, children }: AppShellProps) {
  const pathname = usePathname();

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <Sidebar collapsible="icon">
        <SidebarHeader className="h-12 justify-center border-b border-sidebar-border py-0">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                size="lg"
                className="group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:justify-center hover:bg-transparent"
                render={<Link href="/" />}
              >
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
                    Analog film log
                  </span>
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarContent>
          {navGroups.map(({ label, items }) => (
            <SidebarGroup key={label ?? 'main'}>
              {label && <SidebarGroupLabel>{label}</SidebarGroupLabel>}
              <SidebarGroupContent>
                <SidebarMenu>
                  {items.map(({ title, href, icon: Icon }) => (
                    <SidebarMenuItem key={href}>
                      <SidebarMenuButton
                        isActive={isActiveLink(pathname, href)}
                        tooltip={title}
                        render={<Link href={href} />}
                      >
                        <Icon />
                        <span>{title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>
        <SidebarFooter className="border-t border-sidebar-border">
          {account}
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>
      <SidebarInset>
        <header className="flex h-12 items-center border-b px-4">
          <SidebarTrigger />
          <AppBreadcrumb crumbs={crumbsFor(pathname)} />
        </header>
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}

type AppBreadcrumbProps = { crumbs?: Crumb[] };

function AppBreadcrumb({ crumbs }: AppBreadcrumbProps) {
  if (!crumbs) return null;
  return (
    <Breadcrumb className="ml-3">
      <BreadcrumbList>
        {crumbs.map((crumb, index) => (
          <Fragment key={crumb.title}>
            {index > 0 && <BreadcrumbSeparator>/</BreadcrumbSeparator>}
            <BreadcrumbItem>
              {index === crumbs.length - 1 ? (
                <BreadcrumbPage>{crumb.title}</BreadcrumbPage>
              ) : crumb.href ? (
                <BreadcrumbLink
                  className="inline-flex items-center gap-1"
                  render={<Link href={withListQuery(crumb.href)} />}
                >
                  {crumb.title}
                </BreadcrumbLink>
              ) : (
                crumb.title
              )}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
