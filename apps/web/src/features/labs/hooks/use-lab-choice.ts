'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { usePathname, useRouter } from 'next/navigation';

import { labAddPath } from '#/features/labs/constants/labs.constants';
import {
  personalLabWorkspace as personal,
  workspaceLabQuery,
  workspaceLabsQuery,
} from '#/features/labs/hooks/use-lab-workspace';
import { labChoiceOptions } from '#/features/labs/lib/lab-choice';

/** The labs a record can name, and the lab it names now. */
export function useLabChoice(
  labId: string | null | undefined,
  currentLabId?: string | null
) {
  const translate = useTranslations('labs');
  const locale = useLocale();
  const labs = useQuery(workspaceLabsQuery(personal));
  // An archived public lab is not listed, but stays on a record that has it.
  const missing =
    !!labId && !!labs.data && !labs.data.some((lab) => lab.id === labId);
  const single = useQuery({
    ...workspaceLabQuery(personal, labId ?? ''),
    enabled: missing,
  });
  const all = [
    ...(labs.data ?? []),
    ...(missing && single.data ? [single.data] : []),
  ];
  return {
    labs,
    lab: all.find((lab) => lab.id === labId),
    options: labChoiceOptions(all, currentLabId, {
      mine: translate('mine'),
      permanentlyClosed: translate('operating.permanentlyClosed'),
      archived: translate('archived'),
      locale,
    }),
  };
}

/**
 * Add lab: `onAddLab` keeps the record's draft (false stays here), then Add lab
 * opens and returns to this screen with `?resumeRoll=1&labId=<new id>`.
 */
export function useAddLabFromChoice(onAddLab?: () => boolean | void) {
  const router = useRouter();
  const pathname = usePathname();
  return () => {
    if (onAddLab?.() === false) return;
    router.push(labAddPath(pathname));
  };
}
