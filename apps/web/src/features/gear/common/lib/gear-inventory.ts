// Inventory rules every gear list (lenses, cameras) shares: titles, search, short IDs and the default order.
import type { Camera } from '@roll-bound/contracts';

import { OWNERSHIP_LABELS } from '#/features/gear/common/constants/gear.constants';
import type { Ownership } from '#/features/gear/common/constants/gear.constants';

const SHORT_ID_LENGTH = 4;
const collator = new Intl.Collator('en', {
  sensitivity: 'base',
  numeric: true,
});

/** The fields of a personal camera or lens these rules read. */
export type OwnedGear = {
  id: string;
  brand: string;
  model: string;
  nickname: string | null;
  serialNumber: string | null;
};

/** What the shared list, row actions and delete flow read of a camera or lens. */
export type GearItem = OwnedGear & {
  version: number;
  canDelete: boolean;
  deleteBlockedBy?: Camera['deleteBlockedBy'];
  favorite: boolean;
  ownership: Ownership;
};

export const normalizeText = (text: string) =>
  text.trim().replaceAll(/\s+/g, ' ').toLowerCase();

/** The photographer's own name, or brand and model. */
export const gearTitle = (
  item: Pick<OwnedGear, 'nickname' | 'brand' | 'model'>
) => item.nickname ?? `${item.brand} ${item.model}`;

/** Matches brand plus model, nickname or serial number; an empty query matches all. */
export function matchesSearch(item: OwnedGear, query: string) {
  const needle = normalizeText(query);
  if (!needle) return true;
  return [`${item.brand} ${item.model}`, item.nickname, item.serialNumber].some(
    (text) => text !== null && normalizeText(text).includes(needle)
  );
}

/**
 * Items with the same title, brand, model and serial number get the end of their
 * ID, lengthened until it differs (AC17). Compares the whole inventory, so a
 * search or a filter never shows or hides an ID.
 */
export function shortIds(items: OwnedGear[]) {
  const groups = new Map<string, OwnedGear[]>();
  for (const item of items) {
    const key = [
      gearTitle(item),
      item.brand,
      item.model,
      item.serialNumber ?? '',
    ]
      .map(normalizeText)
      .join('\u0000');
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }

  const result = new Map<string, string>();
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    let length = SHORT_ID_LENGTH;
    while (
      new Set(group.map((item) => item.id.slice(-length))).size < group.length
    ) {
      length += 1;
    }
    for (const item of group) result.set(item.id, item.id.slice(-length));
  }
  return result;
}

export const compareText = (left: string, right: string) =>
  collator.compare(left, right);

/** Brand and model, then ID: the default order and every tie-break. */
export const compareBrandModel = (left: OwnedGear, right: OwnedGear) =>
  compareText(`${left.brand} ${left.model}`, `${right.brand} ${right.model}`) ||
  (left.id < right.id ? -1 : left.id > right.id ? 1 : 0);

/** The help below “I no longer own this”; `saved` is the item an Edit screen started from. */
export const ownershipHint = (saved?: Pick<GearItem, 'ownership'> | null) =>
  !saved
    ? 'Turn on to save it under Previously owned.'
    : saved.ownership === 'owned'
      ? 'Moves to Previously owned when you save.'
      : 'Turn off and save to move it back to Owned.';

/** The message after an edit; it names the list when ownership moved the item. */
export const savedMessage = (
  saved: GearItem,
  before: Pick<GearItem, 'ownership'>
) =>
  saved.ownership === before.ownership
    ? `${gearTitle(saved)} was saved.`
    : `${gearTitle(saved)} was saved. It is now in ${OWNERSHIP_LABELS[saved.ownership]}.`;
