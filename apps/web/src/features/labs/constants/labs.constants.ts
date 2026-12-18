import type {
  CountryCode,
  LabOperatingStatus,
  LabServiceAnswer,
} from '@roll-bound/contracts';

export const LABS_PATH = '/film/labs';
export const labPath = (id: string) => `${LABS_PATH}/${encodeURIComponent(id)}`;
export const labEditPath = (id: string) => `${labPath(id)}/edit`;
/** Add lab from a roll's lab choice, which it returns to. */
export const labAddPath = (returnToRoll: string) =>
  `${LABS_PATH}/new?returnToRoll=${encodeURIComponent(returnToRoll)}`;

/** Element ids that focus moves to after a restore. */
export const labTabId = (tab: string) => `lab-tab-${tab}`;
export const restoreLabButtonId = (id: string) => `restore-lab-${id}`;

export const NOT_RECORDED = 'Not recorded';

export const OPERATING_STATUS_LABELS = {
  open: 'Open',
  temporarilyClosed: 'Temporarily closed',
  permanentlyClosed: 'Permanently closed',
  unknown: 'Unknown',
} satisfies Record<LabOperatingStatus, string>;

/** How a yes, no or unknown service reads: unknown is never shown as "No". */
export const SERVICE_ANSWER_LABELS = {
  yes: 'Yes',
  no: 'No',
  unknown: NOT_RECORDED,
} satisfies Record<LabServiceAnswer, string>;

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

/** A confirmed list, or "Not recorded" when nothing is known. */
export const confirmedListLabel = <Value extends string>(
  values: readonly Value[] | null,
  labels: Record<Value, string>
) => (values ? values.map((value) => labels[value]).join(', ') : NOT_RECORDED);
