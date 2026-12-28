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

  if (input.action === 'changeLenses') {
    if (!session) throw new Error('Loaded roll has no open session.');
    return { status: 'loaded' };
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

/** What the database says about a roll that is being added or corrected. */
export type RecordFacts = {
  /** The roll's saved loading record; a new roll has none. */
  saved: {
    cameraId: string;
    open: boolean;
    loadedDate: string | null;
    unloadedDate: string | null;
    exposedFrames: number | null;
    shootingNotes: string | null;
  } | null;
  /** The camera of that record, or of the one being added, if it exists; `inUse` says another roll is loaded in it. */
  camera?: { format: string; ownership: string; inUse: boolean };
  /** The server's day, for a client that closes a record without a date. */
  today: string;
};

/** The loading record to write, new or saved. */
export type RecordPlan = {
  session?: {
    open: boolean;
    loadedDate: string | null;
    unloadedDate: string | null;
    exposedFrames: number | null;
    shootingNotes: string | null;
  };
};

/**
 * Decides whether adding or correcting a roll is allowed, and what it does to the
 * loading record. Only the open session follows the status. Throws the api's
 * refusals in the order a caller would meet them; writes nothing.
 */
export function planRecord(
  { saved, camera, today }: RecordFacts,
  {
    status,
    format,
    loading,
  }: Pick<UpdateFilmRoll, 'status' | 'format' | 'loading'>
): RecordPlan {
  if (saved && loading === null)
    throw invalidInput({
      loading: 'A saved loading record cannot be removed.',
    });
  if (saved && loading && saved.cameraId !== loading.cameraId)
    throw invalidInput({
      cameraId: 'The camera on a saved loading record cannot be changed.',
    });

  const isLoaded = status === 'loaded';
  if (!saved && loading && status === 'inStock')
    throw invalidInput({
      loading: 'A roll in stock has no loading record to add.',
    });
  const record = loading ?? saved;
  if (!record) {
    if (isLoaded)
      throw invalidInput({
        cameraId: 'Choose the camera this roll is loaded in.',
      });
    return {};
  }

  if (isLoaded) {
    if (loading?.unloadedDate)
      throw invalidInput({
        unloadedDate: 'An open loading record cannot have an unloaded date.',
      });
    if (!camera || !cameraAccepts(camera.format, format))
      throw invalidInput(
        saved?.open
          ? { format: 'The loaded camera is not compatible with this format.' }
          : { cameraId: 'Choose an owned compatible camera.' }
      );
    if (!saved?.open && camera.ownership !== 'owned')
      throw invalidInput({ cameraId: 'Choose an owned compatible camera.' });
    if (camera.inUse)
      throw new ApiError(
        HttpStatus.CONFLICT,
        'CAMERA_IN_USE',
        'This camera already has a roll loaded.'
      );
  } else if (!saved && (!camera || !cameraAccepts(camera.format, format))) {
    // A closed record of the past may name a camera that is no longer owned.
    throw invalidInput({ cameraId: 'Choose a compatible camera.' });
  }

  const closing = !isLoaded && !!saved?.open;
  // Nothing to write when the record is untouched and stays open or closed.
  if (loading === undefined && !closing && !(isLoaded && !saved?.open))
    return {};

  // The server's day can be a day behind the photographer's.
  const fallback =
    record.loadedDate && record.loadedDate > today ? record.loadedDate : today;
  const unloadedDate = isLoaded
    ? null
    : (record.unloadedDate ?? (closing ? fallback : null));
  if (record.loadedDate && unloadedDate && unloadedDate < record.loadedDate)
    throw invalidInput({
      unloadedDate: 'Enter a date on or after the loaded date.',
    });
  return {
    session: {
      open: isLoaded,
      loadedDate: record.loadedDate,
      unloadedDate,
      exposedFrames: record.exposedFrames,
      shootingNotes: record.shootingNotes ?? null,
    },
  };
}
