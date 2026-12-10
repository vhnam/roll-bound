'use client';

import { IconCalendar } from '@tabler/icons-react';
import { type Ref, useState } from 'react';

import { Button } from '@roll-bound/ui/components/button';
import { Calendar } from '@roll-bound/ui/components/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@roll-bound/ui/components/popover';
import { fromIsoDate, toIsoDate } from '@roll-bound/ui/lib/iso-date';

const formatDate = (date: Date) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);

type DatePickerProps = {
  id: string;
  buttonRef?: Ref<HTMLButtonElement>;
  /** "yyyy-mm-dd", or '' for none. */
  value: string;
  onChange: (value: string) => void;
  /** The earliest day to pick, "yyyy-mm-dd"; no limit when left out. */
  minDate?: string;
  /** The latest day to pick, "yyyy-mm-dd"; no limit when left out. */
  maxDate?: string;
  isInvalid?: boolean;
};

/** A calendar day, picked from a calendar; it can be cleared. */
export function DatePicker({
  id,
  buttonRef,
  value,
  onChange,
  minDate,
  maxDate,
  isInvalid = false,
}: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const selected = fromIsoDate(value);
  const earliest = minDate ? fromIsoDate(minDate) : undefined;
  const latest = maxDate ? fromIsoDate(maxDate) : undefined;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        render={
          <Button
            id={id}
            ref={buttonRef}
            type="button"
            variant="outline"
            aria-invalid={isInvalid}
            className="w-full justify-between font-normal data-placeholder:text-muted-foreground"
            data-placeholder={selected ? undefined : ''}
          />
        }
      >
        {selected ? formatDate(selected) : 'Pick a date'}
        <IconCalendar aria-hidden data-icon="inline-end" />
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          captionLayout="dropdown"
          selected={selected}
          defaultMonth={selected}
          startMonth={earliest}
          endMonth={latest}
          disabled={[
            ...(earliest ? [{ before: earliest }] : []),
            ...(latest ? [{ after: latest }] : []),
          ]}
          onSelect={(date) => {
            onChange(date ? toIsoDate(date) : '');
            setIsOpen(false);
          }}
        />
        {selected && (
          <div className="flex justify-end border-t p-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                onChange('');
                setIsOpen(false);
              }}
            >
              Clear date
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
