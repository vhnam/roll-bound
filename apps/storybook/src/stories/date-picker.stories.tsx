import { useState } from 'react';
import { expect, screen, userEvent } from 'storybook/test';

import { Field, FieldLabel } from '@roll-bound/ui/components/field';
import { DatePicker } from '@roll-bound/ui/composed/date-picker';

import preview from '../../.storybook/preview';

const meta = preview.meta({
  title: 'Composed/DatePicker',
  component: DatePicker,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
});

type DemoProps = { initial?: string; minDate?: string; maxDate?: string };

function DatePickerDemo({ initial = '', minDate, maxDate }: DemoProps) {
  const [value, setValue] = useState(initial);
  return (
    <Field className="w-72">
      <FieldLabel htmlFor="purchaseDate">Purchase date</FieldLabel>
      <DatePicker
        id="purchaseDate"
        value={value}
        onChange={setValue}
        minDate={minDate}
        maxDate={maxDate}
      />
      <p className="font-mono text-xs text-muted-foreground">
        Value: {value === '' ? '(empty)' : value}
      </p>
    </Field>
  );
}

export const Empty = meta.story({ render: () => <DatePickerDemo /> });

export const WithDate = meta.story({
  render: () => <DatePickerDemo initial="2024-09-14" />,
});

/** Only 10 to 20 September 2024 can be picked. */
export const MinAndMaxDate = meta.story({
  render: () => (
    <DatePickerDemo
      initial="2024-09-14"
      minDate="2024-09-10"
      maxDate="2024-09-20"
    />
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByLabelText('Purchase date'));

    // The popover is portaled outside the canvas.
    const day = (name: RegExp) => screen.getByRole('button', { name });
    await expect(
      await screen.findByRole('button', { name: /previous month/i })
    ).toHaveAttribute('aria-disabled', 'true');
    await expect(
      screen.getByRole('button', { name: /next month/i })
    ).toHaveAttribute('aria-disabled', 'true');
    await expect(day(/September 9th, 2024/)).toBeDisabled();
    await expect(day(/September 21st, 2024/)).toBeDisabled();

    await userEvent.click(day(/September 20th, 2024/));
    await expect(canvas.getByText('Value: 2024-09-20')).toBeVisible();
  },
});

export const Invalid = meta.story({
  render: () => (
    <Field className="w-72" data-invalid>
      <FieldLabel htmlFor="invalidDate">Purchase date</FieldLabel>
      <DatePicker id="invalidDate" value="" onChange={() => {}} isInvalid />
    </Field>
  ),
});
