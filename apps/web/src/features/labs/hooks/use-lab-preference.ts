import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import type {
  LabPreference,
  SaveLabPreferenceBody,
} from '@roll-bound/contracts';

import { useLabWorkspace } from '#/features/labs/hooks/use-lab-workspace';
import type { ListedLab } from '#/features/labs/lib/lab-inventory';
import { fetchLab, saveLabPreference } from '#/features/labs/queries/labs.apis';

import { useSignInAction } from '#/shared/components/auth/sign-in-link';
import { settle } from '#/shared/hooks/use-confirmed-action';
import { useListMessage } from '#/shared/hooks/use-list-message';
import { isRefusal, isSessionEnded } from '#/shared/lib/api-client';

type Starred = Pick<
  ListedLab,
  'id' | 'name' | 'favorite' | 'preferenceVersion'
>;

/** Saving the caller's preference, with the saved values put in the cache. */
function usePreferenceWrite() {
  const { queryKey } = useLabWorkspace();
  const queryClient = useQueryClient();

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
  });

  return {
    write: mutateAsync,
    store,
    /** A refused or lost save leaves the cache unsure: read it again. */
    reread: () => queryClient.invalidateQueries({ queryKey }),
  };
}

/** The caller's own star on labs: saved apart from the lab itself. */
export function useLabPreference() {
  const { write, reread } = usePreferenceWrite();
  const messages = useListMessage();
  const signInAction = useSignInAction();
  const [starring, setStarring] = useState<ReadonlySet<string>>(new Set());

  /** Saves `body`; on failure shows why and answers false. */
  async function save(
    lab: Starred,
    body: SaveLabPreferenceBody,
    failure: string
  ) {
    try {
      return await write({
        id: lab.id,
        ...body,
        expectedVersion: lab.preferenceVersion ?? undefined,
      });
    } catch (error) {
      void reread();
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

  return {
    toggleFavorite,
    /** The star's value to show: the new one while it saves. */
    favorite: (lab: Starred) =>
      starring.has(lab.id) ? !lab.favorite : !!lab.favorite,
    isStarring: (id: string) => starring.has(id),
  };
}

// Saves sent against `version` with no answer yet, and the notes each sent.
type Unconfirmed = { version: number | null; sent: string[] };

/**
 * The caller's private notes on `lab`, with recovery of a save whose answer was
 * lost (gear spec, “Unconfirmed writes”). `onSaved` gets the notes now saved.
 */
export function useLabNotes(lab: Starred, onSaved: (notes: string) => void) {
  const { write, store, reread } = usePreferenceWrite();
  const messages = useListMessage();
  const signInAction = useSignInAction();
  const [unconfirmed, setUnconfirmed] = useState<Unconfirmed | null>(null);

  function saved(notes: string) {
    setUnconfirmed(null);
    onSaved(notes);
    messages.show({ title: 'Your notes saved.', type: 'success' });
  }

  // Reads the lab and compares its notes with every unconfirmed save. Never
  // sends the notes again.
  async function check(pending: Unconfirmed) {
    const result = await settle({
      // No saved preference yet reads as version 0.
      version: pending.version ?? 0,
      read: async () => {
        const latest = await fetchLab(lab.id);
        return { ...latest, version: latest.preferenceVersion ?? 0 };
      },
      isDone: (latest) => pending.sent.includes(latest.notes ?? ''),
    });
    if (result.outcome === 'saved' && result.latest) {
      const { favorite, notes, version } = result.latest;
      store(lab.id, { favorite, notes, version });
      saved(notes ?? '');
    } else if (result.outcome === 'changed') {
      setUnconfirmed(null);
      void reread();
      messages.show({
        title:
          'Your notes were changed on another device. Check them, then save again.',
        type: 'error',
      });
    } else {
      setUnconfirmed(pending);
      const isEnded =
        result.outcome === 'unconfirmed' && isSessionEnded(result.error);
      messages.show({
        title: `Couldn't confirm whether your notes were saved. It may still be saved. ${
          isEnded
            ? 'Sign in, then check again.'
            : 'Check again, or press Save notes again.'
        }`,
        type: 'error',
        action: isEnded
          ? signInAction
          : { label: 'Check again', onClick: () => void check(pending) },
      });
    }
  }

  async function save(notes: string) {
    messages.close();
    // A retry goes against the version the first try was sent with.
    const version = unconfirmed ? unconfirmed.version : lab.preferenceVersion;
    try {
      const result = await write({
        id: lab.id,
        notes,
        expectedVersion: version ?? undefined,
      });
      saved(result.notes ?? '');
    } catch (error) {
      // After an unconfirmed try a refusal may only mean the first one landed.
      if (isRefusal(error) && !unconfirmed) {
        const isEnded = isSessionEnded(error);
        messages.show({
          title: `Couldn't save your notes. ${
            isEnded
              ? 'Your session ended. Sign in, then try again.'
              : error.message
          }`,
          type: 'error',
          action: isEnded ? signInAction : undefined,
        });
        return;
      }
      const sent = unconfirmed?.sent ?? [];
      await check({
        version: version ?? null,
        sent: isRefusal(error) ? sent : [...sent, notes],
      });
    }
  }

  return {
    save,
    isUnconfirmed: unconfirmed !== null,
    checkAgain: () => {
      if (unconfirmed) void check(unconfirmed);
    },
  };
}
