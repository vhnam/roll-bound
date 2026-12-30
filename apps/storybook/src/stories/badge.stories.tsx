import { Badge } from '@roll-bound/ui/components/badge';

import preview from '../../.storybook/preview';

const variants = [
  'default',
  'secondary',
  'destructive',
  'success',
  'warning',
  'info',
  'outline',
  'ghost',
  'link',
] as const;

const meta = preview.meta({
  title: 'UI/Badge',
  component: Badge,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  argTypes: { variant: { control: 'select', options: variants } },
  args: { children: 'ISO 400' },
});

export const Default = meta.story();

export const Variants = meta.story({
  render: (args) => (
    <div className="flex flex-wrap items-center gap-2">
      {variants.map((variant) => (
        <Badge key={variant} {...args} variant={variant}>
          {variant}
        </Badge>
      ))}
    </div>
  ),
});
