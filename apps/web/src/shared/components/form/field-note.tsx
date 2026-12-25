import { createContext, use } from 'react';

import { FieldDescription } from '@roll-bound/ui/components/field';

/** A note below a field, by field name, such as another device's value. */
export const FieldNotesContext = createContext<Record<string, string>>({});

export const useFieldNotes = () => use(FieldNotesContext);

export function FieldNote({ name }: { name: string }) {
  const note = useFieldNotes()[name];
  return note ? (
    <FieldDescription id={`${name}-note`}>{note}</FieldDescription>
  ) : null;
}
