import { HttpStatus } from '@nestjs/common';

import {
  type FilmRollAction,
  FILM_ROLL_ACTIONS_BY_STATUS,
} from '@roll-bound/contracts';

import { ApiError, invalidInput } from '#/core/http/api-error';

const NOTES_MAX = 2000;

export function cameraAccepts(cameraFormat: string, rollFormat: string) {
  return (
    cameraFormat === 'perBack' ||
    cameraFormat === 'other' ||
    cameraFormat === rollFormat ||
    (cameraFormat === '35mm' && rollFormat === '135')
  );
}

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
  status: 'loaded' | 'exposed' | 'discarded' | 'inStock';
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
