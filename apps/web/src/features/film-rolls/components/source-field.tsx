import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { type Control, useController } from 'react-hook-form';

import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@roll-bound/ui/components/combobox';
import { Field, FieldError, FieldLabel } from '@roll-bound/ui/components/field';

import { useRollList } from '#/features/film-rolls/hooks/use-film-rolls';
import type { RollFormValues } from '#/features/film-rolls/lib/roll-values';
import { sourceSuggestions } from '#/features/film-rolls/lib/source-suggestions';

import { FieldNote } from '#/shared/components/form/field-note';
import { useFieldMessage } from '#/shared/hooks/use-field-message';

/** Free text that suggests where earlier rolls came from. */
export function SourceField({
  control,
}: {
  // The resolver context and output are not read by a field.
  // oxlint-disable-next-line typescript/no-explicit-any
  control: Control<RollFormValues, any, any>;
}) {
  const translate = useTranslations('filmRolls.form');
  const { field, fieldState } = useController({ control, name: 'source' });
  const message = useFieldMessage()(fieldState.error?.message);
  const rolls = useRollList();
  const suggestions = sourceSuggestions(rolls.data ?? [], field.value);

  const [open, setOpen] = useState(false);

  return (
    <Field data-invalid={!!message}>
      <FieldLabel htmlFor="source">{translate('source')}</FieldLabel>
      <Combobox
        items={suggestions}
        // The list is already filtered and ordered.
        filter={null}
        value={null}
        inputValue={field.value}
        // An open popup hides the rest of the form from assistive technology.
        open={open && suggestions.length > 0}
        onOpenChange={setOpen}
        onInputValueChange={(value, details) => {
          // Only typing: Escape and leaving keep the text as it is.
          if (details.reason === 'input-change') field.onChange(value);
        }}
        onValueChange={(value: string | null) => value && field.onChange(value)}
      >
        <ComboboxInput
          id="source"
          name="source"
          ref={field.ref}
          onBlur={field.onBlur}
          showTrigger={false}
          className="w-full"
          placeholder={translate('sourcePlaceholder')}
          aria-invalid={!!message}
          aria-describedby={message && 'source-error'}
        />
        <ComboboxContent>
          <ComboboxList>
            {(source: string) => (
              <ComboboxItem key={source} value={source}>
                {source}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <FieldNote name="source" />
      {message && <FieldError id="source-error">{message}</FieldError>}
    </Field>
  );
}
