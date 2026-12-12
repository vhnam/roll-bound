import { useState } from 'react';
import { expect, screen, userEvent } from 'storybook/test';

import { Field, FieldLabel } from '@roll-bound/ui/components/field';
import {
  SearchSelect,
  type SearchSelectOption,
} from '@roll-bound/ui/composed/search-select';

import preview from '../../.storybook/preview';

const meta = preview.meta({
  title: 'Composed/SearchSelect',
  component: SearchSelect,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
});

const MOUNTS = [
  ['canonFd', 'Canon FD', 'Canon bayonet, 1964 to 1987.'],
  ['leicaM', 'M', 'Leica rangefinder bayonet, 1954 to today.'],
  ['ltm', 'LTM', 'Leica thread mount, 39 mm.'],
  ['nikonF', 'Nikon F', 'Nikon SLR bayonet, 1959 to today.'],
  ['unknown', 'Unknown mount', 'Not listed'],
] as const;

const OPTIONS: SearchSelectOption[] = MOUNTS.map(([value, label, detail]) => ({
  value,
  label,
  content: (
    <>
      <span className="font-mono">{label}</span>
      <span className="ml-auto truncate pl-4 text-muted-foreground">
        {detail}
      </span>
    </>
  ),
}));

const byText = (options: readonly SearchSelectOption[], query: string) =>
  options.filter((option) =>
    option.label.toLowerCase().includes(query.toLowerCase())
  );

type DemoProps = { disabled?: boolean; invalid?: boolean };

function MountDemo({ disabled, invalid }: DemoProps) {
  const [value, setValue] = useState<string | null>(null);
  return (
    <Field className="w-80">
      <FieldLabel htmlFor="mount">Mount</FieldLabel>
      <SearchSelect
        id="mount"
        options={OPTIONS}
        value={value}
        onValueChange={setValue}
        filter={byText}
        placeholder="Search mounts, e.g. M, LTM, Nikon F…"
        disabled={disabled}
        invalid={invalid}
      />
    </Field>
  );
}

export const Default = meta.story({
  render: () => <MountDemo />,
  play: async ({ canvas }) => {
    await userEvent.type(
      canvas.getByRole('combobox', { name: 'Mount' }),
      'nik'
    );
    await expect(screen.getAllByRole('option')).toHaveLength(1);
    await userEvent.click(
      await screen.findByRole('option', { name: /Nikon F/ })
    );
    await expect(canvas.getByRole('combobox', { name: 'Mount' })).toHaveValue(
      'Nikon F'
    );
  },
});

export const NoMatches = meta.story({
  render: () => <MountDemo />,
  play: async ({ canvas }) => {
    await userEvent.type(
      canvas.getByRole('combobox', { name: 'Mount' }),
      'zzz'
    );
    await expect(await screen.findByText('No matches')).toBeVisible();
  },
});

export const Disabled = meta.story({
  render: () => <MountDemo disabled />,
});

export const Invalid = meta.story({
  render: () => <MountDemo invalid />,
});
