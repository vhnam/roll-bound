import { useState } from 'react';

import { Calendar } from '@roll-bound/ui/components/calendar';

import preview from '../../.storybook/preview';

const meta = preview.meta({
  title: 'UI/Calendar',
  component: Calendar,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
});

function SingleDemo() {
  const [date, setDate] = useState<Date | undefined>(new Date(2024, 8, 14));
  return (
    <Calendar
      mode="single"
      selected={date}
      defaultMonth={date}
      onSelect={setDate}
      className="border"
    />
  );
}

export const Default = meta.story({ render: () => <SingleDemo /> });

function PastOnlyDemo() {
  const [date, setDate] = useState<Date>();
  const [today] = useState(() => new Date());
  return (
    <Calendar
      mode="single"
      captionLayout="dropdown"
      selected={date}
      onSelect={setDate}
      endMonth={today}
      disabled={{ after: today }}
      className="border"
    />
  );
}

/** As the purchase date uses it: month and year menus, no future days. */
export const PastDatesOnly = meta.story({ render: () => <PastOnlyDemo /> });
