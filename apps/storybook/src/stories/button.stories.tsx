import { fn } from 'storybook/test';

import { Button } from '@roll-bound/ui/components/button';

import preview from '../../.storybook/preview';

const variants = [
  'default',
  'outline',
  'secondary',
  'ghost',
  'destructive',
  'success',
  'warning',
  'info',
  'link',
] as const;
const textSizes = ['xs', 'sm', 'default', 'lg'] as const;

const meta = preview.meta({
  title: 'UI/Button',
  component: Button,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  argTypes: {
    variant: { control: 'select', options: variants },
    size: {
      control: 'select',
      options: [...textSizes, 'icon', 'icon-xs', 'icon-sm', 'icon-lg'],
    },
  },
  args: { children: 'Button', onClick: fn() },
});

export const Default = meta.story();

export const Variants = meta.story({
  render: (args) => (
    <div className="flex flex-wrap items-center gap-2">
      {variants.map((variant) => (
        <Button key={variant} {...args} variant={variant}>
          {variant}
        </Button>
      ))}
    </div>
  ),
});

export const Sizes = meta.story({
  render: (args) => (
    <div className="flex flex-wrap items-center gap-2">
      {textSizes.map((size) => (
        <Button key={size} {...args} size={size}>
          {size}
        </Button>
      ))}
    </div>
  ),
});

export const Disabled = meta.story({
  args: { disabled: true },
});
