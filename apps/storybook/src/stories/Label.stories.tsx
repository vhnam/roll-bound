import { Input } from '@roll-bound/ui/components/input';
import { Label } from '@roll-bound/ui/components/label';

import preview from '../../.storybook/preview';

const meta = preview.meta({
  title: 'UI/Label',
  component: Label,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  args: { children: 'Email' },
});

export const Default = meta.story();

export const WithInput = meta.story({
  render: (args) => (
    <div className="grid w-64 gap-2">
      <Label {...args} htmlFor="label-email" />
      <Input id="label-email" type="email" placeholder="you@example.com" />
    </div>
  ),
});
