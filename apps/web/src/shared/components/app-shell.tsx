'use client';

import { IconHome } from '@tabler/icons-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { PropsWithChildren, ReactNode } from 'react';

import { APP_NAME } from '@/shared/constants/app.constants';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from '@roll-bound/ui/components/sidebar';

const navItems = [{ title: 'Home', href: '/', icon: IconHome }];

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
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                {navItems.map(({ title, href, icon: Icon }) => (
                  <SidebarMenuItem key={href}>
                    <SidebarMenuButton
                      isActive={pathname === href}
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
        </SidebarContent>
        <SidebarFooter className="border-t border-sidebar-border">
          {account}
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>
      <SidebarInset>
        <header className="flex h-12 items-center border-b px-4">
          <SidebarTrigger />
        </header>
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
