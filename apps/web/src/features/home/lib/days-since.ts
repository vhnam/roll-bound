/** Whole days from one "yyyy-mm-dd" day to `today`; null for no date or a later one. */
export function daysSince(date: string | null, today: string) {
  if (!date || date > today) return null;
  // Both parse as UTC midnight, so no daylight saving shift can leave a fraction.
  return (Date.parse(today) - Date.parse(date)) / 86_400_000;
}
