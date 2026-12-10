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
