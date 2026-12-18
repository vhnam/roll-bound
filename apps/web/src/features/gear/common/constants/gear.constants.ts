// Ownership and condition values come from the contract; their labels are translated (useGearLabels).
export {
  CONDITIONS,
  type Condition,
  OWNERSHIPS,
  type Ownership,
} from '@roll-bound/contracts';

/** The gear types. `one` names the type in the `gear` messages, which choose its words. */
export const GEAR_NOUNS = {
  camera: { one: 'camera' },
  lens: { one: 'lens' },
} as const;

/** The nouns of one gear type. */
export type GearNoun = (typeof GEAR_NOUNS)[keyof typeof GEAR_NOUNS];
