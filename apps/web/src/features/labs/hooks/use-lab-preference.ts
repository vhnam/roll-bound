import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import type {
  LabPreference,
  SaveLabPreferenceBody,
} from '@roll-bound/contracts';

import { useLabWorkspace } from '#/features/labs/hooks/use-lab-workspace';
import type { ListedLab } from '#/features/labs/lib/lab-inventory';
import { saveLabPreference } from '#/features/labs/queries/labs.apis';

import { signInAction } from '#/shared/components/auth/sign-in-link';
import { useListMessage } from '#/shared/hooks/use-list-message';
import { isRefusal, isSessionEnded } from '#/shared/lib/api-client';

type Starred = Pick<
  ListedLab,
  'id' | 'name' | 'favorite' | 'preferenceVersion'
>;

/** The caller's own star and notes on labs: saved apart from the lab itself. */
export function useLabPreference() {
  const { queryKey } = useLabWorkspace();
  const queryClient = useQueryClient();
  const messages = useListMessage();
  const [starring, setStarring] = useState<ReadonlySet<string>>(new Set());

  // The saved values go straight into the cached list and details, so the next
  // save sends the new version.
  function store(id: string, saved: LabPreference) {
    const apply = <Item extends ListedLab>(item: Item): Item =>
      item.id === id
        ? {
            ...item,
            favorite: saved.favorite,
            preferenceVersion: saved.version,
            ...('notes' in item && { notes: saved.notes }),
          }
        : item;
    queryClient.setQueryData<ListedLab[]>(queryKey, (labs) => labs?.map(apply));
    queryClient.setQueryData<ListedLab>([...queryKey, id], (lab) =>
      lab ? apply(lab) : lab
    );
  }

  const { mutateAsync } = useMutation({
    mutationFn: saveLabPreference,
    onSuccess: (saved, { id }) => store(id, saved),
    // A refused or lost save leaves the cache unsure: read it again.
    onError: () => queryClient.invalidateQueries({ queryKey }),
  });

  /** Saves `body`; on failure shows why and answers false. */
  async function save(
    lab: Starred,
    body: SaveLabPreferenceBody,
    failure: string
  ) {
    try {
      return await mutateAsync({
        id: lab.id,
        ...body,
        expectedVersion: lab.preferenceVersion ?? undefined,
      });
    } catch (error) {
      const isEnded = isSessionEnded(error);
      const reason = isEnded
        ? 'Your session ended. Sign in, then try again.'
        : isRefusal(error)
          ? error.message
          : 'The change was not confirmed. Check it, then try again.';
      messages.show({
        title: `${failure} ${reason}`,
        type: 'error',
        action: isEnded ? signInAction : undefined,
      });
      return null;
    }
  }

  async function toggleFavorite(lab: Starred) {
    messages.close();
    setStarring((current) => new Set(current).add(lab.id));
    const saved = await save(
      lab,
      { favorite: !lab.favorite },
      `Couldn't change ${lab.name}.`
    );
    setStarring((current) => {
      const next = new Set(current);
      next.delete(lab.id);
      return next;
    });
    if (saved) {
      // No Undo: the star undoes it, and the message closes on its own.
      messages.show({
        title: saved.favorite
          ? `${lab.name} added to favorites.`
          : `${lab.name} removed from favorites.`,
        type: 'success',
      });
    }
  }

  async function saveNotes(lab: Starred, notes: string) {
    messages.close();
    const saved = await save(lab, { notes }, "Couldn't save your notes.");
    if (saved) messages.show({ title: 'Your notes saved.', type: 'success' });
    return saved !== null;
  }

  return {
    toggleFavorite,
    saveNotes,
    /** The star's value to show: the new one while it saves. */
    favorite: (lab: Starred) =>
      starring.has(lab.id) ? !lab.favorite : !!lab.favorite,
    isStarring: (id: string) => starring.has(id),
  };
}
