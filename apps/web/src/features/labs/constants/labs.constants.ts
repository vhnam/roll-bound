import type { CountryCode } from '@roll-bound/contracts';

import { addScreenUrl } from '#/shared/lib/form/return-draft';

export const LABS_PATH = '/film/labs';
export const labPath = (id: string) => `${LABS_PATH}/${encodeURIComponent(id)}`;
export const labEditPath = (id: string) => `${labPath(id)}/edit`;
/** Add lab from a roll's lab choice, which it returns to. */
export const labAddPath = (returnToRoll: string) =>
  addScreenUrl(`${LABS_PATH}/new`, returnToRoll);

/** Element ids that focus moves to after a restore. */
export const labTabId = (tab: string) => `lab-tab-${tab}`;
export const restoreLabButtonId = (id: string) => `restore-lab-${id}`;

const countryNames = new Map<string, Intl.DisplayNames>();

/** The name of an ISO 3166-1 country, in `locale` (English where the caller gives none). */
export function countryName(code: CountryCode, locale = 'en') {
  let names = countryNames.get(locale);
  if (!names) {
    names = new Intl.DisplayNames([locale], { type: 'region' });
    countryNames.set(locale, names);
  }
  return names.of(code) ?? code;
}
