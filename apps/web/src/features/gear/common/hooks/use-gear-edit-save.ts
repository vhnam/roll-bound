import type { FieldValues } from 'react-hook-form';

import type { GearNoun } from '#/features/gear/common/constants/gear.constants';
import {
  dropAddHandoff,
  peekAddHandoff,
} from '#/features/gear/common/lib/add-handoff';
import {
  type GearItem,
  gearTitle,
} from '#/features/gear/common/lib/gear-inventory';

import {
  useEditSave,
  type EditSaveOptions,
} from '#/shared/hooks/use-edit-save';

export {
  type SaveMessage,
  type SaveConflict,
  type EditSave as GearEditSave,
  SESSION_ENDED_MESSAGE,
  unconfirmedMessage,
} from '#/shared/hooks/use-edit-save';

export function useGearEditSave<
  Item extends GearItem,
  Values extends FieldValues,
  Context,
  Output,
>(
  options: Omit<
    EditSaveOptions<Item, Values, Context, Output>,
    'title' | 'readHandoff' | 'dropHandoff' | 'noun'
  > & { noun: GearNoun['one'] }
) {
  return useEditSave({
    ...options,
    title: gearTitle,
    readHandoff: peekAddHandoff,
    dropHandoff: dropAddHandoff,
  });
}
