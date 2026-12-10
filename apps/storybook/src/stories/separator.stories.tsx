import { Separator } from '@roll-bound/ui/components/separator';

import preview from '../../.storybook/preview';

const meta = preview.meta({
  title: 'UI/Separator',
  component: Separator,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
});

export const Horizontal = meta.story({
  render: () => (
    <div className="w-64 text-xs">
      <p>Account</p>
      <Separator className="my-3" />
      <p>Billing</p>
    </div>
  ),
});

export const Vertical = meta.story({
  render: () => (
    <div className="flex h-5 items-center gap-3 text-xs">
      <span>Docs</span>
      <Separator orientation="vertical" />
      <span>Blog</span>
      <Separator orientation="vertical" />
      <span>Support</span>
    </div>
  ),
});
