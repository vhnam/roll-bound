import { HttpStatus } from '@nestjs/common';

import {
  cameraAccepts,
  type FilmRollAction,
  FILM_ROLL_ACTIONS_BY_STATUS,
  type UpdateFilmRoll,
} from '@roll-bound/contracts';

import { ApiError, invalidInput } from '#/core/http/api-error';

const NOTES_MAX = 2000;

const notAvailable = () =>
  new ApiError(
    HttpStatus.CONFLICT,
    'INVALID_STATUS',
    'This action is not available.'
  );

/** What the database says about the roll, from the rows locked for the action. */
export type LifecycleFacts = {
  roll: { status: string; format: string; notes: string | null };
  /** The roll's open session, if it has one. */
  session: { loadedDate: string | null } | null;
  /** The camera named by a load; `inUse` says another roll is loaded in it. */
  camera?: { format: string; ownership: string; inUse: boolean };
  /** The photographer's day is not known here, so the caller passes the server's. */
  today: string;
};

/** What to write. `closeSession` ends the roll's open session. */
export type LifecyclePlan = {
  status:
    | 'loaded'
    | 'exposed'
    | 'discarded'
    | 'inStock'
    | 'sentToLab'
    | 'developed';
  notes?: string | null;
  shootingIso?: number | null;
  closeSession?: {
    unloadedDate: string | null | undefined;
    exposedFrames?: number | null;
    shootingNotes?: string | null;
  };
};

/**
 * Decides what an action does to a roll, or why it can't. Throws the api's refusals
 * in the order a caller would meet them; writes nothing.
 */
export function planAction(
  { roll, session, camera, today }: LifecycleFacts,
  input: FilmRollAction
): LifecyclePlan {
  const allowed = FILM_ROLL_ACTIONS_BY_STATUS[
    roll.status as keyof typeof FILM_ROLL_ACTIONS_BY_STATUS
  ] as readonly string[];
  if (!allowed.includes(input.action)) throw notAvailable();

  if (input.action === 'discard' || input.action === 'returnToStock') {
    const isDiscard = input.action === 'discard';
    if (isDiscard && roll.status === 'loaded' && !session)
      throw new Error('Loaded roll has no open session.');
    const notes = isDiscard
      ? [roll.notes, input.reason].filter(Boolean).join('\n\n')
      : roll.notes;
    if (notes && notes.length > NOTES_MAX)
      throw invalidInput({
        reason:
          'The notes and this reason together exceed 2,000 characters. Shorten the reason, or shorten the roll’s notes first.',
      });
    return {
      status: isDiscard ? 'discarded' : 'inStock',
      notes,
      closeSession:
        isDiscard && roll.status === 'loaded'
          ? { unloadedDate: input.unloadedDate ?? today }
          : undefined,
    };
  }

  if (input.action === 'sendToLab' || input.action === 'markDeveloped') {
    return { status: input.action === 'sendToLab' ? 'sentToLab' : 'developed' };
  }

  if (input.action === 'addScan') {
    if (roll.status !== 'sentToLab' && roll.status !== 'developed')
      throw notAvailable();
    return { status: roll.status };
  }

  if (input.action === 'unload') {
    if (roll.status !== 'loaded') throw notAvailable();
    if (!session) throw new Error('Loaded roll has no open session.');
    if (
      input.unloadedDate &&
      session.loadedDate &&
      input.unloadedDate < session.loadedDate
    )
      throw invalidInput({
        unloadedDate: 'Enter a date on or after the loaded date.',
      });
    return {
      status: 'exposed',
      closeSession: {
        unloadedDate: input.unloadedDate,
        exposedFrames: input.exposedFrames,
        shootingNotes: input.shootingNotes,
      },
    };
  }

  if (roll.status !== 'inStock') throw notAvailable();
  if (
    !camera ||
    camera.ownership !== 'owned' ||
    !cameraAccepts(camera.format, roll.format)
  )
    throw invalidInput({ cameraId: 'Choose an owned compatible camera.' });
  if (camera.inUse)
    throw new ApiError(
      HttpStatus.CONFLICT,
      'CAMERA_IN_USE',
      'This camera already has a roll loaded.'
    );
  return { status: 'loaded', shootingIso: input.shootingIso };
}

/** What the database says about a roll that is being edited. */
export type UpdateFacts = {
  roll: { status: string };
  /** Read for a loaded roll: its open session, with that session's camera if it still exists. */
  open: { camera: { format: string } | undefined } | null;
  /** Read when the edit names a loading record: the roll's saved one, if any. */
  saved: { id: string; cameraId: string; open: boolean } | null;
};

/** What to write besides the roll: the saved loading record's corrected values. */
export type UpdatePlan = {
  session?: {
    id: string;
    loadedDate: string | null;
    unloadedDate: string | null;
    exposedFrames: number | null;
    shootingNotes: string | null | undefined;
  };
};

/**
 * Decides whether an edit of a roll is allowed, and what it does to the loading
 * record. Throws the api's refusals in the order a caller would meet them; writes
 * nothing.
 */
export function planUpdate(
  { roll, open, saved }: UpdateFacts,
  { format, loading }: Pick<UpdateFilmRoll, 'format' | 'loading'>
): UpdatePlan {
  if (roll.status === 'loaded') {
    if (!open) throw new Error('Loaded roll has no open session.');
    if (!open.camera || !cameraAccepts(open.camera.format, format))
      throw invalidInput({
        format: 'The loaded camera is not compatible with this format.',
      });
  }
  if (loading === undefined) return {};

  if (saved && !loading)
    throw invalidInput({
      loading: 'A saved loading record cannot be removed.',
    });
  if (saved && loading && saved.cameraId !== loading.cameraId)
    throw invalidInput({
      cameraId: 'The camera on a saved loading record cannot be changed.',
    });
  if (!saved && loading)
    throw invalidInput({
      cameraId: 'A loading record cannot be added here yet.',
    });
  if (!saved || !loading) return {};

  if (saved.open && loading.unloadedDate)
    throw invalidInput({
      unloadedDate: 'An open loading record cannot have an unloaded date.',
    });
  if (
    loading.loadedDate &&
    loading.unloadedDate &&
    loading.unloadedDate < loading.loadedDate
  )
    throw invalidInput({
      unloadedDate: 'Enter a date on or after the loaded date.',
    });
  return {
    session: {
      id: saved.id,
      loadedDate: loading.loadedDate,
      unloadedDate: loading.unloadedDate,
      exposedFrames: loading.exposedFrames,
      shootingNotes: loading.shootingNotes,
    },
  };
}
