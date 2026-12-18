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
import {
  dateLocaleOf,
  formatDate,
  fromIsoDate,
  todayIsoDate,
  toIsoDate,
} from '@roll-bound/ui/lib/date';
import { useUiMessages } from '@roll-bound/ui/providers/ui-messages';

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
  errorId?: string;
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
  errorId,
}: DatePickerProps) {
  const messages = useUiMessages();
  const locale = dateLocaleOf(messages.dateLocale);
  const [isOpen, setIsOpen] = useState(false);
  const selected = fromIsoDate(value);
  const today = fromIsoDate(todayIsoDate()) as Date;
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
            aria-describedby={errorId}
            className="w-full justify-between font-normal data-placeholder:text-muted-foreground"
            data-placeholder={selected ? undefined : ''}
          />
        }
      >
        {selected ? formatDate(selected, locale) : messages.pickDate}
        <IconCalendar aria-hidden data-icon="inline-end" />
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          locale={locale}
          required
          captionLayout="dropdown"
          showOutsideDays
          selected={selected}
          defaultMonth={selected}
          startMonth={earliest}
          endMonth={latest}
          disabled={[
            ...(earliest ? [{ before: earliest }] : []),
            ...(latest ? [{ after: latest }] : []),
          ]}
          onSelect={(date) => {
            onChange(toIsoDate(date));
            setIsOpen(false);
          }}
        />
        <div className="flex border-t p-2">
          {selected && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="ml-auto"
              onClick={() => {
                onChange('');
                setIsOpen(false);
              }}
            >
              {messages.clearDate}
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={
              (earliest && today < earliest) || (latest && today > latest)
            }
            onClick={() => {
              onChange(toIsoDate(today));
              setIsOpen(false);
            }}
          >
            {messages.today}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
