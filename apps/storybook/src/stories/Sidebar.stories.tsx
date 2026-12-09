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
  SidebarTrigger,
} from '@roll-bound/ui/components/sidebar';
import { TooltipProvider } from '@roll-bound/ui/components/tooltip';
import {
  IconHome,
  IconInbox,
  IconSearch,
  IconSettings,
  IconUser,
} from '@tabler/icons-react';

import preview from '../../.storybook/preview';

const items = [
  { title: 'Home', icon: IconHome },
  { title: 'Inbox', icon: IconInbox },
  { title: 'Search', icon: IconSearch },
  { title: 'Settings', icon: IconSettings },
];

const meta = preview.meta({
  title: 'UI/Sidebar',
  component: Sidebar,
  parameters: { layout: 'fullscreen' },
  tags: ['autodocs'],
  argTypes: {
    side: { control: 'select', options: ['left', 'right'] },
    variant: { control: 'select', options: ['sidebar', 'floating', 'inset'] },
    collapsible: {
      control: 'select',
      options: ['offcanvas', 'icon', 'none'],
    },
  },
  render: (args) => (
    <TooltipProvider>
      <SidebarProvider>
        <Sidebar {...args}>
          <SidebarHeader className="px-4 py-3 font-heading text-sm">
            roll-bound
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Application</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {items.map(({ title, icon: Icon }, index) => (
                    <SidebarMenuItem key={title}>
                      <SidebarMenuButton isActive={index === 0} tooltip={title}>
                        <Icon />
                        <span>{title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip="Account">
                  <IconUser />
                  <span>Account</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
        </Sidebar>
        <SidebarInset>
          <header className="flex h-12 items-center gap-2 border-b px-4">
            <SidebarTrigger />
            <span className="text-xs text-muted-foreground">Dashboard</span>
          </header>
          <div className="p-4 text-xs">Page content</div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  ),
});

export const Default = meta.story();

export const CollapsibleIcon = meta.story({ args: { collapsible: 'icon' } });

export const Floating = meta.story({ args: { variant: 'floating' } });

export const Inset = meta.story({ args: { variant: 'inset' } });
