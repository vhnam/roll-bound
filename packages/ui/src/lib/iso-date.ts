// Values are calendar days, "yyyy-mm-dd", with no time zone.
export const toIsoDate = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');

/** The viewer's calendar day today. */
export const todayIsoDate = () => toIsoDate(new Date());

export function fromIsoDate(text: string) {
  const [year, month, day] = text.split('-').map(Number);
  return year && month && day ? new Date(year, month - 1, day) : undefined;
}
