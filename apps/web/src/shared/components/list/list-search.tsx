import { IconSearch } from '@tabler/icons-react';
import { useTranslations } from 'next-intl';
import { useState, type RefObject } from 'react';

import { Button } from '@roll-bound/ui/components/button';
import { Input } from '@roll-bound/ui/components/input';

/** A list's search box; the search applies on submit. Key it by `applied` to reset it. */
export function ListSearch({
  label,
  placeholder,
  applied,
  inputRef,
  onApply,
}: {
  /** The input's accessible name: "Search labs". */
  label: string;
  placeholder: string;
  applied: string;
  inputRef: RefObject<HTMLInputElement | null>;
  onApply: (search: string) => void;
}) {
  const translate = useTranslations('list');
  const [text, setText] = useState(applied);
  return (
    <form
      role="search"
      className="flex"
      onSubmit={(event) => {
        event.preventDefault();
        onApply(text.trim());
      }}
    >
      <Input
        ref={inputRef}
        aria-label={label}
        placeholder={placeholder}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <Button type="submit" variant="outline" className="px-4">
        <IconSearch aria-hidden data-icon="inline-start" />
        {translate('search')}
      </Button>
    </form>
  );
}
