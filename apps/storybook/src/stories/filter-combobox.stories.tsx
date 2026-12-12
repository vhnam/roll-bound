import { useState } from 'react';
import { expect, screen, userEvent } from 'storybook/test';

import { FilterCombobox } from '@roll-bound/ui/composed/filter-combobox';

import preview from '../../.storybook/preview';

const meta = preview.meta({
  title: 'Composed/FilterCombobox',
  component: FilterCombobox,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
});

const OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'canonFd', label: 'Canon FD' },
  { value: 'leicaM', label: 'Leica M' },
  { value: 'nikonF', label: 'Nikon F' },
];

function FilterDemo() {
  const [value, setValue] = useState('all');
  const label = OPTIONS.find((option) => option.value === value)?.label;
  return (
    <FilterCombobox
      triggerLabel={`Mount: ${label}`}
      title="Filter by mount"
      searchLabel="Filter mounts"
      options={OPTIONS}
      value={value}
      onValueChange={setValue}
    />
  );
}

export const Default = meta.story({
  render: () => <FilterDemo />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('combobox', { name: /Mount: All/ }));
    await userEvent.type(
      await screen.findByRole('combobox', { name: 'Filter mounts' }),
      'nik'
    );
    await userEvent.click(
      await screen.findByRole('option', { name: 'Nikon F' })
    );
    await expect(
      canvas.getByRole('combobox', { name: 'Mount: Nikon F' })
    ).toBeVisible();
  },
});
