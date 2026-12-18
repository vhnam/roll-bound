'use client';

import { useLocale } from 'next-intl';

import { type Language, LANGUAGES } from '@roll-bound/contracts';
import { Button } from '@roll-bound/ui/components/button';
import { FieldError } from '@roll-bound/ui/components/field';

import { useSetLanguage } from '#/features/account/hooks/use-set-language';

// Each language under its own name, in every language of the app.
const LANGUAGE_NAMES: Record<Language, string> = {
  en: 'English',
  vi: 'Tiếng Việt',
};

/** Picks the account's language. It applies at once: there is no Save button. */
export function LanguageSection() {
  // The language being shown, which is the browser's until the person chooses.
  const current = useLocale();
  const { pending, error, setLanguage } = useSetLanguage();

  return (
    <div className="flex flex-col gap-2">
      <div role="group" className="grid grid-cols-2 gap-2">
        {LANGUAGES.map((value) => {
          const selected = current === value;
          return (
            <Button
              key={value}
              lang={value}
              variant={selected ? 'default' : 'outline'}
              className="border-border dark:border-input"
              aria-pressed={selected}
              disabled={pending}
              onClick={() => !selected && void setLanguage(value)}
            >
              {LANGUAGE_NAMES[value]}
            </Button>
          );
        })}
      </div>
      <FieldError>{error}</FieldError>
    </div>
  );
}
