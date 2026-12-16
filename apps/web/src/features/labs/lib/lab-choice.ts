import type { FilmProcess, LabFields } from '@roll-bound/contracts';

import {
  NOT_RECORDED,
  OPERATING_STATUS_LABELS,
  countryName,
} from '#/features/labs/constants/labs.constants';
import type { ListedLab } from '#/features/labs/lib/lab-inventory';

import { FILM_PROCESS_LABELS } from '#/shared/constants/film-process-labels';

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
  currentLabId?: string | null
) {
  return labs
    .filter((lab) => lab.status === 'active' || lab.id === currentLabId)
    .sort((left, right) => group(left) - group(right) || byName(left, right))
    .map((lab) => {
      const tags = [
        lab.scope === 'personal' && 'Mine',
        lab.operatingStatus === 'permanentlyClosed' &&
          OPERATING_STATUS_LABELS.permanentlyClosed,
        lab.status === 'archived' && 'Archived',
      ].filter(Boolean);
      return {
        value: lab.id,
        label: tags.length ? `${lab.name} (${tags.join(', ')})` : lab.name,
        detail: [lab.city, lab.country && countryName(lab.country)]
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
  const processes = lab.developmentProcesses
    ? lab.developmentProcesses.map((value) => FILM_PROCESS_LABELS[value])
    : ['development not recorded'];
  const pushPull =
    lab.pushPull === 'unknown' ? NOT_RECORDED.toLowerCase() : lab.pushPull;
  const confirmed = `Confirmed here: ${processes.join(', ')}. Push/pull: ${pushPull}.`;
  return process && !lab.developmentProcesses?.includes(process)
    ? { confirmed, warning: 'Not confirmed at this lab' }
    : { confirmed };
}
