import { useTranslations } from 'next-intl';
import { useRef } from 'react';

import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@roll-bound/ui/components/combobox';

import { formatSpeed } from '#/features/gear/cameras/lib/shutter-speeds';

type SpeedInputProps = {
  id: string;
  text: string;
  suggestions: string[];
  isInvalid: boolean;
  onTextChange: (text: string) => void;
  /** A suggestion was chosen. */
  onPick: (speed: string) => void;
  /** Enter with no suggestion highlighted: what was typed. */
  onEnter: () => void;
};

/** The Add speed field with its suggestions (spec: Set the shutter speeds). */
export function SpeedInput({
  id,
  text,
  suggestions,
  isInvalid,
  onTextChange,
  onPick,
  onEnter,
}: SpeedInputProps) {
  const translate = useTranslations('cameras.speeds');
  const highlighted = useRef<string>(undefined);

  return (
    <Combobox
      items={suggestions}
      // The list is already filtered and ordered.
      filter={null}
      value={null}
      inputValue={text}
      onInputValueChange={(value, details) => {
        // Only typing: choosing, Escape and leaving keep the text as it is.
        if (details.reason === 'input-change') onTextChange(value);
      }}
      onValueChange={(speed: string | null) => speed && onPick(speed)}
      onItemHighlighted={(speed) => {
        highlighted.current = speed ?? undefined;
      }}
      onOpenChange={(open) => {
        if (!open) highlighted.current = undefined;
      }}
    >
      <ComboboxInput
        id={id}
        showTrigger={false}
        aria-label={translate('addLabel')}
        aria-invalid={isInvalid}
        aria-describedby={`${id}-hint`}
        placeholder={translate('addPlaceholder')}
        className="w-64 font-mono"
        onKeyDown={(event) => {
          // Enter adds here; elsewhere in the form it saves.
          if (event.key !== 'Enter' || highlighted.current) return;
          event.preventDefault();
          onEnter();
        }}
      />
      <ComboboxContent className={suggestions.length === 0 ? 'hidden' : ''}>
        <ComboboxList>
          {(speed: string) => (
            <ComboboxItem key={speed} value={speed} className="font-mono">
              {formatSpeed(speed)}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
