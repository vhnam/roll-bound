import { addMonths, format, isValid, type Locale, parseISO } from 'date-fns';
import { enUS } from 'date-fns/locale/en-US';
import { vi } from 'date-fns/locale/vi';

// Values are calendar days, "yyyy-mm-dd", with no time zone.
export const toIsoDate = (date: Date) => format(date, 'yyyy-MM-dd');

/** The viewer's calendar day today. */
export const todayIsoDate = () => toIsoDate(new Date());

export function fromIsoDate(text: string) {
  const date = parseISO(text);
  return isValid(date) ? date : undefined;
}

/** The date-fns locale of the UI messages' `dateLocale`. */
export const dateLocaleOf = (code: string): Locale =>
  code === 'vi' ? vi : enUS;

/** A calendar day, like "Jan 5, 2024". */
export const formatDate = (date: Date, locale?: Locale) =>
  format(date, 'PP', { locale });

/** A calendar day from "yyyy-mm-dd", like "Jan 5, 2024". */
export const formatIsoDate = (isoDate: string) => {
  const date = fromIsoDate(isoDate);
  return date ? formatDate(date) : '';
};

/** The name of a month, 1 to 12, like "January". */
export const monthName = (month: number) =>
  format(new Date(2000, month - 1, 1), 'MMMM');

/** A month from "yyyy-mm", like "Jan 2024". */
export const formatIsoMonth = (isoMonth: string) =>
  format(parseISO(`${isoMonth}-01`), 'MMM yyyy');

/** The month after "yyyy-mm", as "yyyy-mm". */
export const nextIsoMonth = (isoMonth: string) =>
  format(addMonths(parseISO(`${isoMonth}-01`), 1), 'yyyy-MM');
