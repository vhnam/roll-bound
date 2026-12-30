'use client';

import { cn } from 'cn';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  type ComponentType,
  Fragment,
  type PropsWithChildren,
  type ReactNode,
} from 'react';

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

import { withListQuery } from '#/shared/lib/list/list-query';
import {
  forgetReturn,
  requestListHeadingFocus,
  takeListHeadingFocus,
} from '#/shared/lib/list/list-return';

export type NavGroup = {
  label?: string;
  items: {
    title: string;
    href: string;
    icon: ComponentType;
    /** Active only on its own path, not on the paths below it. */
    exact?: boolean;
    /** The target list moves focus to its heading. */
    focusHeading?: boolean;
  }[];
};

export type Crumb = { title: string; href?: string };

// A section link stays active on its Add and Edit screens.
const isActiveLink = (pathname: string, href: string, exact = false) =>
  exact || href === '/'
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);

type AppShellProps = PropsWithChildren<{
  defaultOpen: boolean;
  navGroups: NavGroup[];
  /** The trail for a path; undefined shows none. */
  crumbsFor: (pathname: string) => Crumb[] | undefined;
  /** Sidebar header: the workspace's name and, for an administrator, the switcher. */
  header: ReactNode;
  /** Marks the header of a workspace that must not be mistaken for your own. */
  headerClassName?: string;
  /** Sidebar footer: who is signed in. */
  account: ReactNode;
}>;

export function AppShell({
  defaultOpen,
  navGroups,
  crumbsFor,
  header,
  headerClassName,
  account,
  children,
}: AppShellProps) {
  const pathname = usePathname();

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <Sidebar collapsible="icon">
        <SidebarHeader
          className={cn(
            'h-12 justify-center border-b border-sidebar-border py-0',
            headerClassName
          )}
        >
          {header}
        </SidebarHeader>
        <SidebarContent>
          {navGroups.map(({ label, items }) => (
            <SidebarGroup key={label ?? 'main'}>
              {label && <SidebarGroupLabel>{label}</SidebarGroupLabel>}
              <SidebarGroupContent>
                <SidebarMenu>
                  {items.map(
                    ({ title, href, icon: Icon, exact, focusHeading }) => (
                      <SidebarMenuItem key={href}>
                        <SidebarMenuButton
                          isActive={isActiveLink(pathname, href, exact)}
                          tooltip={title}
                          // A fresh list, not the way back to an earlier one.
                          render={
                            <Link
                              href={href}
                              onClick={() => {
                                forgetReturn();
                                if (focusHeading) {
                                  requestListHeadingFocus(href);
                                  if (window.location.pathname === href) {
                                    takeListHeadingFocus(href);
                                    document
                                      .querySelector<HTMLElement>('main h1')
                                      ?.focus();
                                  }
                                }
                              }}
                            />
                          }
                        >
                          <Icon />
                          <span>{title}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    )
                  )}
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
        <header className="sticky top-0 z-20 flex h-12 items-center border-b bg-background px-4">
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
          // Vietnamese names a list and one of its items alike, so the title alone repeats.
          <Fragment key={crumb.href ?? crumb.title}>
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
