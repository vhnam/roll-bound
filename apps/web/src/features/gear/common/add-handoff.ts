import type { FormValues } from './draft-merge';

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
