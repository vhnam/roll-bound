import { type FormValues, isSameForm } from './draft-merge';

/** What was sent, and how the api gives the same values back. */
export type AddAttempt = { raw: FormValues; saved: FormValues };

/** What an Add screen hands to the new item's Edit screen (spec: AC24). */
export type AddHandoff = {
  /** The values that were sent. */
  sent: FormValues;
  /** The form as it was, with any change made after sending. */
  draft: FormValues;
  isChangedElsewhere: boolean;
};

const handoffs = new Map<string, AddHandoff>();

export const handAddOver = (id: string, handoff: AddHandoff) =>
  handoffs.set(id, handoff);

export const peekAddHandoff = (id: string) => handoffs.get(id);

/** Once it's in the form: a reload or a later visit starts clean. */
export const dropAddHandoff = (id: string) => handoffs.delete(id);

/**
 * What to do with an item found by the draft's ID. It exists, so the add
 * succeeded; the Edit screen shows the item when the form has changed since, or
 * when no attempt matches what was found (spec: AC24).
 */
export function decideAdd(
  found: FormValues,
  attempts: AddAttempt[],
  draft: FormValues
) {
  const match = attempts.find((attempt) => isSameForm(found, attempt.saved));
  if (match && isSameForm(draft, match.raw))
    return { outcome: 'added' } as const;
  return {
    outcome: 'handOver',
    sent: (match ?? attempts.at(-1)!).raw,
    isChangedElsewhere: !match,
  } as const;
}
