import { expect, screen, userEvent } from 'storybook/test';

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@roll-bound/ui/components/combobox';

import preview from '../../.storybook/preview';

const meta = preview.meta({
  title: 'UI/Combobox',
  component: ComboboxInput,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
});

const MOUNTS = ['Canon FD', 'Leica M', 'Leica R', 'M42', 'Nikon F', 'Pentax K'];

function MountCombobox({ disabled }: { disabled?: boolean }) {
  return (
    <Combobox items={MOUNTS} disabled={disabled}>
      <ComboboxInput
        aria-label="Mount"
        placeholder="Search mounts…"
        className="w-60"
      />
      <ComboboxContent>
        <ComboboxEmpty>No matches</ComboboxEmpty>
        <ComboboxList>
          {(mount: string) => (
            <ComboboxItem key={mount} value={mount}>
              {mount}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}

export const Default = meta.story({
  render: () => <MountCombobox />,
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole('combobox'), 'leica');
    await expect(
      await screen.findByRole('option', { name: 'Leica M' })
    ).toBeVisible();
    await expect(screen.getAllByRole('option')).toHaveLength(2);
  },
});

export const NoMatches = meta.story({
  render: () => <MountCombobox />,
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole('combobox'), 'zzz');
    await expect(await screen.findByText('No matches')).toBeVisible();
  },
});

export const Disabled = meta.story({
  render: () => <MountCombobox disabled />,
});
