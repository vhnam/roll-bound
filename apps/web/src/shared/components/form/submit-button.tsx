import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import type { ComponentProps } from 'react';

import { Button } from '@roll-bound/ui/components/button';
import { Spinner } from '@roll-bound/ui/components/spinner';

/** A form's submit button. Both states share one cell, so its width holds. */
export function SubmitButton({
  label,
  isSaving,
  savingLabel,
  disabled,
  ...props
}: {
  label: string;
  isSaving: boolean;
  savingLabel?: string;
} & Pick<ComponentProps<typeof Button>, 'variant' | 'className' | 'disabled'>) {
  const translate = useTranslations('common');
  return (
    <Button type="submit" disabled={isSaving || disabled} {...props}>
      <span className="grid justify-items-center">
        <span
          className={cn('col-start-1 row-start-1', isSaving && 'invisible')}
        >
          {label}
        </span>
        <span
          className={cn(
            'col-start-1 row-start-1 flex items-center gap-1.5',
            !isSaving && 'invisible'
          )}
        >
          <Spinner aria-hidden />
          {savingLabel ?? translate('saving')}
        </span>
      </span>
    </Button>
  );
}
