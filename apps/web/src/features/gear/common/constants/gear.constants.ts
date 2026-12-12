// Ownership and condition values come from the contract; the labels are this app's UI text.
export {
  CONDITIONS,
  type Condition,
  OWNERSHIPS,
  type Ownership,
} from '@roll-bound/contracts';

export const OWNERSHIP_LABELS = {
  owned: 'Owned',
  previouslyOwned: 'Previously owned',
} as const;

export const CONDITION_LABELS = {
  mint: 'Mint',
  excellent: 'Excellent',
  good: 'Good',
  fair: 'Fair',
  poor: 'Poor',
} as const;

/** What each gear type is called in UI text: one item, and many. */
export const GEAR_NOUNS = {
  camera: { one: 'camera', many: 'cameras' },
  lens: { one: 'lens', many: 'lenses' },
} as const;

/** The nouns of one gear type. */
export type GearNoun = (typeof GEAR_NOUNS)[keyof typeof GEAR_NOUNS];
