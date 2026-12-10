import {
  Field,
  FieldDescription,
  FieldLabel,
} from '@roll-bound/ui/components/field';
import { Switch } from '@roll-bound/ui/components/switch';

import preview from '../../.storybook/preview';

const meta = preview.meta({
  title: 'UI/Switch',
  component: Switch,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'select', options: ['default', 'sm'] },
  },
  args: { 'aria-label': 'Favorite' },
});

export const Default = meta.story({});

export const Checked = meta.story({ args: { defaultChecked: true } });

export const Small = meta.story({ args: { size: 'sm' } });

export const Disabled = meta.story({ args: { disabled: true } });

/** As on Add lens: the label and its description on the left, the switch on the right. */
export const WithLabel = meta.story({
  render: () => (
    <Field
      orientation="horizontal"
      className="w-96 items-center justify-between"
    >
      <div className="flex flex-col gap-1">
        <FieldLabel htmlFor="previouslyOwned">I no longer own this</FieldLabel>
        <FieldDescription>
          Turn on to save it under Previously owned.
        </FieldDescription>
      </div>
      <Switch id="previouslyOwned" />
    </Field>
  ),
});
