import { useState } from 'react';
import { expect, screen, userEvent, waitFor } from 'storybook/test';

import { Field, FieldLabel } from '@roll-bound/ui/components/field';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@roll-bound/ui/components/select';

import preview from '../../.storybook/preview';

const meta = preview.meta({
  title: 'UI/Select',
  component: Select,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
});

// `items` gives the trigger the label of the chosen value.
const CONDITIONS = {
  mint: 'Mint',
  excellent: 'Excellent',
  good: 'Good',
  fair: 'Fair',
  poor: 'Poor',
};

function ConditionDemo() {
  const [value, setValue] = useState<string | null>(null);
  return (
    <Field className="w-72">
      <FieldLabel htmlFor="condition">Condition</FieldLabel>
      <Select items={CONDITIONS} value={value} onValueChange={setValue}>
        <SelectTrigger id="condition" className="w-full">
          <SelectValue placeholder="Not recorded" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={null}>Not recorded</SelectItem>
          {Object.entries(CONDITIONS).map(([key, label]) => (
            <SelectItem key={key} value={key}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

export const Default = meta.story({ render: () => <ConditionDemo /> });

const MOUNTS = {
  leicaM: 'Leica M',
  leicaLtm: 'Leica Thread Mount',
  nikonF: 'Nikon F',
  canonFd: 'Canon FD',
  other: 'Other',
};

export const Groups = meta.story({
  render: () => (
    <Select items={MOUNTS} defaultValue="nikonF">
      <SelectTrigger className="w-60" aria-label="Mount">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectLabel>Rangefinder</SelectLabel>
          <SelectItem value="leicaM">Leica M</SelectItem>
          <SelectItem value="leicaLtm">Leica Thread Mount</SelectItem>
        </SelectGroup>
        <SelectSeparator />
        <SelectGroup>
          <SelectLabel>SLR</SelectLabel>
          <SelectItem value="nikonF">Nikon F</SelectItem>
          <SelectItem value="canonFd">Canon FD</SelectItem>
        </SelectGroup>
        <SelectSeparator />
        <SelectItem value="other">Other</SelectItem>
      </SelectContent>
    </Select>
  ),
});

export const Disabled = meta.story({
  render: () => (
    <Select disabled>
      <SelectTrigger className="w-60" aria-label="Mount">
        <SelectValue placeholder="Loading mounts…" />
      </SelectTrigger>
      <SelectContent />
    </Select>
  ),
});

export const Invalid = meta.story({
  render: () => (
    <Select>
      <SelectTrigger className="w-60" aria-label="Mount" aria-invalid>
        <SelectValue placeholder="Choose a mount" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="leicaM">Leica M</SelectItem>
      </SelectContent>
    </Select>
  ),
});

const SMALLEST_APERTURES = [8, 11, 16, 22, 32, 45, 64, 90, 128, 180, 256, 360];

/** More items than fit: fades at the edges show there's more to scroll. */
export const LongList = meta.story({
  render: () => (
    <Select defaultValue="16">
      <SelectTrigger className="w-40 font-mono" aria-label="Smallest aperture">
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-h-48" alignItemWithTrigger={false}>
        {SMALLEST_APERTURES.map((value) => (
          <SelectItem key={value} value={String(value)} className="font-mono">
            f/{value}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('combobox'));
    const listbox = await screen.findByRole('listbox');
    const fade = (direction: 'up' | 'down') =>
      document.querySelector(`[data-slot=select-scroll-${direction}-button]`);

    await waitFor(() => expect(fade('down')).not.toBeNull());

    // At the end of the list, only the top fade is left.
    listbox.scrollTop = listbox.scrollHeight;
    listbox.dispatchEvent(new Event('scroll'));

    await waitFor(async () => {
      await expect(fade('up')).not.toBeNull();
      await expect(fade('down')).toBeNull();
    });
  },
});
