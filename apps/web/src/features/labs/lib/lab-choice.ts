import type { FilmProcess, LabFields } from '@roll-bound/contracts';

import { countryName } from '#/features/labs/constants/labs.constants';
import type { ListedLab } from '#/features/labs/lib/lab-inventory';

/** The words of a lab's tags, in the person's language. */
export type LabChoiceText = {
  mine: string;
  permanentlyClosed: string;
  archived: string;
  locale: string;
};

const byName = (left: ListedLab, right: ListedLab) =>
  left.name.localeCompare(right.name, 'en', { sensitivity: 'base' });

// Favorites, then public labs, then the photographer's own.
const group = (lab: ListedLab) =>
  lab.favorite ? 0 : lab.scope === 'public' ? 1 : 2;

/**
 * The labs a record can name: active ones, and an archived lab only when the
 * record already has it (`currentLabId`), each labelled Mine, Permanently
 * closed or Archived.
 */
export function labChoiceOptions(
  labs: readonly ListedLab[],
  currentLabId: string | null | undefined,
  text: LabChoiceText
) {
  return labs
    .filter((lab) => lab.status === 'active' || lab.id === currentLabId)
    .sort((left, right) => group(left) - group(right) || byName(left, right))
    .map((lab) => {
      const tags = [
        lab.scope === 'personal' && text.mine,
        lab.operatingStatus === 'permanentlyClosed' && text.permanentlyClosed,
        lab.status === 'archived' && text.archived,
      ].filter(Boolean);
      return {
        value: lab.id,
        label: tags.length ? `${lab.name} (${tags.join(', ')})` : lab.name,
        detail: [lab.city, lab.country && countryName(lab.country, text.locale)]
          .filter(Boolean)
          .join(', '),
      };
    });
}

/**
 * The development lab's confirmed services, shown beside the process and
 * push/pull fields as a reference only: a warning never blocks a save.
 */
export function labServicesNote(
  lab: Pick<LabFields, 'developmentProcesses' | 'pushPull'>,
  process: FilmProcess | null | undefined
) {
  return {
    /** Null when the lab has not recorded its development. */
    processes: lab.developmentProcesses,
    pushPull: lab.pushPull,
    isUnconfirmed: !!process && !lab.developmentProcesses?.includes(process),
  };
}
